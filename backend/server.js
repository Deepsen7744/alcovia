const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const { createServer } = require('http');
const { Server } = require('socket.io');
require('dotenv').config();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: process.env.FRONTEND_URL || "*",
    methods: ["GET", "POST"]
  }
});

app.use(cors());
app.use(express.json());

// Database connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

// Initialize database tables
async function initDatabase() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS students (
        id SERIAL PRIMARY KEY,
        student_id VARCHAR(255) UNIQUE NOT NULL,
        status VARCHAR(50) DEFAULT 'Normal',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS daily_logs (
        id SERIAL PRIMARY KEY,
        student_id VARCHAR(255) NOT NULL,
        quiz_score INTEGER NOT NULL,
        focus_minutes INTEGER NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (student_id) REFERENCES students(student_id) ON DELETE CASCADE
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS interventions (
        id SERIAL PRIMARY KEY,
        student_id VARCHAR(255) NOT NULL,
        task_description TEXT,
        status VARCHAR(50) DEFAULT 'Pending',
        assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        completed_at TIMESTAMP,
        FOREIGN KEY (student_id) REFERENCES students(student_id) ON DELETE CASCADE
      )
    `);

    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Database initialization error:', error);
  }
}

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  socket.on('subscribe', (studentId) => {
    socket.join(`student-${studentId}`);
    console.log(`Student ${studentId} subscribed to updates`);
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// Helper function to emit to specific student
function notifyStudent(studentId, event, data) {
  io.to(`student-${studentId}`).emit(event, data);
}

// POST /daily-checkin
app.post('/daily-checkin', async (req, res) => {
  try {
    const { student_id, quiz_score, focus_minutes } = req.body;

    if (!student_id || quiz_score === undefined || focus_minutes === undefined) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Ensure student exists
    await pool.query(
      'INSERT INTO students (student_id, status) VALUES ($1, $2) ON CONFLICT (student_id) DO NOTHING',
      [student_id, 'Normal']
    );

    // Insert daily log
    await pool.query(
      'INSERT INTO daily_logs (student_id, quiz_score, focus_minutes) VALUES ($1, $2, $3)',
      [student_id, quiz_score, focus_minutes]
    );

    // Check logic gate
    const isSuccess = quiz_score > 7 && focus_minutes > 1;

    console.log(`[Daily Check-in] Student: ${student_id}, Quiz: ${quiz_score}, Focus: ${focus_minutes}, Success: ${isSuccess}`);

    if (isSuccess) {
      // Update student status to Normal
      await pool.query(
        'UPDATE students SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE student_id = $2',
        ['Normal', student_id]
      );

      console.log(`[Daily Check-in] Student ${student_id} is On Track!`);
      return res.json({ status: 'On Track' });
    } else {
      // Failure - trigger intervention
      await pool.query(
        'UPDATE students SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE student_id = $2',
        ['Needs Intervention', student_id]
      );

      // Check if intervention already exists
      const existingIntervention = await pool.query(
        'SELECT * FROM interventions WHERE student_id = $1 AND status = $2',
        [student_id, 'Pending']
      );

      // Create pending intervention if it doesn't exist
      if (existingIntervention.rows.length === 0) {
        await pool.query(
          'INSERT INTO interventions (student_id, status, assigned_at) VALUES ($1, $2, CURRENT_TIMESTAMP)',
          [student_id, 'Pending']
        );
      }

      // Development mode: Auto-unlock after 30 seconds for testing
      if (process.env.NODE_ENV === 'development' && process.env.AUTO_UNLOCK_DELAY) {
        const delay = parseInt(process.env.AUTO_UNLOCK_DELAY) || 30000; // Default 30 seconds
        setTimeout(async () => {
          try {
            const checkResult = await pool.query(
              'SELECT status FROM students WHERE student_id = $1',
              [student_id]
            );
            
            // Only auto-unlock if still in "Needs Intervention" state
            if (checkResult.rows[0]?.status === 'Needs Intervention') {
              console.log(`[DEV] Auto-unlocking student ${student_id} after ${delay}ms`);
              
              await pool.query(
                `UPDATE interventions 
                 SET task_description = $1, status = $2, assigned_at = CURRENT_TIMESTAMP 
                 WHERE student_id = $3 AND status = 'Pending'`,
                ['Review previous lessons and retake quiz (Auto-assigned for testing)', 'Assigned', student_id]
              );

              await pool.query(
                'UPDATE students SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE student_id = $2',
                ['Remedial', student_id]
              );

              notifyStudent(student_id, 'status_update', { 
                status: 'Remedial',
                task: 'Review previous lessons and retake quiz (Auto-assigned for testing)'
              });
            }
          } catch (error) {
            console.error('[DEV] Auto-unlock error:', error);
          }
        }, delay);
      }

      // Get student data for webhook
      const studentResult = await pool.query(
        'SELECT * FROM students WHERE student_id = $1',
        [student_id]
      );

      const logResult = await pool.query(
        'SELECT * FROM daily_logs WHERE student_id = $1 ORDER BY created_at DESC LIMIT 1',
        [student_id]
      );

      // Trigger n8n webhook
      const axios = require('axios');
      const webhookUrl = process.env.N8N_WEBHOOK_URL;
      
      const webhookData = {
        student_id,
        quiz_score,
        focus_minutes,
        status: 'Needs Intervention',
        timestamp: new Date().toISOString()
      };

      if (webhookUrl && webhookUrl !== 'https://your-n8n-instance.com/webhook/intervention') {
        console.log(`[Webhook] Sending to: ${webhookUrl}`);
        console.log(`[Webhook] Data:`, webhookData);
        
        try {
          const response = await axios.post(webhookUrl, webhookData, {
            timeout: 10000, // 10 second timeout
            headers: {
              'Content-Type': 'application/json'
            }
          });
          console.log(`[Webhook] Success! Status: ${response.status}`);
        } catch (webhookError) {
          console.error('[Webhook] Error sending webhook:');
          console.error('  URL:', webhookUrl);
          console.error('  Error:', webhookError.message);
          if (webhookError.response) {
            console.error('  Response Status:', webhookError.response.status);
            console.error('  Response Data:', webhookError.response.data);
          } else if (webhookError.request) {
            console.error('  No response received. Check if n8n is accessible.');
          }
          // Continue even if webhook fails
        }
      } else {
        console.warn('[Webhook] N8N_WEBHOOK_URL not configured or using default value.');
        console.warn('[Webhook] Set N8N_WEBHOOK_URL in .env file to enable webhook notifications.');
      }

      // Notify student via WebSocket
      notifyStudent(student_id, 'status_update', { status: 'Needs Intervention' });

      return res.json({ status: 'Pending Mentor Review' });
    }
  } catch (error) {
    console.error('Daily checkin error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /assign-intervention
app.post('/assign-intervention', async (req, res) => {
  try {
    const { student_id, task_description } = req.body;

    if (!student_id || !task_description) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Update intervention
    await pool.query(
      `UPDATE interventions 
       SET task_description = $1, status = $2, assigned_at = CURRENT_TIMESTAMP 
       WHERE student_id = $3 AND status = 'Pending'`,
      [task_description, 'Assigned', student_id]
    );

    // Update student status to Remedial
    await pool.query(
      'UPDATE students SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE student_id = $2',
      ['Remedial', student_id]
    );

    // Notify student via WebSocket
    notifyStudent(student_id, 'status_update', { 
      status: 'Remedial',
      task: task_description 
    });

    return res.json({ 
      success: true, 
      message: 'Intervention assigned',
      student_id,
      task_description
    });
  } catch (error) {
    console.error('Assign intervention error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /student-status/:student_id
app.get('/student-status/:student_id', async (req, res) => {
  try {
    const { student_id } = req.params;

    const studentResult = await pool.query(
      'SELECT * FROM students WHERE student_id = $1',
      [student_id]
    );

    if (studentResult.rows.length === 0) {
      return res.status(404).json({ error: 'Student not found' });
    }

    const student = studentResult.rows[0];
    let intervention = null;

    if (student.status === 'Remedial' || student.status === 'Needs Intervention') {
      const interventionResult = await pool.query(
        'SELECT * FROM interventions WHERE student_id = $1 ORDER BY assigned_at DESC LIMIT 1',
        [student_id]
      );
      intervention = interventionResult.rows[0] || null;
    }

    return res.json({
      student_id: student.student_id,
      status: student.status,
      intervention: intervention ? {
        task_description: intervention.task_description,
        status: intervention.status
      } : null
    });
  } catch (error) {
    console.error('Get student status error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /complete-intervention
app.post('/complete-intervention', async (req, res) => {
  try {
    const { student_id } = req.body;

    if (!student_id) {
      return res.status(400).json({ error: 'Missing student_id' });
    }

    // Mark intervention as completed
    await pool.query(
      `UPDATE interventions 
       SET status = $1, completed_at = CURRENT_TIMESTAMP 
       WHERE student_id = $2 AND status = 'Assigned'`,
      ['Completed', student_id]
    );

    // Update student status back to Normal
    await pool.query(
      'UPDATE students SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE student_id = $2',
      ['Normal', student_id]
    );

    // Notify student via WebSocket
    notifyStudent(student_id, 'status_update', { status: 'Normal' });

    return res.json({ 
      success: true, 
      message: 'Intervention completed',
      status: 'Normal'
    });
  } catch (error) {
    console.error('Complete intervention error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Development: Auto-unlock endpoint (for testing without n8n)
app.post('/dev-auto-unlock', async (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(403).json({ error: 'Not available in production' });
  }

  try {
    const { student_id } = req.body;
    
    if (!student_id) {
      return res.status(400).json({ error: 'Missing student_id' });
    }

    // Auto-assign a default intervention
    await pool.query(
      `UPDATE interventions 
       SET task_description = $1, status = $2, assigned_at = CURRENT_TIMESTAMP 
       WHERE student_id = $3 AND status = 'Pending'`,
      ['Review previous lessons and retake quiz (Auto-assigned for testing)', 'Assigned', student_id]
    );

    await pool.query(
      'UPDATE students SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE student_id = $2',
      ['Remedial', student_id]
    );

    notifyStudent(student_id, 'status_update', { 
      status: 'Remedial',
      task: 'Review previous lessons and retake quiz (Auto-assigned for testing)'
    });

    return res.json({ 
      success: true, 
      message: 'Auto-unlocked for development',
      student_id
    });
  } catch (error) {
    console.error('Auto-unlock error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

const PORT = process.env.PORT || 3000;

initDatabase().then(() => {
  httpServer.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`WebSocket server ready`);
  });
});

