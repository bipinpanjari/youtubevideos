import { Router, Request, Response } from 'express';
import { videoExpressService } from '../services/videoExpressService';
import { asyncHandler, sendSuccess, sendError } from '../utils/errorHandler';

const router = Router();

/**
 * POST /api/video-express/connect
 * Connect with VideoExpress.ai credentials
 */
router.post('/connect', asyncHandler(async (req: Request, res: Response) => {
    const { email, password } = req.body;

    if (!email || typeof email !== 'string' || email.trim().length === 0) {
        return sendError(res, 'Email is required and must be a non-empty string', 400);
    }

    if (!password || typeof password !== 'string' || password.length < 6) {
        return sendError(res, 'Password is required and must be at least 6 characters', 400);
    }

    console.log('🔌 Attempting to connect to VideoExpress.ai...');
    console.log('📧 Email:', email.split('@')[0] + '@***');

    // Save credentials
    await videoExpressService.saveCredentials({ email, password });
    console.log('💾 Credentials saved');

    // Test connection
    console.log('🧪 Testing connection...');
    const connected = await videoExpressService.testConnection();

    if (connected) {
        console.log('✅ Connection successful');
        sendSuccess(res, {
            connected: true,
            email: email.split('@')[0] + '@***' // Hide part of email
        }, '✅ Successfully connected to VideoExpress.ai', 200);
    } else {
        console.log('❌ Connection failed - returning error');
        sendError(res, 'Failed to login to VideoExpress.ai. Please verify your credentials and try again.', 401);
    }
}));

/**
 * GET /api/video-express/status
 * Check if connected to VideoExpress.ai
 */
router.get('/status', asyncHandler(async (req: Request, res: Response) => {
    const connected = await videoExpressService.isConnected();

    sendSuccess(res, {
        connected,
        message: connected ? '✅ Connected to VideoExpress.ai' : '✗ Not connected'
    }, 'Connection status retrieved');
}));

/**
 * DELETE /api/video-express/disconnect
 * Disconnect from VideoExpress.ai
 */
router.delete('/disconnect', asyncHandler(async (req: Request, res: Response) => {
    await videoExpressService.disconnect();
    sendSuccess(res, { message: '✅ Disconnected from VideoExpress.ai' }, 'Disconnected from VideoExpress.ai');
}));

/**
 * POST /api/video-express/generate
 * Generate video using VideoExpress.ai
 */
router.post('/generate', asyncHandler(async (req: Request, res: Response) => {
    const { videoPrompt, negativePrompt, prompt } = req.body;

    if (!videoPrompt || typeof videoPrompt !== 'string' || videoPrompt.trim().length === 0) {
        return sendError(res, 'Video prompt is required and must be a non-empty string', 400);
    }

    const connected = await videoExpressService.isConnected();
    if (!connected) {
        return sendError(res, 'Not connected to VideoExpress.ai. Please connect first.', 400);
    }

    const job = await videoExpressService.generateVideo(
        prompt || videoPrompt,
        videoPrompt,
        negativePrompt || ''
    );

    sendSuccess(res, {
        jobId: job.id,
        status: job.status,
        progress: job.progress,
        message: 'Video generation started. Check status for updates.'
    }, 'Video generation job queued', 202);
}));

/**
 * GET /api/video-express/job/:jobId
 * Get video generation job status
 */
router.get('/job/:jobId', asyncHandler(async (req: Request, res: Response) => {
    const { jobId } = req.params;

    if (!jobId || jobId.trim().length === 0) {
        return sendError(res, 'Job ID is required', 400);
    }

    const job = videoExpressService.getJobStatus(jobId);

    if (!job) {
        return sendError(res, `Job not found: ${jobId}`, 404);
    }

    sendSuccess(res, {
        jobId: job.id,
        status: job.status,
        progress: job.progress,
        videoUrl: job.videoUrl,
        error: job.error,
        createdAt: job.createdAt
    }, 'Job status retrieved');
}));

export default router;
