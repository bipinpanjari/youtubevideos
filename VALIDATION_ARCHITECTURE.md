# Validation Framework Architecture

## System Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                         CLIENT (Frontend)                            │
│                    Sends HTTP Requests with Data                     │
└────────────────────────┬────────────────────────────────────────────┘
                         │
                    HTTP Request
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    EXPRESS SERVER (server.ts)                        │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │  Middleware Stack:                                          │   │
│  │  1. CORS Middleware                                         │   │
│  │  2. Body Parser                                             │   │
│  │  3. requestTimingMiddleware ← START TIMING                  │   │
│  │  4. Routes (See below)                                      │   │
│  │  5. notFoundHandler ← 404 handling                          │   │
│  │  6. errorHandler ← GLOBAL ERROR HANDLING                    │   │
│  └─────────────────────────────────────────────────────────────┘   │
└────────────────────────┬────────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      ROUTE HANDLERS                                  │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │  Format: router.post('/endpoint', asyncHandler(async (req, res) => {
│  │      ┌─ Extract Input
│  │      ▼
│  │  VALIDATION LAYER
│  │  ├─ validateYoutubeUrl()
│  │  ├─ validateUploadedFile()
│  │  ├─ parseAndValidateScript()
│  │  ├─ timestampToSeconds()
│  │  ├─ validateSegment()
│  │  └─ etc...
│  │      │
│  │      ├─ If Invalid → return sendError(res, error, 400)
│  │      └─ If Valid → Continue to Processing
│  │      ▼
│  │  PROCESSING LAYER
│  │  ├─ Call business logic service
│  │  ├─ Transform data
│  │  └─ Prepare response
│  │      │
│  │      ├─ On Success → return sendSuccess(res, result)
│  │      ├─ On Error → throw error (caught by asyncHandler)
│  │      └─ Timeout → throw TimeoutError
│  │      ▼
│  │  RESPONSE LAYER
│  │  └─ Formatted JSON response
│  │  })) }))
│  │
│  │  asyncHandler catches all errors → passed to errorHandler
│  └──────────────────────────────────────────────────────────────┘
└────────────────────────┬────────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────────┐
│                   VALIDATION UTILITIES                               │
│                                                                       │
│  ┌──────────────────────┐    ┌──────────────────────┐                │
│  │  validation.ts       │    │  segments.ts         │                │
│  ├──────────────────────┤    ├──────────────────────┤                │
│  │• YouTube URL         │    │• Validate Segment    │                │
│  │• File Upload         │    │• Extract Segments    │                │
│  │• Script Content      │    │• Filter Overlaps     │                │
│  │• Timestamps          │    │• Merge Nearby        │                │
│  │• API Keys           │    │• Statistics          │                │
│  │• Email              │    │• Sequence Validation │                │
│  │• JSON Safe Parse    │    │                      │                │
│  │• Filename Sanitize  │    │                      │                │
│  │• Duration Format    │    │                      │                │
│  └──────────────────────┘    └──────────────────────┘                │
│                                                                       │
│              All return: ValidationResult                             │
│         { isValid, error?, data?, warning? }                         │
└────────────────────────┬────────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────────┐
│                   ERROR HANDLING                                     │
│                                                                       │
│  ┌──────────────────────┐    ┌──────────────────────┐                │
│  │  errorHandler.ts     │    │  Custom Error        │                │
│  ├──────────────────────┤    │  Classes:            │                │
│  │• sendSuccess()       │    ├──────────────────────┤                │
│  │• sendError()         │    │• ApiKeyError (401)   │                │
│  │• errorHandler        │    │• VideoProcessError   │                │
│  │• notFoundHandler     │    │• DownloadError       │                │
│  │• asyncHandler        │    │• TimeoutError (504)  │                │
│  │• logSuccess()        │    │• etc...              │                │
│  │• logError()          │    │                      │                │
│  │• logWarning()        │    │                      │                │
│  └──────────────────────┘    └──────────────────────┘                │
│                                                                       │
│            Consistent Response Format:                                │
│         {                                                             │
│           success: boolean,                                          │
│           message: string,                                           │
│           data?: any,                                                │
│           error?: string,                                            │
│           timestamp: string                                          │
│         }                                                             │
└────────────────────────┬────────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      HTTP RESPONSE                                   │
│                    Sent to Client (Frontend)                         │
└─────────────────────────────────────────────────────────────────────┘
```

## Data Flow Diagrams

### Example 1: YouTube URL Analysis

```
User submits YouTube URL
         │
         ▼
    Request body:
    { "youtubeUrl": "https://youtube.com/watch?v=abc123" }
         │
         ▼
Route Handler (asyncHandler)
         │
         ├─ Extract: youtubeUrl = req.body.youtubeUrl
         │
         ▼
    validateYoutubeUrl(url)
         │
         ├─ Check format ← Regex validation
         │
         ├─ Check for playlists ← String contains check
         │
         ├─ Check for live streams ← String contains check
         │
         ├─ Return ValidationResult
         │
         ├─ If NOT valid → sendError(res, error, 400)
         │               └─ Return to Client with error
         │
         └─ If valid → Continue
                  │
                  ▼
            Processing Layer
                  │
                  ├─ Analyze video
                  │
                  ├─ Extract segments
                  │
                  └─ Return result
                       │
                       ▼
            sendSuccess(res, result)
                       │
                       ▼
         JSON Response to Client
    {
      success: true,
      message: "Analysis complete",
      data: { segments, statistics },
      timestamp: "2026-01-02T..."
    }
```

### Example 2: File Upload with Validation

```
User selects & uploads file
         │
         ▼
Form Data received:
{ file: [File Object], filename: "video.mp4" }
         │
         ▼
Route Handler
         │
         ├─ Check file exists
         │
         ▼
validateUploadedFile(filePath, options)
         │
         ├─ Check file exists on disk
         │
         ├─ Check extension (.mp4, .avi, etc)
         │
         ├─ Check file size
         │   ├─ Min: 0.1 MB (100 KB)
         │   └─ Max: 500 MB
         │
         ├─ Check video validity
         │   ├─ Run ffprobe on file
         │   ├─ Extract duration
         │   ├─ Check min 1 second
         │   └─ Check max 12 hours
         │
         ├─ If any check fails
         │   └─ Return error immediately
         │
         └─ If all pass
              └─ Return { filePath, extension, sizeMb }
                    │
                    ▼
            Processing Layer
                  │
                  ├─ Move file to storage
                  ├─ Create database entry
                  └─ Generate thumbnails
                       │
                       ▼
            sendSuccess with file path
                       │
                       ▼
         Response: { success: true, data: { filePath, ... } }
```

### Example 3: Segment Creation with Validation

```
User creates video segment
         │
         ▼
    POST /api/segment
    {
      startTime: "1:30",
      endTime: "3:45",
      description: "Introduction",
      importance: 8
    }
         │
         ▼
Route Handler
         │
         ├─ Validate timestamps
         │   │
         │   ├─ timestampToSeconds(startTime)
         │   │   └─ Parse "1:30" → 90 seconds
         │   │
         │   ├─ timestampToSeconds(endTime)
         │   │   └─ Parse "3:45" → 225 seconds
         │   │
         │   └─ Check: startSecs < endSecs
         │
         ├─ Validate segment structure
         │   │
         │   ├─ Check required fields
         │   ├─ Check description length (5-500)
         │   ├─ Check importance (1-10)
         │   └─ Check duration (1s - 1h)
         │
         └─ If all valid
                  │
                  ▼
            Create segment record
                  │
                  ▼
            sendSuccess with segment
```

## Module Dependencies

```
Entry Point: server.ts
    │
    ├─ Imports: errorHandler middleware
    │
    └─ Uses: errorHandler, notFoundHandler, requestTimingMiddleware
            │
            └─ From: utils/errorHandler.ts
                    │
                    └─ Imports: ValidationResult type

Routes (script.routes, media.routes, etc)
    │
    ├─ Imports: validation functions
    │   ├─ From: utils/validation.ts
    │   └─ From: utils/segments.ts
    │
    ├─ Imports: error handling
    │   ├─ From: utils/errorHandler.ts
    │   └─ Uses: asyncHandler, sendSuccess, sendError
    │
    └─ Validation Flow:
        Input → Validate → Process → Response

Testing:
    │
    └─ validation.test.ts
        ├─ Tests: validation.ts functions
        ├─ Tests: segments.ts functions
        └─ Tests: error handling utilities
```

## Validation Chain

```
┌──────────────────────────────────────────────────────────┐
│                   INCOMING REQUEST                        │
│                      (req.body)                           │
└───────────────────────┬──────────────────────────────────┘
                        │
        ┌───────────────┼───────────────┐
        │               │               │
        ▼               ▼               ▼
   YouTube URL    File Upload       Script
   Validation     Validation       Validation
        │               │               │
        ├─ Format       ├─ Exists      ├─ Length
        ├─ Protocol     ├─ Extension   ├─ Segments
        ├─ Playlist?    ├─ Size        ├─ Char count
        └─ Live?        ├─ Video OK    └─ Format
                        └─ Duration
        │               │               │
        └─ Valid?───────┼─────Valid?────┘
                        │
                    ┌───┴────┐
                    │         │
                    ▼         ▼
                Invalid     Valid
                  │           │
                  ▼           ▼
            sendError()   Continue to
              (400)      Processing
                             │
                             ▼
                        Business Logic
                             │
                             ├─ Success
                             │    ▼
                             │  sendSuccess()
                             │
                             └─ Error
                                  ▼
                            asyncHandler catches
                                  ▼
                            errorHandler middleware
                                  ▼
                            sendError() with context
```

## Middleware Stack Order

```
app.use(cors)
app.use(bodyParser)
app.use(requestTimingMiddleware)    ← START TIMER
│
├─ app.post('/api/script/...')     ← ROUTE HANDLERS
├─ app.post('/api/media/...')
├─ app.post('/api/export/...')
└─ app.post('/api/avatar/...')
│
│  Inside each route:
│  ├─ Extract input from req.body
│  ├─ Validate with validation functions
│  ├─ If invalid → return sendError() immediately
│  ├─ If valid → try { process() }
│  ├─ catch → throw to asyncHandler
│  ├─ asyncHandler → pass to errorHandler
│  └─ Return sendSuccess() or sendError()
│
app.use(notFoundHandler)            ← HANDLE 404
app.use(errorHandler)               ← CATCH ALL ERRORS
│
▼
sendSuccess() / sendError()
│
▼
HTTP Response to Client
│
└─ requestTimingMiddleware logs timing: (245ms)
```

## Error Handling Flow

```
            Route Handler
                  │
                  ▼
        ┌─ Input Validation
        │  │
        │  ├─ Invalid → return sendError()
        │  │              (no throw)
        │  │
        │  └─ Valid → Continue
        │
        ├─ try { Processing }
        │  │
        │  ├─ Success → sendSuccess()
        │  │
        │  └─ catch (error) → throw error
        │              │
        │              ▼
        │       asyncHandler catches
        │              │
        │              ▼
        │       errorHandler middleware
        │              │
        │              ├─ Identify error type
        │              ├─ Determine statusCode
        │              ├─ Log error details
        │              └─ sendError()
        │
        └─ Response sent to client

Error Types Caught:
├─ ApiKeyError (401)
├─ VideoProcessingError (400)
├─ DownloadError (400)
├─ TimeoutError (504)
├─ ValidationError (400)
├─ SyntaxError (400)
├─ ENOTFOUND (503)
├─ ECONNREFUSED (503)
├─ ETIMEDOUT (504)
└─ Generic Error (500)
```

## Response Format

```
Success Response (200)
├─ success: true
├─ message: "Action completed"
├─ data: { actual: "response", data: true }
└─ timestamp: "2026-01-02T10:30:45.123Z"

Error Response (400+)
├─ success: false
├─ message: "User-friendly error message"
├─ error: "Technical error code/message"
├─ context: { optional: "additional", data: "here" }
└─ timestamp: "2026-01-02T10:30:45.123Z"

Development Error (NODE_ENV=development)
├─ (all above, plus)
└─ debug: { code, originalMessage, stack }
```

## Testing Architecture

```
validation.test.ts
│
├─ ValidationTestSuite class
│
├─ YouTube URL Tests (9 tests)
│  ├─ Valid formats
│  ├─ Invalid formats
│  └─ Edge cases
│
├─ Script Validation Tests (5 tests)
│  ├─ Valid scripts
│  ├─ Too short/long
│  └─ Edge cases
│
├─ Timestamp Tests (6 tests)
│  ├─ Format conversions
│  ├─ Invalid formats
│  └─ Boundary cases
│
├─ Segment Tests (4 tests)
│  ├─ Valid segments
│  ├─ Invalid segments
│  └─ Timing issues
│
├─ API Key Tests (5 tests)
│  ├─ Valid formats
│  ├─ Invalid formats
│  └─ Edge cases
│
└─ Utility Tests (9 tests)
   ├─ Duration formatting
   ├─ Timestamp formatting
   └─ Filename sanitization

Results:
├─ Total: 38 tests
├─ Passed: 38
├─ Failed: 0
└─ Success Rate: 100%
```

---

This architecture ensures:
✅ **Single Responsibility** - Each utility has one job
✅ **Error Isolation** - Errors don't break entire app
✅ **Clear Flow** - Request → Validate → Process → Response
✅ **Consistent Response** - All endpoints respond uniformly
✅ **Comprehensive Logging** - Track timing and errors
✅ **Easy Testing** - Each component is independently testable
