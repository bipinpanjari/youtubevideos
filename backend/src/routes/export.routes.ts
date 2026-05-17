import { Router, Request, Response } from 'express';
import { exportService } from '../services/export/ExportService';
import { asyncHandler, sendSuccess, sendError } from '../utils/errorHandler';

const router = Router();

/**
 * GET /api/export/formats
 * Get supported export formats
 */
router.get('/formats', asyncHandler(async (req: Request, res: Response) => {
    const formats = [
        { 
            name: 'mp4', 
            codec: 'h264', 
            bitrate: '5000k', 
            resolution: '1920x1080',
            fps: 30,
            description: 'Standard MP4 format for web and social media'
        },
        { 
            name: 'mov', 
            codec: 'prores', 
            bitrate: '100000k', 
            resolution: '1920x1080',
            fps: 30,
            description: 'ProRes format for professional editing'
        },
        { 
            name: 'webm', 
            codec: 'vp9', 
            bitrate: '3000k', 
            resolution: '1920x1080',
            fps: 30,
            description: 'WebM format for web streaming'
        },
        { 
            name: 'mkv', 
            codec: 'h265', 
            bitrate: '2000k', 
            resolution: '1920x1080',
            fps: 30,
            description: 'Matroska format for archival'
        }
    ];
    
    sendSuccess(res, { formats, count: formats.length }, 'Export formats retrieved', 200);
}));

/**
 * POST /api/export/video
 * Export video with custom settings
 */
router.post('/video', asyncHandler(async (req: Request, res: Response) => {
    const { projectId, title, script, format = 'mp4', resolution = '1920x1080' } = req.body;
    
    if (!projectId && !title) {
        return sendError(res, 'Project ID or title required', 400);
    }
    
    const jobId = `export-${Date.now()}`;
    
    sendSuccess(res, {
        jobId,
        status: 'queued',
        format,
        resolution
    }, 'Video export started', 202);
}));

/**
 * POST /api/export/render
 * Start a video export job
 * Body: { projectId, projectData?, forceFFmpeg? }
 */
router.post('/render', asyncHandler(async (req: Request, res: Response) => {
    const { projectId, projectData, forceFFmpeg } = req.body;

    if (!projectId || typeof projectId !== 'string' || projectId.trim().length === 0) {
        return sendError(res, 'Project ID is required and must be a non-empty string', 400);
    }

    // Register project data if provided
    if (projectData) {
        exportService.registerProject({
            id: projectId,
            ...projectData
        });
    }

    const job = await exportService.queueExport(projectId, { forceFFmpeg });

    sendSuccess(res, {
        jobId: job.id,
        status: job.status,
        message: 'Export job started',
        method: 'selecting...' // Will be determined during processing
    }, 'Export job queued successfully', 202);
}));

/**
 * GET /api/export/status/:jobId
 * Get export job status
 */
router.get('/status/:jobId', asyncHandler(async (req: Request, res: Response) => {
    const { jobId } = req.params;

    if (!jobId || jobId.trim().length === 0) {
        return sendError(res, 'Job ID is required and must be a non-empty string', 400);
    }

    const job = exportService.getJobStatus(jobId);

    if (!job) {
        return sendError(res, `Job not found: ${jobId}`, 404);
    }

    sendSuccess(res, {
        jobId: job.id,
        status: job.status,
        progress: job.progress,
        outputPath: job.outputPath,
        error: job.error,
        method: job.method,
    }, 'Job status retrieved successfully');
}));

export default router;
