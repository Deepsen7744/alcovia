# Alcovia - Intervention Engine

A full-stack "Closed-Loop" system that detects when a student is falling behind in real-time and automatically triggers a mentorship loop. This system connects a Student App, Backend Server, and Automation Workflow (n8n) to create a seamless Human-in-the-Loop intervention system.

## 🎯 System Overview

The Intervention Engine consists of three main components:

1. **Backend Server** - Manages student state, daily check-ins, and intervention logic
2. **n8n Automation** - Acts as "Mentor Dispatcher" with human-in-the-loop approval
3. **Frontend App** - React web app with Focus Mode interface that reacts to real-time status

## 🏗️ Architecture

```
Student App (React) 
    ↕ (WebSocket + REST API)
Backend Server (Node.js + PostgreSQL)
    ↕ (Webhook)
n8n Workflow (Mentor Dispatcher)
    ↕ (Email/Slack)
Human Mentor
```

## ✨ Features

### Core Requirements
- ✅ SQL Database schema (PostgreSQL) for Students, Daily_Logs, and Interventions
- ✅ POST `/daily-checkin` endpoint with logic gates
- ✅ n8n workflow for mentor notification and approval
- ✅ Frontend with three states: Normal, Locked, Remedial
- ✅ Real-time WebSocket updates (no polling needed)
- ✅ Tab switching detection (Cheater Detection)

### Bonus Features Implemented
- ✅ **Cheater Detection**: Monitors tab switches during focus timer
- ✅ **Real-Time Magic**: WebSocket implementation for instant unlock

## 🚀 Quick Start

### Prerequisites
- Node.js 16+ 
- PostgreSQL database (or use Supabase/Neon for cloud)
- n8n account (cloud or self-hosted)

### Backend Setup

1. **Navigate to backend directory**:
   ```bash
   cd backend
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Configure environment variables**:
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env`:
   ```
   DATABASE_URL=postgresql://user:password@host:5432/dbname
   N8N_WEBHOOK_URL=https://your-n8n-instance.com/webhook/intervention
   FRONTEND_URL=http://localhost:3001
   PORT=3000
   ```

4. **Start the server**:
   ```bash
   npm start
   # or for development
   npm run dev
   ```

### Frontend Setup

1. **Navigate to frontend directory**:
   ```bash
   cd frontend
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Configure environment variables**:
   Create `.env` file:
   ```
   REACT_APP_API_URL=http://localhost:3000
   ```

4. **Start the development server**:
   ```bash
   npm start
   ```

### n8n Workflow Setup

See [n8n-workflow.md](./n8n-workflow.md) for detailed setup instructions.

Quick steps:
1. Create n8n account or self-host
2. Create workflow with:
   - Webhook trigger (receives from backend)
   - Email/Slack notification node
   - Wait for Webhook node (for mentor approval)
   - HTTP Request node (calls `/assign-intervention`)
3. Copy webhook URL to backend `.env` as `N8N_WEBHOOK_URL`

## 📊 Database Schema

### Students Table
```sql
CREATE TABLE students (
  id SERIAL PRIMARY KEY,
  student_id VARCHAR(255) UNIQUE NOT NULL,
  status VARCHAR(50) DEFAULT 'Normal',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Daily_Logs Table
```sql
CREATE TABLE daily_logs (
  id SERIAL PRIMARY KEY,
  student_id VARCHAR(255) NOT NULL,
  quiz_score INTEGER NOT NULL,
  focus_minutes INTEGER NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES students(student_id) ON DELETE CASCADE
);
```

### Interventions Table
```sql
CREATE TABLE interventions (
  id SERIAL PRIMARY KEY,
  student_id VARCHAR(255) NOT NULL,
  task_description TEXT,
  status VARCHAR(50) DEFAULT 'Pending',
  assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES students(student_id) ON DELETE CASCADE
);
```

## 🔌 API Endpoints

### POST `/daily-checkin`
Submit daily check-in data.

**Request:**
```json
{
  "student_id": "123",
  "quiz_score": 4,
  "focus_minutes": 30
}
```

**Response (Success):**
```json
{
  "status": "On Track"
}
```

**Response (Failure):**
```json
{
  "status": "Pending Mentor Review"
}
```

### POST `/assign-intervention`
Assign remedial task to student (called by n8n).

**Request:**
```json
{
  "student_id": "123",
  "task_description": "Read Chapter 4 and complete exercises"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Intervention assigned",
  "student_id": "123",
  "task_description": "Read Chapter 4 and complete exercises"
}
```

### GET `/student-status/:student_id`
Get current status of a student.

**Response:**
```json
{
  "student_id": "123",
  "status": "Remedial",
  "intervention": {
    "task_description": "Read Chapter 4",
    "status": "Assigned"
  }
}
```

### POST `/complete-intervention`
Mark intervention as completed.

**Request:**
```json
{
  "student_id": "123"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Intervention completed",
  "status": "Normal"
}
```

## 🎮 Frontend States

### Normal State
- Focus timer with start/stop functionality
- Daily quiz score input (0-10)
- Submit daily check-in button
- Tab switching detection active

### Locked State (Needs Intervention)
- All features disabled
- Shows "Analysis in progress. Waiting for Mentor..."
- Loading spinner animation
- Real-time WebSocket connection waiting for unlock

### Remedial State
- Shows assigned task description
- "Mark Complete" button
- Task card with prominent display

## 🔒 Cheater Detection

The app monitors:
- Tab visibility changes (using Page Visibility API)
- Window blur events
- After 3 tab switches during focus timer, session automatically fails

## ⚡ Real-Time Updates (WebSocket)

- Uses Socket.io for bidirectional communication
- Student subscribes to their student_id channel
- Backend emits status updates when:
  - Intervention is triggered
  - Mentor assigns task
  - Intervention is completed
- No page refresh needed - instant updates

## 🚢 Deployment

### Backend Deployment (Railway/Render/Heroku)

1. **Railway**:
   ```bash
   # Install Railway CLI
   npm i -g @railway/cli
   
   # Login and deploy
   railway login
   railway init
   railway up
   ```

2. **Set environment variables** in Railway dashboard:
   - `DATABASE_URL` (Railway provides PostgreSQL)
   - `N8N_WEBHOOK_URL`
   - `FRONTEND_URL`
   - `NODE_ENV=production`

### Frontend Deployment (Vercel/Netlify)

1. **Vercel**:
   ```bash
   # Install Vercel CLI
   npm i -g vercel
   
   # Deploy
   cd frontend
   vercel
   ```

2. **Set environment variable**:
   - `REACT_APP_API_URL` = your deployed backend URL

3. **Update backend**:
   - Set `FRONTEND_URL` to your deployed frontend URL

### Database Options

- **Supabase**: Free PostgreSQL with connection pooling
- **Neon**: Serverless PostgreSQL
- **Railway**: Includes PostgreSQL with projects
- **Self-hosted**: Any PostgreSQL instance

## 🛡️ Fail-Safe Mechanism

**Problem**: What happens if the mentor doesn't reply for 12 hours? The student is locked out indefinitely.

**Solution Architecture**:

1. **Time-Based Auto-Unlock**:
   - Add `intervention_created_at` timestamp to interventions table
   - Backend cron job (or scheduled task) checks every hour for interventions older than 12 hours
   - Auto-assigns a default remedial task: "Review previous lessons and retake quiz"
   - Updates student status to "Remedial" with auto-assigned task
   - Logs the auto-unlock event for mentor review

2. **Escalation System**:
   - If intervention is pending > 6 hours: Send reminder to mentor
   - If intervention is pending > 12 hours: Auto-unlock with default task
   - If intervention is pending > 24 hours: Escalate to Head Mentor via separate n8n workflow

3. **Implementation**:
   ```javascript
   // Backend scheduled task (using node-cron or similar)
   cron.schedule('0 * * * *', async () => {
     const oldInterventions = await pool.query(
       `SELECT * FROM interventions 
        WHERE status = 'Pending' 
        AND assigned_at < NOW() - INTERVAL '12 hours'`
     );
     
     for (const intervention of oldInterventions.rows) {
       await pool.query(
         `UPDATE interventions 
          SET task_description = $1, status = $2 
          WHERE id = $3`,
         ['Review previous lessons and retake quiz', 'Assigned', intervention.id]
       );
       
       await pool.query(
         `UPDATE students SET status = $1 WHERE student_id = $2`,
         ['Remedial', intervention.student_id]
       );
       
       notifyStudent(intervention.student_id, 'status_update', {
         status: 'Remedial',
         task: 'Review previous lessons and retake quiz'
       });
     }
   });
   ```

4. **Alternative: Database Trigger**:
   - PostgreSQL function that checks on intervention insert
   - Scheduled function runs periodically
   - More database-centric approach

This ensures students are never locked out indefinitely while maintaining the integrity of the intervention system.

## 🧪 Testing

### Manual Testing Flow

1. **Start Focus Timer**: Click "Start Focus Timer"
2. **Submit Low Score**: Enter quiz score < 7 and focus minutes < 60
3. **Verify Lock**: App should show "Locked" state
4. **Check n8n**: Verify webhook received and email sent
5. **Approve in n8n**: Click approval link with task description
6. **Verify Unlock**: App should instantly show remedial task (via WebSocket)
7. **Complete Task**: Click "Mark Complete"
8. **Verify Normal**: App returns to normal state

### Test Tab Switching

1. Start focus timer
2. Switch tabs 3+ times
3. Verify session fails and timer resets

## 📝 Environment Variables

### Backend
- `DATABASE_URL` - PostgreSQL connection string
- `N8N_WEBHOOK_URL` - n8n webhook URL for interventions
- `FRONTEND_URL` - Frontend URL for CORS
- `PORT` - Server port (default: 3000)
- `NODE_ENV` - Environment (development/production)

### Frontend
- `REACT_APP_API_URL` - Backend API URL

## 🎓 Tech Stack

- **Backend**: Node.js, Express, PostgreSQL, Socket.io
- **Frontend**: React, Socket.io-client, Axios
- **Automation**: n8n
- **Deployment**: Railway/Render (backend), Vercel/Netlify (frontend)

## 📄 License

This project is part of the Alcovia Engineering Intern assignment.

## 👤 Author

Built for Alcovia Full Stack Engineering Intern position.

---

**Note**: This is a working prototype. For production use, consider adding:
- Authentication & Authorization
- Rate limiting
- Input validation & sanitization
- Error logging & monitoring
- Database migrations
- Unit & integration tests
- CI/CD pipeline

