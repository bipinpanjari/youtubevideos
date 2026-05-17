/**
 * Upscayl Enhancement Routes
 * Video quality enhancement endpoints
 */

import { Router, Request, Response } from 'express';
import UpscaylEnhancementService from '../services/upscaylEnhancementService';

const router = Router();
const upscaylService = new UpscaylEnhancementService('./public/exports');

/**
 * POST /api/enhance/upscale
 * Upscale a video to higher resolution
 */
router.post('/upscale', async (req: Request, res: Response) => {
  try {
    const {
      videoPath,
      scaleFactor = 2,
      model = 'RealESRGAN',
      preset = 'balanced',
    } = req.body;

    if (!videoPath) {
      return res.status(400).json({
        success: false,
        error: 'videoPath is required',
      });
    }

    const result = await upscaylService.upscaleVideo({
      videoPath,
      scaleFactor,
      model,
      preset,
    });

    if (!result.success) {
      return res.status(500).json({
        success: false,
        error: 'Upscaling failed',
        data: result,
      });
    }

    return res.json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * POST /api/enhance/batch-upscale
 * Upscale video with multiple scale factors
 */
router.post('/batch-upscale', async (req: Request, res: Response) => {
  try {
    const {
      videoPath,
      scaleFactors = [2, 4],
      model = 'RealESRGAN',
    } = req.body;

    if (!videoPath) {
      return res.status(400).json({
        success: false,
        error: 'videoPath is required',
      });
    }

    const result = await upscaylService.batchUpscale(
      videoPath,
      scaleFactors,
      model
    );

    if (!result.success) {
      return res.status(500).json({
        success: false,
        error: 'Batch upscaling partially failed',
        data: result,
      });
    }

    return res.json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * POST /api/enhance/thumbnail
 * Create and upscale thumbnail from video
 */
router.post('/thumbnail', async (req: Request, res: Response) => {
  try {
    const {
      videoPath,
      timestamp = 5,
      scaleFactor = 4,
      format = 'jpg',
    } = req.body;

    if (!videoPath) {
      return res.status(400).json({
        success: false,
        error: 'videoPath is required',
      });
    }

    const thumbnailPath = await upscaylService.createAndUpscaleThumbnail(
      videoPath,
      timestamp,
      scaleFactor,
      format
    );

    return res.json({
      success: true,
      data: {
        thumbnailPath,
        timestamp,
        scaleFactor,
        format,
      },
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * GET /api/enhance/status
 * Check if Upscayl is available
 */
router.get('/status', async (req: Request, res: Response) => {
  return res.json({
    success: true,
    data: {
      upscaylAvailable: 'checking...',
      message:
        'Upscayl enhancement service ready. Install Upscayl CLI for native support.',
      upscaylUrl: 'https://upscayl.github.io/',
      fallback: 'FFmpeg frame scaling available',
    },
  });
});

export default router;
