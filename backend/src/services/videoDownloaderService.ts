/**
 * Video Downloader Service
 * Download videos from YouTube, URLs, and other sources
 */

import * as https from 'https';
import * as http from 'http';
import * as fs from 'fs';
import * as path from 'path';
import * as cp from 'child_process';
import { EventEmitter } from 'events';

export interface DownloadJob {
  id: string;
  url: string;
  videoPath: string;
  status: 'downloading' | 'completed' | 'failed';
  progress: number;
  error?: string;
  createdAt: number;
  fileSize?: number;
  duration?: number;
}

export class VideoDownloaderService extends EventEmitter {
  private outputDir: string;
  private jobs: Map<string, DownloadJob> = new Map();

  constructor(outputDir: string = './backend/public/downloads') {
    super();
    this.outputDir = outputDir;

    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }
  }

  /**
   * Download video from URL
   * Supports YouTube, direct URLs, etc.
   */
  async downloadVideo(url: string): Promise<DownloadJob> {
    const jobId = `download-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    const job: DownloadJob = {
      id: jobId,
      url,
      videoPath: '',
      status: 'downloading',
      progress: 0,
      createdAt: Date.now()
    };

    this.jobs.set(jobId, job);

    // Process in background
    this.processDownload(job);

    return job;
  }

  /**
   * Process video download
   */
  private async processDownload(job: DownloadJob): Promise<void> {
    try {
      this.emit('download-started', job);

      // Check if URL is YouTube
      if (job.url.includes('youtube.com') || job.url.includes('youtu.be')) {
        await this.downloadFromYouTube(job);
      } else {
        // Direct URL download
        await this.downloadFromURL(job);
      }

      job.status = 'completed';
      this.emit('download-completed', job);
    } catch (error: any) {
      job.status = 'failed';
      job.error = error.message;
      this.emit('download-failed', job);
      console.error('Download failed:', error);
    }
  }

  /**
   * Download from YouTube using yt-dlp
   */
  private downloadFromYouTube(job: DownloadJob): Promise<void> {
    return new Promise((resolve, reject) => {
      // Try to use yt-dlp (or youtube-dl as fallback)
      const isWindows = process.platform === 'win32';
      const ytDlpCmd = isWindows ? 'yt-dlp.exe' : 'yt-dlp';

      const outputPath = path.join(
        this.outputDir,
        `${job.id}.mp4`
      );

      const args = [
        '-f', 'best[ext=mp4]/best',
        '-o', outputPath,
        job.url
      ];

      const process = cp.spawn(ytDlpCmd, args);

      process.stdout?.on('data', (data) => {
        const output = data.toString();
        // Parse progress
        const match = output.match(/(\d+\.\d+)%/);
        if (match) {
          job.progress = Math.min(99, parseInt(match[1]));
          this.emit('download-progress', job);
        }
      });

      process.on('close', (code) => {
        if (code === 0) {
          job.videoPath = `/downloads/${path.basename(outputPath)}`;
          job.fileSize = fs.statSync(outputPath).size;
          job.progress = 100;
          resolve();
        } else {
          reject(new Error(`yt-dlp failed with code ${code}`));
        }
      });

      process.on('error', reject);
    });
  }

  /**
   * Download from direct URL
   */
  private downloadFromURL(job: DownloadJob): Promise<void> {
    return new Promise((resolve, reject) => {
      const outputPath = path.join(
        this.outputDir,
        `${job.id}.mp4`
      );

      const file = fs.createWriteStream(outputPath);
      const protocol = job.url.startsWith('https') ? https : http;

      protocol.get(job.url, (response) => {
        // Check if it's a video file
        const contentType = response.headers['content-type'];
        if (!contentType || !contentType.includes('video')) {
          reject(new Error('URL does not point to a video file'));
          return;
        }

        const totalSize = parseInt(response.headers['content-length'] || '0');

        let downloadedSize = 0;

        response.on('data', (chunk) => {
          downloadedSize += chunk.length;
          job.progress = totalSize > 0 ? Math.min(99, (downloadedSize / totalSize) * 100) : 50;
          this.emit('download-progress', job);
        });

        response.pipe(file);

        file.on('finish', () => {
          file.close();
          job.videoPath = `/downloads/${path.basename(outputPath)}`;
          job.fileSize = fs.statSync(outputPath).size;
          job.progress = 100;
          resolve();
        });

        file.on('error', reject);
      }).on('error', reject);
    });
  }

  /**
   * Get download job status
   */
  getJobStatus(jobId: string): DownloadJob | null {
    return this.jobs.get(jobId) || null;
  }

  /**
   * List all downloads
   */
  getAllJobs(): DownloadJob[] {
    return Array.from(this.jobs.values());
  }

  /**
   * Cancel download (if possible)
   */
  cancelDownload(jobId: string): boolean {
    const job = this.jobs.get(jobId);
    if (!job) return false;

    if (job.status === 'downloading') {
      job.status = 'failed';
      job.error = 'Cancelled by user';
      this.emit('download-cancelled', job);
    }

    return true;
  }

  /**
   * Clean up old downloads
   */
  cleanup(maxAgeHours: number = 24): void {
    const now = Date.now();
    const maxAge = maxAgeHours * 60 * 60 * 1000;

    for (const job of this.jobs.values()) {
      if (now - job.createdAt > maxAge) {
        try {
          const filePath = path.join(
            this.outputDir,
            `${job.id}.mp4`
          );
          if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
          }
        } catch (error) {
          console.warn('Failed to cleanup file:', error);
        }

        this.jobs.delete(job.id);
      }
    }
  }
}

export default VideoDownloaderService;
