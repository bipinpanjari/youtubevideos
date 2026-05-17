/**
 * Clips Generator Service
 * Inspired by YumCut - Auto-generates short clips from long videos
 * Optimized for TikTok, Instagram Reels, YouTube Shorts, and Twitter
 */

import * as ffmpeg from 'fluent-ffmpeg';
import * as fs from 'fs';
import * as path from 'path';
import { EventEmitter } from 'events';

export interface ClipFormat {
  format: 'vertical' | 'square' | 'horizontal';
  aspectRatio: string;
  width: number;
  height: number;
  platforms: string[];
}

export interface GeneratedClip {
  id: string;
  originalVideoPath: string;
  format: 'vertical' | 'square' | 'horizontal';
  filePath: string;
  duration: number;
  startTime: number;
  endTime: number;
  title: string;
  description: string;
  tags: string[];
  thumbnail?: string;
  createdAt: number;
  size: number;
}

export interface ClippingJob {
  id: string;
  videoPath: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  formats: Array<'vertical' | 'square' | 'horizontal'>;
  clipCount: number;
  clips: GeneratedClip[];
  progress: number;
  error?: string;
  createdAt: number;
}

const CLIP_FORMATS: Record<string, ClipFormat> = {
  vertical: {
    format: 'vertical',
    aspectRatio: '9:16',
    width: 1080,
    height: 1920,
    platforms: ['tiktok', 'instagram', 'youtube']
  },
  square: {
    format: 'square',
    aspectRatio: '1:1',
    width: 1080,
    height: 1080,
    platforms: ['instagram', 'twitter']
  },
  horizontal: {
    format: 'horizontal',
    aspectRatio: '16:9',
    width: 1920,
    height: 1080,
    platforms: ['youtube', 'twitter']
  }
};

export class ClipsGeneratorService extends EventEmitter {
  private outputDir: string;
  private jobs: Map<string, ClippingJob> = new Map();
  private jobsFile: string;
  private schedulerInterval: NodeJS.Timeout | null = null;

  constructor(outputDir: string = './backend/public/clips') {
    super();
    this.outputDir = outputDir;
    this.jobsFile = path.join(outputDir, 'jobs.json');

    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    this.loadJobs();
  }

  /**
   * Auto-detect interesting moments in video
   * Uses scene detection and audio analysis
   */
  private async detectClipPoints(
    videoPath: string,
    videoDuration: number,
    clipCount: number = 5
  ): Promise<Array<{ start: number; end: number; score: number }>> {
    // Simple algorithm: divide video into segments and score them
    // In production, use ML models for better detection (OpenAI Whisper, PySceneDetect, etc)

    const segmentDuration = 60; // 60-second segments
    const clipDuration = Math.min(45, Math.floor(videoDuration / clipCount)); // 45 sec max per clip

    const clips: Array<{ start: number; end: number; score: number }> = [];

    for (let i = 0; i < videoDuration; i += segmentDuration) {
      const start = i;
      const end = Math.min(i + clipDuration, videoDuration);

      // Simple scoring: favor beginning, middle, end
      const position = i / videoDuration;
      let score = 0.5; // Base score

      if (position < 0.15) score += 0.3; // Favor intro
      if (position > 0.85) score += 0.2; // Favor outro
      if (Math.abs(position - 0.5) < 0.1) score += 0.25; // Favor middle

      clips.push({ start, end, score });
    }

    // Sort by score and take top clips
    return clips
      .sort((a, b) => b.score - a.score)
      .slice(0, clipCount)
      .sort((a, b) => a.start - b.start);
  }

  /**
   * Generate clips from video
   */
  async generateClips(
    videoPath: string,
    formats: Array<'vertical' | 'square' | 'horizontal'> = ['vertical', 'square', 'horizontal'],
    clipCount: number = 5
  ): Promise<ClippingJob> {
    if (!fs.existsSync(videoPath)) {
      throw new Error(`Video file not found: ${videoPath}`);
    }

    const jobId = `clips-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    const job: ClippingJob = {
      id: jobId,
      videoPath,
      status: 'pending',
      formats,
      clipCount,
      clips: [],
      progress: 0,
      createdAt: Date.now()
    };

    this.jobs.set(jobId, job);

    // Process in background
    this.processClippingJob(job);

    return job;
  }

  /**
   * Process clipping job
   */
  private async processClippingJob(job: ClippingJob): Promise<void> {
    try {
      job.status = 'processing';
      job.progress = 10;
      this.emit('job-started', job);

      // Get video duration
      const duration = await this.getVideoDuration(job.videoPath);
      job.progress = 20;

      // Detect clip points
      const clipPoints = await this.detectClipPoints(job.videoPath, duration, job.clipCount);
      job.progress = 30;

      // Generate clips for each format
      const allClips: GeneratedClip[] = [];
      const formatCount = job.formats.length;

      for (let formatIdx = 0; formatIdx < formatCount; formatIdx++) {
        const format = job.formats[formatIdx];

        for (let clipIdx = 0; clipIdx < clipPoints.length; clipIdx++) {
          const clipPoint = clipPoints[clipIdx];

          const clip = await this.createClip(
            job.videoPath,
            format,
            clipPoint.start,
            clipPoint.end,
            `${job.id}-${format}-${clipIdx}`
          );

          allClips.push(clip);

          // Update progress
          const totalClips = job.formats.length * clipPoints.length;
          const currentClip = formatIdx * clipPoints.length + clipIdx + 1;
          job.progress = 30 + Math.floor((currentClip / totalClips) * 60);

          this.emit('clip-created', clip);
        }
      }

      job.clips = allClips;
      job.status = 'completed';
      job.progress = 100;

      this.emit('job-completed', job);
    } catch (error: any) {
      job.status = 'failed';
      job.error = error.message;
      this.emit('job-failed', job);
      console.error('Clipping job failed:', error);
    }

    this.saveJobs();
  }

  /**
   * Create a single clip with format conversion
   */
  private async createClip(
    videoPath: string,
    format: string,
    startTime: number,
    endTime: number,
    clipId: string
  ): Promise<GeneratedClip> {
    return new Promise((resolve, reject) => {
      const formatConfig = CLIP_FORMATS[format];
      if (!formatConfig) {
        reject(new Error(`Unknown format: ${format}`));
        return;
      }

      const outputPath = path.join(
        this.outputDir,
        `${clipId}.mp4`
      );

      const duration = endTime - startTime;

      ffmpeg(videoPath)
        .setStartTime(startTime)
        .duration(duration)
        .size(`${formatConfig.width}x${formatConfig.height}`)
        .aspect(formatConfig.aspectRatio)
        .output(outputPath)
        .on('end', () => {
          const fileSize = fs.statSync(outputPath).size;

          const clip: GeneratedClip = {
            id: clipId,
            originalVideoPath: videoPath,
            format: format as any,
            filePath: `/clips/${clipId}.mp4`,
            duration,
            startTime,
            endTime,
            title: `Clip - ${format.charAt(0).toUpperCase() + format.slice(1)}`,
            description: `Auto-generated ${format} clip`,
            tags: ['clip', format, 'autogenerated'],
            createdAt: Date.now(),
            size: fileSize
          };

          resolve(clip);
        })
        .on('error', reject)
        .run();
    });
  }

  /**
   * Get video duration
   */
  private getVideoDuration(videoPath: string): Promise<number> {
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(videoPath, (err, metadata) => {
        if (err) reject(err);
        else resolve(metadata.format.duration || 0);
      });
    });
  }

  /**
   * Get job status
   */
  getJobStatus(jobId: string): ClippingJob | null {
    return this.jobs.get(jobId) || null;
  }

  /**
   * Get all clips from a job
   */
  getClips(jobId: string): GeneratedClip[] {
    const job = this.jobs.get(jobId);
    return job ? job.clips : [];
  }

  /**
   * Get clip by ID
   */
  getClip(clipId: string): GeneratedClip | null {
    for (const job of this.jobs.values()) {
      const clip = job.clips.find(c => c.id === clipId);
      if (clip) return clip;
    }
    return null;
  }

  /**
   * Update clip metadata
   */
  updateClipMetadata(
    clipId: string,
    title: string,
    description: string,
    tags: string[]
  ): boolean {
    for (const job of this.jobs.values()) {
      const clip = job.clips.find(c => c.id === clipId);
      if (clip) {
        clip.title = title;
        clip.description = description;
        clip.tags = tags;
        this.saveJobs();
        return true;
      }
    }
    return false;
  }

  /**
   * Delete a clip
   */
  deleteClip(clipId: string): boolean {
    for (const job of this.jobs.values()) {
      const clipIndex = job.clips.findIndex(c => c.id === clipId);
      if (clipIndex >= 0) {
        const clip = job.clips[clipIndex];

        // Delete file
        try {
          const filePath = path.join(this.outputDir, `${clipId}.mp4`);
          if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
          }
        } catch (error) {
          console.warn('Failed to delete clip file:', error);
        }

        // Remove from clips list
        job.clips.splice(clipIndex, 1);
        this.saveJobs();
        return true;
      }
    }
    return false;
  }

  /**
   * Export clips to social media format
   */
  getClipsByFormat(jobId: string, format: 'vertical' | 'square' | 'horizontal'): GeneratedClip[] {
    const job = this.jobs.get(jobId);
    if (!job) return [];

    return job.clips.filter(c => c.format === format);
  }

  /**
   * Get recommended platforms for format
   */
  getRecommendedPlatforms(format: string): string[] {
    return CLIP_FORMATS[format]?.platforms || [];
  }

  /**
   * Save jobs to disk
   */
  private saveJobs(): void {
    try {
      const jobs = Array.from(this.jobs.values());
      fs.writeFileSync(this.jobsFile, JSON.stringify(jobs, null, 2));
    } catch (error) {
      console.error('Failed to save jobs:', error);
    }
  }

  /**
   * Load jobs from disk
   */
  private loadJobs(): void {
    try {
      if (fs.existsSync(this.jobsFile)) {
        const data = fs.readFileSync(this.jobsFile, 'utf-8');
        const jobs = JSON.parse(data) as ClippingJob[];

        for (const job of jobs) {
          this.jobs.set(job.id, job);
        }
      }
    } catch (error) {
      console.warn('Failed to load jobs:', error);
    }
  }

  /**
   * Get all recommendations for clips
   */
  getClipsRecommendations(jobId: string): Record<string, string[]> {
    const job = this.jobs.get(jobId);
    if (!job) return {};

    const recommendations: Record<string, string[]> = {};

    for (const format of job.formats) {
      recommendations[format] = this.getRecommendedPlatforms(format);
    }

    return recommendations;
  }

  /**
   * Start background scheduler for processing pending jobs
   */
  startScheduler(): void {
    if (this.schedulerInterval) {
      console.warn('Scheduler already running');
      return;
    }

    this.schedulerInterval = setInterval(() => {
      this.processPendingJobs();
    }, 5000); // Check every 5 seconds

    console.log('📋 Clips Generator Scheduler started');
  }

  /**
   * Stop background scheduler
   */
  stopScheduler(): void {
    if (this.schedulerInterval) {
      clearInterval(this.schedulerInterval);
      this.schedulerInterval = null;
      console.log('📋 Clips Generator Scheduler stopped');
    }
  }

  /**
   * Process any pending jobs
   */
  private processPendingJobs(): void {
    for (const job of this.jobs.values()) {
      if (job.status === 'pending') {
        this.processClippingJob(job);
      }
    }
  }
}

export default ClipsGeneratorService;
