# n8n Workflow Setup Guide

This document describes how to set up the n8n workflow for the Mentor Dispatcher system.

## Workflow Overview

The workflow acts as a "Human-in-the-Loop" automation that:
1. Receives webhook from backend when a student fails
2. Sends notification to mentor (Email or Slack)
3. Waits for mentor approval via link click
4. Calls backend `/assign-intervention` endpoint to unlock student

## Step-by-Step Setup

### Option 1: Using n8n Cloud (Recommended for Quick Setup)

1. **Create Account**: Sign up at https://n8n.io
2. **Create New Workflow**: Click "New Workflow"
3. **Add Webhook Trigger**:
   - Drag "Webhook" node onto canvas
   - Set method to "POST"
   - Copy the webhook URL (e.g., `https://your-instance.n8n.io/webhook/intervention`)
   - Set this URL as `N8N_WEBHOOK_URL` in your backend `.env` file

4. **Add Notification Node** (Choose Email or Slack):
   
   **For Email:**
   - Add "Gmail" or "Email Send" node
   - Configure with your email credentials
   - Set recipient to your mentor email
   - Subject: "Student Intervention Required - Alcovia"
   - Body template:
   ```
   A student needs intervention:
   
   Student ID: {{ $json.student_id }}
   Quiz Score: {{ $json.quiz_score }}/10
   Focus Minutes: {{ $json.focus_minutes }}
   Status: {{ $json.status }}
   Timestamp: {{ $json.timestamp }}
   
   Click the link below to assign a remedial task:
   {{ $json.approval_url }}
   ```

   **For Slack:**
   - Add "Slack" node
   - Connect your Slack workspace
   - Send to your mentor channel or DM
   - Message template similar to email above

5. **Add Wait for Webhook Node** (Critical for Human-in-the-Loop):
   - Add "Wait for Webhook" node
   - This creates a unique URL that waits for mentor approval
   - Configure it to wait for a POST request
   - The URL will be something like: `https://your-instance.n8n.io/webhook/approve/{executionId}`

6. **Add HTTP Request Node** (To call backend):
   - Add "HTTP Request" node
   - Method: POST
   - URL: `{{ $env.BACKEND_URL }}/assign-intervention`
   - Body (JSON):
   ```json
   {
     "student_id": "{{ $('Webhook').item.json.student_id }}",
     "task_description": "{{ $('Wait for Webhook').item.json.task_description }}"
   }
   ```

7. **Add Response Node**:
   - Add "Respond to Webhook" node
   - Return success message

### Option 2: Using Self-Hosted n8n

1. **Install n8n**:
   ```bash
   npm install n8n -g
   n8n start
   ```

2. **Access n8n**: Open http://localhost:5678
3. **Follow same workflow steps as Option 1**

## Workflow JSON Export

For quick setup, you can import this workflow JSON into n8n:

```json
{
  "name": "Mentor Dispatcher",
  "nodes": [
    {
      "parameters": {
        "httpMethod": "POST",
        "path": "intervention",
        "responseMode": "responseNode"
      },
      "name": "Webhook",
      "type": "n8n-nodes-base.webhook",
      "position": [250, 300]
    },
    {
      "parameters": {
        "to": "mentor@example.com",
        "subject": "Student Intervention Required - Alcovia",
        "text": "A student needs intervention:\n\nStudent ID: {{ $json.student_id }}\nQuiz Score: {{ $json.quiz_score }}/10\nFocus Minutes: {{ $json.focus_minutes }}\n\nClick here to assign task: {{ $json.approval_url }}"
      },
      "name": "Send Email",
      "type": "n8n-nodes-base.emailSend",
      "position": [450, 300]
    },
    {
      "parameters": {
        "httpMethod": "POST",
        "path": "approve"
      },
      "name": "Wait for Approval",
      "type": "n8n-nodes-base.webhook",
      "position": [650, 300]
    },
    {
      "parameters": {
        "method": "POST",
        "url": "{{ $env.BACKEND_URL }}/assign-intervention",
        "jsonParameters": true,
        "bodyParametersJson": "{\n  \"student_id\": \"{{ $('Webhook').item.json.student_id }}\",\n  \"task_description\": \"{{ $('Wait for Approval').item.json.task_description }}\"\n}"
      },
      "name": "Assign Intervention",
      "type": "n8n-nodes-base.httpRequest",
      "position": [850, 300]
    }
  ],
  "connections": {
    "Webhook": {
      "main": [[{"node": "Send Email", "type": "main", "index": 0}]]
    },
    "Send Email": {
      "main": [[{"node": "Wait for Approval", "type": "main", "index": 0}]]
    },
    "Wait for Approval": {
      "main": [[{"node": "Assign Intervention", "type": "main", "index": 0}]]
    }
  }
}
```

## Testing the Workflow

1. **Test Webhook**: Use Postman or curl to send a test request:
   ```bash
   curl -X POST https://your-n8n-instance.com/webhook/intervention \
     -H "Content-Type: application/json" \
     -d '{
       "student_id": "test_student",
       "quiz_score": 5,
       "focus_minutes": 30,
       "status": "Needs Intervention"
     }'
   ```

2. **Check Email/Slack**: Verify notification is received

3. **Approve Intervention**: Click the approval link or send POST to approval webhook with:
   ```json
   {
     "task_description": "Read Chapter 4 and complete exercises"
   }
   ```

4. **Verify Backend**: Check that student status updates to "Remedial"

## Environment Variables

Set these in n8n:
- `BACKEND_URL`: Your deployed backend URL (e.g., `https://your-backend.railway.app`)

## Notes

- The "Wait for Webhook" node is crucial - it pauses execution until mentor responds
- Make sure your n8n instance is publicly accessible (for webhooks)
- Consider adding error handling nodes for failed webhook calls
- You may want to add a timeout mechanism (see README for fail-safe discussion)

