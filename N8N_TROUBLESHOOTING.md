# n8n Webhook Not Receiving Data - Troubleshooting Guide

## Common Issues and Solutions

### Issue 1: Webhook URL Not Set in Backend

**Check**: Is `N8N_WEBHOOK_URL` set in your backend `.env` file?

**Solution**:
1. Open `backend/.env` file
2. Make sure you have:
   ```env
   N8N_WEBHOOK_URL=https://your-instance.n8n.io/webhook/intervention
   ```
3. Replace with your actual n8n webhook URL
4. **Restart backend** after changing `.env`:
   ```bash
   cd backend
   # Stop backend (Ctrl+C)
   npm start
   ```

---

### Issue 2: Workflow Not Activated

**Check**: Is your n8n workflow activated?

**Solution**:
1. Go to n8n dashboard
2. Open your workflow
3. Check the toggle at top right
4. It should be **green** and say "Active"
5. If it says "Inactive", click it to activate

**Important**: Only active workflows can receive webhooks!

---

### Issue 3: Wrong Webhook URL

**Check**: Does the webhook URL in `.env` match the one in n8n?

**Solution**:
1. In n8n, click on the Webhook node
2. Copy the webhook URL shown
3. Compare with `N8N_WEBHOOK_URL` in backend `.env`
4. They must match exactly!

**Common mistakes**:
- Missing `https://`
- Wrong path (should end with `/intervention`)
- Extra spaces or characters

---

### Issue 4: Backend Not Sending Webhook

**Check**: Look at backend console when you submit a failing check-in

**What to look for**:
- Should see: `Webhook error: ...` (if webhook fails)
- Should see: No error (if webhook succeeds)

**Solution**:
1. Check backend console output
2. Look for webhook-related errors
3. Verify `N8N_WEBHOOK_URL` is loaded:
   ```bash
   # In backend console, you can add this temporarily to check:
   console.log('N8N Webhook URL:', process.env.N8N_WEBHOOK_URL);
   ```

---

### Issue 5: Network/Firewall Issues

**Check**: Can your backend reach n8n?

**Solution**:
1. Test webhook manually with curl:
   ```bash
   curl -X POST https://your-instance.n8n.io/webhook/intervention \
     -H "Content-Type: application/json" \
     -d '{
       "student_id": "test",
       "quiz_score": 4,
       "focus_minutes": 30,
       "status": "Needs Intervention",
       "timestamp": "2024-01-15T10:00:00.000Z"
     }'
   ```
2. Check if you get a response
3. If curl fails, check:
   - Internet connection
   - Firewall settings
   - n8n instance is accessible

---

### Issue 6: Webhook URL is Empty/Undefined

**Check**: Is the environment variable actually loaded?

**Solution**:
1. Add this to `backend/server.js` temporarily (after line 6):
   ```javascript
   console.log('Environment check:');
   console.log('N8N_WEBHOOK_URL:', process.env.N8N_WEBHOOK_URL || 'NOT SET!');
   ```
2. Restart backend
3. Check console output
4. If it says "NOT SET!", the `.env` file isn't being loaded

**Fix**:
- Make sure `.env` file is in `backend/` directory
- Make sure file is named exactly `.env` (not `.env.txt` or `.env.example`)
- Restart backend after creating/editing `.env`

---

## Step-by-Step Debugging

### Step 1: Verify Backend Configuration

1. **Check `.env` file exists**:
   ```bash
   cd backend
   ls -la .env  # Mac/Linux
   dir .env     # Windows
   ```

2. **Check `.env` content**:
   ```bash
   cat .env     # Mac/Linux
   type .env    # Windows
   ```
   
   Should contain:
   ```env
   N8N_WEBHOOK_URL=https://your-instance.n8n.io/webhook/intervention
   ```

3. **Restart backend**:
   ```bash
   npm start
   ```

### Step 2: Verify n8n Workflow

1. **Open n8n dashboard**
2. **Open your workflow**
3. **Check Webhook node**:
   - Click on Webhook node
   - Copy the webhook URL
   - Verify it matches your `.env` file

4. **Check workflow is Active**:
   - Toggle at top right should be green
   - Should say "Active"

### Step 3: Test Webhook Manually

1. **Use Postman or curl** to test:
   ```bash
   curl -X POST https://your-instance.n8n.io/webhook/intervention \
     -H "Content-Type: application/json" \
     -d '{
       "student_id": "test_student",
       "quiz_score": 4,
       "focus_minutes": 30,
       "status": "Needs Intervention",
       "timestamp": "2024-01-15T10:00:00.000Z"
     }'
   ```

2. **Check n8n executions**:
   - Go to "Executions" tab in n8n
   - Should see a new execution
   - Click on it to see received data

3. **If this works**: The problem is in backend configuration
4. **If this doesn't work**: The problem is in n8n setup

### Step 4: Check Backend Logs

1. **Submit a failing check-in** from frontend
2. **Watch backend console** for:
   ```
   [Daily Check-in] Student: student_XXX, Quiz: 4, Focus: 30, Success: false
   Webhook error: ... (if there's an error)
   ```

3. **If you see "Webhook error"**:
   - Check the error message
   - Common errors:
     - `ECONNREFUSED`: Can't reach n8n (check URL)
     - `ENOTFOUND`: Invalid URL
     - `401/403`: Authentication issue
     - `404`: Wrong webhook path

### Step 5: Add Debug Logging

Add this to `backend/server.js` in the webhook section (around line 193):

```javascript
// Trigger n8n webhook
const axios = require('axios');
const webhookUrl = process.env.N8N_WEBHOOK_URL;

console.log('[DEBUG] Webhook URL:', webhookUrl);
console.log('[DEBUG] Will send data:', {
  student_id,
  quiz_score,
  focus_minutes,
  status: 'Needs Intervention',
  timestamp: new Date().toISOString()
});

if (webhookUrl) {
  try {
    const response = await axios.post(webhookUrl, {
      student_id,
      quiz_score,
      focus_minutes,
      status: 'Needs Intervention',
      timestamp: new Date().toISOString()
    });
    console.log('[DEBUG] Webhook response:', response.status, response.data);
  } catch (webhookError) {
    console.error('[DEBUG] Webhook error details:');
    console.error('  URL:', webhookUrl);
    console.error('  Error:', webhookError.message);
    if (webhookError.response) {
      console.error('  Status:', webhookError.response.status);
      console.error('  Data:', webhookError.response.data);
    }
  }
} else {
  console.warn('[DEBUG] N8N_WEBHOOK_URL is not set!');
}
```

This will show you exactly what's happening.

---

## Quick Fix Checklist

Run through this checklist:

- [ ] `N8N_WEBHOOK_URL` is set in `backend/.env`
- [ ] Webhook URL matches exactly what's in n8n
- [ ] Backend was restarted after setting `.env`
- [ ] n8n workflow is **Active** (green toggle)
- [ ] Webhook node path is `intervention`
- [ ] Webhook node method is `POST`
- [ ] Can access n8n URL from browser
- [ ] Backend console shows no webhook errors
- [ ] n8n executions tab shows incoming requests

---

## Common Error Messages

### "N8N_WEBHOOK_URL is not set!"
**Fix**: Add it to `backend/.env` and restart backend

### "ECONNREFUSED"
**Fix**: Check webhook URL is correct, n8n is accessible

### "404 Not Found"
**Fix**: Check webhook path matches (should be `/intervention`)

### "401 Unauthorized"
**Fix**: Check if n8n requires authentication (usually doesn't for public webhooks)

### No error, but no data in n8n
**Fix**: 
- Check workflow is Active
- Check webhook URL is correct
- Check n8n executions tab

---

## Test Script

Create a test file `backend/test-webhook.js`:

```javascript
require('dotenv').config();
const axios = require('axios');

const webhookUrl = process.env.N8N_WEBHOOK_URL;

if (!webhookUrl) {
  console.error('❌ N8N_WEBHOOK_URL is not set in .env file!');
  process.exit(1);
}

console.log('Testing webhook:', webhookUrl);

axios.post(webhookUrl, {
  student_id: 'test_student',
  quiz_score: 4,
  focus_minutes: 30,
  status: 'Needs Intervention',
  timestamp: new Date().toISOString()
})
.then(response => {
  console.log('✅ Webhook sent successfully!');
  console.log('Response:', response.status, response.data);
})
.catch(error => {
  console.error('❌ Webhook failed!');
  console.error('Error:', error.message);
  if (error.response) {
    console.error('Status:', error.response.status);
    console.error('Data:', error.response.data);
  }
});
```

Run it:
```bash
cd backend
node test-webhook.js
```

This will tell you exactly what's wrong!

---

## Still Not Working?

1. **Check n8n execution logs**:
   - Go to n8n → Executions
   - See if any requests are coming through
   - Check for errors

2. **Verify backend is actually calling webhook**:
   - Add console.log before axios.post
   - Submit failing check-in
   - Check if log appears

3. **Test with Postman**:
   - Send POST to n8n webhook URL directly
   - See if n8n receives it
   - If yes, problem is in backend
   - If no, problem is in n8n

4. **Check network**:
   - Can backend reach internet?
   - Any firewall blocking requests?
   - Is n8n instance accessible?

