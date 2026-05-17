import express, { Router, Request, Response } from 'express';
import scriptVideoAlignmentService from '../services/scriptVideoAlignmentService';
import path from 'path';

const router = Router();

/**
 * POST /api/alignment/align-script
 * Align a downloaded video with a script
 */
router.post('/align-script', async (req: Request, res: Response) => {
  try {
    const { videoPath, scriptText, title } = req.body;

    if (!videoPath || !scriptText) {
      return res.status(400).json({
        error: 'Missing required fields: videoPath, scriptText',
      });
    }

    console.log(`🎯 Alignment request: ${title || videoPath}`);

    // Check if video file exists
    const fs = require('fs');
    if (!fs.existsSync(videoPath)) {
      return res.status(404).json({
        error: `Video file not found: ${videoPath}`,
      });
    }

    // Generate output path
    const fileName = path.basename(videoPath);
    const fileExt = path.extname(fileName);
    const baseName = path.basename(fileName, fileExt);
    const outputPath = path.join(
      path.dirname(videoPath),
      `${baseName}-aligned${fileExt}`
    );

    // Start alignment process
    const result = await scriptVideoAlignmentService.alignScriptToVideo(
      videoPath,
      scriptText,
      outputPath
    );

    return res.status(200).json({
      success: true,
      data: {
        alignmentId: Date.now().toString(),
        originalVideo: videoPath,
        alignedVideo: result.alignedVideoPath,
        transcript: result.transcript,
        scriptSentences: result.scriptSentences,
        segments: result.segments,
        totalDuration: result.totalDuration,
        processingTime: result.processingTime,
        status: 'completed',
      },
    });
  } catch (error) {
    console.error('❌ Alignment error:', error);
    return res.status(500).json({
      error: `Alignment failed: ${error}`,
    });
  }
});

/**
 * POST /api/alignment/extract-transcript
 * Extract and return transcript from video
 */
router.post('/extract-transcript', async (req: Request, res: Response) => {
  try {
    const { videoPath } = req.body;

    if (!videoPath) {
      return res.status(400).json({
        error: 'Missing required field: videoPath',
      });
    }

    console.log(`📝 Extracting transcript: ${videoPath}`);

    const fs = require('fs');
    if (!fs.existsSync(videoPath)) {
      return res.status(404).json({
        error: `Video file not found: ${videoPath}`,
      });
    }

    const transcript = await scriptVideoAlignmentService.extractTranscript(
      videoPath
    );

    return res.status(200).json({
      success: true,
      data: {
        videoPath,
        transcript,
        wordCount: transcript
          .reduce((sum, s) => sum + s.text.split(/\s+/).length, 0),
        totalDuration: transcript[transcript.length - 1]?.end || 0,
      },
    });
  } catch (error) {
    console.error('❌ Transcript extraction error:', error);
    return res.status(500).json({
      error: `Transcript extraction failed: ${error}`,
    });
  }
});

/**
 * POST /api/alignment/detect-scenes
 * Detect scene boundaries in video
 */
router.post('/detect-scenes', async (req: Request, res: Response) => {
  try {
    const { videoPath, threshold } = req.body;

    if (!videoPath) {
      return res.status(400).json({
        error: 'Missing required field: videoPath',
      });
    }

    console.log(`🎬 Detecting scenes: ${videoPath}`);

    const fs = require('fs');
    if (!fs.existsSync(videoPath)) {
      return res.status(404).json({
        error: `Video file not found: ${videoPath}`,
      });
    }

    const scenes = await scriptVideoAlignmentService.detectVideoScenes(
      videoPath,
      threshold || 27.0
    );

    return res.status(200).json({
      success: true,
      data: {
        videoPath,
        sceneCount: scenes.length,
        scenes,
        totalDuration: scenes[scenes.length - 1]?.end || 0,
      },
    });
  } catch (error) {
    console.error('❌ Scene detection error:', error);
    return res.status(500).json({
      error: `Scene detection failed: ${error}`,
    });
  }
});

/**
 * POST /api/alignment/match-script
 * Match script sentences to video segments
 */
router.post('/match-script', async (req: Request, res: Response) => {
  try {
    const { videoPath, scriptText } = req.body;

    if (!videoPath || !scriptText) {
      return res.status(400).json({
        error: 'Missing required fields: videoPath, scriptText',
      });
    }

    console.log(`🔍 Matching script to video: ${videoPath}`);

    const fs = require('fs');
    if (!fs.existsSync(videoPath)) {
      return res.status(404).json({
        error: `Video file not found: ${videoPath}`,
      });
    }

    // Extract transcript
    const transcript = await scriptVideoAlignmentService.extractTranscript(
      videoPath
    );

    // Parse script
    const scriptSentences =
      await scriptVideoAlignmentService.parseScriptSentences(scriptText);

    // Detect scenes
    const scenes = await scriptVideoAlignmentService.detectVideoScenes(
      videoPath
    );

    // Match
    const matches = await scriptVideoAlignmentService.matchScriptToVideo(
      scriptSentences,
      transcript,
      scenes
    );

    return res.status(200).json({
      success: true,
      data: {
        videoPath,
        scriptSentenceCount: scriptSentences.length,
        sceneCount: scenes.length,
        matches,
        totalAlignedDuration: matches.reduce(
          (sum, m) => sum + (m.sentence.expectedDuration || 0),
          0
        ),
      },
    });
  } catch (error) {
    console.error('❌ Script matching error:', error);
    return res.status(500).json({
      error: `Script matching failed: ${error}`,
    });
  }
});

export default router;
