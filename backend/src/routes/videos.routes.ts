/**
 * Video Generation Routes
 * Handles single video, batch generation, and social media upload
 */

import { Router, Request, Response } from 'express';
import { batchVideoQueueService } from '../services/batchVideoQueueService';
import { SocialMediaService } from '../services/socialMedia/socialMediaService';
import { asyncHandler, sendSuccess, sendError } from '../utils/errorHandler';
import path from 'path';

const router = Router();

/**
 * POST /api/videos/generate
 * Generate a single video with optional platform upload
 */
router.post('/generate', asyncHandler(async (req: Request, res: Response) => {
  const { prompt, aspectRatio = '16:9', category = 'educational', uploadPlatforms } = req.body;

  // Validate prompt
  if (!prompt || typeof prompt !== 'string' || prompt.trim().length === 0) {
    return sendError(res, 'Prompt is required and must be a non-empty string', 400);
  }

  // Validate aspect ratio
  const validAspectRatios = ['16:9', '9:16', '1:1'];
  if (!validAspectRatios.includes(aspectRatio)) {
    return sendError(res, `Invalid aspect ratio. Must be one of: ${validAspectRatios.join(', ')}`, 400);
  }

  try {
    // Create single video job
    const job = await batchVideoQueueService.createSingleJob(
      prompt,
      aspectRatio,
      category,
      uploadPlatforms
    );

    sendSuccess(
      res,
      {
        jobId: job.jobId,
        status: job.status,
        progress: job.progress,
      },
      'Video generation job queued',
      202
    );
  } catch (error: any) {
    sendError(res, error.message || 'Failed to create video generation job', 500);
  }
}));

/**
 * POST /api/videos/batch
 * Generate multiple videos in batch
 */
router.post('/batch', asyncHandler(async (req: Request, res: Response) => {
  const { prompts, uploadPlatforms } = req.body;

  // Validate prompts
  if (!Array.isArray(prompts) || prompts.length === 0) {
    return sendError(res, 'Prompts must be a non-empty array', 400);
  }

  if (prompts.length > 50) {
    return sendError(res, 'Maximum 50 videos per batch', 400);
  }

  // Validate each prompt
  for (const p of prompts) {
    if (!p.prompt || typeof p.prompt !== 'string') {
      return sendError(res, 'Each prompt must have a non-empty prompt text', 400);
    }
  }

  try {
    // Create batch job
    const batch = await batchVideoQueueService.createBatch(prompts, uploadPlatforms);

    sendSuccess(
      res,
      {
        batchId: batch.batchId,
        totalJobs: batch.jobs.length,
        jobs: batch.jobs.map(j => ({
          jobId: j.jobId,
          prompt: j.prompt,
          aspectRatio: j.aspectRatio,
          status: j.status,
          progress: j.progress,
        })),
      },
      `Batch with ${batch.jobs.length} videos queued`,
      202
    );
  } catch (error: any) {
    sendError(res, error.message || 'Failed to create batch', 500);
  }
}));

/**
 * GET /api/videos/status/:jobId
 * Get video generation job status
 */
router.get('/status/:jobId', asyncHandler(async (req: Request, res: Response) => {
  const { jobId } = req.params;

  if (!jobId || jobId.trim().length === 0) {
    return sendError(res, 'Job ID is required', 400);
  }

  const job = batchVideoQueueService.getJobStatus(jobId);

  if (!job) {
    return sendError(res, `Job not found: ${jobId}`, 404);
  }

  sendSuccess(
    res,
    {
      jobId: job.jobId,
      status: job.status,
      progress: job.progress,
      videoPath: job.videoPath,
      error: job.error,
      platforms: job.platforms,
      createdAt: job.createdAt,
      startedAt: job.startedAt,
      completedAt: job.completedAt,
    },
    'Job status retrieved'
  );
}));

/**
 * GET /api/videos/batch/:batchId
 * Get batch status and all job statuses
 */
router.get('/batch/:batchId', asyncHandler(async (req: Request, res: Response) => {
  const { batchId } = req.params;

  if (!batchId || batchId.trim().length === 0) {
    return sendError(res, 'Batch ID is required', 400);
  }

  const batch = batchVideoQueueService.getBatchStatus(batchId);

  if (!batch) {
    return sendError(res, `Batch not found: ${batchId}`, 404);
  }

  sendSuccess(
    res,
    {
      batchId: batch.batchId,
      status: batch.status,
      progress: batch.progress,
      totalJobs: batch.jobs.length,
      completedJobs: batch.jobs.filter(j => j.status === 'completed').length,
      failedJobs: batch.jobs.filter(j => j.status === 'failed').length,
      jobs: batch.jobs.map(j => ({
        jobId: j.jobId,
        prompt: j.prompt,
        status: j.status,
        progress: j.progress,
        videoPath: j.videoPath,
        error: j.error,
        platforms: j.platforms,
      })),
      createdAt: batch.createdAt,
      completedAt: batch.completedAt,
    },
    'Batch status retrieved'
  );
}));

/**
 * POST /api/videos/upload
 * Upload generated video to social media platform
 */
router.post('/upload', asyncHandler(async (req: Request, res: Response) => {
  const { jobId, videoPath, platform, title, description, aspectRatio } = req.body;

  // Validate inputs
  if (!jobId || !videoPath || !platform) {
    return sendError(res, 'Job ID, video path, and platform are required', 400);
  }

  const validPlatforms = ['youtube', 'tiktok', 'instagram'];
  if (!validPlatforms.includes(platform)) {
    return sendError(res, `Invalid platform. Must be one of: ${validPlatforms.join(', ')}`, 400);
  }

  try {
    // Get the job to verify it exists
    const job = batchVideoQueueService.getJobStatus(jobId);
    if (!job) {
      return sendError(res, `Job not found: ${jobId}`, 404);
    }

    // For now, return a placeholder response
    // In production, this would call the actual social media upload services
    sendSuccess(
      res,
      {
        jobId,
        platform,
        status: 'queued',
        message: `Video upload to ${platform} queued for: ${title}`,
      },
      'Video upload job created',
      202
    );

    // TODO: Implement actual social media uploads using SocialMediaService
    // This would involve:
    // 1. Getting the social media service instance
    // 2. Calling uploadVideo with proper credentials
    // 3. Tracking upload status
    // 4. Updating job platform status when complete

  } catch (error: any) {
    sendError(res, error.message || 'Failed to queue video upload', 500);
  }
}));

/**
 * GET /api/videos/all
 * Get all video generation jobs (admin endpoint)
 */
router.get('/all', asyncHandler(async (req: Request, res: Response) => {
  const jobs = batchVideoQueueService.getAllJobs();

  sendSuccess(
    res,
    {
      totalJobs: jobs.length,
      jobs: jobs.map(j => ({
        jobId: j.jobId,
        prompt: j.prompt.substring(0, 100),
        status: j.status,
        progress: j.progress,
        createdAt: j.createdAt,
      })),
    },
    'All jobs retrieved'
  );
}));

/**
 * GET /api/videos/batches
 * Get all batches (admin endpoint)
 */
router.get('/batches', asyncHandler(async (req: Request, res: Response) => {
  const batches = batchVideoQueueService.getAllBatches();

  sendSuccess(
    res,
    {
      totalBatches: batches.length,
      batches: batches.map(b => ({
        batchId: b.batchId,
        status: b.status,
        progress: b.progress,
        totalJobs: b.jobs.length,
        createdAt: b.createdAt,
      })),
    },
    'All batches retrieved'
  );
}));

/**
 * POST /api/videos/cleanup
 * Clean up old completed jobs
 */
router.post('/cleanup', asyncHandler(async (req: Request, res: Response) => {
  const { hoursOld = 24 } = req.body;

  batchVideoQueueService.clearOldJobs(hoursOld);

  sendSuccess(
    res,
    { message: `Cleaned up jobs older than ${hoursOld} hours` },
    'Cleanup completed'
  );
}));

export default router;
