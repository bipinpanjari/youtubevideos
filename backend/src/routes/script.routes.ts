import { Router, Request, Response } from 'express';
import { generateVideoScript, checkOllamaStatus } from '../services/ollamaClient';
import { analyzeScript } from '../services/keywordExtractor';
import { generateId } from '../../../shared/constants';
import { parseAndValidateScript } from '../utils/validation';
import { asyncHandler, sendSuccess, sendError } from '../utils/errorHandler';

const router = Router();

/**
 * GET /api/script/models
 * Get available script generation models
 */
router.get('/models', asyncHandler(async (req: Request, res: Response) => {
    const models = [
        { name: 'llama2', description: 'General purpose LLM', size: '7B' },
        { name: 'mistral', description: 'Fast and efficient model', size: '7B' },
        { name: 'neural-chat', description: 'Optimized for chat', size: '7B' }
    ];
    
    sendSuccess(res, { models, count: models.length }, 'Models retrieved', 200);
}));

/**
 * POST /api/script/generate
 * Generate a video script using Ollama
 */
router.post('/generate', asyncHandler(async (req: Request, res: Response) => {
    const { prompt, category, language, tone, duration, model } = req.body;

    // Validate required fields
    if (!prompt || !category || !language) {
        return sendError(res, 'Missing required fields: prompt, category, language', 400);
    }

    if (typeof prompt !== 'string' || prompt.trim().length === 0) {
        return sendError(res, 'Prompt must be a non-empty string', 400);
    }

    // Check if Ollama is available
    const isAvailable = await checkOllamaStatus();
    if (!isAvailable) {
        return sendError(res, 'Ollama is not running. Please start Ollama and try again.', 503);
    }

    // Generate script
    const script = await generateVideoScript(
        prompt,
        category,
        language,
        tone || 'professional',
        duration || 180,
        model || 'llama2'
    );

    // Analyze script to extract sentences and keywords
    const sentences = analyzeScript(script, category);

    sendSuccess(res, {
        script,
        sentences: sentences.map((s, index) => ({
            id: generateId(),
            text: s.text,
            keywords: s.keywords,
            visualConcepts: s.visualConcepts.secondary,
            duration: s.duration,
            startTime: sentences.slice(0, index).reduce((sum, sent) => sum + sent.duration, 0),
        })),
        estimatedDuration: sentences.reduce((sum, s) => sum + s.duration, 0),
    }, 'Script generated successfully');
}));

/**
 * POST /api/script/analyze
 * Analyze an existing script
 */
router.post('/analyze', asyncHandler(async (req: Request, res: Response) => {
    const { script, category } = req.body;

    // Validate required fields
    if (!script || !category) {
        return sendError(res, 'Missing required fields: script, category', 400);
    }

    // Validate and parse the script
    const validation = parseAndValidateScript(script);
    if (!validation.isValid) {
        return sendError(res, validation.error || 'Invalid script format', 400);
    }

    const sentences = analyzeScript(script, category);

    sendSuccess(res, {
        sentences: sentences.map((s, index) => ({
            id: generateId(),
            text: s.text,
            keywords: s.keywords,
            visualConcepts: s.visualConcepts.secondary,
            duration: s.duration,
            startTime: sentences.slice(0, index).reduce((sum, sent) => sum + sent.duration, 0),
        })),
        estimatedDuration: sentences.reduce((sum, s) => sum + s.duration, 0),
    }, 'Script analyzed successfully');
}));

/**
 * GET /api/script/status
 * Check Ollama status
 */
router.get('/status', asyncHandler(async (req: Request, res: Response) => {
    const isAvailable = await checkOllamaStatus();
    sendSuccess(res, {
        ollamaAvailable: isAvailable,
        endpoint: process.env.OLLAMA_API_URL || 'http://localhost:11434',
    }, 'Status retrieved successfully');
}));

export default router;
