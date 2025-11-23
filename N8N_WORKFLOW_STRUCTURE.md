# Correct n8n Workflow Structure

## ⚠️ Common Mistake

**Error**: "A trigger must be the first node in a workflow"

**Cause**: You're trying to add a **trigger node** (like "Gmail Trigger" or "Slack Trigger") after the Webhook. 

**Solution**: Use **action nodes** (like "Gmail" with "Send Email" operation) instead of trigger nodes.

---

## ✅ Correct Workflow Structure

```
[Webhook Trigger] → [Gmail Action] → [Wait for Webhook] → [HTTP Request]
     (1st node)        (action)          (action)            (action)
```

### Node Types Explained

1. **Webhook** = **TRIGGER** (must be first)
   - This starts the workflow
   - Receives data from your backend

2. **Gmail/Slack** = **ACTION** (not trigger!)
   - Operation: "Send Email" or "Post Message"
   - Sends notification

3. **Wait for Webhook** = **ACTION** (not trigger!)
   - Pauses workflow
   - Waits for approval

4. **HTTP Request** = **ACTION**
   - Calls your backend API

---

## 📋 Step-by-Step: Correct Way to Add Gmail

### Step 1: Add Webhook (Trigger - First Node)

1. Click "+" on empty canvas
2. Search "Webhook"
3. Select **"Webhook"** (this is a trigger)
4. Configure:
   - Method: POST
   - Path: `intervention`
   - Response Mode: "Respond to Webhook"
5. Click "Execute Node" to get webhook URL
6. **Save workflow**

### Step 2: Add Gmail (Action - NOT Trigger!)

1. **Click the "+" button on the RIGHT side of Webhook node**
   - This connects it as the next node in the workflow
   - NOT the "+" button on empty canvas (that would add a new trigger)

2. Search "Gmail"
3. **IMPORTANT**: Select **"Gmail"** (regular node)
   - Do NOT select "Gmail Trigger" (that's a trigger node!)
   - The regular "Gmail" node has both trigger and action operations

4. Connect Gmail account:
   - Click "Add credential" or "Connect your Gmail account"
   - Choose "Gmail OAuth2 API"
   - Sign in and authorize
   - Save credential

5. Configure node:
   - **Credential**: Select your Gmail credential
   - **Operation**: Select **"Send Email"** (this makes it an action!)
   - From Email: your-email@gmail.com
   - To Email: mentor-email@gmail.com
   - Subject: Student Intervention Required
   - Message: (your HTML template)

6. **Save node**

### Step 3: Connect Nodes

The nodes should be connected like this:
- Webhook → Gmail (drag from right edge of Webhook to Gmail)
- Gmail → Wait for Webhook
- Wait for Webhook → HTTP Request

---

## 🔍 How to Tell Trigger vs Action

### Trigger Nodes (Only First Node)
- Have "Trigger" in name: "Gmail Trigger", "Slack Trigger"
- Start workflows
- Must be first node
- Usually have clock icon or play icon

### Action Nodes (All Other Nodes)
- Regular names: "Gmail", "Slack", "HTTP Request"
- Perform actions: Send Email, Post Message, Make Request
- Can be anywhere after trigger
- Have operation dropdown (Send Email, Post Message, etc.)

---

## ✅ Complete Correct Workflow

### Visual Structure:
```
┌─────────────┐
│  Webhook    │ ← TRIGGER (1st node only)
│  (Trigger)  │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│   Gmail     │ ← ACTION (Send Email operation)
│  (Action)   │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│ Wait for    │ ← ACTION (pauses workflow)
│  Webhook    │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│   HTTP      │ ← ACTION (calls backend)
│  Request    │
└─────────────┘
```

### Node Configuration Summary:

1. **Webhook** (Trigger)
   - Type: Trigger
   - Method: POST
   - Path: `intervention`

2. **Gmail** (Action)
   - Type: Action
   - Operation: **Send Email** ← This makes it an action!
   - NOT "Gmail Trigger"

3. **Wait for Webhook** (Action)
   - Type: Action
   - Path: `approve`
   - Pauses execution

4. **HTTP Request** (Action)
   - Type: Action
   - Method: POST
   - URL: Your backend URL

---

## 🐛 Troubleshooting

### Error: "A trigger must be the first node"

**Problem**: You added a trigger node (like "Gmail Trigger") after Webhook

**Solution**:
1. Delete the trigger node you just added
2. Add regular "Gmail" node instead
3. Set Operation to "Send Email" (action, not trigger)

### Error: "No trigger node found"

**Problem**: You deleted the Webhook or it's not configured as trigger

**Solution**:
1. Make sure Webhook is the first node
2. Webhook should have "Trigger" indicator
3. Workflow must have exactly one trigger (the Webhook)

### Can't find "Send Email" operation

**Problem**: You selected "Gmail Trigger" instead of "Gmail"

**Solution**:
1. Delete the node
2. Add regular "Gmail" node (without "Trigger" in name)
3. Look for "Operation" dropdown
4. Select "Send Email"

---

## 📝 Quick Checklist

When adding nodes, verify:

- [ ] Webhook is first node (trigger)
- [ ] All other nodes are actions (not triggers)
- [ ] Gmail operation is "Send Email" (not trigger)
- [ ] Nodes are connected in sequence
- [ ] Workflow is activated (toggle at top)

---

## 🎯 Alternative: Use "Email Send" Node

If Gmail is confusing, use the simpler "Email Send" node:

1. Click "+" after Webhook
2. Search "Email Send"
3. Configure:
   - SMTP settings (Gmail SMTP)
   - To: mentor email
   - Subject: Student Intervention Required
   - Message: (your template)

This is simpler and doesn't require OAuth.

---

## ✅ Verification

Your workflow is correct when:

1. ✅ Webhook is the first (and only) trigger
2. ✅ Gmail shows "Send Email" operation (not trigger)
3. ✅ All nodes are connected in sequence
4. ✅ No errors when saving
5. ✅ Workflow activates successfully

