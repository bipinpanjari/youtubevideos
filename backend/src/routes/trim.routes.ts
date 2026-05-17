import express, { Router, Request, Response } from 'express';
import losslessCutTrimService from '../services/losslessCutTrimService';

const router = Router();

/**
 * POST /api/trim/segment
 * Trim a single video segment (lossless)
 */
router.post('/segment', async (req: Request, res: Response) => {
  try {
    const { videoPath, startTime, duration, label } = req.body;

    if (!videoPath || startTime === undefined || !duration) {
      return res.status(400).json({
        error: 'Missing required fields: videoPath, startTime, duration',
      });
    }

    console.log(`✂️  Trim request: ${label || 'Segment'}`);

    const result = await losslessCutTrimService.trimVideoSegment(
      videoPath,
      startTime,
      duration,
      undefined,
      label
    );

    if (!result.success) {
      return res.status(500).json({
        error: 'Trim operation failed',
        details: result,
      });
    }

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error('❌ Trim error:', error);
    return res.status(500).json({
      error: `Trim failed: ${error.message}`,
    });
  }
});

/**
 * POST /api/trim/batch
 * Batch trim multiple segments from one video
 */
router.post('/batch', async (req: Request, res: Response) => {
  try {
    const { videoPath, segments } = req.body;

    if (!videoPath || !segments || !Array.isArray(segments)) {
      return res.status(400).json({
        error: 'Missing required fields: videoPath, segments (array)',
      });
    }

    console.log(`🎬 Batch trim request: ${segments.length} segments`);

    const result = await losslessCutTrimService.batchTrimSegments(videoPath, segments);

    if (!result.success) {
      return res.status(500).json({
        error: 'Batch trim operation failed',
        details: result,
      });
    }

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error('❌ Batch trim error:', error);
    return res.status(500).json({
      error: `Batch trim failed: ${error.message}`,
    });
  }
});

/**
 * POST /api/trim/concatenate
 * Concatenate multiple video segments without re-encoding
 */
router.post('/concatenate', async (req: Request, res: Response) => {
  try {
    const { segmentPaths, outputPath } = req.body;

    if (!segmentPaths || !Array.isArray(segmentPaths) || !outputPath) {
      return res.status(400).json({
        error: 'Missing required fields: segmentPaths (array), outputPath',
      });
    }

    console.log(`🔗 Concatenate request: ${segmentPaths.length} segments`);

    const result = await losslessCutTrimService.concatenateSegments(
      segmentPaths,
      outputPath
    );

    if (!result.success) {
      return res.status(500).json({
        error: 'Concatenation failed',
        details: result,
      });
    }

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error('❌ Concatenation error:', error);
    return res.status(500).json({
      error: `Concatenation failed: ${error.message}`,
    });
  }
});

/**
 * GET /api/trim/duration/:videoPath
 * Get video duration
 */
router.get('/duration/:videoPath', async (req: Request, res: Response) => {
  try {
    const videoPath = decodeURIComponent(req.params.videoPath);

    console.log(`📊 Duration request: ${videoPath}`);

    const duration = await losslessCutTrimService.getVideoDuration(videoPath);

    if (duration === 0) {
      return res.status(404).json({
        error: 'Could not determine video duration',
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        videoPath,
        duration,
      },
    });
  } catch (error: any) {
    console.error('❌ Duration error:', error);
    return res.status(500).json({
      error: `Duration check failed: ${error.message}`,
    });
  }
});

/**
 * POST /api/trim/metadata
 * Get video metadata
 */
router.post('/metadata', async (req: Request, res: Response) => {
  try {
    const { videoPath } = req.body;

    if (!videoPath) {
      return res.status(400).json({
        error: 'Missing required field: videoPath',
      });
    }

    console.log(`📋 Metadata request: ${videoPath}`);

    const metadata = await losslessCutTrimService.getVideoMetadata(videoPath);

    if (!metadata) {
      return res.status(500).json({
        error: 'Failed to extract metadata',
      });
    }

    return res.status(200).json({
      success: true,
      data: metadata,
    });
  } catch (error: any) {
    console.error('❌ Metadata error:', error);
    return res.status(500).json({
      error: `Metadata extraction failed: ${error.message}`,
    });
  }
});

/**
 * POST /api/trim/detect-silence
 * Detect silent segments in video
 */
router.post('/detect-silence', async (req: Request, res: Response) => {
  try {
    const { videoPath, threshold } = req.body;

    if (!videoPath) {
      return res.status(400).json({
        error: 'Missing required field: videoPath',
      });
    }

    console.log(`🔍 Silence detection: ${videoPath}`);

    const segments = await losslessCutTrimService.detectSilentSegments(
      videoPath,
      threshold || -40
    );

    return res.status(200).json({
      success: true,
      data: {
        videoPath,
        silentSegments: segments,
        segmentCount: segments.length,
      },
    });
  } catch (error: any) {
    console.error('❌ Silence detection error:', error);
    return res.status(500).json({
      error: `Silence detection failed: ${error.message}`,
    });
  }
});

export default router;
