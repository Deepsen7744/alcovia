# Testing Guide

This guide helps you test the Alcovia Intervention Engine end-to-end.

## Prerequisites

- Backend running (localhost:3000 or deployed)
- Frontend running (localhost:3001 or deployed)
- n8n workflow configured
- Database connected

## Test Scenarios

### Scenario 1: Successful Daily Check-in

**Goal**: Verify normal flow when student performs well

**Steps**:
1. Open frontend app
2. Click "Start Focus Timer"
3. Wait 1-2 minutes (or manually set focus_minutes in code for testing)
4. Enter quiz score: `8` (or any score > 7)
5. Submit daily check-in
6. **Expected**: Status shows "On Track", app remains in Normal state

**API Test**:
```bash
curl -X POST http://localhost:3000/daily-checkin \
  -H "Content-Type: application/json" \
  -d '{
    "student_id": "test_student_1",
    "quiz_score": 8,
    "focus_minutes": 65
  }'
```

**Expected Response**:
```json
{
  "status": "On Track"
}
```

---

### Scenario 2: Intervention Trigger (Locked State)

**Goal**: Verify system locks student when performance is poor

**Steps**:
1. Open frontend app
2. Start focus timer
3. Enter quiz score: `4` (score ≤ 7)
4. Submit daily check-in
5. **Expected**: 
   - App immediately shows "Locked" state
   - Message: "Analysis in progress. Waiting for Mentor..."
   - Loading spinner visible
   - All features disabled

**API Test**:
```bash
curl -X POST http://localhost:3000/daily-checkin \
  -H "Content-Type: application/json" \
  -d '{
    "student_id": "test_student_2",
    "quiz_score": 4,
    "focus_minutes": 30
  }'
```

**Expected Response**:
```json
{
  "status": "Pending Mentor Review"
}
```

**Verify Database**:
```sql
SELECT * FROM students WHERE student_id = 'test_student_2';
-- Should show status = 'Needs Intervention'

SELECT * FROM interventions WHERE student_id = 'test_student_2';
-- Should show status = 'Pending'
```

---

### Scenario 3: n8n Workflow Notification

**Goal**: Verify mentor receives notification

**Steps**:
1. Trigger intervention (Scenario 2)
2. Check n8n workflow execution
3. **Expected**:
   - Webhook received in n8n
   - Email/Slack notification sent
   - Workflow paused at "Wait for Approval" node

**n8n Verification**:
- Go to n8n workflow executions
- Verify webhook data received:
  ```json
  {
    "student_id": "test_student_2",
    "quiz_score": 4,
    "focus_minutes": 30,
    "status": "Needs Intervention",
    "timestamp": "2024-..."
  }
  ```

---

### Scenario 4: Mentor Approval (Remedial State)

**Goal**: Verify mentor can assign task and unlock student

**Steps**:
1. In n8n, click approval link or send POST to approval webhook
2. Include task description: `"Read Chapter 4 and complete exercises"`
3. **Expected**:
   - Frontend instantly updates (via WebSocket) to Remedial state
   - Task description displayed
   - "Mark Complete" button visible
   - No page refresh needed

**API Test (Simulating n8n)**:
```bash
curl -X POST http://localhost:3000/assign-intervention \
  -H "Content-Type: application/json" \
  -d '{
    "student_id": "test_student_2",
    "task_description": "Read Chapter 4 and complete exercises"
  }'
```

**Expected Response**:
```json
{
  "success": true,
  "message": "Intervention assigned",
  "student_id": "test_student_2",
  "task_description": "Read Chapter 4 and complete exercises"
}
```

**Verify Frontend**:
- Should instantly show Remedial state (WebSocket update)
- Task card displays: "Read Chapter 4 and complete exercises"

---

### Scenario 5: Complete Intervention (Return to Normal)

**Goal**: Verify student can complete task and return to normal

**Steps**:
1. In Remedial state, click "Mark Complete"
2. **Expected**:
   - Status returns to Normal
   - Focus timer and quiz inputs available again
   - Intervention marked as completed in database

**API Test**:
```bash
curl -X POST http://localhost:3000/complete-intervention \
  -H "Content-Type: application/json" \
  -d '{
    "student_id": "test_student_2"
  }'
```

**Expected Response**:
```json
{
  "success": true,
  "message": "Intervention completed",
  "status": "Normal"
}
```

**Verify Database**:
```sql
SELECT * FROM students WHERE student_id = 'test_student_2';
-- Should show status = 'Normal'

SELECT * FROM interventions WHERE student_id = 'test_student_2';
-- Should show status = 'Completed' and completed_at timestamp
```

---

### Scenario 6: Tab Switching Detection (Cheater Detection)

**Goal**: Verify system detects tab switches during focus timer

**Steps**:
1. Start focus timer
2. Switch to another tab (or minimize browser)
3. Switch back
4. Repeat 3 times
5. **Expected**:
   - Warning appears after first switch
   - After 3 switches: Session fails, timer resets
   - Alert message displayed

**Manual Test**:
- Open browser console
- Monitor `tabSwitches` state
- Verify `handleTabSwitchPenalty` triggers after 3 switches

---

### Scenario 7: WebSocket Real-Time Updates

**Goal**: Verify instant updates without page refresh

**Steps**:
1. Open frontend in two browser windows (same student_id)
2. In Window 1: Submit low score to trigger lock
3. In Window 2: Should instantly show locked state
4. Approve intervention via n8n/API
5. Both windows should instantly show remedial state

**WebSocket Test**:
```javascript
// In browser console
const socket = io('http://localhost:3000');
socket.on('connect', () => {
  socket.emit('subscribe', 'test_student_2');
  socket.on('status_update', (data) => {
    console.log('Status update:', data);
  });
});
```

---

### Scenario 8: Get Student Status

**Goal**: Verify status endpoint works correctly

**API Test**:
```bash
curl http://localhost:3000/student-status/test_student_2
```

**Expected Response (Normal)**:
```json
{
  "student_id": "test_student_2",
  "status": "Normal",
  "intervention": null
}
```

**Expected Response (Remedial)**:
```json
{
  "student_id": "test_student_2",
  "status": "Remedial",
  "intervention": {
    "task_description": "Read Chapter 4",
    "status": "Assigned"
  }
}
```

---

## End-to-End Test Flow

Run this complete flow to verify everything works:

```bash
# 1. Create student and submit successful check-in
curl -X POST http://localhost:3000/daily-checkin \
  -H "Content-Type: application/json" \
  -d '{"student_id": "e2e_test", "quiz_score": 9, "focus_minutes": 70}'

# 2. Submit failing check-in (triggers intervention)
curl -X POST http://localhost:3000/daily-checkin \
  -H "Content-Type: application/json" \
  -d '{"student_id": "e2e_test", "quiz_score": 5, "focus_minutes": 25}'

# 3. Check status (should be locked)
curl http://localhost:3000/student-status/e2e_test

# 4. Assign intervention (simulating mentor approval)
curl -X POST http://localhost:3000/assign-intervention \
  -H "Content-Type: application/json" \
  -d '{"student_id": "e2e_test", "task_description": "Review fundamentals"}'

# 5. Check status (should be remedial)
curl http://localhost:3000/student-status/e2e_test

# 6. Complete intervention
curl -X POST http://localhost:3000/complete-intervention \
  -H "Content-Type: application/json" \
  -d '{"student_id": "e2e_test"}'

# 7. Final status check (should be normal)
curl http://localhost:3000/student-status/e2e_test
```

## Common Issues

### Issue: WebSocket not connecting
- **Check**: Backend CORS settings include frontend URL
- **Check**: Socket.io server is running
- **Check**: Browser console for connection errors

### Issue: Status not updating in real-time
- **Check**: WebSocket connection established
- **Check**: Student subscribed to correct channel
- **Check**: Backend emitting events correctly

### Issue: n8n webhook not receiving data
- **Check**: `N8N_WEBHOOK_URL` is correct in backend .env
- **Check**: n8n workflow is active
- **Check**: Webhook node is configured for POST

### Issue: Database errors
- **Check**: `DATABASE_URL` is correct
- **Check**: Tables are created (run backend once to auto-create)
- **Check**: Database connection is accessible

## Performance Testing

### Load Test (Optional)
```bash
# Install Apache Bench
# Test 100 requests
ab -n 100 -c 10 -p test.json -T application/json \
  http://localhost:3000/daily-checkin
```

## Security Testing (Future)

- Input validation
- SQL injection prevention
- XSS prevention
- Rate limiting
- Authentication/Authorization

