/**
 * Remotion Animation Routes
 * Endpoints for creating animated titles, intros, outros, and transitions
 */

import { Router, Request, Response } from 'express';
import RemotionAnimationService from '../services/remotionAnimationService';

const router = Router();
const remotionService = new RemotionAnimationService('./public/exports');

/**
 * POST /api/animate/title
 * Create an animated title video
 */
router.post('/title', async (req: Request, res: Response) => {
  try {
    const {
      text,
      duration = 3000,
      fontSize = 72,
      fontColor = '#ffffff',
      backgroundColor = '#000000',
      animationStyle = 'fade',
    } = req.body;

    if (!text) {
      return res.status(400).json({
        success: false,
        error: 'Text is required',
      });
    }

    const result = await remotionService.createAnimatedTitle({
      type: 'title',
      text,
      duration,
      fontSize,
      fontColor,
      backgroundColor,
      animationStyle,
    });

    if (!result.success) {
      return res.status(500).json({
        success: false,
        error: result.error,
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
 * POST /api/animate/intro
 * Create an animated intro video
 */
router.post('/intro', async (req: Request, res: Response) => {
  try {
    const { title, subtitle, duration = 5000 } = req.body;

    if (!title) {
      return res.status(400).json({
        success: false,
        error: 'Title is required',
      });
    }

    const result = await remotionService.createAnimatedIntro(title, subtitle, duration);

    if (!result.success) {
      return res.status(500).json({
        success: false,
        error: result.error,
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
 * POST /api/animate/outro
 * Create an animated outro video
 */
router.post('/outro', async (req: Request, res: Response) => {
  try {
    const { text = 'Thank You!', duration = 3000 } = req.body;

    const result = await remotionService.createAnimatedOutro(text, duration);

    if (!result.success) {
      return res.status(500).json({
        success: false,
        error: result.error,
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
 * POST /api/animate/transition
 * Create an animated transition video
 */
router.post('/transition', async (req: Request, res: Response) => {
  try {
    const { duration = 1000, style = 'fade' } = req.body;

    if (!['fade', 'slide', 'wipe'].includes(style)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid transition style. Use: fade, slide, or wipe',
      });
    }

    const result = await remotionService.createTransition(duration, style);

    if (!result.success) {
      return res.status(500).json({
        success: false,
        error: result.error,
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
 * POST /api/animate/sequence
 * Create full animation sequence (intro → video → outro)
 */
router.post('/sequence', async (req: Request, res: Response) => {
  try {
    const {
      videoPath,
      title,
      includeIntro = true,
      includeOutro = true,
      introText,
      outroText,
    } = req.body;

    if (!videoPath || !title) {
      return res.status(400).json({
        success: false,
        error: 'videoPath and title are required',
      });
    }

    const result = await remotionService.createAnimationSequence(videoPath, title, {
      includeIntro,
      includeOutro,
      introText,
      outroText,
    });

    if (!result.success) {
      return res.status(500).json({
        success: false,
        error: 'Failed to create animation sequence',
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
 * GET /api/animate/info
 * Get animation service information
 */
router.get('/info', (req: Request, res: Response) => {
  const info = remotionService.getServiceInfo();
  return res.json({
    success: true,
    data: info,
  });
});

/**
 * GET /api/animate/styles
 * Get available animation styles
 */
router.get('/styles', (req: Request, res: Response) => {
  const styles = remotionService.getAnimationStyles();
  return res.json({
    success: true,
    data: {
      styles,
      count: styles.length,
    },
  });
});

export default router;
