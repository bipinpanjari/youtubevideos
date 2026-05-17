/**
 * Video Segment & Editing Utilities
 * Handles timestamp-based segment extraction and validation
 */

import { ValidationResult, secondsToTimestamp, formatDuration } from './validation';

/**
 * Video segment representation
 */
export interface VideoSegment {
    startTime: string; // MM:SS or HH:MM:SS
    endTime: string;
    startSeconds: number; // Normalized to seconds
    endSeconds: number;
    description: string;
    importance: number; // 1-10 scale
    reason?: string;
    duration?: number; // Calculated duration in seconds
}

/**
 * ============================================
 * TIMESTAMP & SEGMENT VALIDATION
 * ============================================
 */

/**
 * Validate a video segment
 */
export function validateSegment(segment: any): ValidationResult {
    // Check required fields
    const required = ['startTime', 'endTime', 'description'];
    for (const field of required) {
        if (!(field in segment)) {
            return {
                isValid: false,
                error: `Segment missing required field: ${field}`
            };
        }
    }

    // Validate timestamps
    const startResult = validateTimestamp(segment.startTime);
    if (!startResult.isValid) {
        return {
            isValid: false,
            error: `Invalid start time: ${startResult.error}`
        };
    }

    const endResult = validateTimestamp(segment.endTime);
    if (!endResult.isValid) {
        return {
            isValid: false,
            error: `Invalid end time: ${endResult.error}`
        };
    }

    const startSecs = startResult.data?.seconds || 0;
    const endSecs = endResult.data?.seconds || 0;

    // Validate time order
    if (startSecs >= endSecs) {
        return {
            isValid: false,
            error: `Start time (${segment.startTime}) must be before end time (${segment.endTime})`
        };
    }

    // Validate duration
    const duration = endSecs - startSecs;
    if (duration < 1) {
        return {
            isValid: false,
            error: `Segment too short: ${duration}s. Minimum: 1 second`
        };
    }

    if (duration > 3600) {
        // 1 hour
        return {
            isValid: false,
            error: `Segment too long: ${formatDuration(duration)}. Maximum: 1 hour`
        };
    }

    // Validate description
    if (!segment.description || segment.description.length < 5) {
        return {
            isValid: false,
            error: `Description too short: "${segment.description}". Minimum: 5 characters`
        };
    }

    if (segment.description.length > 500) {
        return {
            isValid: false,
            error: `Description too long: ${segment.description.length} characters. Maximum: 500`
        };
    }

    // Validate importance if present
    if ('importance' in segment) {
        const imp = segment.importance;
        if (typeof imp !== 'number' || imp < 1 || imp > 10 || !Number.isInteger(imp)) {
            return {
                isValid: false,
                error: `Invalid importance: ${imp}. Must be integer between 1-10`
            };
        }
    }

    return {
        isValid: true,
        error: null,
        data: {
            startSeconds: startSecs,
            endSeconds: endSecs,
            duration,
            importance: segment.importance || 5
        }
    };
}

/**
 * Validate timestamp format
 */
export function validateTimestamp(timestamp: string): ValidationResult {
    if (!timestamp || typeof timestamp !== 'string') {
        return {
            isValid: false,
            error: 'Timestamp cannot be empty'
        };
    }

    timestamp = timestamp.trim();

    const timestampRegex = /^(\d{1,2}:)?\d{1,2}:\d{1,2}(\.\d{1,3})?$/;

    if (!timestampRegex.test(timestamp)) {
        return {
            isValid: false,
            error: `Invalid timestamp format: "${timestamp}". Use MM:SS or HH:MM:SS`
        };
    }

    // Convert to seconds to validate range
    const parts = timestamp.split(':');
    let seconds: number;

    try {
        if (parts.length === 2) {
            const m = parseInt(parts[0], 10);
            const s = parseFloat(parts[1]);
            seconds = m * 60 + s;
        } else {
            const h = parseInt(parts[0], 10);
            const m = parseInt(parts[1], 10);
            const s = parseFloat(parts[2]);
            seconds = h * 3600 + m * 60 + s;
        }

        if (seconds < 0 || seconds > 86400) {
            return {
                isValid: false,
                error: `Timestamp out of range: ${seconds}s (max 86400s / 24 hours)`
            };
        }
    } catch (error) {
        return {
            isValid: false,
            error: `Failed to parse timestamp: ${(error as any).message}`
        };
    }

    return {
        isValid: true,
        error: null,
        data: { seconds }
    };
}

/**
 * ============================================
 * SEGMENT EXTRACTION & PROCESSING
 * ============================================
 */

/**
 * Extract segments from analysis text using regex
 */
export function extractSegmentsFromText(analysisText: string, videoLength: number): ValidationResult {
    if (!analysisText || analysisText.length < 50) {
        return {
            isValid: false,
            error: 'Analysis text too short or empty'
        };
    }

    const segments: VideoSegment[] = [];

    // Find all timestamps in format MM:SS or HH:MM:SS
    const timestampRegex = /(\d{1,2}:)?\d{2}:\d{2}/g;
    const matches = Array.from(analysisText.matchAll(timestampRegex));

    if (matches.length < 2) {
        return {
            isValid: false,
            error: `Not enough timestamps found: ${matches.length}. Minimum: 2 timestamps required`
        };
    }

    // Create segments from consecutive timestamp pairs
    for (let i = 0; i < matches.length - 1; i += 2) {
        const startMatch = matches[i];
        const endMatch = matches[i + 1];

        if (!startMatch[0] || !endMatch[0]) continue;

        const startTime = startMatch[0];
        const endTime = endMatch[0];

        // Get surrounding context as description
        const contextStart = Math.max(0, startMatch.index! - 100);
        const contextEnd = Math.min(analysisText.length, endMatch.index! + 100);
        const context = analysisText.substring(contextStart, contextEnd).trim();

        // Clean up context (remove timestamps, extra spaces)
        const description = context
            .replace(/(\d{1,2}:)?\d{2}:\d{2}/g, '')
            .replace(/\s+/g, ' ')
            .trim()
            .substring(0, 200);

        // Validate this segment
        const segment = {
            startTime,
            endTime,
            description: description || 'Segment extracted from analysis',
            importance: 7,
            reason: 'Extracted from timestamp'
        };

        const validation = validateSegment(segment);
        if (validation.isValid && validation.data) {
            segments.push({
                startTime,
                endTime,
                startSeconds: validation.data.startSeconds,
                endSeconds: validation.data.endSeconds,
                description,
                importance: 7,
                duration: validation.data.duration
            });
        }
    }

    if (segments.length === 0) {
        return {
            isValid: false,
            error: 'No valid segments could be extracted from timestamps'
        };
    }

    // Filter overlapping segments and sort
    const filtered = filterOverlappingSegments(segments);

    return {
        isValid: true,
        error: null,
        data: {
            segments: filtered,
            count: filtered.length,
            totalDuration: filtered.reduce((sum, s) => sum + (s.duration || 0), 0)
        }
    };
}

/**
 * Remove overlapping segments, keeping higher importance ones
 */
export function filterOverlappingSegments(segments: VideoSegment[]): VideoSegment[] {
    if (segments.length <= 1) return segments;

    // Sort by start time
    const sorted = [...segments].sort((a, b) => a.startSeconds - b.startSeconds);

    const filtered: VideoSegment[] = [];

    for (const segment of sorted) {
        let overlaps = false;

        for (const existing of filtered) {
            // Check for overlap
            if (
                (segment.startSeconds < existing.endSeconds && segment.endSeconds > existing.startSeconds)
            ) {
                overlaps = true;

                // Replace if current segment has higher importance
                if (segment.importance > existing.importance) {
                    const idx = filtered.indexOf(existing);
                    filtered[idx] = segment;
                }
                break;
            }
        }

        if (!overlaps) {
            filtered.push(segment);
        }
    }

    return filtered;
}

/**
 * Sort segments by time and ensure no gaps larger than threshold
 */
export function validateSegmentSequence(
    segments: VideoSegment[],
    maxGapSeconds: number = 300
): ValidationResult {
    if (segments.length === 0) {
        return {
            isValid: false,
            error: 'No segments provided'
        };
    }

    // Sort segments
    const sorted = [...segments].sort((a, b) => a.startSeconds - b.startSeconds);

    // Check for gaps
    const gaps: Array<{ between: string; gapSeconds: number }> = [];

    for (let i = 0; i < sorted.length - 1; i++) {
        const gap = sorted[i + 1].startSeconds - sorted[i].endSeconds;

        if (gap > maxGapSeconds) {
            gaps.push({
                between: `${i + 1}-${i + 2}`,
                gapSeconds: gap
            });
        }
    }

    return {
        isValid: gaps.length === 0,
        error: gaps.length > 0 ? `Large gaps detected: ${gaps.map(g => `${g.gapSeconds}s between ${g.between}`).join(', ')}` : null,
        data: {
            segments: sorted,
            gapCount: gaps.length,
            gaps: gaps.length > 0 ? gaps : undefined
        },
        warning: gaps.length > 0 ? `${gaps.length} large gaps detected. Consider filling them.` : undefined
    };
}

/**
 * ============================================
 * SEGMENT MERGING & OPTIMIZATION
 * ============================================
 */

/**
 * Merge nearby segments to avoid too many cuts
 */
export function mergeNearbySegments(
    segments: VideoSegment[],
    minGapSeconds: number = 5
): VideoSegment[] {
    if (segments.length <= 1) return segments;

    const sorted = [...segments].sort((a, b) => a.startSeconds - b.startSeconds);
    const merged: VideoSegment[] = [];

    let current = { ...sorted[0] };

    for (let i = 1; i < sorted.length; i++) {
        const next = sorted[i];
        const gap = next.startSeconds - current.endSeconds;

        if (gap < minGapSeconds) {
            // Merge segments
            current = {
                ...current,
                endTime: next.endTime,
                endSeconds: next.endSeconds,
                description: `${current.description} → ${next.description}`,
                importance: Math.max(current.importance, next.importance),
                duration: (current.duration || 0) + (gap > 0 ? gap : 0) + (next.duration || 0)
            };
        } else {
            // Save current and start new
            merged.push(current);
            current = { ...next };
        }
    }

    // Add last segment
    merged.push(current);

    return merged;
}

/**
 * Calculate total editable content duration
 */
export function calculateEditableDuration(segments: VideoSegment[]): number {
    return segments.reduce((total, seg) => total + (seg.duration || 0), 0);
}

/**
 * Generate segment statistics
 */
export function getSegmentStats(segments: VideoSegment[]) {
    if (segments.length === 0) {
        return {
            count: 0,
            totalDuration: 0,
            averageDuration: 0,
            shortestSegment: null,
            longestSegment: null,
            averageImportance: 0
        };
    }

    const durations = segments.map(s => s.duration || 0);
    const totalDuration = durations.reduce((a, b) => a + b, 0);
    const importances = segments.map(s => s.importance);
    const avgImportance = importances.reduce((a, b) => a + b, 0) / importances.length;

    return {
        count: segments.length,
        totalDuration,
        averageDuration: totalDuration / segments.length,
        shortestSegment: Math.min(...durations),
        longestSegment: Math.max(...durations),
        averageImportance: avgImportance.toFixed(1)
    };
}

/**
 * Test helper
 */
export function runSegmentTests(): void {
    console.log('🧪 Running segment validation tests...\n');

    const testSegments = [
        {
            startTime: '0:00',
            endTime: '1:00',
            description: 'Test segment',
            importance: 8
        },
        {
            startTime: '1:00',
            endTime: '0:30',
            description: 'Invalid order',
            importance: 5
        },
        {
            startTime: '2:00',
            endTime: '2:01',
            description: 'Seg',
            importance: 7
        }
    ];

    testSegments.forEach((seg, idx) => {
        const result = validateSegment(seg);
        console.log(`  ${result.isValid ? '✅' : '❌'} Segment ${idx + 1}: ${result.error || 'Valid'}`);
    });

    console.log('\n✅ Segment tests complete');
}
