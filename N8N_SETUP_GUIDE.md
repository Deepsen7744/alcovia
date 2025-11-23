# n8n Workflow Setup - Complete Step-by-Step Guide

This guide walks you through setting up the n8n workflow for the Alcovia Intervention Engine from scratch.

## 📋 Table of Contents
1. [Create n8n Account](#1-create-n8n-account)
2. [Create New Workflow](#2-create-new-workflow)
3. [Add Webhook Trigger](#3-add-webhook-trigger)
4. [Add Notification Node](#4-add-notification-node)
5. [Add Wait for Approval Node](#5-add-wait-for-approval-node)
6. [Add HTTP Request Node](#6-add-http-request-node)
7. [Connect Nodes](#7-connect-nodes)
8. [Activate Workflow](#8-activate-workflow)
9. [Get Webhook URL](#9-get-webhook-url)
10. [Configure Backend](#10-configure-backend)
11. [Test the Workflow](#11-test-the-workflow)

---

## 1. Create n8n Account

### Option A: n8n Cloud (Recommended - Easiest)

1. **Go to n8n Cloud**: https://n8n.io
2. **Click "Start Free"** or "Sign Up"
3. **Create account**:
   - Enter your email
   - Create a password
   - Verify your email
4. **Choose plan**: Free tier is sufficient for testing
5. **Complete setup**: You'll be redirected to your n8n workspace

### Option B: Self-Hosted n8n

If you prefer to host n8n yourself:

```bash
# Install n8n globally
npm install n8n -g

# Start n8n
n8n start

# Access at http://localhost:5678
```

**Note**: For this guide, we'll use n8n Cloud as it's easier and doesn't require port forwarding.

---

## 2. Create New Workflow

1. **In n8n dashboard**, click **"+ Add workflow"** button (top right)
2. **Name your workflow**: 
   - Click on "My Workflow" at the top
   - Rename to: `Alcovia Mentor Dispatcher`
3. **You should see**: An empty canvas with a "+" button

---

## 3. Add Webhook Trigger

This node receives the webhook from your backend when a student fails.

### Steps:

1. **Click the "+" button** on the canvas
2. **Search for "Webhook"** in the node search
3. **Select "Webhook"** node
4. **Configure the Webhook node**:
   - **HTTP Method**: Select `POST`
   - **Path**: Enter `intervention` (this creates: `https://your-instance.n8n.io/webhook/intervention`)
   - **Response Mode**: Select `"Respond to Webhook"` (important!)
   - **Response Code**: `200`
   - **Response Data**: `"All incoming items"`

5. **Click "Execute Node"** button (top right of node)
   - This generates your webhook URL
   - **Copy the webhook URL** - you'll need this later!
   - It looks like: `https://your-instance.n8n.io/webhook/intervention`

6. **Click "Save"** to save the node configuration

**Expected Result**: You should see a green checkmark on the node and a webhook URL displayed.

---

## 4. Add Notification Node

This sends an email or Slack message to the mentor.

### Option A: Email Notification (Gmail)

**IMPORTANT**: Make sure you're adding Gmail as an **ACTION** node, not a trigger!

1. **Click the "+" button** next to the Webhook node (on the right side)
2. **Search for "Gmail"** in the node search
3. **Select "Gmail"** node (the regular Gmail node, NOT "Gmail Trigger")
4. **Connect to Gmail**:
   - Click "Connect your Gmail account" or "Add credential"
   - Choose "Gmail OAuth2 API" or "Gmail Service Account"
   - Sign in with your Google account
   - Grant permissions to n8n
   - Name the credential (e.g., "My Gmail")
   - Click "Save"
5. **Configure the node**:
   - **Credential**: Select the Gmail credential you just created
   - **Operation**: Select `Send Email` (NOT "Trigger" - this is an action!)
   - **From Email**: Your email address (e.g., `your-email@gmail.com`)
   - **To Email**: Your mentor email (can be the same for testing)
   - **Subject**: `Student Intervention Required - Alcovia`
   - **Email Type**: `HTML`
   - **Message**:
   ```html
   <h2>Student Intervention Required</h2>
   <p>A student needs intervention:</p>
   <ul>
     <li><strong>Student ID:</strong> {{ $json.student_id }}</li>
     <li><strong>Quiz Score:</strong> {{ $json.quiz_score }}/10</li>
     <li><strong>Focus Minutes:</strong> {{ $json.focus_minutes }}</li>
     <li><strong>Status:</strong> {{ $json.status }}</li>
     <li><strong>Timestamp:</strong> {{ $json.timestamp }}</li>
   </ul>
   <p><strong>Click the link below to assign a remedial task:</strong></p>
   <p><a href="{{ $json.approval_url }}">Approve & Assign Task</a></p>
   ```

6. **Click "Save"** to save the node

**Note**: If you see "Gmail Trigger" in the search results, ignore it. You need the regular "Gmail" node which has both trigger and action operations.

### Option B: Slack Notification

**IMPORTANT**: Make sure you're adding Slack as an **ACTION** node, not a trigger!

1. **Click the "+" button** next to the Webhook node (on the right side)
2. **Search for "Slack"** in the node search
3. **Select "Slack"** node (the regular Slack node, NOT "Slack Trigger")
4. **Connect to Slack**:
   - Click "Connect your Slack account" or "Add credential"
   - Choose "Slack OAuth2 API"
   - Authorize n8n to access Slack
   - Grant permissions
   - Name the credential (e.g., "My Slack")
   - Click "Save"
5. **Configure the node**:
   - **Credential**: Select the Slack credential you just created
   - **Resource**: `Message`
   - **Operation**: `Post Message` (NOT "Trigger" - this is an action!)
   - **Channel**: Select your channel or DM (e.g., `#mentors` or `@your-username`)
   - **Text**:
   ```
   🚨 Student Intervention Required

   Student ID: {{ $json.student_id }}
   Quiz Score: {{ $json.quiz_score }}/10
   Focus Minutes: {{ $json.focus_minutes }}
   Status: {{ $json.status }}

   Click here to approve: {{ $json.approval_url }}
   ```

6. **Click "Save"** to save the node

**Note**: If you see "Slack Trigger" in the search results, ignore it. You need the regular "Slack" node.

**Note**: For testing, you can use either email or Slack. Email is usually easier to set up.

---

## 5. Add Wait for Approval Node

This is the **critical** node that pauses execution and waits for mentor approval.

1. **Click the "+" button** next to the Notification node
2. **Search for "Wait"**
3. **Select "Wait for Webhook"** node
4. **Configure the node**:
   - **Path**: Enter `approve` (creates: `https://your-instance.n8n.io/webhook/approve`)
   - **Response Mode**: `"Respond to Webhook"`
   - **Response Code**: `200`
   - **Response Data**: `"All incoming items"`

5. **Click "Execute Node"** to generate the approval webhook URL
   - **Copy this URL** - you'll need it for the email/Slack message
   - It looks like: `https://your-instance.n8n.io/webhook/approve`

6. **Click "Save"**

**Important**: This node will pause the workflow execution until someone visits the approval URL with the required data.

---

## 6. Add HTTP Request Node

This node calls your backend to assign the intervention.

1. **Click the "+" button** next to the Wait for Approval node
2. **Search for "HTTP Request"**
3. **Select "HTTP Request"** node
4. **Configure the node**:
   - **Method**: `POST`
   - **URL**: `http://localhost:3000/assign-intervention`
     - **Note**: If your backend is deployed, use the deployed URL instead
     - Example: `https://your-backend.railway.app/assign-intervention`
   - **Authentication**: None (unless your backend requires it)
   - **Send Body**: `Yes`
   - **Body Content Type**: `JSON`
   - **Specify Body**: `Using JSON`
   - **JSON Body**:
   ```json
   {
     "student_id": "{{ $('Webhook').item.json.student_id }}",
     "task_description": "{{ $('Wait for Webhook').item.json.task_description }}"
   }
   ```

5. **Click "Save"**

**Explanation**:
- `$('Webhook')` gets data from the first Webhook node (student info)
- `$('Wait for Webhook')` gets data from the approval webhook (task description)

---

## 7. Connect Nodes

Your workflow should look like this:

```
[Webhook] → [Email/Slack] → [Wait for Approval] → [HTTP Request]
```

**To connect nodes**:
1. **Hover over the right edge** of the Webhook node
2. **Click and drag** to the Email/Slack node
3. **Repeat** for each connection:
   - Webhook → Email/Slack
   - Email/Slack → Wait for Approval
   - Wait for Approval → HTTP Request

**Visual Check**: You should see connecting lines between all nodes.

---

## 8. Activate Workflow

**Important**: Workflows must be activated to receive webhooks!

1. **Click the "Inactive" toggle** at the top right of the workflow
2. **It should turn green** and say "Active"
3. **Workflow is now live** and ready to receive webhooks

**Note**: 
- Only active workflows can receive webhooks
- You can deactivate/reactivate anytime
- Changes require saving before they take effect

---

## 9. Get Webhook URL

You need the **first webhook URL** (from step 3) for your backend.

1. **Click on the Webhook node**
2. **Look for the webhook URL** displayed in the node
3. **Copy the full URL**:
   - Format: `https://your-instance.n8n.io/webhook/intervention`
   - Or: `https://your-instance.n8n.io/webhook/xxxxx/intervention`

**Alternative Method**:
- Go to workflow settings (gear icon)
- Look for "Webhook URLs" section
- Copy the webhook URL listed there

---

## 10. Configure Backend

Now connect your backend to n8n:

1. **Open your backend `.env` file**:
   ```bash
   cd backend
   # Edit .env file
   ```

2. **Add/Update the n8n webhook URL**:
   ```env
   N8N_WEBHOOK_URL=https://your-instance.n8n.io/webhook/intervention
   ```
   (Replace with your actual webhook URL from step 9)

3. **Save the `.env` file**

4. **Restart your backend**:
   ```bash
   # Stop backend (Ctrl+C)
   npm start
   ```

5. **Verify**: Check backend console for any errors

---

## 11. Test the Workflow

### Test 1: Trigger Intervention from Frontend

1. **Open your frontend app**: http://localhost:3001
2. **Submit a failing check-in**:
   - Quiz score: `4` (or any ≤ 7)
   - Focus minutes: `30` (or any ≤ 1)
3. **Check n8n workflow**:
   - Go to n8n dashboard
   - Open your workflow
   - Click "Executions" tab (left sidebar)
   - You should see a new execution
   - Click on it to see the data received

### Test 2: Check Email/Slack

1. **Check your email** or Slack channel
2. **You should see** the notification with student details
3. **Note the approval link** in the message

### Test 3: Approve Intervention

**Option A: Via Email Link**
1. **Click the approval link** in your email
2. **You'll be redirected** to a page
3. **Add task description** in the URL or form:
   - URL format: `https://your-instance.n8n.io/webhook/approve?task_description=Read%20Chapter%204`
   - Or use the form if provided

**Option B: Via Direct Webhook Call**

Use Postman or curl:

```bash
curl -X POST https://your-instance.n8n.io/webhook/approve \
  -H "Content-Type: application/json" \
  -d '{
    "student_id": "student_1234567890",
    "task_description": "Read Chapter 4 and complete exercises"
  }'
```

**Note**: Replace `student_1234567890` with the actual student ID from the notification.

### Test 4: Verify Unlock

1. **Check frontend app**:
   - Should instantly show "Remedial" state
   - Should display the assigned task
   - No page refresh needed (WebSocket update)

2. **Check n8n execution**:
   - Go back to n8n workflow executions
   - The execution should show all nodes completed
   - Green checkmarks on all nodes

---

## 🔧 Advanced Configuration

### Adding Approval Form (Optional)

Instead of just a link, you can create a form for task assignment:

1. **Add "HTML" node** after Wait for Webhook
2. **Create a simple HTML form**:
   ```html
   <form method="POST" action="{{ $json.webhook_url }}">
     <h2>Assign Remedial Task</h2>
     <p>Student ID: {{ $json.student_id }}</p>
     <label>Task Description:</label>
     <input type="text" name="task_description" required>
     <button type="submit">Assign Task</button>
   </form>
   ```

### Adding Timeout (Optional)

To handle cases where mentor doesn't respond:

1. **Add "Wait" node** before Wait for Webhook
2. **Set timeout**: 12 hours (43200000 milliseconds)
3. **Add error handling** if timeout occurs

### Multiple Mentors

1. **Add "Split In Batches" node** after Webhook
2. **Send to multiple email addresses** or Slack channels
3. **Use "Merge" node** to combine responses

---

## 🐛 Troubleshooting

### Webhook Not Receiving Data

**Problem**: Backend sends webhook but n8n doesn't receive it

**Solutions**:
1. **Check workflow is Active** (toggle at top right)
2. **Verify webhook URL** in backend `.env` matches n8n
3. **Check backend console** for webhook errors
4. **Test webhook manually**:
   ```bash
   curl -X POST https://your-instance.n8n.io/webhook/intervention \
     -H "Content-Type: application/json" \
     -d '{"student_id":"test","quiz_score":4,"focus_minutes":30}'
   ```

### Email Not Sending

**Problem**: Email node fails

**Solutions**:
1. **Check Gmail connection** is authorized
2. **Verify email addresses** are correct
3. **Check n8n execution logs** for error details
4. **Try Slack instead** for testing

### Approval Not Working

**Problem**: Clicking approval link doesn't continue workflow

**Solutions**:
1. **Check approval webhook URL** is correct
2. **Verify data format** matches what Wait for Webhook expects
3. **Check workflow execution** - is it paused at Wait node?
4. **Ensure task_description** is included in approval request

### Backend Not Receiving Assignment

**Problem**: n8n completes but student doesn't unlock

**Solutions**:
1. **Check HTTP Request node URL** is correct
2. **Verify backend is running** and accessible
3. **Check backend console** for errors
4. **Test backend endpoint directly** with Postman
5. **Verify student_id** matches between webhook and assignment

---

## 📊 Workflow Execution Monitoring

### View Executions

1. **Click "Executions"** in left sidebar
2. **See all workflow runs** with status
3. **Click on execution** to see details:
   - Data at each node
   - Execution time
   - Errors (if any)

### Debug Mode

1. **Click on any node** in execution
2. **See input/output data** for that node
3. **Identify where workflow fails**

---

## ✅ Success Checklist

Your workflow is correctly set up when:

- [ ] Webhook node receives data from backend
- [ ] Email/Slack notification is sent
- [ ] Wait for Approval node pauses execution
- [ ] Approval link works and continues workflow
- [ ] HTTP Request node calls backend successfully
- [ ] Student unlocks in frontend app
- [ ] All nodes show green checkmarks in execution

---

## 🎯 Quick Reference

### Webhook URLs Needed

1. **Trigger Webhook** (for backend): `https://your-instance.n8n.io/webhook/intervention`
2. **Approval Webhook** (for mentor): `https://your-instance.n8n.io/webhook/approve`

### Data Flow

```
Backend → Webhook (student data) 
       → Email/Slack (notification)
       → Wait for Approval (pauses)
       → Mentor clicks link
       → Wait for Approval (receives task_description)
       → HTTP Request (calls backend /assign-intervention)
       → Backend updates student
       → Frontend unlocks (WebSocket)
```

---

## 📝 Next Steps

After setup:
1. Test the complete flow end-to-end
2. Customize email/Slack message templates
3. Add error handling nodes
4. Set up monitoring/alerting
5. Consider adding timeout mechanism (see README for fail-safe)

---

**Need Help?**
- Check n8n documentation: https://docs.n8n.io
- Review workflow execution logs
- Test each node individually
- Verify backend is sending correct data format

