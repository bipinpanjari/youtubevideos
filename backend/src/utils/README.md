# Input Validation & Error Handling Framework

## Overview

This framework provides comprehensive input validation, error handling, and response formatting for the AI Video Maker application. It ensures all user inputs are validated before processing, prevents common security issues, and provides clear, consistent error messages.

## Files

### 1. `validation.ts`
Core validation utilities for all input types.

**Key Functions:**

#### YouTube URL Validation
```typescript
validateYoutubeUrl(url: string): ValidationResult
```
Validates YouTube URLs with support for multiple formats:
- `youtube.com/watch?v=VIDEO_ID`
- `youtu.be/VIDEO_ID`
- `youtube.com/shorts/VIDEO_ID`

**Rejects:**
- Empty or null URLs
- URLs without protocol
- Playlist URLs (`?list=...`)
- Live stream URLs (`/live/`)

#### File Upload Validation
```typescript
validateUploadedFile(
    filePath: string,
    options?: FileValidationOptions
): Promise<ValidationResult>
```

Options:
- `maxSizeMb` (default: 500)
- `minSizeMb` (default: 0.1)
- `allowedExtensions` (default: ['.mp4', '.avi', '.mov', '.mkv', '.webm', '.flv'])
- `validateVideo` (default: true)

**Checks:**
- File existence
- File extension
- File size (min/max)
- Video validity (using ffprobe)
- Video duration

#### Script Validation
```typescript
parseAndValidateScript(
    scriptText: string,
    options?: ScriptValidationOptions
): ValidationResult
```

**Returns:** Parsed segments with metadata

Options:
- `minCharacters` (default: 50)
- `maxCharacters` (default: 50000)
- `minSegments` (default: 3)
- `maxSegments` (default: 100)
- `minSegmentLength` (default: 10)
- `maxSegmentLength` (default: 2000)

#### Timestamp Conversion
```typescript
timestampToSeconds(timestamp: string): ValidationResult
secondsToTimestamp(seconds: number, includeHours?: boolean): string
```

Supports multiple formats:
- `45` → 45 seconds
- `1:30` → 90 seconds
- `1:23:45` → 5025 seconds
- `12:45.5` → 765.5 seconds

#### Helper Functions
```typescript
formatDuration(seconds: number): string
sanitizeFilename(filename: string, maxLength?: number): string
validateApiKeyFormat(apiKey: string, minLength?: number): ValidationResult
parseJsonSafe(jsonString: string): ValidationResult
```

### 2. `segments.ts`
Video segment and editing utilities.

**Key Functions:**

#### Segment Validation
```typescript
validateSegment(segment: any): ValidationResult
```

Validates segment structure:
- Required fields: `startTime`, `endTime`, `description`
- Timestamp format and validity
- Time order (start < end)
- Duration constraints (1s - 1h)
- Description length (5-500 chars)
- Importance scale (1-10)

#### Segment Extraction
```typescript
extractSegmentsFromText(
    analysisText: string,
    videoLength: number
): ValidationResult
```

Extracts segments from AI analysis using regex pattern matching.

#### Segment Processing
```typescript
filterOverlappingSegments(segments: VideoSegment[]): VideoSegment[]
validateSegmentSequence(
    segments: VideoSegment[],
    maxGapSeconds?: number
): ValidationResult
mergeNearbySegments(
    segments: VideoSegment[],
    minGapSeconds?: number
): VideoSegment[]
calculateEditableDuration(segments: VideoSegment[]): number
```

#### Statistics
```typescript
getSegmentStats(segments: VideoSegment[])
```

Returns:
- Segment count
- Total duration
- Average duration
- Shortest/longest segment
- Average importance

### 3. `errorHandler.ts`
Error handling and response formatting middleware.

**Response Format:**
```typescript
{
  "success": boolean,
  "message": string,
  "data": T | null,
  "error": string | null,
  "timestamp": string
}
```

**Key Functions:**

#### Response Helpers
```typescript
sendSuccess<T>(res: Response, data: T, message?: string, statusCode?: number): void
sendError(res: Response, error: string | Error, statusCode?: number, context?: any): void
validationResultToResponse(res: Response, result: ValidationResult, ...): void
```

#### Middleware
```typescript
errorHandler(err: Error, req: Request, res: Response, next: NextFunction): void
notFoundHandler(req: Request, res: Response, next: NextFunction): void
requestTimingMiddleware(req: Request, res: Response, next: NextFunction): void
asyncHandler(fn: AsyncRoute): Route
```

#### Error Classes
```typescript
class ApiKeyError extends Error { statusCode = 401 }
class VideoProcessingError extends Error { statusCode = 400 }
class DownloadError extends Error { statusCode = 400 }
class TimeoutError extends Error { statusCode = 504 }
```

#### Logging
```typescript
logSuccess(endpoint: string, action: string, details?: any): void
logWarning(endpoint: string, action: string, details?: any): void
logError(endpoint: string, action: string, error: Error | string, details?: any): void
```

### 4. `validation.test.ts`
Comprehensive test suite for all validation functions.

**Test Categories:**
- YouTube URL validation (9 tests)
- Script validation (5 tests)
- Timestamp conversion (6 tests)
- Segment validation (4 tests)
- API key validation (5 tests)
- Utility functions (9 tests)

**Run tests:**
```bash
npm test -- validation.test.ts
# or
npx ts-node src/utils/validation.test.ts
```

## Usage Examples

### Validating User Input

```typescript
import { 
    validateYoutubeUrl, 
    parseAndValidateScript, 
    validateUploadedFile 
} from './utils/validation';
import { sendSuccess, sendError, asyncHandler } from './utils/errorHandler';

// In a route handler
router.post('/analyze', asyncHandler(async (req, res) => {
    const { youtubeUrl, script } = req.body;

    // Validate YouTube URL
    const urlValidation = validateYoutubeUrl(youtubeUrl);
    if (!urlValidation.isValid) {
        return sendError(res, urlValidation.error, 400);
    }

    // Validate script
    const scriptValidation = parseAndValidateScript(script);
    if (!scriptValidation.isValid) {
        return sendError(res, scriptValidation.error, 400);
    }

    // Process validated data
    const { segments } = scriptValidation.data;
    const cleanUrl = urlValidation.data.url;

    // ... do processing ...

    sendSuccess(res, { result }, 'Analysis completed');
}));
```

### Handling File Uploads

```typescript
import { validateUploadedFile } from './utils/validation';

router.post('/upload', asyncHandler(async (req, res) => {
    if (!req.files || !req.files.video) {
        return sendError(res, 'No video file provided', 400);
    }

    const file = req.files.video as UploadedFile;
    
    // Validate file
    const validation = await validateUploadedFile(file.tempFilePath, {
        maxSizeMb: 500,
        validateVideo: true
    });

    if (!validation.isValid) {
        return sendError(res, validation.error, 400);
    }

    // File is valid, proceed with processing
    const { filePath, extension, sizeMb } = validation.data;
    
    sendSuccess(res, { filePath, extension, sizeMb }, 'File uploaded successfully');
}));
```

### Processing Segments

```typescript
import { 
    validateSegment, 
    extractSegmentsFromText,
    filterOverlappingSegments,
    getSegmentStats 
} from './utils/segments';

// Extract segments from AI analysis
const extraction = extractSegmentsFromText(analysisText, videoLength);
if (!extraction.isValid) {
    throw new Error(extraction.error);
}

let segments = extraction.data.segments;

// Remove overlaps
segments = filterOverlappingSegments(segments);

// Get statistics
const stats = getSegmentStats(segments);
console.log(`Extracted ${stats.count} segments, ${formatDuration(stats.totalDuration)} total`);
```

### Timestamp Conversion

```typescript
import { 
    timestampToSeconds, 
    secondsToTimestamp,
    formatDuration 
} from './utils/validation';

// Convert user input
const input = req.body.timestamp; // "1:23:45"
const conversion = timestampToSeconds(input);

if (!conversion.isValid) {
    return sendError(res, conversion.error, 400);
}

const seconds = conversion.data.seconds; // 5025
const formatted = formatDuration(seconds); // "1h 23m 45s"
const back = secondsToTimestamp(seconds, true); // "01:23:45"
```

## Integration into Routes

### Example: Script Generation Route

```typescript
import { validateYoutubeUrl, asyncHandler, sendSuccess, sendError } from './utils/...'

router.post('/analyze-video', asyncHandler(async (req, res) => {
    const { youtubeUrl } = req.body;

    // 1. Validate input
    const urlValidation = validateYoutubeUrl(youtubeUrl);
    if (!urlValidation.isValid) {
        return sendError(res, urlValidation.error, 400);
    }

    try {
        // 2. Process validated URL
        const analysis = await analyzeYoutube(urlValidation.data.url);

        // 3. Extract segments from analysis
        const segmentResult = extractSegmentsFromText(analysis, videoLength);
        if (!segmentResult.isValid) {
            return sendError(res, segmentResult.error, 400);
        }

        // 4. Return result
        return sendSuccess(res, segmentResult.data, 'Analysis completed');

    } catch (error) {
        logError('/analyze-video', 'Analysis failed', error as Error);
        return sendError(res, 'Failed to analyze video', 500);
    }
}));
```

## Server Integration

Add middleware to your Express server:

```typescript
import express from 'express';
import {
    errorHandler,
    notFoundHandler,
    requestTimingMiddleware,
    asyncHandler
} from './utils/errorHandler';

const app = express();

// Request timing
app.use(requestTimingMiddleware);

// ... routes ...

// 404 handler (after all routes)
app.use(notFoundHandler);

// Error handler (last middleware)
app.use(errorHandler);
```

## Error Handling Best Practices

1. **Always validate inputs** before processing
2. **Use specific error messages** that guide users
3. **Include context** when logging errors
4. **Handle timeouts** with appropriate retry logic
5. **Catch async errors** with `asyncHandler`
6. **Log with levels**: Success (✅), Warning (⚠️), Error (❌)

## Testing

Run the comprehensive test suite:

```bash
# Run all tests
npm test -- validation.test.ts

# Run with coverage
npm test -- --coverage validation.test.ts

# Run in watch mode
npm test -- --watch validation.test.ts
```

Expected output:
```
✅ YouTube URL: 9/9 passed
✅ Script Validation: 5/5 passed
✅ Timestamps: 6/6 passed
✅ Segments: 4/4 passed
✅ API Keys: 5/5 passed
✅ Utilities: 9/9 passed

Total: 38/38 tests passed (100%)
```

## Performance Considerations

- **YouTube validation**: ~1ms (regex only)
- **File validation**: ~10-50ms (file I/O + ffprobe)
- **Script parsing**: ~5-20ms (string processing)
- **Timestamp conversion**: ~1ms (arithmetic)
- **Segment extraction**: ~50-200ms (regex on large texts)

## Security Considerations

1. **URL Validation**: Prevents injection attacks via URL parameters
2. **File Upload**: Validates extension, size, and actual file type
3. **Filename Sanitization**: Prevents path traversal attacks
4. **API Key Format**: Basic format validation before use
5. **JSON Parsing**: Safe parsing with error recovery

## Future Enhancements

- [ ] Rate limiting per API endpoint
- [ ] Cache validation results
- [ ] Async file validation with streaming
- [ ] Machine learning-based spam detection
- [ ] Advanced video format detection
- [ ] Timestamp extraction from video metadata
- [ ] Segment optimization algorithm
- [ ] Performance profiling

## Troubleshooting

### "ffprobe not available"
Install ffmpeg:
```bash
# Windows (with Chocolatey)
choco install ffmpeg

# macOS
brew install ffmpeg

# Linux
sudo apt-get install ffmpeg
```

### "API key validation failed"
Check:
- Key format is correct
- Key is not expired
- Key has necessary permissions
- Network connection is available

### "Video validation timeout"
The video file may be:
- Corrupted or invalid format
- Very large or complex codec
- On slow storage

## License

Part of AI Video Maker application. See main LICENSE file.
