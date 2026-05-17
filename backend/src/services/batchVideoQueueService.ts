/**
 * Batch Video Generation Job Queue
 * Manages queuing and processing of multiple video generation jobs
 */

import { EventEmitter } from 'events';
import { v4 as uuidv4 } from 'uuid';

export interface VideoGenerationJob {
  jobId: string;
  prompt: string;
  aspectRatio: '16:9' | '9:16' | '1:1';
  category: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  progress: number;
  videoPath?: string;
  error?: string;
  uploadPlatforms?: string[];
  platforms?: Record<string, { status: 'pending' | 'uploaded' | 'failed'; url?: string }>;
  createdAt: Date;
  startedAt?: Date;
  completedAt?: Date;
}

export interface BatchJob {
  batchId: string;
  jobs: VideoGenerationJob[];
  status: 'pending' | 'processing' | 'completed' | 'partial' | 'failed';
  progress: number;
  createdAt: Date;
  completedAt?: Date;
}

export class BatchVideoQueueService extends EventEmitter {
  private jobs: Map<string, VideoGenerationJob> = new Map();
  private batches: Map<string, BatchJob> = new Map();
  private processingQueue: string[] = [];
  private isProcessing = false;
  private maxConcurrent = 2; // Process 2 videos simultaneously

  /**
   * Create a batch generation job
   */
  async createBatch(prompts: Array<{
    prompt: string;
    aspectRatio: '16:9' | '9:16' | '1:1';
    category: string;
  }>, uploadPlatforms?: string[]): Promise<BatchJob> {
    const batchId = `batch-${uuidv4()}`;
    const jobs = prompts.map((p, idx) => ({
      jobId: `${batchId}-job-${idx}`,
      ...p,
      status: 'pending' as const,
      progress: 0,
      uploadPlatforms,
      createdAt: new Date(),
    }));

    jobs.forEach(job => this.jobs.set(job.jobId, job));

    const batch: BatchJob = {
      batchId,
      jobs,
      status: 'pending',
      progress: 0,
      createdAt: new Date(),
    };

    this.batches.set(batchId, batch);

    // Add jobs to processing queue
    jobs.forEach(job => this.processingQueue.push(job.jobId));

    // Start processing
    this.processQueue();

    return batch;
  }

  /**
   * Create a single video generation job (not part of batch)
   */
  async createSingleJob(
    prompt: string,
    aspectRatio: '16:9' | '9:16' | '1:1',
    category: string,
    uploadPlatforms?: string[]
  ): Promise<VideoGenerationJob> {
    const jobId = `single-${uuidv4()}`;

    const job: VideoGenerationJob = {
      jobId,
      prompt,
      aspectRatio,
      category,
      status: 'pending',
      progress: 0,
      uploadPlatforms,
      createdAt: new Date(),
    };

    this.jobs.set(jobId, job);
    this.processingQueue.push(jobId);

    // Start processing
    this.processQueue();

    return job;
  }

  /**
   * Get job status
   */
  getJobStatus(jobId: string): VideoGenerationJob | undefined {
    return this.jobs.get(jobId);
  }

  /**
   * Get batch status
   */
  getBatchStatus(batchId: string): BatchJob | undefined {
    return this.batches.get(batchId);
  }

  /**
   * Update job status and progress
   */
  updateJobStatus(
    jobId: string,
    status: VideoGenerationJob['status'],
    progress: number,
    data?: { videoPath?: string; error?: string }
  ): void {
    const job = this.jobs.get(jobId);
    if (!job) return;

    job.status = status;
    job.progress = progress;
    if (data?.videoPath) job.videoPath = data.videoPath;
    if (data?.error) job.error = data.error;

    if (status === 'completed' || status === 'failed') {
      job.completedAt = new Date();
    }

    // Update batch progress if this is part of a batch
    const batchId = jobId.split('-job-')[0];
    const batch = this.batches.get(batchId);
    if (batch) {
      this.updateBatchProgress(batchId);
    }

    // Emit job update event
    this.emit('job:update', { jobId, status, progress });
  }

  /**
   * Update job platform upload status
   */
  updateJobPlatformStatus(
    jobId: string,
    platform: string,
    status: 'pending' | 'uploaded' | 'failed',
    url?: string
  ): void {
    const job = this.jobs.get(jobId);
    if (!job) return;

    if (!job.platforms) {
      job.platforms = {};
    }

    job.platforms[platform] = { status, url };
    this.emit('job:platform-update', { jobId, platform, status, url });
  }

  /**
   * Update batch progress
   */
  private updateBatchProgress(batchId: string): void {
    const batch = this.batches.get(batchId);
    if (!batch) return;

    const totalJobs = batch.jobs.length;
    const completedJobs = batch.jobs.filter(
      j => j.status === 'completed' || j.status === 'failed'
    ).length;
    const failedJobs = batch.jobs.filter(j => j.status === 'failed').length;

    // Calculate average progress of all jobs
    const avgProgress = batch.jobs.reduce((sum, j) => sum + j.progress, 0) / totalJobs;
    batch.progress = Math.round(avgProgress);

    // Update batch status
    if (completedJobs === totalJobs) {
      batch.status = failedJobs === 0 ? 'completed' : failedJobs === totalJobs ? 'failed' : 'partial';
      batch.completedAt = new Date();
    } else if (completedJobs > 0) {
      batch.status = 'processing';
    }

    this.emit('batch:update', { batchId, progress: batch.progress, status: batch.status });
  }

  /**
   * Process video generation queue
   */
  private async processQueue(): Promise<void> {
    if (this.isProcessing) return;
    this.isProcessing = true;

    while (this.processingQueue.length > 0) {
      // Get next batch of jobs to process (up to maxConcurrent)
      const jobsToProcess = this.processingQueue.splice(0, this.maxConcurrent);

      // Process all jobs in parallel (up to maxConcurrent)
      await Promise.all(
        jobsToProcess.map(jobId => this.processJob(jobId))
      );
    }

    this.isProcessing = false;
  }

  /**
   * Process single job
   */
  private async processJob(jobId: string): Promise<void> {
    const job = this.jobs.get(jobId);
    if (!job || job.status === 'processing') return;

    try {
      job.status = 'processing';
      job.startedAt = new Date();
      this.emit('job:start', { jobId });

      // Call VideoExpress API via backend
      const response = await fetch('http://localhost:3000/api/export/render', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: `project-${jobId}`,
          projectData: {
            metadata: {
              title: `Video - ${jobId}`,
              category: job.category,
              description: job.prompt,
              script: job.prompt,
            },
            analysis: {
              sentences: [{ text: job.prompt }],
              totalDuration: 30,
            },
          },
          aspectRatio: job.aspectRatio,
        }),
      });

      const exportResponse = await response.json();

      if (response.ok) {
        const exportJobId = (exportResponse as any).data.jobId;

        // Poll export status
        await this.pollExportStatus(jobId, exportJobId);
      } else {
        this.updateJobStatus(jobId, 'failed', 0, {
          error: (exportResponse as any).message || 'Failed to start export',
        });
      }
    } catch (error: any) {
      this.updateJobStatus(jobId, 'failed', 0, {
        error: error.message || 'Unknown error',
      });
    }
  }

  /**
   * Poll export job status
   */
  private async pollExportStatus(jobId: string, exportJobId: string): Promise<void> {
    return new Promise((resolve) => {
      const pollInterval = setInterval(async () => {
        try {
          const response = await fetch(`http://localhost:3000/api/export/status/${exportJobId}`);
          const data = await response.json();

          if (response.ok) {
            const { status, progress, outputPath, error } = (data as any).data;

            this.updateJobStatus(jobId, status as any, progress, { videoPath: outputPath, error });

            if (status === 'completed' || status === 'failed') {
              clearInterval(pollInterval);

              // Handle platform uploads if specified
              const job = this.jobs.get(jobId);
              if (job?.status === 'completed' && job?.uploadPlatforms?.length) {
                await this.uploadToPlatforms(jobId, outputPath);
              }

              resolve();
            }
          }
        } catch (error) {
          console.error('Poll error:', error);
          clearInterval(pollInterval);
          this.updateJobStatus(jobId, 'failed', 0, { error: 'Polling error' });
          resolve();
        }
      }, 3000);
    });
  }

  /**
   * Upload video to social media platforms
   */
  private async uploadToPlatforms(jobId: string, videoPath: string): Promise<void> {
    const job = this.jobs.get(jobId);
    if (!job?.uploadPlatforms) return;

    for (const platform of job.uploadPlatforms) {
      try {
        this.updateJobPlatformStatus(jobId, platform, 'pending');

        const uploadResponse = await fetch('http://localhost:3000/api/videos/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jobId,
            videoPath,
            platform,
            title: `AI Generated - ${job.prompt.substring(0, 50)}...`,
            description: job.prompt,
            aspectRatio: job.aspectRatio,
          }),
        });

        if (uploadResponse.ok) {
          const uploadData = await uploadResponse.json();
          this.updateJobPlatformStatus(jobId, platform, 'uploaded', (uploadData as any).data?.url);
        } else {
          this.updateJobPlatformStatus(jobId, platform, 'failed');
        }
      } catch (error) {
        this.updateJobPlatformStatus(jobId, platform, 'failed');
      }
    }
  }

  /**
   * Get all jobs
   */
  getAllJobs(): VideoGenerationJob[] {
    return Array.from(this.jobs.values());
  }

  /**
   * Get all batches
   */
  getAllBatches(): BatchJob[] {
    return Array.from(this.batches.values());
  }

  /**
   * Clear completed jobs (older than specified hours)
   */
  clearOldJobs(hoursOld: number = 24): void {
    const cutoffTime = Date.now() - hoursOld * 3600000;

    for (const [jobId, job] of this.jobs) {
      if (
        (job.status === 'completed' || job.status === 'failed') &&
        job.completedAt &&
        job.completedAt.getTime() < cutoffTime
      ) {
        this.jobs.delete(jobId);
      }
    }

    for (const [batchId, batch] of this.batches) {
      if (batch.completedAt && batch.completedAt.getTime() < cutoffTime) {
        this.batches.delete(batchId);
      }
    }
  }
}

// Singleton instance
export const batchVideoQueueService = new BatchVideoQueueService();
