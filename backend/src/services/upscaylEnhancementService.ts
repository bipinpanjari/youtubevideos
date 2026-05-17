/**
 * Upscayl Video Enhancement Service
 * Enhances video quality using AI-powered upscaling
 * Supports multiple upscaling factors (2x, 3x, 4x) and multiple AI models
 */

import { exec } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

const execAsync = promisify(exec);

// FFmpeg paths - will use system if available
const FFMPEG_CMD = os.platform() === 'win32' ? 'C:\\ffmpeg\\ffmpeg.exe' : 'ffmpeg';
const FFPROBE_CMD = os.platform() === 'win32' ? 'C:\\ffmpeg\\ffprobe.exe' : 'ffprobe';

// Upscayl command - will use system if available
const UPSCAYL_CMD = os.platform() === 'win32' ? 'upscayl.exe' : 'upscayl';

export interface UpscaleOptions {
  videoPath: string;
  scaleFactor: 2 | 3 | 4;  // Upscaling factor
  model?: 'RealESRGAN' | 'BSRGAN' | 'RealCUGAN' | 'SwinIR';  // Default: RealESRGAN
  format?: 'mp4' | 'webm' | 'avi';
  preset?: 'fast' | 'balanced' | 'quality';  // Quality vs speed tradeoff
}

export interface UpscaleResult {
  originalPath: string;
  upscaledPath: string;
  scaleFactor: number;
  model: string;
  originalSize: number;
  upscaledSize: number;
  processingTime: number;
  success: boolean;
}

export interface BatchUpscaleResult {
  originalPath: string;
  results: UpscaleResult[];
  totalProcessingTime: number;
  success: boolean;
}

class UpscaylEnhancementService {
  private readonly exportsDir: string;
  private upscaylAvailable: boolean = false;

  constructor(exportsDir: string = './public/exports') {
    this.exportsDir = exportsDir;
    this.checkUpscaylAvailability();
  }

  /**
   * Check if Upscayl is installed on the system
   */
  private async checkUpscaylAvailability(): Promise<void> {
    try {
      // Try to get Upscayl version
      try {
        await execAsync(`${UPSCAYL_CMD} --version`);
        this.upscaylAvailable = true;
        console.log('✅ Upscayl available for video enhancement');
      } catch {
        // Upscayl not installed, will use fallback enhancement
        this.upscaylAvailable = false;
        console.log('ℹ️  Upscayl not found. Install from https://upscayl.github.io/');
        console.log('Using FFmpeg frame extraction fallback for enhancement.');
      }
    } catch (error) {
      this.upscaylAvailable = false;
    }
  }

  /**
   * Upscale a video using AI enhancement
   * Supports 2x, 3x, 4x upscaling with multiple AI models
   */
  async upscaleVideo(options: UpscaleOptions): Promise<UpscaleResult> {
    const startTimer = Date.now();

    try {
      // Validate inputs
      if (!fs.existsSync(options.videoPath)) {
        throw new Error(`Video file not found: ${options.videoPath}`);
      }

      const model = options.model || 'RealESRGAN';
      const scaleFactor = options.scaleFactor;
      const preset = options.preset || 'balanced';

      // Generate output path
      const outputPath = this.generateUpscaleOutputPath(
        options.videoPath,
        scaleFactor,
        model
      );

      // Get original file size
      const originalStats = fs.statSync(options.videoPath);

      console.log(`🎬 Upscaling video: ${path.basename(options.videoPath)}`);
      console.log(`   Scale: ${scaleFactor}x, Model: ${model}, Preset: ${preset}`);

      if (this.upscaylAvailable) {
        // Use native Upscayl if available
        await this.upscaleWithUpscayl(
          options.videoPath,
          outputPath,
          scaleFactor,
          model,
          preset
        );
      } else {
        // Fallback: Use FFmpeg frame extraction + interpolation
        await this.upscaleWithFFmpegFallback(
          options.videoPath,
          outputPath,
          scaleFactor
        );
      }

      // Get output file size
      const outputStats = fs.statSync(outputPath);
      const processingTime = Date.now() - startTimer;

      console.log(`✅ Upscale complete: ${path.basename(outputPath)}`);
      console.log(`   Original: ${(originalStats.size / 1024 / 1024).toFixed(2)}MB`);
      console.log(`   Upscaled: ${(outputStats.size / 1024 / 1024).toFixed(2)}MB`);
      console.log(`   Time: ${(processingTime / 1000).toFixed(2)}s`);

      return {
        originalPath: options.videoPath,
        upscaledPath: outputPath,
        scaleFactor,
        model,
        originalSize: originalStats.size,
        upscaledSize: outputStats.size,
        processingTime,
        success: true,
      };
    } catch (error: any) {
      console.error('❌ Upscale failed:', error.message);
      return {
        originalPath: options.videoPath,
        upscaledPath: '',
        scaleFactor: options.scaleFactor,
        model: options.model || 'RealESRGAN',
        originalSize: 0,
        upscaledSize: 0,
        processingTime: Date.now() - startTimer,
        success: false,
      };
    }
  }

  /**
   * Upscale using native Upscayl CLI
   */
  private async upscaleWithUpscayl(
    inputPath: string,
    outputPath: string,
    scaleFactor: number,
    model: string,
    preset: string
  ): Promise<void> {
    const command =
      `${UPSCAYL_CMD} ` +
      `-i "${inputPath}" ` +
      `-o "${outputPath}" ` +
      `-s ${scaleFactor} ` +
      `-m ${model} ` +
      `--preset ${preset}`;

    console.log(`🚀 Running Upscayl...`);
    await execAsync(command);
  }

  /**
   * Fallback: Upscale using FFmpeg frame interpolation and scaling
   * Extract frames, scale 2x using FFmpeg's upscaling, and recombine
   */
  private async upscaleWithFFmpegFallback(
    inputPath: string,
    outputPath: string,
    scaleFactor: number
  ): Promise<void> {
    // Get video dimensions first
    const metadata = await this.getVideoMetadata(inputPath);
    if (!metadata || !metadata.streams || metadata.streams.length === 0) {
      throw new Error('Could not determine video dimensions');
    }

    const videoStream = metadata.streams.find(
      (s: any) => s.codec_type === 'video'
    );
    if (!videoStream) {
      throw new Error('No video stream found');
    }

    const width = videoStream.width;
    const height = videoStream.height;
    const newWidth = Math.round(width * scaleFactor);
    const newHeight = Math.round(height * scaleFactor);

    // Use FFmpeg scale filter with high-quality options
    // lanczos is a high-quality algorithm
    const ffmpegCommand =
      `${FFMPEG_CMD} -i "${inputPath}" ` +
      `-vf "scale=${newWidth}:${newHeight}:flags=lanczos" ` +
      `-c:a copy ` +
      `-y "${outputPath}"`;

    console.log(`🎯 Using FFmpeg upscaling (${width}x${height} → ${newWidth}x${newHeight})...`);
    await execAsync(ffmpegCommand);
  }

  /**
   * Batch upscale multiple scale factors from one video
   */
  async batchUpscale(
    videoPath: string,
    scaleFactors: Array<2 | 3 | 4> = [2, 4],
    model: string = 'RealESRGAN'
  ): Promise<BatchUpscaleResult> {
    const startTimer = Date.now();
    const results: UpscaleResult[] = [];

    console.log(
      `📊 Batch upscaling with factors: ${scaleFactors.join('x, ')}x`
    );

    for (const scaleFactor of scaleFactors) {
      try {
        const result = await this.upscaleVideo({
          videoPath,
          scaleFactor,
          model,
        });
        results.push(result);
      } catch (error: any) {
        console.error(`❌ Failed to upscale ${scaleFactor}x:`, error.message);
        results.push({
          originalPath: videoPath,
          upscaledPath: '',
          scaleFactor,
          model,
          originalSize: 0,
          upscaledSize: 0,
          processingTime: 0,
          success: false,
        });
      }
    }

    const totalProcessingTime = Date.now() - startTimer;
    const allSuccess = results.every((r) => r.success);

    console.log(
      `✅ Batch processing complete: ${results.filter((r) => r.success).length}/${results.length} successful`
    );

    return {
      originalPath: videoPath,
      results,
      totalProcessingTime,
      success: allSuccess,
    };
  }

  /**
   * Create thumbnail from video and upscale it
   * Perfect for social media thumbnails
   */
  async createAndUpscaleThumbnail(
    videoPath: string,
    timestamp: number = 5, // seconds
    scaleFactor: number = 4,
    format: 'jpg' | 'png' = 'jpg'
  ): Promise<string> {
    try {
      const thumbnailPath = this.generateThumbnailOutputPath(videoPath, format);
      const upscaledThumbnailPath = this.generateUpscaleThumbnailPath(
        videoPath,
        scaleFactor,
        format
      );

      // Extract thumbnail frame
      console.log(`📸 Extracting thumbnail at ${timestamp}s...`);
      const extractCommand =
        `${FFMPEG_CMD} -i "${videoPath}" ` +
        `-ss ${timestamp} ` +
        `-vframes 1 ` +
        `-q:v 2 ` +
        `-y "${thumbnailPath}"`;

      await execAsync(extractCommand);

      // Upscale thumbnail
      console.log(`🔍 Upscaling thumbnail ${scaleFactor}x...`);
      const upscaledWidth = Math.round(1920 * scaleFactor); // Assuming HD thumbnail
      const upscaledHeight = Math.round(1080 * scaleFactor);

      const upscaleCommand =
        `${FFMPEG_CMD} -i "${thumbnailPath}" ` +
        `-vf "scale=${upscaledWidth}:${upscaledHeight}:flags=lanczos" ` +
        `-q:v 2 ` +
        `-y "${upscaledThumbnailPath}"`;

      await execAsync(upscaleCommand);

      // Clean up original thumbnail
      fs.unlinkSync(thumbnailPath);

      console.log(`✅ Upscaled thumbnail: ${path.basename(upscaledThumbnailPath)}`);
      return upscaledThumbnailPath;
    } catch (error: any) {
      console.error('❌ Thumbnail upscaling failed:', error.message);
      throw error;
    }
  }

  /**
   * Get video metadata using FFprobe
   */
  private async getVideoMetadata(videoPath: string): Promise<any> {
    try {
      const command =
        `${FFPROBE_CMD} -v quiet -print_format json ` +
        `-show_format -show_streams "${videoPath}"`;

      const { stdout } = await execAsync(command);
      return JSON.parse(stdout);
    } catch (error: any) {
      console.error('❌ Metadata extraction failed:', error.message);
      return null;
    }
  }

  /**
   * Generate output path for upscaled video
   */
  private generateUpscaleOutputPath(
    videoPath: string,
    scaleFactor: number,
    model: string
  ): string {
    const dir = path.dirname(videoPath);
    const basename = path.basename(videoPath, path.extname(videoPath));
    const ext = path.extname(videoPath);

    return path.join(
      dir,
      `${basename}-upscale-${scaleFactor}x-${model.toLowerCase()}${ext}`
    );
  }

  /**
   * Generate output path for thumbnail
   */
  private generateThumbnailOutputPath(
    videoPath: string,
    format: 'jpg' | 'png'
  ): string {
    const dir = path.dirname(videoPath);
    const basename = path.basename(videoPath, path.extname(videoPath));

    return path.join(dir, `${basename}-thumb.${format}`);
  }

  /**
   * Generate output path for upscaled thumbnail
   */
  private generateUpscaleThumbnailPath(
    videoPath: string,
    scaleFactor: number,
    format: 'jpg' | 'png'
  ): string {
    const dir = path.dirname(videoPath);
    const basename = path.basename(videoPath, path.extname(videoPath));

    return path.join(
      dir,
      `${basename}-thumb-upscale-${scaleFactor}x.${format}`
    );
  }
}

// Export singleton instance
export const upscaylService = new UpscaylEnhancementService();
export default UpscaylEnhancementService;
