# Fix n8n HTTP Request Node - Connection Refused Error

## Problem

When n8n tries to call your backend, you get:
```
The service refused the connection - perhaps it is offline
```

**Root Cause**: n8n cloud can't access `localhost` - it needs a publicly accessible URL.

---

## Solutions

### Solution 1: Deploy Backend (Recommended for Production)

Deploy your backend to a public URL so n8n can access it.

#### Option A: Railway (Easiest)

1. **Install Railway CLI**:
   ```bash
   npm i -g @railway/cli
   ```

2. **Login and deploy**:
   ```bash
   cd backend
   railway login
   railway init
   railway up
   ```

3. **Get your backend URL**:
   - Railway will give you a URL like: `https://your-app.railway.app`
   - Copy this URL

4. **Update n8n HTTP Request node**:
   - URL: `https://your-app.railway.app/assign-intervention`
   - Method: `POST`
   - Body: (see below)

#### Option B: Render

1. Go to https://render.com
2. Create new "Web Service"
3. Connect GitHub repo
4. Set root directory: `backend`
5. Build: `npm install`
6. Start: `npm start`
7. Get URL: `https://your-app.onrender.com`

#### Option C: Heroku

1. Install Heroku CLI
2. ```bash
   cd backend
   heroku create your-app-name
   git push heroku main
   ```
3. Get URL: `https://your-app-name.herokuapp.com`

---

### Solution 2: Use ngrok for Local Testing (Quick Fix)

If you want to test locally without deploying:

1. **Install ngrok**:
   - Download: https://ngrok.com/download
   - Or: `npm install -g ngrok`

2. **Start your backend**:
   ```bash
   cd backend
   npm start
   ```

3. **Start ngrok** (in new terminal):
   ```bash
   ngrok http 3000
   ```

4. **Copy the ngrok URL**:
   - You'll see: `Forwarding https://xxxxx.ngrok.io -> http://localhost:3000`
   - Copy the `https://xxxxx.ngrok.io` part

5. **Update n8n HTTP Request node**:
   - URL: `https://xxxxx.ngrok.io/assign-intervention`
   - Method: `POST`
   - Body: (see below)

**Note**: ngrok free tier gives you a random URL each time. For production, use Solution 1.

---

## Fix HTTP Request Node Configuration

### Correct Configuration:

1. **Open your n8n workflow**
2. **Click on HTTP Request node**
3. **Configure**:

   **Method**: `POST`
   
   **URL**: 
   - If deployed: `https://your-backend.railway.app/assign-intervention`
   - If using ngrok: `https://xxxxx.ngrok.io/assign-intervention`
   - **NOT** `http://localhost:3000` (won't work from n8n cloud!)
   
   **Authentication**: None (unless your backend requires it)
   
   **Send Body**: `Yes`
   
   **Body Content Type**: `JSON`
   
   **Specify Body**: `Using JSON`
   
   **JSON Body**:
   ```json
   {
     "student_id": "{{ $('Webhook').item.json.student_id }}",
     "task_description": "{{ $('Wait for Webhook').item.json.task_description }}"
   }
   ```

### Fix JSON Path References

The correct way to reference data depends on your node names:

#### If your Webhook node is named "Webhook":
```json
{
  "student_id": "{{ $('Webhook').item.json.student_id }}",
  "task_description": "{{ $('Wait for Webhook').item.json.task_description }}"
}
```

#### If your Webhook node is named "Receive Student Intervention":
```json
{
  "student_id": "{{ $('Receive Student Intervention').item.json.student_id }}",
  "task_description": "{{ $('Wait for Webhook').item.json.task_description }}"
}
```

#### Alternative (using first()):
```json
{
  "student_id": "{{ $('Receive Student Intervention').first().json.student_id }}",
  "task_description": "{{ $('Wait for Webhook').first().json.task_description }}"
}
```

**Important**: 
- Remove `.body` - the webhook data is directly in `json`, not `json.body`
- Use the exact node name as it appears in your workflow

---

## Step-by-Step Fix

### Step 1: Check Your Node Names

1. Look at your workflow nodes
2. Note the exact names:
   - Webhook node name: `?` (e.g., "Webhook" or "Receive Student Intervention")
   - Wait for Webhook node name: `?` (e.g., "Wait for Webhook")

### Step 2: Update HTTP Request Node

1. **Click HTTP Request node**
2. **Set Method**: `POST`
3. **Set URL**: 
   - Deployed backend: `https://your-backend.railway.app/assign-intervention`
   - Or ngrok: `https://xxxxx.ngrok.io/assign-intervention`
4. **Set Body**:
   - Send Body: `Yes`
   - Body Content Type: `JSON`
   - Specify Body: `Using JSON`
5. **Paste JSON** (adjust node names):
   ```json
   {
     "student_id": "{{ $('YOUR_WEBHOOK_NODE_NAME').item.json.student_id }}",
     "task_description": "{{ $('YOUR_WAIT_NODE_NAME').item.json.task_description }}"
   }
   ```

### Step 3: Test

1. **Save workflow**
2. **Test with Postman first**:
   ```bash
   curl -X POST https://your-backend-url/assign-intervention \
     -H "Content-Type: application/json" \
     -d '{
       "student_id": "test_student",
       "task_description": "Test task"
     }'
   ```
3. **If Postman works, test in n8n**

---

## Common Issues

### Issue 1: "Connection Refused"

**Problem**: Using `localhost` in n8n cloud

**Fix**: 
- Deploy backend OR
- Use ngrok for local testing
- Update URL to public URL

### Issue 2: "404 Not Found"

**Problem**: Wrong endpoint path

**Fix**: 
- Use `/assign-intervention` (not `/api/assign-intervention`)
- Check backend routes match

### Issue 3: "Cannot read property 'student_id'"

**Problem**: Wrong JSON path reference

**Fix**:
- Check node names match exactly
- Remove `.body` if present
- Use `$('NodeName').item.json.field` format

### Issue 4: "401 Unauthorized"

**Problem**: Backend requires authentication

**Fix**:
- Add authentication in HTTP Request node
- Or remove auth requirement from backend

---

## Testing the Fix

### Test 1: Verify Backend is Accessible

```bash
# Test from your computer
curl https://your-backend-url/health

# Should return: {"status":"ok","timestamp":"..."}
```

### Test 2: Test Assign Intervention Endpoint

```bash
curl -X POST https://your-backend-url/assign-intervention \
  -H "Content-Type: application/json" \
  -d '{
    "student_id": "test_student",
    "task_description": "Test task"
  }'
```

### Test 3: Test in n8n

1. Trigger workflow with test data
2. Check HTTP Request node execution
3. Should show success response

---

## Quick Reference

### Correct HTTP Request Configuration:

```
Method: POST
URL: https://your-backend-url/assign-intervention
Body (JSON):
{
  "student_id": "{{ $('Webhook').item.json.student_id }}",
  "task_description": "{{ $('Wait for Webhook').item.json.task_description }}"
}
```

### Backend Endpoint (for reference):

```javascript
// backend/server.js
app.post('/assign-intervention', async (req, res) => {
  const { student_id, task_description } = req.body;
  // ...
});
```

**Note**: No `/api` prefix needed!

---

## Recommended Setup

For production:
1. ✅ Deploy backend to Railway/Render/Heroku
2. ✅ Get public URL
3. ✅ Update n8n HTTP Request with public URL
4. ✅ Test end-to-end

For development/testing:
1. ✅ Use ngrok to expose local backend
2. ✅ Update n8n with ngrok URL
3. ✅ Test workflow
4. ⚠️ Remember: ngrok URL changes on restart (free tier)

---

## Still Having Issues?

1. **Check backend logs** when n8n calls it
2. **Check n8n execution logs** for error details
3. **Test endpoint directly** with Postman/curl
4. **Verify JSON path** matches your node names
5. **Check CORS** settings in backend (should allow n8n domain)

