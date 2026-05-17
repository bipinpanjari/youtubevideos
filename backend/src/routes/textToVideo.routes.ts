import { Router, Request, Response } from 'express';
import { analyzeScriptAdvanced, generateCharacterProfile, convertSentenceToVideoPrompt } from '../services/openRouterService';
import { generateCharacterReference, classifyEmotion, classifyGenre, generateImage, isHuggingFaceConfigured } from '../services/huggingFaceService';
import { VideoExpressService } from '../services/videoExpressService';
import { generateId } from '../../../shared/constants';
import { analyzeScript, splitIntoSentences } from '../services/keywordExtractor';
import { asyncHandler, sendSuccess, sendError } from '../utils/errorHandler';
import * as path from 'path';

export function createTextToVideoRoutes(videoExpressService: VideoExpressService): Router {
  const router = Router();

/**
 * GET /api/text-to-video/models
 * Get available AI models for text-to-video generation
 */
router.get('/models', asyncHandler(async (req: Request, res: Response) => {
    const models = [
        { 
            id: 'pika-1', 
            name: 'Pika 1.0', 
            provider: 'Pika Labs',
            description: 'High-quality video generation with good consistency',
            features: ['text-to-video', 'image-to-video', 'consistency'],
            maxDuration: 10,
            quality: 'high'
        },
        { 
            id: 'runway-gen3', 
            name: 'Runway Gen-3', 
            provider: 'Runway',
            description: 'Advanced video generation with superior realism',
            features: ['text-to-video', 'image-to-video', 'style-transfer'],
            maxDuration: 10,
            quality: 'ultra'
        },
        { 
            id: 'stability-svd', 
            name: 'Stable Video Diffusion', 
            provider: 'Stability AI',
            description: 'Open-source video generation from images',
            features: ['image-to-video', 'local-deployment'],
            maxDuration: 4,
            quality: 'good'
        }
    ];
    
    sendSuccess(res, { models, count: models.length }, 'AI models retrieved', 200);
}));

/**
 * GET /api/text-to-video/categories
 * Get available script categories
 */
router.get('/categories', asyncHandler(async (req: Request, res: Response) => {
    const categories = [
        { id: 'educational', name: 'Educational', description: 'Informative and learning-focused' },
        { id: 'promotional', name: 'Promotional', description: 'Marketing and advertising' },
        { id: 'entertainment', name: 'Entertainment', description: 'Fun and engaging content' },
        { id: 'documentary', name: 'Documentary', description: 'Factual and informative' },
        { id: 'storytelling', name: 'Storytelling', description: 'Narrative-driven content' },
        { id: 'tutorial', name: 'Tutorial', description: 'How-to and instructional' },
        { id: 'vlog', name: 'Vlog', description: 'Personal video blog' },
        { id: 'animation', name: 'Animation', description: 'Animated storytelling' }
    ];
    
    sendSuccess(res, { categories, count: categories.length }, 'Script categories retrieved', 200);
}));

/**
 * GET /api/text-to-video/genres
 * Get available visual genres/styles
 */
router.get('/genres', asyncHandler(async (req: Request, res: Response) => {
    const genres = [
        { id: 'cinematic', name: 'Cinematic', description: 'Film-like quality' },
        { id: 'photorealistic', name: 'Photorealistic', description: 'Realistic and detailed' },
        { id: 'stylized', name: 'Stylized', description: 'Artistic and abstract' },
        { id: 'animated', name: 'Animated', description: 'Cartoon or animation style' },
        { id: 'documentary', name: 'Documentary', description: 'Documentary style' },
        { id: 'minimalist', name: 'Minimalist', description: 'Clean and simple' }
    ];
    
    sendSuccess(res, { genres, count: genres.length }, 'Visual genres retrieved', 200);
}));

/**
 * GET /api/text-to-video/test-hugging-face
 * Test endpoint to verify Hugging Face image generation works
 */
router.get('/test-hugging-face', asyncHandler(async (req: Request, res: Response) => {
    if (!isHuggingFaceConfigured()) {
        return sendError(res, 'Hugging Face API key not configured. Please set HUGGINGFACE_API_KEY in .env file', 400);
    }

    console.log('🧪 Testing Hugging Face image generation...');
    
    const testPrompt = 'A professional portrait of a young woman with brown eyes and long dark hair, cinematic style, high quality';
    const imageBuffer = await generateImage(testPrompt, 'blurry, low quality');

    // Convert to base64 for display
    const base64Image = imageBuffer.toString('base64');

    sendSuccess(res, {
        imageUrl: `data:image/png;base64,${base64Image}`,
        prompt: testPrompt,
        generatedAt: new Date().toISOString()
    }, '✅ Hugging Face image generation is working!');
}));

/**
 * POST /api/text-to-video/analyze
 * Comprehensive script analysis with character detection, theme analysis
 */
router.post('/analyze', asyncHandler(async (req: Request, res: Response) => {
    const { script, category } = req.body;

    if (!script || typeof script !== 'string' || script.trim().length === 0) {
        return sendError(res, 'Script is required and must be a non-empty string', 400);
    }

    if (!category || typeof category !== 'string' || category.trim().length === 0) {
        return sendError(res, 'Category is required and must be a non-empty string', 400);
    }

    // Use OpenRouter for advanced analysis if available
    let analysis;
    try {
        analysis = await analyzeScriptAdvanced(script, category);
    } catch (error) {
        console.log('OpenRouter not available, using fallback analysis');
        // Fallback to basic analysis
        analysis = {
            characters: [],
            theme: {
                primaryGenre: category.toLowerCase(),
                visualStyle: 'cinematic',
                colorPalette: { mood: 'balanced', primary: ['natural'] },
                cinematicStyle: 'standard',
                era: 'modern'
            },
            locations: [],
            emotionalArc: ['introduction', 'development', 'conclusion']
        };
    }

    // Split into sentences
    const sentences = splitIntoSentences(script);

    sendSuccess(res, {
        analysis,
        sentences: sentences.map((text, index) => ({
            id: generateId(),
            text,
            index,
            duration: Math.max((text.split(/\s+/).length / 150) * 60, 2)
        })),
        totalDuration: sentences.reduce((sum, text) =>
            sum + Math.max((text.split(/\s+/).length / 150) * 60, 2), 0
        )
    }, 'Script analyzed successfully');
}));

/**
 * POST /api/text-to-video/generate-character-profile
 * Generate detailed character description
 */
router.post('/generate-character-profile', asyncHandler(async (req: Request, res: Response) => {
    const { characterName, scriptContext, genre } = req.body;

    if (!characterName || typeof characterName !== 'string' || characterName.trim().length === 0) {
        return sendError(res, 'Character name is required and must be a non-empty string', 400);
    }

    if (!scriptContext || typeof scriptContext !== 'string' || scriptContext.trim().length === 0) {
        return sendError(res, 'Script context is required and must be a non-empty string', 400);
    }

    const profile = await generateCharacterProfile(
        characterName,
        scriptContext,
        genre || 'drama'
    );

    sendSuccess(res, {
        characterName,
        description: profile,
        referencePrompt: `${profile}, character reference sheet, consistent design, model sheet, ${genre} style`
    }, 'Character profile generated successfully');
}));

/**
 * POST /api/text-to-video/generate-character-reference
 * Generate character reference images
 */
router.post('/generate-character-reference', asyncHandler(async (req: Request, res: Response) => {
    const { characterDescription, visualStyle } = req.body;

    if (!characterDescription || typeof characterDescription !== 'string' || characterDescription.trim().length === 0) {
        return sendError(res, 'Character description is required and must be a non-empty string', 400);
    }

    const references = await generateCharacterReference(
        characterDescription,
        visualStyle || 'cinematic'
    );

    // Convert buffers to base64 for transmission
    sendSuccess(res, {
        frontView: `data:image/png;base64,${references.frontView.toString('base64')}`,
        sideView: `data:image/png;base64,${references.sideView.toString('base64')}`,
        threeQuarterView: `data:image/png;base64,${references.threeQuarterView.toString('base64')}`
    }, 'Character reference images generated successfully');
}));

  /**
   * POST /api/text-to-video/generate-video
   * Generate video for a sentence/scene using VideoExpress
   */
  router.post('/generate-video', asyncHandler(async (req: Request, res: Response) => {
    const { sentence, sentenceIndex, characters, theme, previousContext } = req.body;

    if (!sentence || typeof sentence !== 'string' || sentence.trim().length === 0) {
        return sendError(res, 'Sentence is required and must be a non-empty string', 400);
    }

    if (sentenceIndex === undefined || sentenceIndex === null || typeof sentenceIndex !== 'number') {
        return sendError(res, 'Sentence index is required and must be a number', 400);
    }

    if (sentenceIndex < 0) {
        return sendError(res, 'Sentence index must be a non-negative number', 400);
    }

    // First, convert to video prompt
    const promptData = await convertSentenceToVideoPrompt(
        sentence,
        sentenceIndex,
        characters || [],
        theme || { primaryGenre: 'drama', visualStyle: 'cinematic', colorPalette: { mood: 'balanced' } },
        previousContext
    );

    // Check if VideoExpress is connected
    const isConnected = await videoExpressService.isConnected();
    if (!isConnected) {
      // Return mock/demo response if not connected
      const videoJobId = `video_demo_${Date.now()}_${sentenceIndex}`;
      const estimatedDuration = Math.max(2, Math.ceil(sentence.length / 100));
      
      return sendSuccess(res, {
        jobId: videoJobId,
        videoPrompt: promptData.videoPrompt,
        negativePrompt: promptData.negativePrompt,
        metadata: promptData.metadata,
        estimatedDuration,
        status: 'demo',
        sentenceIndex,
        note: 'Demo mode: VideoExpress not connected. Connect via /api/video-express/connect to generate real videos.',
        demoVideoUrl: 'https://media.giphy.com/media/3o6ZsYq8d8rg0uAJiM/giphy.gif'
      }, 'Video generation (demo mode)', 200);
    }

    try {
      // Generate actual video using VideoExpress
      const job = await videoExpressService.generateVideo(
        sentence,
        promptData.videoPrompt,
        promptData.negativePrompt
      );

      const estimatedDuration = Math.max(2, Math.ceil(sentence.length / 100));

      sendSuccess(res, {
        jobId: job.id,
        status: job.status,
        progress: job.progress,
        videoPrompt: promptData.videoPrompt,
        negativePrompt: promptData.negativePrompt,
        metadata: promptData.metadata,
        estimatedDuration,
        sentenceIndex,
        createdAt: new Date().toISOString(),
        message: 'Video generation started. Video will be ready shortly.'
      }, 'Video generation job queued', 202);
    } catch (error: any) {
      sendError(res, `Failed to start video generation: ${error.message}`, 500);
    }
  }));

/**
 * POST /api/text-to-video/convert-to-video-prompt
 * Convert sentence to video generation prompt
 */
router.post('/convert-to-video-prompt', asyncHandler(async (req: Request, res: Response) => {
    const { sentence, sentenceIndex, characters, theme, previousContext } = req.body;

    if (!sentence || typeof sentence !== 'string' || sentence.trim().length === 0) {
        return sendError(res, 'Sentence is required and must be a non-empty string', 400);
    }

    if (sentenceIndex === undefined || sentenceIndex === null || typeof sentenceIndex !== 'number') {
        return sendError(res, 'Sentence index is required and must be a number', 400);
    }

    const promptData = await convertSentenceToVideoPrompt(
        sentence,
        sentenceIndex,
        characters || [],
        theme || { primaryGenre: 'drama', visualStyle: 'cinematic', colorPalette: { mood: 'balanced' } },
        previousContext
    );

    sendSuccess(res, {
        videoPrompt: promptData.videoPrompt,
        negativePrompt: promptData.negativePrompt,
        metadata: promptData.metadata,
        estimatedDuration: Math.max(2, Math.ceil(sentence.length / 100))
    }, 'Video prompt converted successfully');
}));

/**
 * POST /api/text-to-video/detect-emotion
 * Detect emotion in text for music selection
 */
router.post('/detect-emotion', asyncHandler(async (req: Request, res: Response) => {
    const { text } = req.body;

    if (!text || typeof text !== 'string' || text.trim().length === 0) {
        return sendError(res, 'Text is required and must be a non-empty string', 400);
    }

    const emotion = await classifyEmotion(text);

    sendSuccess(res, emotion, 'Emotion detected successfully');
}));

/**
 * POST /api/text-to-video/classify-genre
 * Classify script genre
 */
router.post('/classify-genre', asyncHandler(async (req: Request, res: Response) => {
    const { text } = req.body;

    if (!text || typeof text !== 'string' || text.trim().length === 0) {
        return sendError(res, 'Text is required and must be a non-empty string', 400);
    }

    const genre = await classifyGenre(text);

    sendSuccess(res, genre, 'Genre classified successfully');
  }));

  /**
   * GET /api/text-to-video/video-status/:jobId
   * Get video generation status
   */
  router.get('/video-status/:jobId', asyncHandler(async (req: Request, res: Response) => {
    const { jobId } = req.params;

    if (!jobId || jobId.trim().length === 0) {
      return sendError(res, 'Job ID is required', 400);
    }

    try {
      const job = videoExpressService.getJobStatus(jobId);
      
      if (!job) {
        return sendError(res, `Video job not found: ${jobId}`, 404);
      }

      sendSuccess(res, {
        jobId: job.id,
        status: job.status,
        progress: job.progress,
        videoUrl: job.videoUrl,
        error: job.error,
        createdAt: job.createdAt
      }, 'Video status retrieved');
    } catch (error: any) {
      sendError(res, `Failed to get video status: ${error.message}`, 500);
    }
  }));

  return router;
}

export default createTextToVideoRoutes;
