/**
 * Video Post-Processing Service
 * Handles: captions, watermarks, metadata optimization, platform-specific formatting
 */

import { execSync, exec } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { promises as fsPromises } from 'fs';

export interface VideoEditorOptions {
  jobId: string;
  inputPath: string;
  title: string;
  description?: string;
  addCaptions?: boolean;
  addWatermark?: boolean;
  watermarkPath?: string;
  addIntro?: boolean;
  addOutro?: boolean;
  targetPlatforms?: Array<'youtube' | 'tiktok' | 'instagram'>;
  aspectRatios?: Array<'16:9' | '9:16' | '1:1'>;
}

export interface ProcessedVideos {
  youtube?: string; // 16:9
  tiktok?: string;  // 9:16
  instagram?: string; // 1:1
  original?: string;
}

export class VideoPostProcessorService {
  private outputDir: string;
  private ffmpegAvailable: boolean = false;

  constructor(outputDir: string = './public/exports') {
    this.outputDir = outputDir;
    this.checkFFmpeg();
  }

  /**
   * Check if FFmpeg is installed
   */
  private checkFFmpeg(): void {
    try {
      // Try different FFmpeg locations
      const ffmpegPaths = [
        'ffmpeg',  // Try PATH first
        'C:\\ffmpeg\\ffmpeg.exe',  // Windows installation location
        '/usr/bin/ffmpeg',  // Linux
        '/usr/local/bin/ffmpeg'  // macOS
      ];

      let found = false;
      for (const ffmpegPath of ffmpegPaths) {
        try {
          execSync(`"${ffmpegPath}" -version`, { stdio: 'ignore' });
          this.ffmpegAvailable = true;
          console.log(`✅ FFmpeg available for video processing (${ffmpegPath})`);
          found = true;
          break;
        } catch {
          // Try next path
        }
      }

      if (!found) {
        this.ffmpegAvailable = false;
        console.warn('⚠️ FFmpeg not found. Video editing features disabled.');
        console.warn('Install FFmpeg: https://ffmpeg.org/download.html');
      }
    } catch {
      console.warn('⚠️ FFmpeg not found. Video editing features disabled.');
      console.warn('Install FFmpeg: https://ffmpeg.org/download.html');
      this.ffmpegAvailable = false;
    }
  }

  /**
   * Process video - captions, watermark, platform-specific formatting
   */
  async processVideo(options: VideoEditorOptions): Promise<ProcessedVideos> {
    const result: ProcessedVideos = {};

    if (!options.inputPath || !fs.existsSync(options.inputPath)) {
      throw new Error(`Input video not found: ${options.inputPath}`);
    }

    try {
      // Step 1: Add captions if requested
      let processedPath = options.inputPath;
      if (options.addCaptions && this.ffmpegAvailable) {
        console.log(`📝 Adding captions to ${options.jobId}...`);
        processedPath = await this.addCaptions(options.jobId, processedPath, options.description || '');
      }

      // Step 2: Add watermark if requested
      if (options.addWatermark && this.ffmpegAvailable && options.watermarkPath) {
        console.log(`🏷️  Adding watermark to ${options.jobId}...`);
        processedPath = await this.addWatermark(options.jobId, processedPath, options.watermarkPath);
      }

      // Step 3: Create platform-specific versions
      if (options.aspectRatios && options.aspectRatios.length > 0) {
        console.log(`📐 Creating platform-specific versions...`);

        for (const ratio of options.aspectRatios) {
          let platform = 'original';
          if (ratio === '16:9') platform = 'youtube';
          if (ratio === '9:16') platform = 'tiktok';
          if (ratio === '1:1') platform = 'instagram';

          try {
            const formatted = await this.formatForPlatform(
              options.jobId,
              processedPath,
              ratio,
              platform
            );
            result[platform as keyof ProcessedVideos] = formatted;
          } catch (error) {
            console.error(`Failed to create ${platform} version:`, error);
          }
        }
      } else {
        // Keep original if no specific formats requested
        result.original = processedPath;
      }

      console.log(`✅ Video processing complete for ${options.jobId}`);
      return result;
    } catch (error: any) {
      throw new Error(`Video processing failed: ${error.message}`);
    }
  }

  /**
   * Add captions using speech-to-text (subtitle generation)
   */
  private async addCaptions(jobId: string, inputPath: string, text: string): Promise<string> {
    if (!this.ffmpegAvailable) {
      return inputPath; // Skip if FFmpeg not available
    }

    const outputPath = path.join(this.outputDir, `${jobId}-captioned.mp4`);

    // Create subtitle file from text
    const subtitlePath = path.join(this.outputDir, `${jobId}.srt`);
    const subtitleContent = this.generateSubtitles(text);
    await fsPromises.writeFile(subtitlePath, subtitleContent, 'utf8');

    try {
      // Use FFmpeg to burn subtitles into video
      const command = `ffmpeg -i "${inputPath}" -vf "subtitles='${subtitlePath}':force_style='FontSize=16,PrimaryColour=&HFFFFFF&'" -c:a copy "${outputPath}" -y`;

      return new Promise((resolve, reject) => {
        exec(command, (error) => {
          if (error) {
            console.warn(`⚠️ Caption embedding failed, using original video`);
            resolve(inputPath);
          } else {
            console.log(`✅ Captions added to ${jobId}`);
            resolve(outputPath);
          }
        });
      });
    } catch (error) {
      console.warn(`⚠️ Caption processing failed, skipping...`);
      return inputPath;
    }
  }

  /**
   * Generate SRT subtitle format from text
   */
  private generateSubtitles(text: string): string {
    // Split text into chunks and create subtitles
    const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
    let srtContent = '';
    let index = 1;
    let timeMs = 0;

    sentences.forEach((sentence) => {
      const trimmed = sentence.trim();
      const duration = Math.max(trimmed.length * 50, 2000); // ~50ms per character, min 2s

      const startTime = this.msToSRTTime(timeMs);
      const endTime = this.msToSRTTime(timeMs + duration);

      srtContent += `${index}\n${startTime} --> ${endTime}\n${trimmed}\n\n`;

      timeMs += duration + 500; // Add gap between subtitles
      index++;
    });

    return srtContent;
  }

  /**
   * Convert milliseconds to SRT time format (HH:MM:SS,mmm)
   */
  private msToSRTTime(ms: number): string {
    const totalSeconds = Math.floor(ms / 1000);
    const milliseconds = ms % 1000;
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')},${String(milliseconds).padStart(3, '0')}`;
  }

  /**
   * Add watermark/logo to video
   */
  private async addWatermark(jobId: string, inputPath: string, watermarkPath: string): Promise<string> {
    if (!this.ffmpegAvailable) {
      return inputPath;
    }

    if (!fs.existsSync(watermarkPath)) {
      console.warn(`⚠️ Watermark file not found: ${watermarkPath}`);
      return inputPath;
    }

    const outputPath = path.join(this.outputDir, `${jobId}-watermarked.mp4`);

    try {
      // Position watermark at bottom right corner
      const command = `ffmpeg -i "${inputPath}" -i "${watermarkPath}" -filter_complex "overlay=x=(W-w-10):y=(H-h-10)" -c:a copy "${outputPath}" -y`;

      return new Promise((resolve, reject) => {
        exec(command, (error) => {
          if (error) {
            console.warn(`⚠️ Watermark embedding failed, using original video`);
            resolve(inputPath);
          } else {
            console.log(`✅ Watermark added to ${jobId}`);
            resolve(outputPath);
          }
        });
      });
    } catch (error) {
      console.warn(`⚠️ Watermark processing failed, skipping...`);
      return inputPath;
    }
  }

  /**
   * Format video for specific platform (aspect ratio, resolution, codec)
   */
  private async formatForPlatform(
    jobId: string,
    inputPath: string,
    aspectRatio: '16:9' | '9:16' | '1:1',
    platform: string
  ): Promise<string> {
    if (!this.ffmpegAvailable) {
      // If no FFmpeg, just copy the file with platform name
      const ext = path.extname(inputPath);
      const outputPath = path.join(this.outputDir, `${jobId}-${platform}${ext}`);
      await fsPromises.copyFile(inputPath, outputPath);
      return outputPath;
    }

    const ext = path.extname(inputPath);
    const outputPath = path.join(this.outputDir, `${jobId}-${platform}${ext}`);

    // Platform-specific settings
    const platformSettings = {
      youtube: {
        resolution: '1920x1080',
        bitrate: '5000k',
        preset: 'medium' // quality/speed tradeoff
      },
      tiktok: {
        resolution: '1080x1920',
        bitrate: '3000k',
        preset: 'fast'
      },
      instagram: {
        resolution: '1080x1080',
        bitrate: '3000k',
        preset: 'fast'
      },
      original: {
        resolution: 'scale=-1:-1', // Keep original
        bitrate: '4000k',
        preset: 'medium'
      }
    };

    const settings = platformSettings[platform as keyof typeof platformSettings] || platformSettings.original;

    try {
      const command = `ffmpeg -i "${inputPath}" -vf "scale=${settings.resolution}" -b:v ${settings.bitrate} -preset ${settings.preset} -c:a aac -b:a 128k "${outputPath}" -y`;

      return new Promise((resolve, reject) => {
        exec(command, (error) => {
          if (error) {
            console.warn(`⚠️ Platform formatting failed for ${platform}, using original`);
            resolve(inputPath);
          } else {
            console.log(`✅ Created ${platform} version: ${path.basename(outputPath)}`);
            resolve(outputPath);
          }
        });
      });
    } catch (error) {
      console.warn(`⚠️ Failed to format for ${platform}, using original`);
      return inputPath;
    }
  }

  /**
   * Get video metadata (duration, codec, etc.)
   */
  async getVideoMetadata(videoPath: string): Promise<any> {
    if (!this.ffmpegAvailable) {
      return null;
    }

    return new Promise((resolve) => {
      const command = `ffprobe -v error -show_format -show_streams -print_json "${videoPath}"`;
      exec(command, (error, stdout) => {
        if (error) {
          resolve(null);
        } else {
          try {
            resolve(JSON.parse(stdout));
          } catch {
            resolve(null);
          }
        }
      });
    });
  }

  /**
   * Generate video thumbnail from middle frame
   */
  async generateThumbnail(videoPath: string, outputPath: string): Promise<boolean> {
    if (!this.ffmpegAvailable) {
      return false;
    }

    return new Promise((resolve) => {
      // Extract frame at 50% mark and create thumbnail
      const command = `ffmpeg -i "${videoPath}" -vf "select=eq(n\\,nb_frames\\)'*eq(mod(t\\,0.5)\\,0):scale=1280:720" -vsync 0 -q:v 3 "${outputPath}" -y`;

      exec(command, (error) => {
        if (error) {
          console.warn(`⚠️ Thumbnail generation failed`);
          resolve(false);
        } else {
          console.log(`✅ Thumbnail generated: ${outputPath}`);
          resolve(true);
        }
      });
    });
  }

  /**
   * Create compilation/montage from multiple video clips
   */
  async createCompilation(jobId: string, clipPaths: string[], outputPath: string): Promise<boolean> {
    if (!this.ffmpegAvailable || clipPaths.length === 0) {
      return false;
    }

    try {
      // Create concat demuxer file
      const concatFile = path.join(this.outputDir, `${jobId}-concat.txt`);
      const concatContent = clipPaths.map(p => `file '${path.resolve(p)}'`).join('\n');
      await fsPromises.writeFile(concatFile, concatContent, 'utf8');

      return new Promise((resolve) => {
        const command = `ffmpeg -f concat -safe 0 -i "${concatFile}" -c copy "${outputPath}" -y`;

        exec(command, (error) => {
          if (error) {
            console.warn(`⚠️ Compilation failed`);
            resolve(false);
          } else {
            console.log(`✅ Compilation created: ${path.basename(outputPath)}`);
            resolve(true);
          }
        });
      });
    } catch (error) {
      console.error('Compilation error:', error);
      return false;
    }
  }
}

// Singleton instance
export const videoPostProcessorService = new VideoPostProcessorService();
