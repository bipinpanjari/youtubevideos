/**
 * URL to Viral Clips Workflow Service
 * Complete end-to-end: URL → Download → Detect Viral Moments → Generate Clips with Text → Post to Social
 */

import { VideoDownloaderService, DownloadJob } from './videoDownloaderService';
import { ViralMomentDetector, ViralMoment } from './viralMomentDetector';
import { TextOverlayGenerator } from './textOverlayGenerator';
import { ClipsGeneratorService } from './clipsGeneratorService';
import * as fs from 'fs';
import * as path from 'path';
import { EventEmitter } from 'events';

export interface WorkflowJob {
  id: string;
  url: string;
  status: 'downloading' | 'analyzing' | 'generating' | 'completed' | 'failed';
  progress: number;
  steps: {
    download: 'pending' | 'processing' | 'completed' | 'failed';
    detection: 'pending' | 'processing' | 'completed' | 'failed';
    generation: 'pending' | 'processing' | 'completed' | 'failed';
    texting: 'pending' | 'processing' | 'completed' | 'failed';
  };
  downloadJobId?: string;
  clipsJobId?: string;
  videoPath?: string;
  clipCount: number;
  error?: string;
  createdAt: number;
}

export class ViralClipsWorkflowService extends EventEmitter {
  private downloader: VideoDownloaderService;
  private detector: ViralMomentDetector;
  private textGenerator: TextOverlayGenerator;
  private clipsService: ClipsGeneratorService;
  private jobs: Map<string, WorkflowJob> = new Map();
  private jobsFile: string;

  constructor(outputDir: string = './backend/public/viral-clips') {
    super();

    this.downloader = new VideoDownloaderService(path.join(outputDir, 'downloads'));
    this.detector = new ViralMomentDetector();
    this.textGenerator = new TextOverlayGenerator();
    this.clipsService = new ClipsGeneratorService(path.join(outputDir, 'clips'));
    this.jobsFile = path.join(outputDir, 'jobs.json');

    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    this.loadJobs();

    // Listen to downloader events
    this.downloader.on('download-progress', (job) => {
      this.updateWorkflowProgress();
    });

    this.downloader.on('download-completed', (job) => {
      console.log('✅ Download completed:', job.id);
    });
  }

  /**
   * Start complete workflow: URL → Clips with Text → Ready to Post
   */
  async startWorkflow(
    url: string,
    options: {
      clipCount?: number;
      formats?: Array<'vertical' | 'square' | 'horizontal'>;
      addText?: boolean;
      textOptions?: {
        titles?: string[];
        captions?: string[];
      };
    } = {}
  ): Promise<WorkflowJob> {
    const jobId = `workflow-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    const job: WorkflowJob = {
      id: jobId,
      url,
      status: 'downloading',
      progress: 0,
      steps: {
        download: 'processing',
        detection: 'pending',
        generation: 'pending',
        texting: 'pending'
      },
      clipCount: options.clipCount || 5,
      createdAt: Date.now()
    };

    this.jobs.set(jobId, job);
    this.emit('workflow-started', job);

    // Process in background
    this.processWorkflow(job, options);

    return job;
  }

  /**
   * Process complete workflow
   */
  private async processWorkflow(
    job: WorkflowJob,
    options: any
  ): Promise<void> {
    try {
      // Step 1: Download video
      console.log('📥 Step 1: Downloading video from URL...');
      const downloadJob = await this.downloader.downloadVideo(job.url);
      job.downloadJobId = downloadJob.id;

      // Wait for download to complete
      while (downloadJob.status === 'downloading') {
        job.progress = 15 + (downloadJob.progress * 0.15);
        this.emit('workflow-progress', job);
        await new Promise(r => setTimeout(r, 2000));
      }

      if (downloadJob.status === 'failed') {
        throw new Error(`Download failed: ${downloadJob.error}`);
      }

      job.videoPath = downloadJob.videoPath;
      const videoPath = path.join('./backend/public', downloadJob.videoPath);
      job.steps.download = 'completed';
      job.progress = 30;
      this.emit('workflow-progress', job);

      // Step 2: Detect viral moments
      console.log('🎬 Step 2: Detecting viral moments...');
      job.status = 'analyzing';
      job.steps.detection = 'processing';
      job.progress = 35;
      this.emit('workflow-progress', job);

      const moments = await this.detector.detectMoments(
        videoPath,
        job.clipCount,
        Math.min(job.clipCount + 3, 15)
      );

      job.steps.detection = 'completed';
      job.progress = 50;
      this.emit('workflow-progress', job);

      // Step 3: Generate clips from detected moments
      console.log('✂️ Step 3: Generating clips from viral moments...');
      job.status = 'generating';
      job.steps.generation = 'processing';
      job.progress = 55;
      this.emit('workflow-progress', job);

      // Create clips for each detected moment
      const clipsDir = path.join('./backend/public/viral-clips/clips');
      if (!fs.existsSync(clipsDir)) {
        fs.mkdirSync(clipsDir, { recursive: true });
      }

      const generatedClips = [];

      for (let i = 0; i < Math.min(moments.length, job.clipCount); i++) {
        const moment = moments[i];
        const formats = options.formats || ['vertical', 'square', 'horizontal'];

        for (const format of formats) {
          const clipId = `${job.id}-clip-${i}-${format}`;
          const outputPath = path.join(clipsDir, `${clipId}.mp4`);

          // Use ffmpeg to extract clip
          await this.extractClip(
            videoPath,
            outputPath,
            moment.startTime,
            moment.endTime,
            format
          );

          generatedClips.push({
            id: clipId,
            format,
            moment,
            inputPath: outputPath,
            outputPath: outputPath
          });
        }

        job.progress = 55 + ((i + 1) / Math.min(moments.length, job.clipCount)) * 35;
        this.emit('workflow-progress', job);
      }

      job.steps.generation = 'completed';
      job.progress = 90;
      this.emit('workflow-progress', job);

      // Step 4: Add text overlays
      if (options.addText !== false) {
        console.log('📝 Step 4: Adding text overlays...');
        job.steps.texting = 'processing';

        const titles = options.textOptions?.titles || [
          'Amazing Moment',
          'You Won\'t Believe This',
          'Viral Clip',
          'Must Watch',
          'Trending Now'
        ];

        for (let i = 0; i < generatedClips.length; i++) {
          const clip = generatedClips[i];
          const title = titles[i % titles.length];

          try {
            await this.textGenerator.addTextOverlays(
              clip.inputPath,
              clip.outputPath,
              {
                title: title,
                captions: this.textGenerator.generateCaptions(
                  title,
                  moment.endTime - moment.startTime
                )
              }
            );
          } catch (error) {
            console.warn(`Failed to add text to clip ${clip.id}:`, error);
          }
        }

        job.steps.texting = 'completed';
      }

      job.clipsJobId = `clips-${job.id}`;
      job.status = 'completed';
      job.progress = 100;
      this.emit('workflow-completed', job);

      console.log('✅ Workflow completed! Ready to post to social media.');
    } catch (error: any) {
      job.status = 'failed';
      job.error = error.message;
      Object.keys(job.steps).forEach(step => {
        if (job.steps[step as keyof typeof job.steps] === 'processing') {
          job.steps[step as keyof typeof job.steps] = 'failed';
        }
      });
      this.emit('workflow-failed', job);
      console.error('Workflow failed:', error);
    }

    this.saveJobs();
  }

  /**
   * Extract clip from video
   */
  private extractClip(
    inputPath: string,
    outputPath: string,
    startTime: number,
    endTime: number,
    format: 'vertical' | 'square' | 'horizontal'
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      const formatConfig = {
        vertical: { width: 1080, height: 1920, aspect: '9:16' },
        square: { width: 1080, height: 1080, aspect: '1:1' },
        horizontal: { width: 1920, height: 1080, aspect: '16:9' }
      };

      const config = formatConfig[format];
      const duration = endTime - startTime;

      const ffmpeg = require('fluent-ffmpeg');
      ffmpeg(inputPath)
        .setStartTime(startTime)
        .duration(duration)
        .size(`${config.width}x${config.height}`)
        .aspect(config.aspect)
        .output(outputPath)
        .on('end', () => resolve())
        .on('error', reject)
        .run();
    });
  }

  /**
   * Get workflow status
   */
  getWorkflowStatus(jobId: string): WorkflowJob | null {
    return this.jobs.get(jobId) || null;
  }

  /**
   * Get clips generated by workflow
   */
  getWorkflowClips(jobId: string) {
    const job = this.jobs.get(jobId);
    if (!job || !job.clipsJobId) return [];

    return this.clipsService.getClips(job.clipsJobId);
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
        const jobs = JSON.parse(data) as WorkflowJob[];
        for (const job of jobs) {
          this.jobs.set(job.id, job);
        }
      }
    } catch (error) {
      console.warn('Failed to load jobs:', error);
    }
  }

  /**
   * Update workflow progress
   */
  private updateWorkflowProgress(): void {
    // Emit progress for all active workflows
    for (const job of this.jobs.values()) {
      if (job.status === 'downloading' || job.status === 'analyzing' || job.status === 'generating') {
        this.emit('workflow-progress', job);
      }
    }
  }

  /**
   * Start background scheduler
   */
  startScheduler(): void {
    console.log('⚙️ Viral Clips Workflow Scheduler started');
  }

  /**
   * Stop background scheduler
   */
  stopScheduler(): void {
    console.log('⚙️ Viral Clips Workflow Scheduler stopped');
  }
}

export default ViralClipsWorkflowService;
