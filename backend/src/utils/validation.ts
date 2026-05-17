/**
 * Comprehensive Input Validation Utilities
 * Handles YouTube URLs, file uploads, scripts, and timestamps
 */

import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

/**
 * Validation Result Type
 */
export interface ValidationResult {
    isValid: boolean;
    error: string | null;
    warning?: string | null;
    data?: any;
}

/**
 * ============================================
 * YOUTUBE URL VALIDATION
 * ============================================
 */

/**
 * Validate YouTube URL with support for multiple formats
 * Formats: youtube.com/watch?v=, youtu.be/, youtube.com/shorts/
 */
export function validateYoutubeUrl(url: string): ValidationResult {
    // Check for None or empty
    if (!url || typeof url !== 'string') {
        return {
            isValid: false,
            error: 'URL cannot be empty or null'
        };
    }

    // Remove whitespace
    url = url.trim();

    // Valid YouTube patterns
    const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)[a-zA-Z0-9_-]{11}(\?.*)?$/;

    if (!youtubeRegex.test(url)) {
        return {
            isValid: false,
            error: 'Invalid YouTube URL format. Expected: youtube.com/watch?v=VIDEO_ID or youtu.be/VIDEO_ID or youtube.com/shorts/VIDEO_ID'
        };
    }

    // Check for playlist URLs (not supported)
    if (url.includes('list=')) {
        return {
            isValid: false,
            error: 'Playlist URLs not supported. Please provide a single video URL'
        };
    }

    // Check for live streams
    if (url.includes('/live/')) {
        return {
            isValid: false,
            error: 'Live stream URLs not supported. Only recorded videos can be analyzed'
        };
    }

    return {
        isValid: true,
        error: null,
        data: { url }
    };
}

/**
 * ============================================
 * FILE UPLOAD VALIDATION
 * ============================================
 */

export interface FileValidationOptions {
    maxSizeMb?: number;
    minSizeMb?: number;
    allowedExtensions?: string[];
    validateVideo?: boolean;
}

const DEFAULT_FILE_OPTIONS: FileValidationOptions = {
    maxSizeMb: 500,
    minSizeMb: 0.1,
    allowedExtensions: ['.mp4', '.avi', '.mov', '.mkv', '.webm', '.flv', '.m4v', '.3gp'],
    validateVideo: true
};

/**
 * Validate uploaded video file
 */
export async function validateUploadedFile(
    filePath: string,
    options: FileValidationOptions = {}
): Promise<ValidationResult> {
    const opts = { ...DEFAULT_FILE_OPTIONS, ...options };

    // 1. Check if file exists
    if (!filePath || !fs.existsSync(filePath)) {
        return {
            isValid: false,
            error: `File not found: ${filePath}`
        };
    }

    // 2. Validate file extension
    const fileExt = path.extname(filePath).toLowerCase();
    if (!opts.allowedExtensions?.includes(fileExt)) {
        return {
            isValid: false,
            error: `Unsupported file type: ${fileExt}. Allowed: ${opts.allowedExtensions?.join(', ')}`
        };
    }

    // 3. Check file size
    try {
        const stats = fs.statSync(filePath);
        const fileSizeMb = stats.size / (1024 * 1024);

        if (fileSizeMb > (opts.maxSizeMb || 500)) {
            return {
                isValid: false,
                error: `File too large: ${fileSizeMb.toFixed(1)}MB. Maximum: ${opts.maxSizeMb}MB`
            };
        }

        if (fileSizeMb < (opts.minSizeMb || 0.1)) {
            return {
                isValid: false,
                error: `File too small: ${fileSizeMb.toFixed(1)}MB. Minimum: ${opts.minSizeMb}MB`
            };
        }
    } catch (error) {
        return {
            isValid: false,
            error: `Failed to read file: ${(error as any).message}`
        };
    }

    // 4. Validate video file if requested
    if (opts.validateVideo) {
        try {
            const videoValidation = validateVideoFile(filePath);
            if (!videoValidation.isValid) {
                return videoValidation;
            }
        } catch (error) {
            return {
                isValid: false,
                error: `Video validation error: ${(error as any).message}`
            };
        }
    }

    return {
        isValid: true,
        error: null,
        data: {
            filePath,
            extension: fileExt,
            sizeMb: (fs.statSync(filePath).size / (1024 * 1024)).toFixed(2)
        }
    };
}

/**
 * Validate that a file is actually a valid video (using ffprobe)
 */
export function validateVideoFile(filePath: string): ValidationResult {
    try {
        // Check if ffprobe is available
        const result = execSync(
            `ffprobe -v error -show_entries format=duration,nb_frames -of default=noprint_wrappers=1 "${filePath}"`,
            { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'pipe'] }
        );

        if (!result || result.trim() === '') {
            return {
                isValid: false,
                error: 'Failed to extract video information. File may be corrupted.'
            };
        }

        // Parse duration
        const durationMatch = result.match(/duration=([0-9.]+)/);
        if (!durationMatch || !durationMatch[1]) {
            return {
                isValid: false,
                error: 'Unable to determine video duration'
            };
        }

        const duration = parseFloat(durationMatch[1]);

        // Check minimum duration
        if (duration < 1) {
            return {
                isValid: false,
                error: 'Video too short. Minimum: 1 second'
            };
        }

        // Check maximum duration (12 hours)
        if (duration > 43200) {
            return {
                isValid: false,
                error: `Video too long: ${(duration / 60).toFixed(1)} minutes. Maximum: 720 minutes (12 hours)`
            };
        }

        return {
            isValid: true,
            error: null,
            data: {
                durationSeconds: duration,
                durationFormatted: formatDuration(duration)
            }
        };
    } catch (error) {
        return {
            isValid: false,
            error: `ffprobe not available or video corrupted. Install ffmpeg to enable video validation.`
        };
    }
}

/**
 * ============================================
 * SCRIPT INPUT VALIDATION
 * ============================================
 */

export interface ScriptValidationOptions {
    minCharacters?: number;
    maxCharacters?: number;
    minSegments?: number;
    maxSegments?: number;
    minSegmentLength?: number;
    maxSegmentLength?: number;
}

const DEFAULT_SCRIPT_OPTIONS: ScriptValidationOptions = {
    minCharacters: 50,
    maxCharacters: 50000,
    minSegments: 3,
    maxSegments: 100,
    minSegmentLength: 10,
    maxSegmentLength: 2000
};

/**
 * Parse and validate script input
 */
export function parseAndValidateScript(
    scriptText: string,
    options: ScriptValidationOptions = {}
): ValidationResult {
    const opts = { ...DEFAULT_SCRIPT_OPTIONS, ...options };

    // 1. Check for empty or None
    if (!scriptText || typeof scriptText !== 'string') {
        return {
            isValid: false,
            error: 'Script cannot be empty or null'
        };
    }

    // 2. Remove extra whitespace
    scriptText = scriptText.trim();

    // 3. Check minimum length
    if (scriptText.length < (opts.minCharacters || 50)) {
        return {
            isValid: false,
            error: `Script too short: ${scriptText.length} characters. Minimum: ${opts.minCharacters} characters`
        };
    }

    // 4. Check maximum length
    if (scriptText.length > (opts.maxCharacters || 50000)) {
        return {
            isValid: false,
            error: `Script too long: ${scriptText.length} characters. Maximum: ${opts.maxCharacters} characters`
        };
    }

    // 5. Normalize line endings and extra whitespace
    scriptText = scriptText.replace(/\r\n/g, '\n');
    scriptText = scriptText.replace(/\n{3,}/g, '\n\n'); // Max 2 consecutive newlines

    // 6. Split into segments (by double newline or single newline)
    let segments = scriptText
        .split('\n\n')
        .map(s => s.trim())
        .filter(s => s.length > 0);

    // If no paragraphs, try splitting by single newline
    if (segments.length < 2) {
        segments = scriptText
            .split('\n')
            .map(s => s.trim())
            .filter(s => s.length > (opts.minSegmentLength || 10));
    }

    // If still too few, try splitting by sentences
    if (segments.length < 2) {
        segments = scriptText
            .split(/(?<=[.!?])\s+/)
            .map(s => s.trim())
            .filter(s => s.length > (opts.minSegmentLength || 10));
    }

    // 7. Validate segment count
    if (segments.length < (opts.minSegments || 3)) {
        return {
            isValid: false,
            error: `Script must have at least ${opts.minSegments} segments. Found: ${segments.length}`
        };
    }

    if (segments.length > (opts.maxSegments || 100)) {
        return {
            isValid: false,
            error: `Too many segments: ${segments.length}. Maximum: ${opts.maxSegments}`
        };
    }

    // 8. Validate individual segments
    for (let i = 0; i < segments.length; i++) {
        const seg = segments[i];

        if (seg.length < (opts.minSegmentLength || 10)) {
            return {
                isValid: false,
                error: `Segment ${i + 1} too short: ${seg.length} characters. Minimum: ${opts.minSegmentLength} characters`
            };
        }

        if (seg.length > (opts.maxSegmentLength || 2000)) {
            return {
                isValid: false,
                error: `Segment ${i + 1} too long: ${seg.length} characters. Maximum: ${opts.maxSegmentLength} characters`
            };
        }
    }

    return {
        isValid: true,
        error: null,
        data: {
            segments,
            segmentCount: segments.length,
            totalLength: scriptText.length,
            averageSegmentLength: (scriptText.length / segments.length).toFixed(0)
        }
    };
}

/**
 * ============================================
 * TIMESTAMP VALIDATION & CONVERSION
 * ============================================
 */

/**
 * Convert timestamp string to seconds
 * Supports: SS, MM:SS, HH:MM:SS, MM:SS.mmm
 */
export function timestampToSeconds(timestamp: string): ValidationResult {
    if (!timestamp || typeof timestamp !== 'string') {
        return {
            isValid: false,
            error: 'Timestamp cannot be empty or null'
        };
    }

    timestamp = timestamp.trim();

    try {
        // Handle decimal seconds (e.g., "45.5")
        if (!timestamp.includes(':') && /^[0-9.]+$/.test(timestamp)) {
            const seconds = parseFloat(timestamp);

            if (isNaN(seconds)) {
                return { isValid: false, error: `Invalid number format: ${timestamp}` };
            }

            if (seconds < 0) {
                return { isValid: false, error: 'Timestamp cannot be negative' };
            }

            if (seconds > 86400) {
                // 24 hours
                return { isValid: false, error: `Timestamp too large: ${seconds}s (max 86400s / 24 hours)` };
            }

            return {
                isValid: true,
                error: null,
                data: { seconds, formatted: formatDuration(seconds) }
            };
        }

        // Split by colon
        const parts = timestamp.split(':');

        let seconds: number;

        if (parts.length === 1) {
            // Just seconds: "45"
            seconds = parseFloat(parts[0]);
        } else if (parts.length === 2) {
            // MM:SS or M:SS: "12:45"
            const minutes = parseInt(parts[0], 10);
            const secs = parseFloat(parts[1]);

            if (isNaN(minutes) || isNaN(secs)) {
                return { isValid: false, error: `Invalid timestamp format: ${timestamp}` };
            }

            seconds = minutes * 60 + secs;
        } else if (parts.length === 3) {
            // HH:MM:SS or H:MM:SS: "1:23:45"
            const hours = parseInt(parts[0], 10);
            const minutes = parseInt(parts[1], 10);
            const secs = parseFloat(parts[2]);

            if (isNaN(hours) || isNaN(minutes) || isNaN(secs)) {
                return { isValid: false, error: `Invalid timestamp format: ${timestamp}` };
            }

            seconds = hours * 3600 + minutes * 60 + secs;
        } else {
            return { isValid: false, error: `Invalid timestamp format: ${timestamp}` };
        }

        // Validate result
        if (isNaN(seconds)) {
            return { isValid: false, error: `Invalid timestamp format: ${timestamp}` };
        }

        if (seconds < 0) {
            return { isValid: false, error: 'Timestamp cannot be negative' };
        }

        if (seconds > 86400) {
            // 24 hours
            return { isValid: false, error: `Timestamp too large: ${seconds}s (max 86400s / 24 hours)` };
        }

        return {
            isValid: true,
            error: null,
            data: { seconds, formatted: formatDuration(seconds) }
        };
    } catch (error) {
        return {
            isValid: false,
            error: `Timestamp conversion error: ${(error as any).message}`
        };
    }
}

/**
 * Convert seconds to timestamp string (HH:MM:SS or MM:SS)
 */
export function secondsToTimestamp(seconds: number, includeHours: boolean = false): string {
    if (seconds < 0) seconds = 0;

    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.round((seconds % 1) * 1000);

    if (includeHours || hours > 0) {
        return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }

    return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}${ms > 0 ? '.' + Math.round(ms / 100) : ''}`;
}

/**
 * ============================================
 * HELPER FUNCTIONS
 * ============================================
 */

/**
 * Format seconds to human-readable duration
 */
export function formatDuration(seconds: number): string {
    if (isNaN(seconds) || seconds < 0) return '0:00';

    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);

    if (hours > 0) {
        return `${hours}h ${minutes}m ${secs}s`;
    }

    if (minutes > 0) {
        return `${minutes}m ${secs}s`;
    }

    return `${secs}s`;
}

/**
 * Parse JSON safely with error handling
 */
export function parseJsonSafe(jsonString: string): ValidationResult {
    try {
        const data = JSON.parse(jsonString);
        return {
            isValid: true,
            error: null,
            data
        };
    } catch (error) {
        return {
            isValid: false,
            error: `JSON parse error: ${(error as any).message}`
        };
    }
}

/**
 * Sanitize filename to prevent security issues
 */
export function sanitizeFilename(filename: string, maxLength: number = 200): string {
    // Remove path traversal attempts
    filename = filename.replace(/\.\./g, '');
    filename = filename.replace(/[/\\]/g, '');

    // Keep only safe characters
    filename = filename.replace(/[^a-zA-Z0-9._\- ]/g, '');

    // Limit length
    filename = filename.substring(0, maxLength);

    // Trim whitespace
    filename = filename.trim();

    return filename || 'file';
}

/**
 * Check if API key format is valid (basic check)
 */
export function validateApiKeyFormat(apiKey: string, minLength: number = 20): ValidationResult {
    if (!apiKey || typeof apiKey !== 'string') {
        return {
            isValid: false,
            error: 'API key cannot be empty'
        };
    }

    const key = apiKey.trim();

    if (key.length < minLength) {
        return {
            isValid: false,
            error: `API key too short: ${key.length} characters. Minimum: ${minLength} characters`
        };
    }

    // Basic format check (should be alphanumeric or common separators)
    if (!/^[a-zA-Z0-9_\-\.]+$/.test(key)) {
        return {
            isValid: false,
            error: 'API key contains invalid characters'
        };
    }

    return {
        isValid: true,
        error: null,
        data: {
            keyLength: key.length,
            preview: key.substring(0, 10) + '...' + key.substring(key.length - 5)
        }
    };
}

/**
 * Validate email address
 */
export function validateEmail(email: string): ValidationResult {
    if (!email || typeof email !== 'string') {
        return {
            isValid: false,
            error: 'Email cannot be empty'
        };
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email.trim())) {
        return {
            isValid: false,
            error: 'Invalid email format'
        };
    }

    return {
        isValid: true,
        error: null,
        data: { email: email.trim() }
    };
}

/**
 * Test helper: Run all tests
 */
export function runValidationTests(): void {
    console.log('🧪 Running validation tests...\n');

    // YouTube URL tests
    console.log('📺 YouTube URL Validation Tests:');
    const urlTests = [
        'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        'https://youtu.be/dQw4w9WgXcQ',
        'https://youtube.com/shorts/abc123def45',
        'www.youtube.com/watch?v=test',
        'https://youtube.com/watch?v=',
        'https://youtube.com/watch?v=abc&list=PLxxx',
        '',
        null
    ];

    urlTests.forEach((url: any) => {
        const result = validateYoutubeUrl(url);
        console.log(`  ${result.isValid ? '✅' : '❌'} ${url}: ${result.error || 'Valid'}`);
    });

    // Timestamp tests
    console.log('\n⏱️  Timestamp Conversion Tests:');
    const timestampTests = ['45', '1:30', '1:23:45', '12:45.5', '-5', 'invalid'];

    timestampTests.forEach((ts) => {
        const result = timestampToSeconds(ts);
        console.log(
            `  ${result.isValid ? '✅' : '❌'} "${ts}": ${
                result.isValid ? `${result.data?.seconds}s (${result.data?.formatted})` : result.error
            }`
        );
    });

    console.log('\n✅ Validation tests complete');
}
