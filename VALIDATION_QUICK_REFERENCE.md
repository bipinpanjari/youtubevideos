# Validation Framework Quick Reference

## Import Statements

```typescript
// Core validation
import {
    validateYoutubeUrl,
    validateUploadedFile,
    parseAndValidateScript,
    timestampToSeconds,
    secondsToTimestamp,
    validateApiKeyFormat,
    formatDuration,
    sanitizeFilename,
    parseJsonSafe
} from '../utils/validation';

// Segment utilities
import {
    validateSegment,
    extractSegmentsFromText,
    filterOverlappingSegments,
    mergeNearbySegments,
    getSegmentStats
} from '../utils/segments';

// Error handling
import {
    sendSuccess,
    sendError,
    asyncHandler,
    logSuccess,
    logError,
    ApiKeyError,
    VideoProcessingError,
    DownloadError,
    TimeoutError
} from '../utils/errorHandler';
```

## Validation Functions

### YouTube URL
```typescript
const result = validateYoutubeUrl(url);
// Returns: { isValid: boolean, error?: string, data?: { url } }

// VALID: 
// - https://www.youtube.com/watch?v=abc123def45
// - https://youtu.be/abc123def45
// - https://youtube.com/shorts/abc123def45

// INVALID:
// - Playlists (has ?list=)
// - Live streams (/live/)
// - No protocol or wrong format
```

### File Upload
```typescript
const result = await validateUploadedFile(filePath, {
    maxSizeMb: 500,
    minSizeMb: 0.1,
    validateVideo: true
});
// Returns: { isValid, error?, data?: { filePath, extension, sizeMb } }
```

### Script Content
```typescript
const result = parseAndValidateScript(scriptText);
// Returns: { isValid, error?, data?: { segments, segmentCount, totalLength } }
```

### Timestamp
```typescript
// String to seconds
const result = timestampToSeconds('1:30:45');
// Returns: { isValid, error?, data?: { seconds, formatted } }

// Seconds to string
const timestamp = secondsToTimestamp(5445, true); // "01:30:45"
```

### API Key
```typescript
const result = validateApiKeyFormat(apiKey, 20);
// Returns: { isValid, error?, data?: { keyLength, preview } }
```

## Response Helpers

### Success Response
```typescript
sendSuccess(res, data, 'Success message', 200);

// Response:
{
  "success": true,
  "message": "Success message",
  "data": { /* your data */ },
  "timestamp": "2026-01-02T..."
}
```

### Error Response
```typescript
sendError(res, 'Error message', 400, { context: value });

// Response:
{
  "success": false,
  "message": "Error message",
  "error": "Error message",
  "context": { context: value },
  "timestamp": "2026-01-02T..."
}
```

### Async Route Wrapper
```typescript
router.post('/endpoint', asyncHandler(async (req, res) => {
    // Errors automatically caught and handled
}));
```

## Segment Functions

### Validate Segment
```typescript
const segment = {
    startTime: '0:00',
    endTime: '1:00',
    description: 'Description here',
    importance: 8
};

const result = validateSegment(segment);
// Returns: { isValid, error?, data?: { startSeconds, endSeconds, duration } }
```

### Extract Segments from Text
```typescript
const result = extractSegmentsFromText(analysisText, videoLength);
// Returns: { isValid, error?, data?: { segments, count, totalDuration } }

// Finds all timestamps in format MM:SS or HH:MM:SS
// Creates segments from consecutive pairs
```

### Process Segments
```typescript
// Remove overlaps (keeps higher importance)
const filtered = filterOverlappingSegments(segments);

// Merge nearby segments
const merged = mergeNearbySegments(filtered, minGapSeconds);

// Get statistics
const stats = getSegmentStats(segments);
// Returns: { count, totalDuration, averageDuration, shortestSegment, longestSegment, averageImportance }
```

## Common Routes Pattern

### YouTube Analysis
```typescript
router.post('/analyze-youtube', asyncHandler(async (req, res) => {
    // 1. Validate URL
    const urlVal = validateYoutubeUrl(req.body.youtubeUrl);
    if (!urlVal.isValid) return sendError(res, urlVal.error, 400);
    
    // 2. Process
    const analysis = await analyzeVideo(urlVal.data.url);
    
    // 3. Extract segments
    const segVal = extractSegmentsFromText(analysis, duration);
    if (!segVal.isValid) return sendError(res, segVal.error, 400);
    
    // 4. Return
    sendSuccess(res, segVal.data, 'Analysis complete');
}));
```

### File Upload
```typescript
router.post('/upload', asyncHandler(async (req, res) => {
    if (!req.files?.video) return sendError(res, 'No file', 400);
    
    const fileVal = await validateUploadedFile(req.files.video.tempFilePath);
    if (!fileVal.isValid) return sendError(res, fileVal.error, 400);
    
    sendSuccess(res, { path: fileVal.data.filePath }, 'Uploaded');
}));
```

### Script Processing
```typescript
router.post('/process-script', asyncHandler(async (req, res) => {
    const scriptVal = parseAndValidateScript(req.body.script);
    if (!scriptVal.isValid) return sendError(res, scriptVal.error, 400);
    
    sendSuccess(res, scriptVal.data, 'Script parsed');
}));
```

## Logging

```typescript
// Success
logSuccess('/endpoint', 'Action completed', { optional: 'context' });
// Output: ✅ /endpoint: Action completed | {"optional":"context"}

// Warning
logWarning('/endpoint', 'Something unexpected', { detail: 'value' });
// Output: ⚠️  /endpoint: Something unexpected | ...

// Error
logError('/endpoint', 'Processing failed', error, { context: 'value' });
// Output: ❌ /endpoint: Processing failed | { error: "...", context: "value" }
```

## Error Types

```typescript
throw new ApiKeyError('Gemini', 'Invalid API key');           // 401
throw new VideoProcessingError('Failed to encode video');      // 400
throw new DownloadError('Video unavailable');                  // 400
throw new TimeoutError('Processing took too long');            // 504
```

## Formatters

```typescript
formatDuration(3661);           // "1h 1m 1s"
sanitizeFilename('../etc/pass'); // "etcpass"
secondsToTimestamp(90, false);  // "01:30"
```

## Testing

```bash
# Run tests
npm test -- validation.test.ts

# Watch mode
npm test -- --watch validation.test.ts

# With coverage
npm test -- --coverage validation.test.ts
```

## Status Codes

| Code | Meaning | When to Use |
|------|---------|------------|
| 200 | OK | Successful request |
| 400 | Bad Request | Invalid input, validation failed |
| 401 | Unauthorized | Invalid API key, auth failed |
| 403 | Forbidden | User doesn't have permission |
| 404 | Not Found | Resource doesn't exist |
| 429 | Too Many Requests | Rate limit exceeded |
| 500 | Internal Error | Server error |
| 503 | Service Unavailable | Service down or unreachable |
| 504 | Gateway Timeout | Request timeout |

## Checklist Before Updating a Route

- [ ] Import validation function needed
- [ ] Import `asyncHandler` and response helpers
- [ ] Validate all required inputs first
- [ ] Check for empty/null values
- [ ] Use specific validation function
- [ ] Return `sendError()` if validation fails
- [ ] Wrap handler with `asyncHandler()`
- [ ] Wrap processing in try-catch
- [ ] Return `sendSuccess()` on completion
- [ ] Log success/error with appropriate level
- [ ] Test with valid input
- [ ] Test with invalid input
- [ ] Check error messages are clear

## Example: Complete Route

```typescript
import { Router } from 'express';
import { validateYoutubeUrl, formatDuration } from '../utils/validation';
import { extractSegmentsFromText } from '../utils/segments';
import { sendSuccess, sendError, asyncHandler, logSuccess, logError } from '../utils/errorHandler';

const router = Router();

router.post('/analyze', asyncHandler(async (req, res) => {
    const { youtubeUrl } = req.body;
    
    // Validate
    if (!youtubeUrl) {
        return sendError(res, 'YouTube URL required', 400);
    }
    
    const validation = validateYoutubeUrl(youtubeUrl);
    if (!validation.isValid) {
        return sendError(res, validation.error, 400);
    }
    
    logSuccess('/analyze', 'URL validated');
    
    try {
        // Process
        const analysis = await analyzeVideo(validation.data.url);
        
        // Extract segments
        const segments = extractSegmentsFromText(analysis, 300);
        if (!segments.isValid) {
            logError('/analyze', 'Extraction failed', segments.error || '');
            return sendError(res, 'Failed to extract segments', 400);
        }
        
        logSuccess('/analyze', 'Analysis complete', { 
            segments: segments.data.count,
            duration: formatDuration(segments.data.totalDuration)
        });
        
        return sendSuccess(res, segments.data, 'Analysis successful');
        
    } catch (error) {
        logError('/analyze', 'Processing failed', error as Error);
        return sendError(res, 'Analysis failed', 500);
    }
}));

export default router;
```

---

**For full documentation, see:**
- `VALIDATION_INTEGRATION_GUIDE.md` - Step-by-step integration
- `backend/src/utils/README.md` - Detailed function reference
- `backend/src/routes/validation.examples.ts` - 6 complete examples
