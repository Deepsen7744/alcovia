# Testing with Postman

This guide shows you how to test all Alcovia API endpoints using Postman.

## Setup

1. **Download Postman**: https://www.postman.com/downloads/
2. **Open Postman** and create a new request

## Testing Endpoints

### 1. Health Check

**Method**: `GET`  
**URL**: `http://localhost:3000/health`

**Steps**:
1. Select "GET" from dropdown
2. Enter URL: `http://localhost:3000/health`
3. Click "Send"

**Expected Response**:
```json
{
  "status": "ok",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

---

### 2. Daily Check-in (Success - On Track)

**Method**: `POST`  
**URL**: `http://localhost:3000/daily-checkin`

**Headers**:
- Key: `Content-Type`
- Value: `application/json`

**Body** (select "raw" and "JSON"):
```json
{
  "student_id": "student_1234567890",
  "quiz_score": 8,
  "focus_minutes": 65
}
```

**Steps**:
1. Select "POST" from dropdown
2. Enter URL: `http://localhost:3000/daily-checkin`
3. Go to "Headers" tab
4. Add header: `Content-Type: application/json`
5. Go to "Body" tab
6. Select "raw" and "JSON" from dropdown
7. Paste the JSON body above
8. Click "Send"

**Expected Response** (Success):
```json
{
  "status": "On Track"
}
```

**Expected Response** (Failure - Triggers Intervention):
```json
{
  "status": "Pending Mentor Review"
}
```

---

### 3. Daily Check-in (Failure - Triggers Intervention)

**Method**: `POST`  
**URL**: `http://localhost:3000/daily-checkin`

**Headers**:
- Key: `Content-Type`
- Value: `application/json`

**Body** (select "raw" and "JSON"):
```json
{
  "student_id": "student_1234567890",
  "quiz_score": 4,
  "focus_minutes": 30
}
```

**Expected Response**:
```json
{
  "status": "Pending Mentor Review"
}
```

---

### 4. Get Student Status

**Method**: `GET`  
**URL**: `http://localhost:3000/student-status/student_1234567890`

**Note**: Replace `student_1234567890` with your actual student ID

**Steps**:
1. Select "GET" from dropdown
2. Enter URL: `http://localhost:3000/student-status/student_1234567890`
3. Click "Send"

**Expected Response** (Normal):
```json
{
  "student_id": "student_1234567890",
  "status": "Normal",
  "intervention": null
}
```

**Expected Response** (Needs Intervention):
```json
{
  "student_id": "student_1234567890",
  "status": "Needs Intervention",
  "intervention": null
}
```

**Expected Response** (Remedial):
```json
{
  "student_id": "student_1234567890",
  "status": "Remedial",
  "intervention": {
    "task_description": "Read Chapter 4",
    "status": "Assigned"
  }
}
```

---

### 5. Assign Intervention (Manual Unlock)

**Method**: `POST`  
**URL**: `http://localhost:3000/assign-intervention`

**Headers**:
- Key: `Content-Type`
- Value: `application/json`

**Body** (select "raw" and "JSON"):
```json
{
  "student_id": "student_1234567890",
  "task_description": "Read Chapter 4 and complete exercises"
}
```

**Steps**:
1. Select "POST" from dropdown
2. Enter URL: `http://localhost:3000/assign-intervention`
3. Go to "Headers" tab
4. Add header: `Content-Type: application/json`
5. Go to "Body" tab
6. Select "raw" and "JSON" from dropdown
7. Paste the JSON body above
8. **Replace `student_1234567890` with your actual student ID**
9. Click "Send"

**Expected Response**:
```json
{
  "success": true,
  "message": "Intervention assigned",
  "student_id": "student_1234567890",
  "task_description": "Read Chapter 4 and complete exercises"
}
```

---

### 6. Complete Intervention

**Method**: `POST`  
**URL**: `http://localhost:3000/complete-intervention`

**Headers**:
- Key: `Content-Type`
- Value: `application/json`

**Body** (select "raw" and "JSON"):
```json
{
  "student_id": "student_1234567890"
}
```

**Steps**:
1. Select "POST" from dropdown
2. Enter URL: `http://localhost:3000/complete-intervention`
3. Go to "Headers" tab
4. Add header: `Content-Type: application/json`
5. Go to "Body" tab
6. Select "raw" and "JSON" from dropdown
7. Paste the JSON body above
8. **Replace `student_1234567890` with your actual student ID**
9. Click "Send"

**Expected Response**:
```json
{
  "success": true,
  "message": "Intervention completed",
  "status": "Normal"
}
```

---

### 7. Development Auto-Unlock (Testing Only)

**Method**: `POST`  
**URL**: `http://localhost:3000/dev-auto-unlock`

**Headers**:
- Key: `Content-Type`
- Value: `application/json`

**Body** (select "raw" and "JSON"):
```json
{
  "student_id": "student_1234567890"
}
```

**Note**: Only works when `NODE_ENV=development`

**Expected Response**:
```json
{
  "success": true,
  "message": "Auto-unlocked for development",
  "student_id": "student_1234567890"
}
```

---

## Complete Test Flow in Postman

Test the entire intervention flow:

### Step 1: Submit Successful Check-in
- Use endpoint #2 with `quiz_score: 8, focus_minutes: 65`
- Should return: `{"status": "On Track"}`

### Step 2: Submit Failing Check-in
- Use endpoint #3 with `quiz_score: 4, focus_minutes: 30`
- Should return: `{"status": "Pending Mentor Review"}`

### Step 3: Check Student Status
- Use endpoint #4
- Should show: `"status": "Needs Intervention"`

### Step 4: Assign Intervention (Manual Unlock)
- Use endpoint #5
- Should return success and unlock the student

### Step 5: Check Status Again
- Use endpoint #4
- Should show: `"status": "Remedial"` with task description

### Step 6: Complete Intervention
- Use endpoint #6
- Should return success

### Step 7: Final Status Check
- Use endpoint #4
- Should show: `"status": "Normal"`

---

## Postman Collection (Import Ready)

You can create a Postman Collection with all these requests. Here's a JSON you can import:

```json
{
  "info": {
    "name": "Alcovia Intervention Engine",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "item": [
    {
      "name": "Health Check",
      "request": {
        "method": "GET",
        "header": [],
        "url": {
          "raw": "http://localhost:3000/health",
          "protocol": "http",
          "host": ["localhost"],
          "port": "3000",
          "path": ["health"]
        }
      }
    },
    {
      "name": "Daily Check-in (Success)",
      "request": {
        "method": "POST",
        "header": [
          {
            "key": "Content-Type",
            "value": "application/json"
          }
        ],
        "body": {
          "mode": "raw",
          "raw": "{\n  \"student_id\": \"student_1234567890\",\n  \"quiz_score\": 8,\n  \"focus_minutes\": 65\n}"
        },
        "url": {
          "raw": "http://localhost:3000/daily-checkin",
          "protocol": "http",
          "host": ["localhost"],
          "port": "3000",
          "path": ["daily-checkin"]
        }
      }
    },
    {
      "name": "Daily Check-in (Failure)",
      "request": {
        "method": "POST",
        "header": [
          {
            "key": "Content-Type",
            "value": "application/json"
          }
        ],
        "body": {
          "mode": "raw",
          "raw": "{\n  \"student_id\": \"student_1234567890\",\n  \"quiz_score\": 4,\n  \"focus_minutes\": 30\n}"
        },
        "url": {
          "raw": "http://localhost:3000/daily-checkin",
          "protocol": "http",
          "host": ["localhost"],
          "port": "3000",
          "path": ["daily-checkin"]
        }
      }
    },
    {
      "name": "Get Student Status",
      "request": {
        "method": "GET",
        "header": [],
        "url": {
          "raw": "http://localhost:3000/student-status/student_1234567890",
          "protocol": "http",
          "host": ["localhost"],
          "port": "3000",
          "path": ["student-status", "student_1234567890"]
        }
      }
    },
    {
      "name": "Assign Intervention",
      "request": {
        "method": "POST",
        "header": [
          {
            "key": "Content-Type",
            "value": "application/json"
          }
        ],
        "body": {
          "mode": "raw",
          "raw": "{\n  \"student_id\": \"student_1234567890\",\n  \"task_description\": \"Read Chapter 4 and complete exercises\"\n}"
        },
        "url": {
          "raw": "http://localhost:3000/assign-intervention",
          "protocol": "http",
          "host": ["localhost"],
          "port": "3000",
          "path": ["assign-intervention"]
        }
      }
    },
    {
      "name": "Complete Intervention",
      "request": {
        "method": "POST",
        "header": [
          {
            "key": "Content-Type",
            "value": "application/json"
          }
        ],
        "body": {
          "mode": "raw",
          "raw": "{\n  \"student_id\": \"student_1234567890\"\n}"
        },
        "url": {
          "raw": "http://localhost:3000/complete-intervention",
          "protocol": "http",
          "host": ["localhost"],
          "port": "3000",
          "path": ["complete-intervention"]
        }
      }
    }
  ]
}
```

**To import**:
1. Open Postman
2. Click "Import" button (top left)
3. Select "Raw text"
4. Paste the JSON above
5. Click "Import"

---

## Tips

1. **Save Requests**: Save each request to a collection for easy reuse
2. **Use Variables**: Create environment variables for:
   - `base_url`: `http://localhost:3000`
   - `student_id`: `student_1234567890`
3. **Test Scripts**: Add test scripts in Postman to verify responses
4. **Environment**: Create a "Local" environment with your variables

---

## Troubleshooting

**Error: "Cannot POST"**
- Check backend is running on port 3000
- Verify URL is correct

**Error: "Connection refused"**
- Backend server is not running
- Start backend: `cd backend && npm start`

**Error: "Missing required fields"**
- Check JSON body is valid
- Verify all required fields are present

**No response**
- Check backend console for errors
- Verify database connection is working

