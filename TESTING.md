# Testing Guide

This document provides comprehensive test cases to verify all functionality of the Pastebin Lite application.

## Prerequisites

1. Start the server:
   ```bash
   npm start
   ```

2. For TEST_MODE testing, set the environment variable:
   ```bash
   TEST_MODE=1 npm start
   ```

## Test Cases

### 1. Health Check

**Test**: Verify health endpoint returns 200 and valid JSON

```bash
curl -i http://localhost:3000/api/healthz
```

**Expected**:
- Status: `200 OK`
- Headers: `Content-Type: application/json`
- Body: `{"ok":true}` or `{"ok":false}`

---

### 2. Create Paste - Valid Request

**Test**: Create a simple paste

```bash
curl -X POST http://localhost:3000/api/pastes \
  -H "Content-Type: application/json" \
  -d '{"content":"Hello, World!"}'
```

**Expected**:
- Status: `201 Created`
- Headers: `Content-Type: application/json`
- Body structure:
  ```json
  {
    "id": "abc123xyz",
    "url": "http://localhost:3000/p/abc123xyz"
  }
  ```

---

### 3. Create Paste - With TTL

**Test**: Create paste with 60-second expiry

```bash
curl -X POST http://localhost:3000/api/pastes \
  -H "Content-Type: application/json" \
  -d '{"content":"Expires in 60 seconds","ttl_seconds":60}'
```

**Expected**:
- Status: `201 Created`
- Returns `id` and `url`

---

### 4. Create Paste - With Max Views

**Test**: Create paste with 5 view limit

```bash
curl -X POST http://localhost:3000/api/pastes \
  -H "Content-Type: application/json" \
  -d '{"content":"Limited to 5 views","max_views":5}'
```

**Expected**:
- Status: `201 Created`
- Returns `id` and `url`

---

### 5. Create Paste - With Both Constraints

**Test**: Create paste with TTL and max views

```bash
curl -X POST http://localhost:3000/api/pastes \
  -H "Content-Type: application/json" \
  -d '{"content":"Both constraints","ttl_seconds":300,"max_views":3}'
```

**Expected**:
- Status: `201 Created`
- Returns `id` and `url`

---

### 6. Validation - Empty Content

**Test**: Attempt to create paste without content

```bash
curl -X POST http://localhost:3000/api/pastes \
  -H "Content-Type: application/json" \
  -d '{"content":""}'
```

**Expected**:
- Status: `400 Bad Request`
- Headers: `Content-Type: application/json`
- Body: `{"error":"content is required and must be a non-empty string"}`

---

### 7. Validation - Missing Content

**Test**: Attempt to create paste without content field

```bash
curl -X POST http://localhost:3000/api/pastes \
  -H "Content-Type: application/json" \
  -d '{}'
```

**Expected**:
- Status: `400 Bad Request`
- Body contains error message

---

### 8. Validation - Invalid TTL

**Test**: Attempt to create paste with invalid TTL

```bash
curl -X POST http://localhost:3000/api/pastes \
  -H "Content-Type: application/json" \
  -d '{"content":"Test","ttl_seconds":0}'
```

**Expected**:
- Status: `400 Bad Request`
- Body: `{"error":"ttl_seconds must be an integer >= 1"}`

---

### 9. Validation - Invalid Max Views

**Test**: Attempt to create paste with invalid max_views

```bash
curl -X POST http://localhost:3000/api/pastes \
  -H "Content-Type: application/json" \
  -d '{"content":"Test","max_views":-1}'
```

**Expected**:
- Status: `400 Bad Request`
- Body: `{"error":"max_views must be an integer >= 1"}`

---

### 10. Fetch Paste - API

**Test**: Fetch an existing paste (replace {id} with actual ID)

```bash
curl -i http://localhost:3000/api/pastes/{id}
```

**Expected**:
- Status: `200 OK`
- Headers: `Content-Type: application/json`
- Body structure:
  ```json
  {
    "content": "Hello, World!",
    "remaining_views": null,
    "expires_at": null
  }
  ```

---

### 11. View Paste - HTML

**Test**: View paste in browser

Visit: `http://localhost:3000/p/{id}`

**Expected**:
- Status: `200 OK`
- HTML page with paste content
- XSS-safe rendering (scripts should not execute)

---

### 12. View Limit - Max 1 View

**Test Sequence**:

1. Create paste with max_views=1:
   ```bash
   curl -X POST http://localhost:3000/api/pastes \
     -H "Content-Type: application/json" \
     -d '{"content":"One view only","max_views":1}'
   ```

2. Fetch first time (should succeed):
   ```bash
   curl http://localhost:3000/api/pastes/{id}
   ```

3. Fetch second time (should return 404):
   ```bash
   curl -i http://localhost:3000/api/pastes/{id}
   ```

**Expected**:
- First fetch: `200 OK` with `remaining_views: 0`
- Second fetch: `404 Not Found` with JSON error

---

### 13. View Limit - Max 2 Views

**Test Sequence**:

1. Create paste with max_views=2:
   ```bash
   curl -X POST http://localhost:3000/api/pastes \
     -H "Content-Type: application/json" \
     -d '{"content":"Two views","max_views":2}'
   ```

2. First fetch (should succeed):
   ```bash
   curl http://localhost:3000/api/pastes/{id}
   # Response: remaining_views: 1
   ```

3. Second fetch (should succeed):
   ```bash
   curl http://localhost:3000/api/pastes/{id}
   # Response: remaining_views: 0
   ```

4. Third fetch (should fail):
   ```bash
   curl -i http://localhost:3000/api/pastes/{id}
   # Response: 404 Not Found
   ```

---

### 14. TTL Expiry with TEST_MODE

**Prerequisites**: Start server with `TEST_MODE=1`

**Test Sequence**:

1. Create paste with 60-second TTL:
   ```bash
   curl -X POST http://localhost:3000/api/pastes \
     -H "Content-Type: application/json" \
     -d '{"content":"Expires in 60s","ttl_seconds":60}'
   ```

2. Fetch immediately (before expiry):
   ```bash
   # Use current timestamp (e.g., 1704067200000)
   curl http://localhost:3000/api/pastes/{id} \
     -H "x-test-now-ms: 1704067200000"
   # Should return 200 OK
   ```

3. Fetch after 61 seconds:
   ```bash
   # Add 61000ms to previous timestamp
   curl -i http://localhost:3000/api/pastes/{id} \
     -H "x-test-now-ms: 1704067261000"
   # Should return 404 Not Found
   ```

---

### 15. Combined Constraints - TTL Triggers First

**Test Sequence**:

1. Create paste with TTL=60s and max_views=10:
   ```bash
   curl -X POST http://localhost:3000/api/pastes \
     -H "Content-Type: application/json" \
     -d '{"content":"TTL expires first","ttl_seconds":60,"max_views":10}'
   ```

2. Fetch before expiry (should work):
   ```bash
   curl http://localhost:3000/api/pastes/{id} \
     -H "x-test-now-ms: 1704067200000"
   ```

3. Fetch after expiry (should fail, even though views not exceeded):
   ```bash
   curl -i http://localhost:3000/api/pastes/{id} \
     -H "x-test-now-ms: 1704067261000"
   # Should return 404
   ```

---

### 16. Combined Constraints - Views Trigger First

**Test Sequence**:

1. Create paste with TTL=3600s and max_views=1:
   ```bash
   curl -X POST http://localhost:3000/api/pastes \
     -H "Content-Type: application/json" \
     -d '{"content":"Views expire first","ttl_seconds":3600,"max_views":1}'
   ```

2. First fetch (should work):
   ```bash
   curl http://localhost:3000/api/pastes/{id} \
     -H "x-test-now-ms: 1704067200000"
   ```

3. Second fetch (should fail, even though TTL not expired):
   ```bash
   curl -i http://localhost:3000/api/pastes/{id} \
     -H "x-test-now-ms: 1704067200000"
   # Should return 404
   ```

---

### 17. XSS Protection Test

**Test**: Create paste with malicious script

```bash
curl -X POST http://localhost:3000/api/pastes \
  -H "Content-Type: application/json" \
  -d '{"content":"<script>alert(\"XSS\")</script><img src=x onerror=alert(1)>"}'
```

Then visit the paste in a browser: `http://localhost:3000/p/{id}`

**Expected**:
- Script should NOT execute
- HTML should be escaped and displayed as text

---

### 18. Non-Existent Paste

**Test**: Fetch a paste that doesn't exist

```bash
curl -i http://localhost:3000/api/pastes/nonexistent123
```

**Expected**:
- Status: `404 Not Found`
- Headers: `Content-Type: application/json`
- Body: `{"error":"Paste not found"}`

---

### 19. HTML View - Non-Existent Paste

**Test**: Visit non-existent paste in browser

Visit: `http://localhost:3000/p/nonexistent123`

**Expected**:
- Status: `404 Not Found`
- HTML error page displayed

---

### 20. No Negative Remaining Views

**Test Sequence**:

1. Create paste with max_views=1
2. Fetch it once (remaining_views should be 0, not -1)

```bash
curl -X POST http://localhost:3000/api/pastes \
  -H "Content-Type: application/json" \
  -d '{"content":"Check no negatives","max_views":1}'

curl http://localhost:3000/api/pastes/{id}
```

**Expected**:
- Response should have `remaining_views: 0` (not negative)

---

## Automated Test Script

Here's a simple bash script to run basic tests:

```bash
#!/bin/bash

BASE_URL="http://localhost:3000"

echo "1. Testing health check..."
curl -s $BASE_URL/api/healthz | grep -q "ok" && echo "✓ Health check passed" || echo "✗ Health check failed"

echo -e "\n2. Creating paste..."
RESPONSE=$(curl -s -X POST $BASE_URL/api/pastes \
  -H "Content-Type: application/json" \
  -d '{"content":"Test paste"}')
echo $RESPONSE

PASTE_ID=$(echo $RESPONSE | grep -o '"id":"[^"]*"' | cut -d'"' -f4)
echo "Paste ID: $PASTE_ID"

echo -e "\n3. Fetching paste..."
curl -s $BASE_URL/api/pastes/$PASTE_ID | grep -q "Test paste" && echo "✓ Fetch passed" || echo "✗ Fetch failed"

echo -e "\n4. Testing validation..."
curl -s -X POST $BASE_URL/api/pastes \
  -H "Content-Type: application/json" \
  -d '{"content":""}' | grep -q "error" && echo "✓ Validation passed" || echo "✗ Validation failed"

echo -e "\n5. Testing view limit..."
RESPONSE=$(curl -s -X POST $BASE_URL/api/pastes \
  -H "Content-Type: application/json" \
  -d '{"content":"Limited","max_views":1}')
LIMITED_ID=$(echo $RESPONSE | grep -o '"id":"[^"]*"' | cut -d'"' -f4)

curl -s $BASE_URL/api/pastes/$LIMITED_ID > /dev/null
curl -s -o /dev/null -w "%{http_code}" $BASE_URL/api/pastes/$LIMITED_ID | grep -q "404" && echo "✓ View limit passed" || echo "✗ View limit failed"

echo -e "\nAll basic tests completed!"
```

Save this as `test.sh`, make it executable (`chmod +x test.sh`), and run it.

## UI Testing

1. Open `http://localhost:3000` in a browser
2. Create a paste using the form
3. Copy the generated URL
4. Visit the URL to view the paste
5. Test with different TTL and max_views values

## Notes

- All API endpoints must return valid JSON with `Content-Type: application/json`
- All unavailable pastes (expired, view limit exceeded, non-existent) should return 404
- TEST_MODE must be enabled via environment variable for deterministic testing
- View counts are atomic to prevent race conditions
