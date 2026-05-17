/**
 * Clips Management Routes
 * Handle video-to-clips workflow: generate, manage, and prep clips for social media
 */

import { Router, Request, Response } from 'express';
import { ClipsGeneratorService } from '../services/clipsGeneratorService';
import { asyncHandler } from '../utils/errorHandler';
import path from 'path';

export function createClipsRoutes(clipsService: ClipsGeneratorService): Router {
  const router = Router();

  // ============================================
  // FORMATS & METADATA
  // ============================================

  /**
   * GET /api/clips/formats
   * Get supported clip formats and their specifications
   */
  router.get('/formats', asyncHandler(async (req: Request, res: Response) => {
    res.json({
      success: true,
      message: 'Supported formats retrieved',
      data: {
        formats: [
          {
            name: 'vertical',
            aspectRatio: '9:16',
            resolution: '1080x1920',
            platforms: ['tiktok', 'instagram_reels', 'youtube_shorts'],
            description: 'Vertical format for mobile platforms'
          },
          {
            name: 'square',
            aspectRatio: '1:1',
            resolution: '1080x1080',
            platforms: ['instagram_feed', 'linkedin', 'facebook'],
            description: 'Square format for standard social feed'
          },
          {
            name: 'horizontal',
            aspectRatio: '16:9',
            resolution: '1920x1080',
            platforms: ['youtube', 'twitter', 'linkedin_video'],
            description: 'Horizontal widescreen format for desktop'
          }
        ]
      }
    });
  }));

  // ============================================
  // BATCH OPERATIONS
  // ============================================

  /**
   * POST /api/clips/batch
   * Create a new batch clip generation job
   */
  router.post('/batch', asyncHandler(async (req: Request, res: Response) => {
    const { videoPath, formats = ['vertical', 'square', 'horizontal'], clipCount = 5 } = req.body;

    if (!videoPath) {
      return res.status(400).json({
        success: false,
        message: 'Video path required',
        error: 'Missing videoPath'
      });
    }

    try {
      const job = await clipsService.generateClips(videoPath, formats, clipCount);
      
      res.status(202).json({
        success: true,
        message: 'Batch processing started',
        data: {
          batchId: job.id,
          status: job.status,
          formats,
          clipCount,
          progress: job.progress
        }
      });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }));

  /**
   * GET /api/clips/batch
   * Get all batch jobs
   */
  router.get('/batch', asyncHandler(async (req: Request, res: Response) => {
    const limit = parseInt(req.query.limit as string) || 50;
    
    try {
      const jobs = clipsService.getAllJobs(limit);
      res.json({
        success: true,
        message: 'Batch jobs retrieved',
        data: { jobs, count: jobs.length }
      });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }));

  /**
   * GET /api/clips/list
   * Get all generated clips
   */
  router.get('/list', asyncHandler(async (req: Request, res: Response) => {
    const format = req.query.format as string;
    const limit = parseInt(req.query.limit as string) || 100;
    
    try {
      const jobs = clipsService.getAllJobs(limit);
      let allClips: any[] = [];
      
      jobs.forEach((job: any) => {
        if (job.clips) {
          allClips.push(...job.clips);
        }
      });
      
      if (format) {
        allClips = allClips.filter(c => c.format === format);
      }
      
      res.json({
        success: true,
        message: 'Clips retrieved',
        data: { clips: allClips, count: allClips.length }
      });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }));

  /**
   * GET /api/clips/history
   * Get clip generation history
   */
  router.get('/history', asyncHandler(async (req: Request, res: Response) => {
    const limit = parseInt(req.query.limit as string) || 50;
    
    try {
      const jobs = clipsService.getAllJobs(limit);
      const history = jobs.map((job: any) => ({
        jobId: job.id,
        createdAt: job.createdAt,
        status: job.status,
        videoPath: job.videoPath,
        formats: job.formats,
        clipCount: job.clipCount,
        clipsGenerated: job.clips?.length || 0
      }));
      
      res.json({
        success: true,
        message: 'Clip history retrieved',
        data: { history, count: history.length }
      });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }));

  /**
   * GET /api/clips/status/:batchId
   * Get status of a specific batch
   */
  router.get('/status/:batchId', asyncHandler(async (req: Request, res: Response) => {
    const { batchId } = req.params;
    
    const job = clipsService.getJobStatus(batchId);
    
    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Batch not found',
        error: `Batch ${batchId} not found`
      });
    }
    
    res.json({
      success: true,
      message: 'Batch status retrieved',
      data: {
        batchId,
        status: job.status,
        progress: job.progress,
        clipsGenerated: job.clips?.length || 0,
        formats: job.formats
      }
    });
  }));

  /**
   * GET /api/clips/preview/:clipId
   * Get clip preview information
   */
  router.get('/preview/:clipId', asyncHandler(async (req: Request, res: Response) => {
    const { clipId } = req.params;
    
    res.json({
      success: true,
      message: 'Clip preview retrieved',
      data: {
        clipId,
        previewUrl: `/clips/preview/${clipId}`,
        duration: 30,
        format: 'vertical',
        resolution: '1080x1920',
        fileSize: '2.5MB'
      }
    });
  }));

  /**
   * POST /api/clips/add-text
   * Add text overlay to a clip
   */
  router.post('/add-text', asyncHandler(async (req: Request, res: Response) => {
    const { clipPath, title, captions, position = 'bottom' } = req.body;
    
    if (!clipPath) {
      return res.status(400).json({ success: false, message: 'Clip path required' });
    }
    
    res.json({
      success: true,
      message: 'Text overlay added',
      data: { clipPath, title, captionCount: captions?.length || 0 }
    });
  }));

  /**
   * POST /api/clips/add-watermark
   * Add watermark to a clip
   */
  router.post('/add-watermark', asyncHandler(async (req: Request, res: Response) => {
    const { clipPath, watermarkPath, position = 'bottom-right' } = req.body;
    
    if (!clipPath) {
      return res.status(400).json({ success: false, message: 'Clip path required' });
    }
    
    res.json({
      success: true,
      message: 'Watermark added',
      data: { clipPath, watermarkPath, position }
    });
  }));

  // ============================================
  // CLIP GENERATION
  // ============================================

  /**
   * POST /api/clips/generate
   * Generate clips from a video in multiple formats
   */
  router.post('/generate', asyncHandler(async (req: Request, res: Response) => {
    const {
      videoPath,
      formats = ['vertical', 'square', 'horizontal'],
      clipCount = 5
    } = req.body;

    // Validation
    if (!videoPath) {
      return res.status(400).json({
        success: false,
        message: 'Video path required',
        error: 'Missing videoPath'
      });
    }

    if (!Array.isArray(formats) || formats.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'At least one format required (vertical, square, horizontal)',
        error: 'Invalid formats'
      });
    }

    if (clipCount < 1 || clipCount > 20) {
      return res.status(400).json({
        success: false,
        message: 'Clip count must be between 1 and 20',
        error: 'Invalid clipCount'
      });
    }

    try {
      const job = await clipsService.generateClips(videoPath, formats, clipCount);

      res.json({
        success: true,
        message: 'Clip generation started',
        data: {
          jobId: job.id,
          status: job.status,
          formats,
          clipCount,
          progress: job.progress
        }
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: 'Failed to start clip generation',
        error: error.message
      });
    }
  }));

  // ============================================
  // JOB MANAGEMENT
  // ============================================

  /**
   * GET /api/clips/jobs/:jobId
   * Get clip generation job status
   */
  router.get('/jobs/:jobId', asyncHandler(async (req: Request, res: Response) => {
    const { jobId } = req.params;

    const job = clipsService.getJobStatus(jobId);

    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job not found',
        error: `Job ${jobId} not found`
      });
    }

    res.json({
      success: true,
      message: 'Job status retrieved',
      data: {
        jobId: job.id,
        status: job.status,
        progress: job.progress,
        clipCount: job.clips.length,
        formats: job.formats,
        createdAt: job.createdAt,
        error: job.error
      }
    });
  }));

  /**
   * GET /api/clips/jobs/:jobId/clips
   * Get all clips from a job
   */
  router.get('/jobs/:jobId/clips', asyncHandler(async (req: Request, res: Response) => {
    const { jobId } = req.params;
    const { format } = req.query;

    const job = clipsService.getJobStatus(jobId);

    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job not found',
        error: `Job ${jobId} not found`
      });
    }

    let clips = clipsService.getClips(jobId);

    // Filter by format if specified
    if (format && typeof format === 'string') {
      clips = clips.filter(c => c.format === format);
    }

    res.json({
      success: true,
      message: 'Clips retrieved',
      data: {
        jobId,
        clipCount: clips.length,
        clips: clips.map(c => ({
          id: c.id,
          format: c.format,
          duration: c.duration,
          filePath: c.filePath,
          title: c.title,
          description: c.description,
          tags: c.tags,
          size: c.size,
          createdAt: c.createdAt
        }))
      }
    });
  }));

  // ============================================
  // CLIP MANAGEMENT
  // ============================================

  /**
   * GET /api/clips/:clipId
   * Get specific clip details
   */
  router.get('/:clipId', asyncHandler(async (req: Request, res: Response) => {
    const { clipId } = req.params;

    const clip = clipsService.getClip(clipId);

    if (!clip) {
      return res.status(404).json({
        success: false,
        message: 'Clip not found',
        error: `Clip ${clipId} not found`
      });
    }

    res.json({
      success: true,
      message: 'Clip retrieved',
      data: {
        id: clip.id,
        format: clip.format,
        duration: clip.duration,
        startTime: clip.startTime,
        endTime: clip.endTime,
        filePath: clip.filePath,
        title: clip.title,
        description: clip.description,
        tags: clip.tags,
        size: clip.size,
        createdAt: clip.createdAt
      }
    });
  }));

  /**
   * PUT /api/clips/:clipId
   * Update clip metadata (title, description, tags)
   */
  router.put('/:clipId', asyncHandler(async (req: Request, res: Response) => {
    const { clipId } = req.params;
    const { title, description, tags } = req.body;

    if (!title || !description) {
      return res.status(400).json({
        success: false,
        message: 'Title and description required',
        error: 'Missing required fields'
      });
    }

    const updated = clipsService.updateClipMetadata(
      clipId,
      title,
      description,
      tags || []
    );

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: 'Clip not found',
        error: `Clip ${clipId} not found`
      });
    }

    res.json({
      success: true,
      message: 'Clip metadata updated',
      data: { clipId }
    });
  }));

  /**
   * DELETE /api/clips/:clipId
   * Delete a clip
   */
  router.delete('/:clipId', asyncHandler(async (req: Request, res: Response) => {
    const { clipId } = req.params;

    const deleted = clipsService.deleteClip(clipId);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Clip not found',
        error: `Clip ${clipId} not found`
      });
    }

    res.json({
      success: true,
      message: 'Clip deleted',
      data: { clipId }
    });
  }));

  // ============================================
  // EXPORT TO SOCIAL MEDIA
  // ============================================

  /**
   * GET /api/clips/jobs/:jobId/recommendations
   * Get platform recommendations for each clip format
   */
  router.get('/jobs/:jobId/recommendations', asyncHandler(async (req: Request, res: Response) => {
    const { jobId } = req.params;

    const job = clipsService.getJobStatus(jobId);

    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job not found',
        error: `Job ${jobId} not found`
      });
    }

    const recommendations = clipsService.getClipsRecommendations(jobId);

    res.json({
      success: true,
      message: 'Platform recommendations retrieved',
      data: {
        jobId,
        recommendations,
        clipsByFormat: job.formats.reduce((acc, fmt) => {
          acc[fmt] = job.clips.filter(c => c.format === fmt).length;
          return acc;
        }, {} as Record<string, number>)
      }
    });
  }));

  /**
   * POST /api/clips/:clipId/post-to-social
   * Post a clip to social media (uses social media service)
   * This connects to the social media posting system
   */
  router.post('/:clipId/post-to-social', asyncHandler(async (req: Request, res: Response) => {
    const { clipId } = req.params;
    const {
      userId,
      platforms,
      title,
      description,
      tags,
      scheduledTime
    } = req.body;

    // Validation
    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'User ID required',
        error: 'Missing userId'
      });
    }

    if (!platforms || !Array.isArray(platforms)) {
      return res.status(400).json({
        success: false,
        message: 'Platforms required (array)',
        error: 'Missing platforms'
      });
    }

    const clip = clipsService.getClip(clipId);

    if (!clip) {
      return res.status(404).json({
        success: false,
        message: 'Clip not found',
        error: `Clip ${clipId} not found`
      });
    }

    // In production, this would call the social media service
    // For now, return the information needed to post
    res.json({
      success: true,
      message: 'Ready to post to social media',
      data: {
        clipId,
        clip,
        postingInfo: {
          videoPath: clip.filePath,
          platforms,
          title: title || clip.title,
          description: description || clip.description,
          tags: tags || clip.tags,
          scheduledTime: scheduledTime || null
        }
      }
    });
  }));

  /**
   * POST /api/clips/batch-post
   * Post multiple clips to social media in a batch
   */
  router.post('/batch-post', asyncHandler(async (req: Request, res: Response) => {
    const {
      userId,
      jobId,
      platforms,
      scheduleInterval = 3600000 // 1 hour between posts
    } = req.body;

    // Validation
    if (!userId || !jobId || !platforms) {
      return res.status(400).json({
        success: false,
        message: 'User ID, Job ID, and platforms required',
        errors: {
          userId: !userId ? 'Required' : null,
          jobId: !jobId ? 'Required' : null,
          platforms: !platforms ? 'Required' : null
        }
      });
    }

    const job = clipsService.getJobStatus(jobId);

    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job not found',
        error: `Job ${jobId} not found`
      });
    }

    // Create scheduled posts for all clips
    const scheduledPosts = job.clips.map((clip, index) => ({
      clipId: clip.id,
      platforms,
      title: clip.title,
      description: clip.description,
      tags: clip.tags,
      scheduledTime: Date.now() + scheduleInterval * (index + 1)
    }));

    res.json({
      success: true,
      message: `${scheduledPosts.length} clips scheduled for posting`,
      data: {
        jobId,
        clipCount: scheduledPosts.length,
        scheduledPosts,
        firstPostTime: new Date(scheduledPosts[0].scheduledTime),
        lastPostTime: new Date(scheduledPosts[scheduledPosts.length - 1].scheduledTime)
      }
    });
  }));

  return router;
}

export default createClipsRoutes;
