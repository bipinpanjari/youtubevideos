/**
 * LosslessCut Integration Service
 * Provides lossless video trimming and cutting capabilities
 * Uses FFmpeg with stream copying (no re-encoding, instant processing)
 */

import { exec } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

const execAsync = promisify(exec);

// Set FFmpeg command based on OS
const FFMPEG_CMD = os.platform() === 'win32' ? 'C:\\ffmpeg\\ffmpeg.exe' : 'ffmpeg';
const FFPROBE_CMD = os.platform() === 'win32' ? 'C:\\ffmpeg\\ffprobe.exe' : 'ffprobe';

export interface TrimSegment {
  id: string;
  startTime: number;  // seconds
  duration: number;   // seconds
  label?: string;
}

export interface TrimResult {
  originalPath: string;
  trimmedPath: string;
  duration: number;
  fileSize: number;
  processingTime: number;
  success: boolean;
}

export interface BatchTrimResult {
  originalPath: string;
  segments: TrimSegment[];
  outputPaths: string[];
  totalDuration: number;
  fileSize: number;
  processingTime: number;
  success: boolean;
}

class LosslessCutTrimService {
  private readonly exportsDir: string;

  constructor(exportsDir: string = './public/exports') {
    this.exportsDir = exportsDir;
  }

  /**
   * Trim a single video segment (lossless - no re-encoding)
   */
  async trimVideoSegment(
    videoPath: string,
    startTime: number,
    duration: number,
    outputPath?: string,
    label?: string
  ): Promise<TrimResult> {
    const startTimer = Date.now();

    try {
      // Validate inputs
      if (!fs.existsSync(videoPath)) {
        throw new Error(`Video file not found: ${videoPath}`);
      }

      if (startTime < 0 || duration <= 0) {
        throw new Error(`Invalid trim parameters: startTime=${startTime}, duration=${duration}`);
      }

      // Generate output path if not provided
      const finalOutputPath =
        outputPath ||
        this.generateTrimOutputPath(videoPath, startTime, duration, label);

      // Get original file size
      const originalStats = fs.statSync(videoPath);

      console.log(`✂️  Trimming video: ${path.basename(videoPath)}`);
      console.log(`   Start: ${startTime.toFixed(2)}s, Duration: ${duration.toFixed(2)}s`);

      // Build FFmpeg command for lossless trimming (stream copy, no re-encoding)
      const ffmpegCommand =
        `${FFMPEG_CMD} -i "${videoPath}" ` +
        `-ss ${startTime.toFixed(2)} ` +
        `-t ${duration.toFixed(2)} ` +
        `-c:v copy -c:a copy ` + // Stream copy (lossless)
        `-y "${finalOutputPath}"`;

      console.log(`🎬 Running lossless trim...`);
      await execAsync(ffmpegCommand);

      // Get output file size
      const outputStats = fs.statSync(finalOutputPath);
      const processingTime = Date.now() - startTimer;

      console.log(`✅ Trim complete: ${path.basename(finalOutputPath)}`);
      console.log(`   File size: ${(outputStats.size / 1024 / 1024).toFixed(2)} MB`);
      console.log(`   Time: ${processingTime}ms`);

      return {
        originalPath: videoPath,
        trimmedPath: finalOutputPath,
        duration,
        fileSize: outputStats.size,
        processingTime,
        success: true,
      };
    } catch (error: any) {
      console.error('❌ Trim failed:', error.message);
      const processingTime = Date.now() - startTimer;

      return {
        originalPath: videoPath,
        trimmedPath: outputPath || '',
        duration,
        fileSize: 0,
        processingTime,
        success: false,
      };
    }
  }

  /**
   * Batch trim multiple segments from one video
   */
  async batchTrimSegments(
    videoPath: string,
    segments: TrimSegment[]
  ): Promise<BatchTrimResult> {
    const startTimer = Date.now();

    try {
      console.log(`🎬 Batch trimming ${segments.length} segments...`);

      // Validate video
      if (!fs.existsSync(videoPath)) {
        throw new Error(`Video file not found: ${videoPath}`);
      }

      const outputPaths: string[] = [];

      // Process each segment
      for (const segment of segments) {
        const result = await this.trimVideoSegment(
          videoPath,
          segment.startTime,
          segment.duration,
          undefined,
          segment.label || segment.id
        );

        if (result.success) {
          outputPaths.push(result.trimmedPath);
        }
      }

      const totalDuration = segments.reduce((sum, s) => sum + s.duration, 0);
      const lastOutputSize = outputPaths.length > 0
        ? fs.statSync(outputPaths[outputPaths.length - 1]).size
        : 0;

      const processingTime = Date.now() - startTimer;

      console.log(`✅ Batch trim complete: ${outputPaths.length}/${segments.length} segments`);
      console.log(`   Total duration: ${totalDuration.toFixed(2)}s`);
      console.log(`   Time: ${processingTime}ms`);

      return {
        originalPath: videoPath,
        segments,
        outputPaths,
        totalDuration,
        fileSize: lastOutputSize,
        processingTime,
        success: outputPaths.length === segments.length,
      };
    } catch (error: any) {
      console.error('❌ Batch trim failed:', error.message);
      const processingTime = Date.now() - startTimer;

      return {
        originalPath: videoPath,
        segments,
        outputPaths: [],
        totalDuration: 0,
        fileSize: 0,
        processingTime,
        success: false,
      };
    }
  }

  /**
   * Concatenate multiple video segments into one file without re-encoding
   */
  async concatenateSegments(
    segmentPaths: string[],
    outputPath: string
  ): Promise<TrimResult> {
    const startTimer = Date.now();

    try {
      if (segmentPaths.length === 0) {
        throw new Error('No segments provided for concatenation');
      }

      console.log(`🔗 Concatenating ${segmentPaths.length} segments...`);

      // Create concat file for FFmpeg
      const concatFile = path.join(this.exportsDir, `concat-${Date.now()}.txt`);
      const concatContent = segmentPaths
        .map((p) => `file '${path.resolve(p)}'`)
        .join('\n');

      fs.writeFileSync(concatFile, concatContent);

      // FFmpeg concat command
      const ffmpegCommand =
        `${FFMPEG_CMD} -f concat -safe 0 -i "${concatFile}" ` +
        `-c:v copy -c:a copy ` +
        `-y "${outputPath}"`;

      console.log(`🎬 Running concat...`);
      await execAsync(ffmpegCommand);

      // Clean up concat file
      fs.unlinkSync(concatFile);

      const outputStats = fs.statSync(outputPath);
      const processingTime = Date.now() - startTimer;

      console.log(`✅ Concatenation complete: ${path.basename(outputPath)}`);
      console.log(`   File size: ${(outputStats.size / 1024 / 1024).toFixed(2)} MB`);
      console.log(`   Time: ${processingTime}ms`);

      return {
        originalPath: segmentPaths[0],
        trimmedPath: outputPath,
        duration: 0, // Would need to calculate from segments
        fileSize: outputStats.size,
        processingTime,
        success: true,
      };
    } catch (error: any) {
      console.error('❌ Concatenation failed:', error.message);
      const processingTime = Date.now() - startTimer;

      return {
        originalPath: segmentPaths[0] || '',
        trimmedPath: outputPath,
        duration: 0,
        fileSize: 0,
        processingTime,
        success: false,
      };
    }
  }

  /**
   * Get video duration using FFprobe
   */
  async getVideoDuration(videoPath: string): Promise<number> {
    try {
      if (!fs.existsSync(videoPath)) {
        throw new Error(`Video file not found: ${videoPath}`);
      }

      const command = 
        `${FFPROBE_CMD} -v error -show_entries format=duration ` +
        `-of default=noprint_wrappers=1:nokey=1:nokey=1 "${videoPath}"`;

      const { stdout } = await execAsync(command);
      return parseFloat(stdout.trim());
    } catch (error: any) {
      console.error('❌ Duration check failed:', error.message);
      return 0;
    }
  }

  /**
   * Auto-detect silent parts and return trim segments
   */
  async detectSilentSegments(
    videoPath: string,
    silenceThreshold: number = -40 // dB
  ): Promise<TrimSegment[]> {
    try {
      console.log(`🔍 Detecting silent segments in ${path.basename(videoPath)}...`);

      // Use FFmpeg silencedetect filter to find silent parts
      const command =
        `${FFMPEG_CMD} -i "${videoPath}" -af silencedetect=n=${silenceThreshold}dB:d=1 ` +
        `-f null - 2>&1`;

      const { stdout } = await execAsync(command);

      // Parse silencedetect output and return segments to keep
      // Format: [silencedetect @ ...] silence_start: X silence_end: Y
      const lines = stdout.split('\n').filter((line) => line.includes('silence'));

      // For now, return empty (would need proper parsing)
      console.log(`✅ Detected ${lines.length} silent segments`);

      return [];
    } catch (error: any) {
      console.warn('⚠️  Silent detection unavailable:', error.message);
      return [];
    }
  }

  /**
   * Generate output filename for trimmed video
   */
  private generateTrimOutputPath(
    videoPath: string,
    startTime: number,
    duration: number,
    label?: string
  ): string {
    const fileName = path.basename(videoPath);
    const fileExt = path.extname(fileName);
    const baseName = path.basename(fileName, fileExt);

    const timeLabel = label || `${startTime.toFixed(0)}-${(startTime + duration).toFixed(0)}s`;

    return path.join(
      this.exportsDir,
      `${baseName}-trim-${timeLabel}${fileExt}`
    );
  }

  /**
   * Get video metadata
   */
  async getVideoMetadata(videoPath: string): Promise<any> {
    try {
      const command =
        `${FFPROBE_CMD} -v quiet -print_format json -show_format -show_streams "${videoPath}"`;

      const { stdout } = await execAsync(command);
      return JSON.parse(stdout);
    } catch (error: any) {
      console.error('❌ Metadata extraction failed:', error.message);
      return null;
    }
  }
}

export default new LosslessCutTrimService();
