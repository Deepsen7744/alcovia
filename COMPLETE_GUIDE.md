# Alcovia Intervention Engine - Complete Overview & Run Guide

## 📋 PROJECT OVERVIEW

### What is This Project?

The **Alcovia Intervention Engine** is a full-stack "Closed-Loop" system that automatically detects when a student is falling behind and triggers a mentorship intervention workflow. It's a real-time monitoring and intervention system that connects:

- **Students** (via web app)
- **Backend Server** (manages state and logic)
- **Automation Workflow** (n8n - notifies mentors)
- **Human Mentors** (approve and assign tasks)

### System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    STUDENT INTERFACE                         │
│  React Web App (Focus Mode)                                  │
│  - Focus Timer                                               │
│  - Daily Quiz Input                                          │
│  - Real-time Status Updates                                  │
│  - Tab Switching Detection                                   │
└────────────────────┬────────────────────────────────────────┘
                     │
                     │ REST API + WebSocket (Socket.io)
                     │
┌────────────────────▼────────────────────────────────────────┐
│                  BACKEND SERVER                              │
│  Node.js + Express + PostgreSQL                             │
│  - Manages Student State                                     │
│  - Processes Daily Check-ins                                 │
│  - Enforces Intervention Logic                               │
│  - Emits Real-time Updates                                   │
└────────────────────┬────────────────────────────────────────┘
                     │
                     │ Webhook (HTTP POST)
                     │
┌────────────────────▼────────────────────────────────────────┐
│                  N8N WORKFLOW                                │
│  Automation Engine (Mentor Dispatcher)                       │
│  - Receives Intervention Triggers                            │
│  - Sends Email/Slack Notification                            │
│  - Waits for Mentor Approval                                 │
│  - Assigns Remedial Task                                     │
└────────────────────┬────────────────────────────────────────┘
                     │
                     │ Email/Slack
                     │
┌────────────────────▼────────────────────────────────────────┐
│                  HUMAN MENTOR                                │
│  Reviews Student Performance                                 │
│  Approves & Assigns Task                                     │
└─────────────────────────────────────────────────────────────┘
```

### Core Components

#### 1. **Backend Server** (`backend/`)
- **Technology**: Node.js, Express, PostgreSQL, Socket.io
- **Purpose**: 
  - Manages student state in database
  - Processes daily check-ins with logic gates
  - Triggers interventions when students fail
  - Provides real-time updates via WebSocket
- **Key Endpoints**:
  - `POST /daily-checkin` - Submit daily performance
  - `POST /assign-intervention` - Assign remedial task (called by n8n)
  - `GET /student-status/:id` - Get current status
  - `POST /complete-intervention` - Mark task complete
  - `GET /health` - Health check

#### 2. **Frontend App** (`frontend/`)
- **Technology**: React, Socket.io-client, Axios
- **Purpose**: Student-facing interface with three states
- **States**:
  - **Normal**: Focus timer + quiz input (active)
  - **Locked**: Disabled, waiting for mentor (intervention triggered)
  - **Remedial**: Shows assigned task, can mark complete

#### 3. **Database** (PostgreSQL)
- **Tables**:
  - `students` - Student status (Normal/Needs Intervention/Remedial)
  - `daily_logs` - Quiz scores and focus minutes history
  - `interventions` - Assigned tasks and completion status

#### 4. **n8n Workflow** (External)
- **Purpose**: Human-in-the-loop automation
- **Flow**: Webhook → Notification → Wait for Approval → Assign Task

### How It Works (Flow Example)

1. **Student submits daily check-in** with low scores (quiz: 4/10, focus: 30 min)
2. **Backend evaluates**: Scores don't meet threshold (need >7 quiz AND >60 min)
3. **Backend triggers intervention**:
   - Updates student status to "Needs Intervention"
   - Creates intervention record
   - Sends webhook to n8n
   - Emits WebSocket update to student
4. **Student app locks** - Shows "Waiting for Mentor..."
5. **n8n receives webhook** - Sends email/Slack to mentor
6. **Mentor reviews** - Clicks approval link in email
7. **n8n assigns task** - Calls backend `/assign-intervention` with task description
8. **Backend updates** - Changes status to "Remedial", emits WebSocket update
9. **Student app unlocks** - Instantly shows remedial task (no refresh needed)
10. **Student completes task** - Clicks "Mark Complete"
11. **Status returns to Normal** - Student can continue

### Key Features

✅ **Real-Time Updates**: WebSocket ensures instant status changes  
✅ **Cheater Detection**: Monitors tab switches during focus timer  
✅ **Automatic Logic**: No manual intervention needed - system enforces rules  
✅ **Human-in-the-Loop**: Mentor approval required before unlocking  
✅ **State Persistence**: All data stored in PostgreSQL  
✅ **Production Ready**: Deployment configs included  

---

## 🚀 STEP-BY-STEP RUN GUIDE

### Prerequisites Checklist

Before starting, ensure you have:
- [ ] Node.js 16+ installed ([Download](https://nodejs.org/))
- [ ] PostgreSQL database (local or cloud)
- [ ] Code editor (VS Code recommended)
- [ ] Terminal/Command Prompt access

### Step 1: Install Dependencies

Open terminal in the project root directory (`Alcovia/`):

```bash
# Install all dependencies (backend + frontend)
npm run install-all
```

**OR install separately:**

```bash
# Backend dependencies
cd backend
npm install

# Frontend dependencies
cd ../frontend
npm install
```

**Expected Output**: Dependencies installed successfully, no errors.

---

### Step 2: Set Up Database

You have two options:

#### Option A: Local PostgreSQL (If you have PostgreSQL installed)

1. **Create database**:
   ```bash
   # Open PostgreSQL command line
   psql -U postgres
   
   # Create database
   CREATE DATABASE alcovia;
   
   # Exit
   \q
   ```

2. **Connection string format**:
   ```
   postgresql://username:password@localhost:5432/alcovia
   ```

#### Option B: Cloud Database (Recommended - Easier)

1. **Go to Supabase** (https://supabase.com) - Free tier available
2. **Create account** and new project
3. **Get connection string**:
   - Go to Settings → Database
   - Copy "Connection string" (URI format)
   - It looks like: `postgresql://postgres:[password]@db.[project].supabase.co:5432/postgres`

**Note**: The database tables will be created automatically when you start the backend.

---

### Step 3: Configure Backend

1. **Navigate to backend folder**:
   ```bash
   cd backend
   ```

2. **Create `.env` file**:
   ```bash
   # On Windows (PowerShell)
   Copy-Item env.example .env
   
   # On Mac/Linux
   cp env.example .env
   ```

3. **Edit `.env` file** (open in text editor):
   ```env
   DATABASE_URL=postgresql://user:password@localhost:5432/alcovia
   # OR use your Supabase connection string
   
   N8N_WEBHOOK_URL=https://your-n8n-instance.com/webhook/intervention
   # Leave this for now if you don't have n8n set up yet
   
   FRONTEND_URL=http://localhost:3001
   PORT=3000
   NODE_ENV=development
   ```

4. **Update `DATABASE_URL`** with your actual database connection string

**Important**: Replace the placeholder values with your actual database credentials!

---

### Step 4: Start Backend Server

1. **Make sure you're in backend directory**:
   ```bash
   cd backend
   ```

2. **Start the server**:
   ```bash
   npm start
   ```

   **OR for development with auto-reload**:
   ```bash
   npm run dev
   ```

3. **Verify it's running**:
   - You should see: `Server running on port 3000`
   - You should see: `Database initialized successfully`
   - Open browser: http://localhost:3000/health
   - Should return: `{"status":"ok","timestamp":"..."}`

**If you see errors**:
- Check database connection string is correct
- Ensure PostgreSQL is running (if local)
- Check port 3000 is not in use

---

### Step 5: Configure Frontend

1. **Open a NEW terminal window** (keep backend running)

2. **Navigate to frontend folder**:
   ```bash
   cd frontend
   ```

3. **Create `.env` file**:
   ```bash
   # On Windows (PowerShell)
   New-Item -Path .env -ItemType File
   
   # On Mac/Linux
   touch .env
   ```

4. **Add content to `.env` file**:
   ```env
   REACT_APP_API_URL=http://localhost:3000
   ```

5. **Save the file**

---

### Step 6: Start Frontend App

1. **Make sure you're in frontend directory**:
   ```bash
   cd frontend
   ```

2. **Start the React app**:
   ```bash
   npm start
   ```

3. **Browser should automatically open** to http://localhost:3001

   **If it doesn't open automatically**, manually navigate to:
   ```
   http://localhost:3001
   ```

4. **You should see**:
   - "Alcovia - Focus Mode" header
   - Focus timer section
   - Daily quiz input
   - Student ID displayed

**Expected**: App loads without errors, shows Normal state interface.

---

### Step 7: Test the Application

#### Test 1: Successful Check-in

1. **In the frontend app**:
   - Click "Start Focus Timer" (wait a moment or manually note time)
   - Enter quiz score: `8` (or any number > 7)
   - Click "Submit Daily Check-in"

2. **Expected Result**:
   - Status shows "On Track"
   - App remains in Normal state
   - Timer resets

#### Test 2: Trigger Intervention (Locked State)

1. **In the frontend app**:
   - Click "Start Focus Timer"
   - Enter quiz score: `4` (or any number ≤ 7)
   - Click "Submit Daily Check-in"

2. **Expected Result**:
   - App immediately shows "Locked" state
   - Message: "Analysis in progress. Waiting for Mentor..."
   - Loading spinner visible
   - All features disabled

3. **Check backend console**:
   - Should see: "Webhook error" (if n8n not set up - this is OK for now)

#### Test 3: Manual Intervention Assignment (Without n8n)

Since n8n might not be set up yet, you can manually test the unlock:

**Option A: Using Postman (Recommended - Easier)**
1. Open Postman
2. Create new POST request
3. URL: `http://localhost:3000/assign-intervention`
4. Headers: Add `Content-Type: application/json`
5. Body (raw JSON):
   ```json
   {
     "student_id": "student_1234567890",
     "task_description": "Read Chapter 4 and complete exercises"
   }
   ```
6. Replace `student_1234567890` with your actual student ID
7. Click "Send"

**Option B: Using curl (Terminal)**
1. **Open a new terminal** and test the API:
   ```bash
   curl -X POST http://localhost:3000/assign-intervention \
     -H "Content-Type: application/json" \
     -d "{\"student_id\":\"student_1234567890\",\"task_description\":\"Read Chapter 4 and complete exercises\"}"
   ```
   
   **Note**: Replace `student_1234567890` with the actual student ID shown in your frontend.

**See `POSTMAN_GUIDE.md` for complete Postman testing instructions.**

2. **Expected Result**:
   - Frontend should instantly update to "Remedial" state
   - Shows task: "Read Chapter 4 and complete exercises"
   - "Mark Complete" button appears

3. **Click "Mark Complete"**:
   - Status returns to Normal
   - Focus timer and quiz available again

---

### Step 8: Set Up n8n (Optional but Recommended)

For the complete closed-loop system:

1. **Create n8n account**: https://n8n.io (free cloud version available)

2. **Create workflow** (see `n8n-workflow.md` for details):
   - Add Webhook trigger
   - Add Email/Slack notification
   - Add "Wait for Webhook" node
   - Add HTTP Request to call `/assign-intervention`

3. **Get webhook URL** from n8n (e.g., `https://your-instance.n8n.io/webhook/intervention`)

4. **Update backend `.env`**:
   ```env
   N8N_WEBHOOK_URL=https://your-instance.n8n.io/webhook/intervention
   ```

5. **Restart backend**:
   ```bash
   # Stop backend (Ctrl+C) and restart
   npm start
   ```

6. **Test complete flow**:
   - Submit low score in frontend
   - Check email/Slack for notification
   - Approve in n8n
   - Verify frontend unlocks instantly

---

## 🐛 TROUBLESHOOTING

### Backend Won't Start

**Error**: `Database connection error`
- **Solution**: Check `DATABASE_URL` in `.env` is correct
- Verify PostgreSQL is running (if local)
- Test connection string manually

**Error**: `Port 3000 already in use`
- **Solution**: Change `PORT` in `.env` to another port (e.g., 3001)
- Update frontend `.env` to match

### Frontend Can't Connect to Backend

**Error**: `Network Error` or `CORS error`
- **Solution**: 
  - Verify backend is running on port 3000
  - Check `REACT_APP_API_URL` in frontend `.env`
  - Ensure `FRONTEND_URL` in backend `.env` matches frontend URL

### WebSocket Not Working

**Error**: No real-time updates
- **Solution**:
  - Check browser console for errors
  - Verify Socket.io is installed in both backend and frontend
  - Check CORS settings in backend

### Database Tables Not Created

**Error**: Table doesn't exist
- **Solution**: 
  - Check backend console for initialization errors
  - Verify database connection is working
  - Manually run the CREATE TABLE statements if needed

---

## 📊 VERIFYING IT'S WORKING

### Quick Health Check

1. **Backend Health**:
   ```bash
   curl http://localhost:3000/health
   ```
   Should return: `{"status":"ok","timestamp":"..."}`

2. **Frontend**: 
   - Open http://localhost:3001
   - Should load without errors

3. **Database**:
   ```bash
   # Connect to your database
   psql -d alcovia
   
   # Check tables exist
   \dt
   
   # Should show: students, daily_logs, interventions
   ```

### Full System Test

Run this complete test flow:

```bash
# 1. Submit successful check-in
curl -X POST http://localhost:3000/daily-checkin \
  -H "Content-Type: application/json" \
  -d '{"student_id":"test_student","quiz_score":8,"focus_minutes":65}'

# 2. Submit failing check-in (triggers intervention)
curl -X POST http://localhost:3000/daily-checkin \
  -H "Content-Type: application/json" \
  -d '{"student_id":"test_student","quiz_score":4,"focus_minutes":30}'

# 3. Check status (should be locked)
curl http://localhost:3000/student-status/test_student

# 4. Assign intervention
curl -X POST http://localhost:3000/assign-intervention \
  -H "Content-Type: application/json" \
  -d '{"student_id":"test_student","task_description":"Review fundamentals"}'

# 5. Check status (should be remedial)
curl http://localhost:3000/student-status/test_student

# 6. Complete intervention
curl -X POST http://localhost:3000/complete-intervention \
  -H "Content-Type: application/json" \
  -d '{"student_id":"test_student"}'

# 7. Final check (should be normal)
curl http://localhost:3000/student-status/test_student
```

---

## 📁 PROJECT STRUCTURE REFERENCE

```
Alcovia/
├── backend/                 # Backend server
│   ├── server.js           # Main server file
│   ├── package.json        # Backend dependencies
│   ├── .env               # Environment variables (create this)
│   └── env.example        # Environment template
│
├── frontend/               # React frontend
│   ├── src/
│   │   ├── App.js         # Main React component
│   │   ├── App.css        # Styles
│   │   └── index.js       # Entry point
│   ├── public/
│   │   └── index.html     # HTML template
│   ├── package.json       # Frontend dependencies
│   └── .env              # Environment variables (create this)
│
├── README.md              # Main documentation
├── DEPLOYMENT.md          # Deployment guide
├── SETUP.md               # Setup instructions
├── TESTING.md             # Test scenarios
├── n8n-workflow.md        # n8n setup
└── COMPLETE_GUIDE.md      # This file
```

---

## 🎯 QUICK START SUMMARY

**TL;DR - Fastest way to run:**

```bash
# 1. Install dependencies
npm run install-all

# 2. Set up database (Supabase recommended)
# Get connection string from Supabase

# 3. Configure backend
cd backend
cp env.example .env
# Edit .env with your DATABASE_URL

# 4. Start backend
npm start
# Keep this terminal open!

# 5. Configure frontend (new terminal)
cd frontend
echo "REACT_APP_API_URL=http://localhost:3000" > .env

# 6. Start frontend
npm start
# Browser opens automatically

# 7. Test!
# Open http://localhost:3001
# Submit low scores to trigger intervention
```

---

## 📚 ADDITIONAL RESOURCES

- **Full Documentation**: See `README.md`
- **Deployment Guide**: See `DEPLOYMENT.md`
- **Testing Scenarios**: See `TESTING.md`
- **n8n Setup**: See `n8n-workflow.md`

---

## ✅ SUCCESS CRITERIA

You know it's working when:

1. ✅ Backend starts without errors
2. ✅ Frontend loads at http://localhost:3001
3. ✅ You can submit daily check-ins
4. ✅ Low scores trigger locked state
5. ✅ Status updates in real-time (WebSocket)
6. ✅ Tab switching is detected
7. ✅ Interventions can be assigned and completed

**Congratulations! Your Intervention Engine is running! 🎉**

