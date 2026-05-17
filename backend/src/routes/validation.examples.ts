/**
 * INTEGRATION EXAMPLES
 * Shows how to integrate validation utilities into existing routes
 * Copy patterns from here into your actual route files
 */

import { Router, Request, Response } from 'express';
import {
    validateYoutubeUrl,
    validateUploadedFile,
    parseAndValidateScript,
    timestampToSeconds,
    validateApiKeyFormat,
    formatDuration
} from '../utils/validation';
import {
    extractSegmentsFromText,
    filterOverlappingSegments,
    getSegmentStats
} from '../utils/segments';
import {
    sendSuccess,
    sendError,
    asyncHandler,
    logSuccess,
    logError,
    ApiKeyError,
    TimeoutError
} from '../utils/errorHandler';

const router = Router();

/**
 * ============================================
 * EXAMPLE 1: YouTube Analysis with Validation
 * ============================================
 */

/**
 * POST /api/analyze-youtube
 * Body: { youtubeUrl: string }
 * 
 * This example shows:
 * - URL validation
 * - Error handling with specific messages
 * - Result formatting
 */
router.post('/analyze-youtube', asyncHandler(async (req: Request, res: Response) => {
    const { youtubeUrl } = req.body;

    // 1. VALIDATE INPUT
    if (!youtubeUrl) {
        return sendError(res, 'YouTube URL is required', 400);
    }

    const urlValidation = validateYoutubeUrl(youtubeUrl);
    if (!urlValidation.isValid) {
        return sendError(res, urlValidation.error || 'Invalid YouTube URL', 400);
    }

    const cleanUrl = urlValidation.data.url;
    logSuccess('/analyze-youtube', 'URL validated', { url: cleanUrl });

    try {
        // 2. PROCESS VIDEO
        // ... call your analysis service ...
        // const analysis = await youtubeAnalysisService.analyze(cleanUrl);

        const mockAnalysis = `
            0:00-0:15: Introduction to the topic
            0:15-1:30: Key concept explanation
            1:30-3:00: Detailed demonstration
            3:00-3:45: Summary and conclusion
        `;

        // 3. EXTRACT SEGMENTS
        const segmentExtraction = extractSegmentsFromText(mockAnalysis, 225);
        if (!segmentExtraction.isValid) {
            logError('/analyze-youtube', 'Segment extraction failed', segmentExtraction.error || '');
            return sendError(res, 'Failed to extract segments from analysis', 400);
        }

        let segments = segmentExtraction.data.segments;
        segments = filterOverlappingSegments(segments);

        const stats = getSegmentStats(segments);

        // 4. RETURN RESULT
        return sendSuccess(res, {
            url: cleanUrl,
            segments: segments,
            statistics: stats
        }, 'YouTube analysis completed successfully');

    } catch (error) {
        logError('/analyze-youtube', 'Processing failed', error as Error);

        if (error instanceof TimeoutError) {
            return sendError(res, 'Analysis timeout. Video may be too long.', 504);
        }

        return sendError(res, 'Failed to analyze YouTube video', 500);
    }
}));

/**
 * ============================================
 * EXAMPLE 2: Script Generation with Validation
 * ============================================
 */

/**
 * POST /api/generate-script
 * Body: { script: string, category: string }
 * 
 * This example shows:
 * - Script validation with segment parsing
 * - Multiple validation checks
 * - Detailed response with parsed data
 */
router.post('/generate-script', asyncHandler(async (req: Request, res: Response) => {
    const { script, category } = req.body;

    // 1. BASIC VALIDATION
    if (!script) {
        return sendError(res, 'Script content is required', 400);
    }

    if (!category) {
        return sendError(res, 'Category is required', 400);
    }

    // 2. VALIDATE SCRIPT CONTENT
    const scriptValidation = parseAndValidateScript(script);
    if (!scriptValidation.isValid) {
        return sendError(res, scriptValidation.error || 'Invalid script', 400);
    }

    const { segments, segmentCount, totalLength } = scriptValidation.data;

    logSuccess('/generate-script', 'Script validated', {
        category,
        segments: segmentCount,
        characters: totalLength
    });

    try {
        // 3. PROCESS SCRIPT
        // ... call your processing service ...
        // const result = await scriptProcessingService.process(segments, category);

        // 4. RETURN RESULT
        return sendSuccess(res, {
            category,
            segments: segments,
            metadata: {
                segmentCount: segmentCount,
                totalCharacters: totalLength,
                averageSegmentLength: parseInt(scriptValidation.data.averageSegmentLength)
            }
        }, 'Script generated successfully');

    } catch (error) {
        logError('/generate-script', 'Generation failed', error as Error);
        return sendError(res, 'Failed to generate script', 500);
    }
}));

/**
 * ============================================
 * EXAMPLE 3: File Upload with Validation
 * ============================================
 */

/**
 * POST /api/upload-video
 * FormData: { video: File }
 * 
 * This example shows:
 * - File upload validation
 * - Size and format checking
 * - Video codec validation
 */
router.post('/upload-video', asyncHandler(async (req: Request, res: Response) => {
    // 1. CHECK IF FILE PROVIDED
    const files = req.files as any;
    if (!files || !files.video) {
        return sendError(res, 'No video file provided', 400);
    }

    const file = files.video as any;

    // 2. VALIDATE FILE
    const fileValidation = await validateUploadedFile(file.tempFilePath, {
        maxSizeMb: 500,
        minSizeMb: 0.1,
        validateVideo: true
    });

    if (!fileValidation.isValid) {
        return sendError(res, fileValidation.error || 'File validation failed', 400);
    }

    const { filePath, extension, sizeMb } = fileValidation.data;

    logSuccess('/upload-video', 'File validated', {
        name: file.name,
        size: sizeMb,
        format: extension
    });

    try {
        // 3. STORE OR PROCESS FILE
        // ... copy file to permanent location, create database entry, etc ...

        // 4. RETURN RESULT
        return sendSuccess(res, {
            filename: file.name,
            filePath: filePath,
            format: extension,
            sizeMb: parseFloat(sizeMb),
            uploadedAt: new Date().toISOString()
        }, 'Video uploaded successfully');

    } catch (error) {
        logError('/upload-video', 'Upload processing failed', error as Error);
        return sendError(res, 'Failed to process uploaded video', 500);
    }
}));

/**
 * ============================================
 * EXAMPLE 4: Timestamp-based Segment Editing
 * ============================================
 */

/**
 * POST /api/create-segment
 * Body: { videoPath: string, startTime: string, endTime: string, description: string, importance: number }
 * 
 * This example shows:
 * - Timestamp validation
 * - Segment creation with all validations
 * - User-friendly error messages
 */
router.post('/create-segment', asyncHandler(async (req: Request, res: Response) => {
    const { videoPath, startTime, endTime, description, importance } = req.body;

    // 1. VALIDATE INPUTS
    if (!videoPath) {
        return sendError(res, 'Video path is required', 400);
    }

    if (!startTime) {
        return sendError(res, 'Start time is required (format: MM:SS)', 400);
    }

    if (!endTime) {
        return sendError(res, 'End time is required (format: MM:SS)', 400);
    }

    // 2. VALIDATE TIMESTAMPS
    const startConversion = timestampToSeconds(startTime);
    if (!startConversion.isValid) {
        return sendError(res, `Invalid start time: ${startConversion.error}`, 400);
    }

    const endConversion = timestampToSeconds(endTime);
    if (!endConversion.isValid) {
        return sendError(res, `Invalid end time: ${endConversion.error}`, 400);
    }

    const startSecs = startConversion.data?.seconds || 0;
    const endSecs = endConversion.data?.seconds || 0;

    // 3. VALIDATE SEGMENT LOGIC
    if (startSecs >= endSecs) {
        return sendError(res, `Start time (${startTime}) must be before end time (${endTime})`, 400);
    }

    const duration = endSecs - startSecs;
    if (duration < 1) {
        return sendError(res, `Segment too short: ${duration}s. Minimum: 1 second`, 400);
    }

    if (duration > 3600) {
        return sendError(res, `Segment too long: ${formatDuration(duration)}. Maximum: 1 hour`, 400);
    }

    logSuccess('/create-segment', 'Segment validated', {
        duration: formatDuration(duration),
        importance: importance || 5
    });

    try {
        // 4. CREATE SEGMENT
        // ... call your segment service ...

        return sendSuccess(res, {
            videoPath,
            startTime,
            endTime,
            startSeconds: startSecs,
            endSeconds: endSecs,
            durationSeconds: duration,
            durationFormatted: formatDuration(duration),
            description,
            importance: importance || 5,
            createdAt: new Date().toISOString()
        }, 'Segment created successfully');

    } catch (error) {
        logError('/create-segment', 'Segment creation failed', error as Error);
        return sendError(res, 'Failed to create segment', 500);
    }
}));

/**
 * ============================================
 * EXAMPLE 5: API Configuration with Key Validation
 * ============================================
 */

/**
 * POST /api/configure-api
 * Body: { service: string, apiKey: string }
 * 
 * This example shows:
 * - API key format validation
 * - Service-specific validation
 * - Secure key handling
 */
router.post('/configure-api', asyncHandler(async (req: Request, res: Response) => {
    const { service, apiKey } = req.body;

    // 1. VALIDATE INPUTS
    if (!service) {
        return sendError(res, 'Service name is required', 400);
    }

    if (!apiKey) {
        return sendError(res, 'API key is required', 400);
    }

    // 2. VALIDATE API KEY FORMAT
    const keyValidation = validateApiKeyFormat(apiKey, 20);
    if (!keyValidation.isValid) {
        return sendError(res, keyValidation.error || 'Invalid API key format', 400);
    }

    logSuccess('/configure-api', 'API key validated', {
        service,
        keyLength: keyValidation.data?.keyLength
    });

    try {
        // 3. TEST API CONNECTION
        // ... call your API test service ...
        // const testResult = await apiTestService.test(service, apiKey);
        // if (!testResult.success) {
        //     return sendError(res, `API test failed: ${testResult.error}`, 400);
        // }

        // 4. STORE KEY SECURELY
        // ... encrypt and store in database ...
        // await credentialManager.store(service, apiKey);

        return sendSuccess(res, {
            service,
            configured: true,
            message: `${service} API configured successfully`,
            testedAt: new Date().toISOString()
        }, 'API configuration saved');

    } catch (error) {
        logError('/configure-api', 'Configuration failed', error as Error);

        if (error instanceof ApiKeyError) {
            return sendError(res, error.message, 401);
        }

        return sendError(res, 'Failed to configure API', 500);
    }
}));

/**
 * ============================================
 * EXAMPLE 6: Batch Validation
 * ============================================
 */

/**
 * POST /api/validate-batch
 * Body: { items: { type: string, value: string }[] }
 * 
 * This example shows:
 * - Validating multiple items
 * - Reporting multiple errors
 * - Partial success handling
 */
router.post('/validate-batch', asyncHandler(async (req: Request, res: Response) => {
    const { items } = req.body;

    if (!items || !Array.isArray(items)) {
        return sendError(res, 'Items must be an array', 400);
    }

    const results = [];
    let allValid = true;

    for (let i = 0; i < items.length; i++) {
        const item = items[i];
        let validation;

        switch (item.type) {
            case 'youtube-url':
                validation = validateYoutubeUrl(item.value);
                break;
            case 'timestamp':
                validation = timestampToSeconds(item.value);
                break;
            case 'api-key':
                validation = validateApiKeyFormat(item.value);
                break;
            default:
                validation = { isValid: false, error: `Unknown type: ${item.type}` };
        }

        results.push({
            index: i,
            type: item.type,
            value: item.type === 'api-key' ? '***hidden***' : item.value,
            valid: validation.isValid,
            error: validation.error,
            data: validation.data
        });

        if (!validation.isValid) {
            allValid = false;
        }
    }

    return sendSuccess(res, {
        total: items.length,
        valid: results.filter(r => r.valid).length,
        invalid: results.filter(r => !r.valid).length,
        allValid,
        results
    }, allValid ? 'All items valid' : 'Some items failed validation');
}));

/**
 * ============================================
 * USAGE NOTES
 * ============================================
 *
 * 1. Import validation functions at the top of your route file:
 *    import { validateYoutubeUrl, ... } from '../utils/validation';
 *    import { sendSuccess, sendError, asyncHandler, ... } from '../utils/errorHandler';
 *
 * 2. Use asyncHandler wrapper for all route handlers:
 *    router.post('/endpoint', asyncHandler(async (req, res) => { ... }));
 *
 * 3. Validate ALL user input BEFORE processing:
 *    - Check for required fields first
 *    - Use specific validation functions
 *    - Return clear error messages
 *
 * 4. Use sendSuccess/sendError for consistent responses:
 *    - sendSuccess(res, data, message, statusCode)
 *    - sendError(res, error, statusCode, context)
 *
 * 5. Log at appropriate levels:
 *    - logSuccess() for completed actions
 *    - logWarning() for edge cases
 *    - logError() for failures
 *
 * 6. Handle errors gracefully:
 *    - Specific error messages for users
 *    - Detailed logging for debugging
 *    - Appropriate HTTP status codes
 *
 * 7. Test all endpoints thoroughly:
 *    - Valid inputs
 *    - Invalid inputs
 *    - Edge cases
 *    - Error conditions
 */

export default router;
