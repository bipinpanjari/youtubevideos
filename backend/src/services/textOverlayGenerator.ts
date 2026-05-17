/**
 * Text Overlay Generator Service
 * Add captions, titles, and text overlays to video clips
 */

import * as ffmpeg from 'fluent-ffmpeg';
import * as fs from 'fs';
import * as path from 'path';

export interface TextOverlay {
  text: string;
  position?: 'top' | 'center' | 'bottom';
  duration?: number;
  fontSize?: number;
  fontColor?: string;
  backgroundColor?: string;
  startTime?: number;
}

export interface ClipWithText {
  inputPath: string;
  outputPath: string;
  title?: string;
  captions?: TextOverlay[];
  watermark?: string;
}

export class TextOverlayGenerator {
  private fontPath: string;

  constructor(fontPath: string = 'Arial') {
    this.fontPath = fontPath;
  }

  /**
   * Add text overlays to a video clip
   */
  async addTextOverlays(
    inputPath: string,
    outputPath: string,
    options: {
      title?: string;
      captions?: TextOverlay[];
      watermark?: string;
      videoDuration?: number;
    }
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!fs.existsSync(inputPath)) {
        reject(new Error(`Input file not found: ${inputPath}`));
        return;
      }

      let filter = '';

      // Build FFmpeg filter string
      if (options.title) {
        filter += this.createTitleFilter(options.title);
      }

      if (options.captions && options.captions.length > 0) {
        const captionFilters = options.captions
          .map((cap, index) => this.createCaptionFilter(cap, index, options.videoDuration || 30))
          .join(',');
        filter += filter ? ',' + captionFilters : captionFilters;
      }

      const command = ffmpeg(inputPath);

      if (filter) {
        command.videoFilter(filter);
      }

      command
        .output(outputPath)
        .on('end', () => resolve())
        .on('error', (err) => reject(new Error(`FFmpeg error: ${err.message}`)))
        .run();
    });
  }

  /**
   * Create title filter string
   */
  private createTitleFilter(title: string): string {
    // Escape special characters for FFmpeg
    const escapedTitle = title.replace(/'/g, "\\'");

    return `drawtext=text='${escapedTitle}':y=h/10:x=(w-text_w)/2:fontsize=40:fontcolor=white:shadowcolor=black:shadowx=2:shadowy=2:box=1:boxcolor=black@0.3:boxborderw=5`;
  }

  /**
   * Create caption filter string
   */
  private createCaptionFilter(
    caption: TextOverlay,
    index: number,
    videoDuration: number
  ): string {
    const escapedText = caption.text.replace(/'/g, "\\'");
    const fontSize = caption.fontSize || 24;
    const fontColor = caption.fontColor || 'white';
    const position = caption.position || 'bottom';

    let yPosition = 'h-h/8'; // bottom
    if (position === 'top') yPosition = 'h/8';
    if (position === 'center') yPosition = 'h/2-text_h/2';

    const duration = caption.duration || 3;
    const startTime = caption.startTime || (index * 2);
    const endTime = Math.min(startTime + duration, videoDuration);

    return `drawtext=text='${escapedText}':y=${yPosition}:x=(w-text_w)/2:fontsize=${fontSize}:fontcolor=${fontColor}:enable='between(t,${startTime},${endTime})':box=1:boxcolor=black@0.5:boxborderw=3`;
  }

  /**
   * Generate simple captions from text
   */
  generateCaptions(text: string, videoLength: number = 30): TextOverlay[] {
    // Break text into chunks for captions
    const words = text.split(' ');
    const captions: TextOverlay[] = [];

    const secondsPerWord = videoLength / words.length;
    let captionText = '';
    let wordCount = 0;
    let captionIndex = 0;

    for (let i = 0; i < words.length; i++) {
      captionText += words[i] + ' ';
      wordCount++;

      // Break into lines of 5-10 words
      if (wordCount >= 7 || i === words.length - 1) {
        captions.push({
          text: captionText.trim(),
          position: captionIndex % 3 === 0 ? 'top' : captionIndex % 3 === 1 ? 'center' : 'bottom',
          duration: secondsPerWord * wordCount,
          startTime: captionIndex > 0 ? secondsPerWord * (i - wordCount + 1) : 0,
          fontSize: 28 + Math.random() * 8
        });

        captionText = '';
        wordCount = 0;
        captionIndex++;
      }
    }

    return captions;
  }

  /**
   * Add watermark/branding to video
   */
  async addWatermark(
    inputPath: string,
    outputPath: string,
    watermarkImagePath: string,
    position: 'topleft' | 'topright' | 'bottomleft' | 'bottomright' = 'topright',
    opacity: number = 0.8
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!fs.existsSync(inputPath)) {
        reject(new Error(`Input file not found: ${inputPath}`));
        return;
      }

      if (!fs.existsSync(watermarkImagePath)) {
        reject(new Error(`Watermark file not found: ${watermarkImagePath}`));
        return;
      }

      const positionMap = {
        topleft: '10:10',
        topright: 'W-w-10:10',
        bottomleft: '10:H-h-10',
        bottomright: 'W-w-10:H-h-10'
      };

      const overlay = `overlay=${positionMap[position]}:format=auto,format=yuv420p`;

      ffmpeg(inputPath)
        .input(watermarkImagePath)
        .complexFilter(overlay)
        .output(outputPath)
        .on('end', () => resolve())
        .on('error', (err) => reject(new Error(`FFmpeg error: ${err.message}`)))
        .run();
    });
  }

  /**
   * Create a title card video (static image with text)
   */
  async createTitleCard(
    text: string,
    outputPath: string,
    duration: number = 3,
    options: {
      width?: number;
      height?: number;
      backgroundColor?: string;
      textColor?: string;
      fontSize?: number;
    } = {}
  ): Promise<void> {
    const width = options.width || 1920;
    const height = options.height || 1080;
    const bgColor = options.backgroundColor || 'black';
    const textColor = options.textColor || 'white';
    const fontSize = options.fontSize || 72;

    const escapedText = text.replace(/'/g, "\\'");

    const filterComplex = `color=c=${bgColor}:s=${width}x${height}:d=${duration}[bg];` +
      `[bg]drawtext=text='${escapedText}':y=h/2-text_h/2:x=(w-text_w)/2:fontsize=${fontSize}:fontcolor=${textColor}:box=0`;

    return new Promise((resolve, reject) => {
      ffmpeg()
        .complexFilter(filterComplex)
        .output(outputPath)
        .outputOptions(['-f', 'lavfi', '-i', `color=c=${bgColor}:s=${width}x${height}:d=${duration}`])
        .on('end', () => resolve())
        .on('error', (err) => reject(new Error(`FFmpeg error: ${err.message}`)))
        .run();
    });
  }

  /**
   * Create opening sequence with music + text
   */
  async createOpeningSequence(
    text: string,
    audioPath: string,
    outputPath: string,
    options: {
      width?: number;
      height?: number;
      backgroundColor?: string;
    } = {}
  ): Promise<void> {
    const width = options.width || 1080;
    const height = options.height || 1920;
    const bgColor = options.backgroundColor || '#1a1a1a';

    return new Promise((resolve, reject) => {
      // Get audio duration
      ffmpeg.ffprobe(audioPath, (err, metadata) => {
        if (err) {
          reject(err);
          return;
        }

        const duration = metadata.format.duration || 3;
        const escapedText = text.replace(/'/g, "\\'");

        const filterComplex = `color=c=${bgColor}:s=${width}x${height}:d=${duration}[bg];` +
          `[bg]drawtext=text='${escapedText}':y=h/3:x=(w-text_w)/2:fontsize=80:fontcolor=white:box=1:boxcolor=black@0.7:boxborderw=10`;

        ffmpeg()
          .complexFilter(filterComplex)
          .input(audioPath)
          .output(outputPath)
          .on('end', () => resolve())
          .on('error', (err) => reject(new Error(`FFmpeg error: ${err.message}`)))
          .run();
      });
    });
  }

  /**
   * Batch add text to multiple clips
   */
  async addTextToMultipleClips(
    clips: Array<{
      inputPath: string;
      outputPath: string;
      title?: string;
      captions?: TextOverlay[];
    }>
  ): Promise<void> {
    for (const clip of clips) {
      await this.addTextOverlays(clip.inputPath, clip.outputPath, {
        title: clip.title,
        captions: clip.captions
      });
    }
  }
}

export default TextOverlayGenerator;
