/**
 * Comprehensive Validation Test Suite
 * Tests all validation utilities and error handling
 */

import {
    validateYoutubeUrl,
    validateUploadedFile,
    parseAndValidateScript,
    timestampToSeconds,
    secondsToTimestamp,
    validateApiKeyFormat,
    formatDuration,
    sanitizeFilename
} from './validation';

import {
    validateSegment,
    validateTimestamp,
    extractSegmentsFromText,
    filterOverlappingSegments,
    validateSegmentSequence,
    mergeNearbySegments,
    calculateEditableDuration
} from './segments';

/**
 * Test Results Tracking
 */
interface TestResult {
    name: string;
    category: string;
    passed: boolean;
    error?: string;
    duration: number;
}

class ValidationTestSuite {
    private results: TestResult[] = [];
    private startTime: number = 0;

    /**
     * Run all tests
     */
    async runAll(): Promise<void> {
        console.log('🧪 Starting Comprehensive Validation Test Suite\n');
        console.log('═'.repeat(70));

        this.startTime = Date.now();

        // YouTube URL Tests
        await this.testYoutubeUrls();

        // Script Validation Tests
        this.testScriptValidation();

        // Timestamp Tests
        this.testTimestamps();

        // Segment Tests
        this.testSegments();

        // API Key Tests
        this.testApiKeys();

        // Utility Tests
        this.testUtilities();

        // Print summary
        this.printSummary();
    }

    /**
     * YouTube URL Validation Tests
     */
    private async testYoutubeUrls(): Promise<void> {
        console.log('\n📺 YouTube URL Validation Tests');
        console.log('─'.repeat(70));

        const testCases = [
            {
                url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
                shouldPass: true,
                description: 'Standard watch URL'
            },
            {
                url: 'https://youtu.be/dQw4w9WgXcQ',
                shouldPass: true,
                description: 'Short URL'
            },
            {
                url: 'https://youtube.com/shorts/abc123def45',
                shouldPass: true,
                description: 'YouTube Shorts URL'
            },
            {
                url: 'www.youtube.com/watch?v=test',
                shouldPass: false,
                description: 'Missing protocol'
            },
            {
                url: 'https://youtube.com/watch?v=',
                shouldPass: false,
                description: 'Missing video ID'
            },
            {
                url: 'https://youtube.com/watch?v=abc&list=PLxxx',
                shouldPass: false,
                description: 'Playlist URL'
            },
            {
                url: 'https://youtube.com/live/abc123def45',
                shouldPass: false,
                description: 'Live stream URL'
            },
            {
                url: '',
                shouldPass: false,
                description: 'Empty URL'
            },
            {
                url: null as any,
                shouldPass: false,
                description: 'Null URL'
            }
        ];

        for (const test of testCases) {
            const startTime = Date.now();
            const result = validateYoutubeUrl(test.url);
            const duration = Date.now() - startTime;

            const passed = result.isValid === test.shouldPass;
            const status = passed ? '✅' : '❌';

            console.log(`${status} ${test.description}`);
            if (!passed) {
                console.log(`   Expected: ${test.shouldPass}, Got: ${result.isValid}`);
                console.log(`   Message: ${result.error}`);
            }

            this.results.push({
                name: test.description,
                category: 'YouTube URL',
                passed,
                error: !passed ? result.error || 'Unexpected result' : undefined,
                duration
            });
        }
    }

    /**
     * Script Validation Tests
     */
    private testScriptValidation(): void {
        console.log('\n📝 Script Validation Tests');
        console.log('─'.repeat(70));

        const testCases = [
            {
                script: 'This is a valid script with multiple paragraphs.\n\nIt has proper structure and good length for processing.',
                shouldPass: true,
                description: 'Valid script with paragraphs'
            },
            {
                script: 'One. Two. Three. Four. Five. Six.',
                shouldPass: true,
                description: 'Valid script with sentences'
            },
            {
                script: '',
                shouldPass: false,
                description: 'Empty script'
            },
            {
                script: 'Short',
                shouldPass: false,
                description: 'Too short'
            },
            {
                script: 'A'.repeat(51000),
                shouldPass: false,
                description: 'Too long'
            }
        ];

        for (const test of testCases) {
            const startTime = Date.now();
            const result = parseAndValidateScript(test.script);
            const duration = Date.now() - startTime;

            const passed = result.isValid === test.shouldPass;
            const status = passed ? '✅' : '❌';

            console.log(`${status} ${test.description}`);
            if (!passed) {
                console.log(`   Expected: ${test.shouldPass}, Got: ${result.isValid}`);
                console.log(`   Message: ${result.error}`);
            }

            this.results.push({
                name: test.description,
                category: 'Script Validation',
                passed,
                error: !passed ? result.error || 'Unexpected result' : undefined,
                duration
            });
        }
    }

    /**
     * Timestamp Conversion Tests
     */
    private testTimestamps(): void {
        console.log('\n⏱️  Timestamp Conversion Tests');
        console.log('─'.repeat(70));

        const testCases = [
            {
                timestamp: '45',
                expectedSeconds: 45,
                description: 'Seconds only'
            },
            {
                timestamp: '1:30',
                expectedSeconds: 90,
                description: 'MM:SS format'
            },
            {
                timestamp: '1:23:45',
                expectedSeconds: 5025,
                description: 'HH:MM:SS format'
            },
            {
                timestamp: '12:45.5',
                expectedSeconds: 765.5,
                description: 'MM:SS.mmm format'
            },
            {
                timestamp: '-5',
                expectedSeconds: -1,
                description: 'Negative (should fail)'
            },
            {
                timestamp: 'invalid',
                expectedSeconds: -1,
                description: 'Invalid format'
            }
        ];

        for (const test of testCases) {
            const startTime = Date.now();
            const result = timestampToSeconds(test.timestamp);
            const duration = Date.now() - startTime;

            const isError = test.expectedSeconds < 0;
            const passed = isError ? !result.isValid : result.isValid && result.data?.seconds === test.expectedSeconds;
            const status = passed ? '✅' : '❌';

            console.log(`${status} ${test.description}`);
            if (!passed) {
                if (result.isValid) {
                    console.log(`   Expected: ${test.expectedSeconds}s, Got: ${result.data?.seconds}s`);
                } else {
                    console.log(`   Error: ${result.error}`);
                }
            }

            this.results.push({
                name: test.description,
                category: 'Timestamps',
                passed,
                error: !passed ? result.error || 'Value mismatch' : undefined,
                duration
            });
        }
    }

    /**
     * Segment Validation Tests
     */
    private testSegments(): void {
        console.log('\n🎬 Segment Validation Tests');
        console.log('─'.repeat(70));

        const testCases = [
            {
                segment: {
                    startTime: '0:00',
                    endTime: '1:00',
                    description: 'Test segment',
                    importance: 8
                },
                shouldPass: true,
                description: 'Valid segment'
            },
            {
                segment: {
                    startTime: '1:00',
                    endTime: '0:30',
                    description: 'Invalid order',
                    importance: 5
                },
                shouldPass: false,
                description: 'Start after end'
            },
            {
                segment: {
                    startTime: '0:00',
                    endTime: '0:01',
                    description: 'Seg',
                    importance: 7
                },
                shouldPass: false,
                description: 'Description too short'
            },
            {
                segment: {
                    startTime: '0:00',
                    endTime: '1:00',
                    importance: 15
                },
                shouldPass: false,
                description: 'Missing description'
            }
        ];

        for (const test of testCases) {
            const startTime = Date.now();
            const result = validateSegment(test.segment);
            const duration = Date.now() - startTime;

            const passed = result.isValid === test.shouldPass;
            const status = passed ? '✅' : '❌';

            console.log(`${status} ${test.description}`);
            if (!passed) {
                console.log(`   Expected: ${test.shouldPass}, Got: ${result.isValid}`);
                console.log(`   Message: ${result.error}`);
            }

            this.results.push({
                name: test.description,
                category: 'Segments',
                passed,
                error: !passed ? result.error || 'Unexpected result' : undefined,
                duration
            });
        }
    }

    /**
     * API Key Tests
     */
    private testApiKeys(): void {
        console.log('\n🔐 API Key Validation Tests');
        console.log('─'.repeat(70));

        const testCases = [
            {
                key: 'sk-proj-1234567890abcdefghijklmnopqrstuvwxyz',
                shouldPass: true,
                description: 'Valid OpenAI-style key'
            },
            {
                key: 'AIza1234567890abcdefghijklmnopqrstuvwxyz',
                shouldPass: true,
                description: 'Valid Google-style key'
            },
            {
                key: 'short',
                shouldPass: false,
                description: 'Too short'
            },
            {
                key: 'key@#$%invalid',
                shouldPass: false,
                description: 'Invalid characters'
            },
            {
                key: '',
                shouldPass: false,
                description: 'Empty key'
            }
        ];

        for (const test of testCases) {
            const startTime = Date.now();
            const result = validateApiKeyFormat(test.key);
            const duration = Date.now() - startTime;

            const passed = result.isValid === test.shouldPass;
            const status = passed ? '✅' : '❌';

            console.log(`${status} ${test.description}`);
            if (!passed) {
                console.log(`   Expected: ${test.shouldPass}, Got: ${result.isValid}`);
                console.log(`   Message: ${result.error}`);
            }

            this.results.push({
                name: test.description,
                category: 'API Keys',
                passed,
                error: !passed ? result.error || 'Unexpected result' : undefined,
                duration
            });
        }
    }

    /**
     * Utility Function Tests
     */
    private testUtilities(): void {
        console.log('\n🛠️  Utility Function Tests');
        console.log('─'.repeat(70));

        // Test formatDuration
        const durationTests = [
            { seconds: 45, expected: '45s' },
            { seconds: 90, expected: '1m 30s' },
            { seconds: 3661, expected: '1h 1m 1s' }
        ];

        console.log('Duration formatting:');
        for (const test of durationTests) {
            const result = formatDuration(test.seconds);
            const passed = result === test.expected;
            const status = passed ? '✅' : '❌';

            console.log(`${status} ${test.seconds}s → "${result}" (expected "${test.expected}")`);

            this.results.push({
                name: `Format ${test.seconds}s`,
                category: 'Utilities',
                passed,
                error: !passed ? `Expected "${test.expected}", got "${result}"` : undefined,
                duration: 1
            });
        }

        // Test secondsToTimestamp
        console.log('\nTimestamp formatting:');
        const timestampTests = [
            { seconds: 45, expected: '00:45' },
            { seconds: 90, expected: '01:30' },
            { seconds: 3661, expected: '01:01:01' }
        ];

        for (const test of timestampTests) {
            const result = secondsToTimestamp(test.seconds, test.seconds >= 3600);
            const passed = result === test.expected;
            const status = passed ? '✅' : '❌';

            console.log(`${status} ${test.seconds}s → "${result}" (expected "${test.expected}")`);

            this.results.push({
                name: `Timestamp ${test.seconds}s`,
                category: 'Utilities',
                passed,
                error: !passed ? `Expected "${test.expected}", got "${result}"` : undefined,
                duration: 1
            });
        }

        // Test sanitizeFilename
        console.log('\nFilename sanitization:');
        const filenameTests = [
            { input: 'my-video.mp4', shouldSanitize: false },
            { input: '../../../etc/passwd', shouldSanitize: true },
            { input: 'file<with>special@chars.mp4', shouldSanitize: true }
        ];

        for (const test of filenameTests) {
            const result = sanitizeFilename(test.input);
            const isSanitized = result !== test.input;
            const passed = isSanitized === test.shouldSanitize;
            const status = passed ? '✅' : '❌';

            console.log(`${status} "${test.input}" → "${result}"`);

            this.results.push({
                name: `Sanitize "${test.input.substring(0, 30)}"`,
                category: 'Utilities',
                passed,
                error: !passed ? `Should sanitize: ${test.shouldSanitize}, was: ${isSanitized}` : undefined,
                duration: 1
            });
        }
    }

    /**
     * Print test summary
     */
    private printSummary(): void {
        console.log('\n' + '═'.repeat(70));
        console.log('\n📊 Test Summary');
        console.log('─'.repeat(70));

        const totalTests = this.results.length;
        const passedTests = this.results.filter(r => r.passed).length;
        const failedTests = totalTests - passedTests;
        const totalDuration = Date.now() - this.startTime;

        // Group by category
        const byCategory: { [key: string]: TestResult[] } = {};
        for (const result of this.results) {
            if (!byCategory[result.category]) {
                byCategory[result.category] = [];
            }
            byCategory[result.category].push(result);
        }

        // Print by category
        for (const [category, tests] of Object.entries(byCategory)) {
            const categoryPassed = tests.filter(t => t.passed).length;
            const categoryTotal = tests.length;
            const status = categoryPassed === categoryTotal ? '✅' : '⚠️ ';

            console.log(`${status} ${category}: ${categoryPassed}/${categoryTotal}`);

            // Show failed tests
            const failed = tests.filter(t => !t.passed);
            for (const test of failed) {
                console.log(`   ❌ ${test.name}`);
                if (test.error) {
                    console.log(`      ${test.error}`);
                }
            }
        }

        console.log('\n' + '─'.repeat(70));
        console.log(`Total: ${passedTests}/${totalTests} tests passed (${((passedTests / totalTests) * 100).toFixed(1)}%)`);
        console.log(`Duration: ${totalDuration}ms`);
        console.log('═'.repeat(70) + '\n');

        if (failedTests > 0) {
            console.log(`⚠️  ${failedTests} test(s) failed. Review the errors above.`);
        } else {
            console.log('✅ All tests passed!');
        }
    }
}

/**
 * Run the test suite
 */
async function main() {
    const suite = new ValidationTestSuite();
    await suite.runAll();
}

// Run if executed directly
if (require.main === module) {
    main().catch(console.error);
}

export { ValidationTestSuite };
