import { Router, Request, Response } from 'express';
import { spawn } from 'child_process';
import axios from 'axios';
import path from 'path';
import { asyncHandler, sendSuccess, sendError } from '../utils/errorHandler';

const router = Router();

const EXPLAINER_PORT = 8501;
const EXPLAINER_URL = `http://localhost:${EXPLAINER_PORT}`;
const RECAP_BUILDER_PATH = path.join(__dirname, '../../..', 'recap-builder');

let explainerProcess: any = null;
let explainerReady = false;

/**
 * Check if video explainer is running
 */
router.get('/status', asyncHandler(async (req: Request, res: Response) => {
    try {
        await axios.get(EXPLAINER_URL, { timeout: 2000 });
        sendSuccess(res, { running: true, url: EXPLAINER_URL }, 'Video Explainer is running');
    } catch (error) {
        sendSuccess(res, { running: false, url: EXPLAINER_URL }, 'Video Explainer is not running');
    }
}));

/**
 * Launch video explainer
 */
router.post('/launch', asyncHandler(async (req: Request, res: Response) => {
    // Check if already running
    try {
        await axios.get(EXPLAINER_URL, { timeout: 2000 });
        return sendSuccess(res, { url: EXPLAINER_URL }, 'Video Explainer already running');
    } catch (error) {
        // Not running, proceed to launch
    }

    // Start the explainer process
    console.log('🚀 Launching Video Explainer...');
    console.log(`📁 Path: ${RECAP_BUILDER_PATH}`);

    // Try to use 'python' directly from PATH
    explainerProcess = spawn('python', ['-m', 'streamlit', 'run', 'video_explainer.py', '--logger.level=error'], {
        cwd: RECAP_BUILDER_PATH,
        detached: true,
        stdio: ['ignore', 'pipe', 'pipe'],
        shell: true
    });

    // Handle spawn errors
    explainerProcess.on('error', (err: any) => {
        console.error('❌ Failed to spawn streamlit process:', err.message);
        explainerProcess = null;
    });

    explainerProcess.unref();
    console.log(`✅ Video Explainer launched (PID: ${explainerProcess.pid})`);

    // Wait a bit to see if process immediately errors
    await new Promise(resolve => setTimeout(resolve, 1000));

    sendSuccess(res, {
        url: EXPLAINER_URL,
        note: 'It may take 10-30 seconds to fully load'
    }, 'Video Explainer launched successfully', 202);
}));

/**
 * Stop video explainer
 */
router.post('/stop', asyncHandler(async (req: Request, res: Response) => {
    if (explainerProcess) {
        process.kill(-explainerProcess.pid);
        explainerProcess = null;
        explainerReady = false;
        sendSuccess(res, {}, 'Video Explainer stopped successfully');
    } else {
        sendSuccess(res, {}, 'Video Explainer not running');
    }
}));

/**
 * Health check endpoint for frontend
 */
router.get('/health', asyncHandler(async (req: Request, res: Response) => {
    try {
        await axios.get(EXPLAINER_URL, { timeout: 2000 });
        sendSuccess(res, { url: EXPLAINER_URL }, 'Video Explainer is running and healthy');
    } catch (error: any) {
        sendError(res, `Video Explainer is not available: ${error.message}`, 503);
    }
}));

/**
 * Proxy all requests to Streamlit application
 * This allows the frontend to access Streamlit through the backend API
 * Routes like /api/explainer/proxy/* will be forwarded to http://localhost:8501/*
 */
router.use('/proxy', async (req: Request, res: Response, next) => {
    try {
        // Build the target URL by removing /api/explainer/proxy prefix
        let targetPath = req.url;
        if (targetPath.startsWith('/')) {
            targetPath = targetPath.substring(1);
        }
        const targetUrl = `${EXPLAINER_URL}/${targetPath}`;

        try {
            const response = await axios({
                method: req.method as any,
                url: targetUrl,
                data: req.body,
                headers: {
                    ...req.headers,
                    'host': `localhost:${EXPLAINER_PORT}`
                },
                timeout: 15000, // 15 second timeout
                validateStatus: () => true // Accept all status codes
            });

            // Forward response headers (exclude problematic ones)
            Object.entries(response.headers).forEach(([key, value]) => {
                const excludeHeaders = ['content-encoding', 'transfer-encoding', 'connection', 'content-length'];
                if (!excludeHeaders.includes(key.toLowerCase())) {
                    try {
                        res.setHeader(key, value as any);
                    } catch (e) {
                        // Ignore header errors
                    }
                }
            });
            
            res.status(response.status).send(response.data);
        } catch (axiosError: any) {
            if (axiosError.code === 'ECONNREFUSED') {
                res.status(503).json({ 
                    success: false, 
                    error: 'Video Explainer Not Running',
                    message: 'Streamlit is not accessible on port 8501. Please launch the Video Explainer first.'
                });
            } else {
                res.status(503).json({ 
                    success: false, 
                    error: 'Proxy Error',
                    message: axiosError.message || 'Failed to reach Video Explainer'
                });
            }
        }
    } catch (error: any) {
        console.error('❌ Proxy handler error:', error.message);
        res.status(500).json({ 
            success: false, 
            error: 'Internal Server Error',
            message: 'An error occurred while proxying the request'
        });
    }
});

export default router;
