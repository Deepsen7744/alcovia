# Local Development Setup

Quick guide to get the Alcovia Intervention Engine running locally.

## Prerequisites

- Node.js 16+ installed
- PostgreSQL database (local or cloud)
- n8n account (for testing automation)

## Step 1: Clone and Install

```bash
# Install all dependencies
npm run install-all

# Or install separately
cd backend && npm install
cd ../frontend && npm install
```

## Step 2: Database Setup

### Option A: Local PostgreSQL

1. Install PostgreSQL locally
2. Create database:
   ```sql
   CREATE DATABASE alcovia;
   ```
3. Connection string: `postgresql://user:password@localhost:5432/alcovia`

### Option B: Supabase (Cloud - Free)

1. Go to https://supabase.com
2. Create new project
3. Copy connection string from Settings → Database
4. Use as `DATABASE_URL`

## Step 3: Backend Configuration

1. **Navigate to backend**:
   ```bash
   cd backend
   ```

2. **Create `.env` file**:
   ```bash
   cp env.example .env
   ```

3. **Edit `.env`**:
   ```
   DATABASE_URL=postgresql://user:password@localhost:5432/alcovia
   N8N_WEBHOOK_URL=https://your-n8n-instance.com/webhook/intervention
   FRONTEND_URL=http://localhost:3001
   PORT=3000
   NODE_ENV=development
   ```

4. **Start backend**:
   ```bash
   npm start
   # or for auto-reload
   npm run dev
   ```

5. **Verify**: Open http://localhost:3000/health
   - Should return: `{"status":"ok","timestamp":"..."}`

## Step 4: Frontend Configuration

1. **Navigate to frontend**:
   ```bash
   cd frontend
   ```

2. **Create `.env` file**:
   ```
   REACT_APP_API_URL=http://localhost:3000
   ```

3. **Start frontend**:
   ```bash
   npm start
   ```

4. **Verify**: Browser opens to http://localhost:3001
   - Should see "Alcovia - Focus Mode" interface

## Step 5: n8n Setup

1. **Create n8n account**: https://n8n.io
   - Or self-host: `npm install n8n -g && n8n start`

2. **Create workflow** (see [n8n-workflow.md](./n8n-workflow.md))

3. **Get webhook URL** and update backend `.env`:
   ```
   N8N_WEBHOOK_URL=https://your-instance.n8n.io/webhook/intervention
   ```

4. **Restart backend** to load new webhook URL

## Step 6: Test the System

1. **Open frontend**: http://localhost:3001
2. **Start focus timer**
3. **Submit low score** (quiz_score: 4, focus_minutes: 30)
4. **Verify locked state** appears
5. **Check n8n** for webhook received
6. **Approve in n8n** with task description
7. **Verify frontend** unlocks instantly (WebSocket)

## Troubleshooting

### Backend won't start
- Check PostgreSQL is running
- Verify `DATABASE_URL` is correct
- Check port 3000 is not in use

### Frontend can't connect to backend
- Verify backend is running on port 3000
- Check `REACT_APP_API_URL` in frontend `.env`
- Check browser console for CORS errors

### Database connection errors
- Verify PostgreSQL is running
- Check database exists
- Verify credentials in `DATABASE_URL`
- Tables auto-create on first run

### WebSocket not working
- Check backend CORS includes `http://localhost:3001`
- Verify Socket.io is installed
- Check browser console for connection errors

## Development Tips

### Backend Auto-Reload
```bash
cd backend
npm run dev  # Uses nodemon
```

### Frontend Hot Reload
- Already enabled with `npm start`
- Changes auto-refresh in browser

### Database Queries
```bash
# Connect to PostgreSQL
psql -d alcovia

# View students
SELECT * FROM students;

# View daily logs
SELECT * FROM daily_logs ORDER BY created_at DESC;

# View interventions
SELECT * FROM interventions;
```

### Testing API Endpoints
```bash
# Health check
curl http://localhost:3000/health

# Daily check-in
curl -X POST http://localhost:3000/daily-checkin \
  -H "Content-Type: application/json" \
  -d '{"student_id":"test","quiz_score":5,"focus_minutes":30}'

# Get status
curl http://localhost:3000/student-status/test
```

## Next Steps

- See [TESTING.md](./TESTING.md) for comprehensive test scenarios
- See [DEPLOYMENT.md](./DEPLOYMENT.md) for production deployment
- See [README.md](./README.md) for full documentation

