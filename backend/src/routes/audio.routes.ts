import { Router, Request, Response } from 'express';
import { asyncHandler, sendSuccess, sendError } from '../utils/errorHandler';

const router = Router();

// In-memory storage for background music and sound effects
const backgroundMusic = [
    { id: 'bgm-001', name: 'Ambient Chill', genre: 'ambient', duration: 120, url: '/audio/bgm-001.mp3' },
    { id: 'bgm-002', name: 'Upbeat Energetic', genre: 'pop', duration: 180, url: '/audio/bgm-002.mp3' },
    { id: 'bgm-003', name: 'Cinematic Epic', genre: 'cinematic', duration: 240, url: '/audio/bgm-003.mp3' }
];

const soundEffects = [
    { id: 'sfx-001', name: 'Camera Click', category: 'UI', duration: 0.5, url: '/audio/sfx-001.mp3' },
    { id: 'sfx-002', name: 'Whoosh', category: 'transition', duration: 0.3, url: '/audio/sfx-002.mp3' },
    { id: 'sfx-003', name: 'Applause', category: 'audience', duration: 3, url: '/audio/sfx-003.mp3' }
];

const audioLibrary = new Map();

/**
 * GET /api/audio/background-music
 * Get available background music
 */
router.get('/background-music', asyncHandler(async (req: Request, res: Response) => {
    const genre = req.query.genre as string;
    
    let results = backgroundMusic;
    if (genre) {
        results = backgroundMusic.filter(m => m.genre === genre);
    }
    
    sendSuccess(res, {
        music: results,
        count: results.length,
        genres: ['ambient', 'pop', 'cinematic', 'electronic', 'acoustic']
    }, 'Background music retrieved', 200);
}));

/**
 * GET /api/audio/sound-effects
 * Get available sound effects
 */
router.get('/sound-effects', asyncHandler(async (req: Request, res: Response) => {
    const category = req.query.category as string;
    
    let results = soundEffects;
    if (category) {
        results = soundEffects.filter(s => s.category === category);
    }
    
    sendSuccess(res, {
        effects: results,
        count: results.length,
        categories: ['UI', 'transition', 'audience', 'nature', 'technology']
    }, 'Sound effects retrieved', 200);
}));

/**
 * GET /api/audio/list
 * List all audio files
 */
router.get('/list', asyncHandler(async (req: Request, res: Response) => {
    const allAudio = Array.from(audioLibrary.values());
    
    sendSuccess(res, {
        audio: allAudio,
        count: allAudio.length
    }, 'Audio library retrieved', 200);
}));

/**
 * POST /api/audio/upload
 * Upload custom audio
 */
router.post('/upload', asyncHandler(async (req: Request, res: Response) => {
    const { name, category } = req.body;
    
    if (!name) {
        return sendError(res, 'Audio name required', 400);
    }
    
    const audioId = `audio-${Date.now()}`;
    const audio = {
        id: audioId,
        name,
        category: category || 'custom',
        uploadedAt: new Date(),
        url: `/audio/${audioId}.mp3`
    };
    
    audioLibrary.set(audioId, audio);
    
    sendSuccess(res, audio, 'Audio uploaded', 201);
}));

/**
 * POST /api/audio/mix
 * Mix multiple audio tracks
 */
router.post('/mix', asyncHandler(async (req: Request, res: Response) => {
    const { backgroundMusic: bgm, soundEffects: sfx, voiceOver } = req.body;
    
    const mixId = `mix-${Date.now()}`;
    const mix = {
        id: mixId,
        backgroundMusic: bgm,
        soundEffects: sfx || [],
        voiceOver: voiceOver || null,
        createdAt: new Date(),
        url: `/audio/${mixId}.mp3`
    };
    
    sendSuccess(res, mix, 'Audio mix created', 201);
}));

/**
 * GET /api/audio/search
 * Search for background music
 */
router.get('/search', asyncHandler(async (req: Request, res: Response) => {
    const { query, genre, mood, bpm, limit = 20 } = req.query;

    // Validate optional parameters
    if (query && typeof query === 'string' && query.toString().trim().length === 0) {
        return sendError(res, 'Query parameter cannot be empty if provided', 400);
    }

    // Validate optional numeric parameters if provided
    if (bpm) {
        const bpmNum = parseInt(bpm as string);
        if (isNaN(bpmNum) || bpmNum < 0 || bpmNum > 300) {
            return sendError(res, 'BPM must be a number between 0 and 300', 400);
        }
    }

    // Build search filters
    const searchFilters = {
        query: query ? (query as string).trim() : '',
        genre: genre ? (genre as string).toLowerCase() : '',
        mood: mood ? (mood as string).toLowerCase() : '',
        bpm: bpm ? parseInt(bpm as string) : null,
        limit: Math.min(parseInt(limit as string) || 20, 100)
    };

    // Mock search results based on filters
    const mockResults = [
        {
            id: 'bgm-search-001',
            title: 'Ambient Relaxation',
            artist: 'Royalty Free Music',
            genre: 'ambient',
            mood: 'calm',
            bpm: 80,
            duration: 240,
            url: '/audio/ambient-001.mp3',
            license: 'CC0',
            tags: ['ambient', 'peaceful', 'meditation']
        },
        {
            id: 'bgm-search-002',
            title: 'Upbeat Energy',
            artist: 'Music Creator',
            genre: 'pop',
            mood: 'energetic',
            bpm: 128,
            duration: 180,
            url: '/audio/upbeat-001.mp3',
            license: 'CC-BY',
            tags: ['pop', 'upbeat', 'energetic']
        },
        {
            id: 'bgm-search-003',
            title: 'Cinematic Adventure',
            artist: 'Film Composer',
            genre: 'cinematic',
            mood: 'epic',
            bpm: 100,
            duration: 300,
            url: '/audio/cinematic-001.mp3',
            license: 'CC-BY-SA',
            tags: ['cinematic', 'epic', 'adventure']
        }
    ];

    // Filter results based on search criteria
    let filteredResults = mockResults;

    if (searchFilters.query) {
        const query_lower = searchFilters.query.toLowerCase();
        filteredResults = filteredResults.filter(item =>
            item.title.toLowerCase().includes(query_lower) ||
            item.tags.some(tag => tag.includes(query_lower))
        );
    }

    if (searchFilters.genre) {
        filteredResults = filteredResults.filter(item => item.genre === searchFilters.genre);
    }

    if (searchFilters.mood) {
        filteredResults = filteredResults.filter(item => item.mood === searchFilters.mood);
    }

    if (searchFilters.bpm !== null) {
        const bpmRange = 20;
        filteredResults = filteredResults.filter(item =>
            Math.abs(item.bpm - (searchFilters.bpm as number)) <= bpmRange
        );
    }

    // Apply limit
    filteredResults = filteredResults.slice(0, searchFilters.limit);

    sendSuccess(res, {
        results: filteredResults,
        count: filteredResults.length,
        filters: {
            query: searchFilters.query || null,
            genre: searchFilters.genre || null,
            mood: searchFilters.mood || null,
            bpm: searchFilters.bpm || null
        },
        totalAvailable: mockResults.length
    }, `Found ${filteredResults.length} music tracks`);
}));

/**
 * POST /api/audio/tts
 * Generate text-to-speech audio
 */
router.post('/tts', asyncHandler(async (req: Request, res: Response) => {
    const { text, language = 'en', voice = 'default', rate = 1.0 } = req.body;

    if (!text || typeof text !== 'string' || text.trim().length === 0) {
        return sendError(res, 'Text is required and must be a non-empty string', 400);
    }

    if (text.length > 5000) {
        return sendError(res, 'Text is too long. Maximum 5000 characters allowed', 400);
    }

    // Validate language if provided
    const validLanguages = ['en', 'es', 'fr', 'de', 'it', 'pt', 'ja', 'ko', 'zh'];
    if (!validLanguages.includes(language.toString().toLowerCase())) {
        return sendError(res, `Invalid language. Supported: ${validLanguages.join(', ')}`, 400);
    }

    // Validate voice
    const validVoices = ['default', 'male', 'female', 'male-deep', 'female-high', 'neutral'];
    if (!validVoices.includes(voice.toString().toLowerCase())) {
        return sendError(res, `Invalid voice. Supported: ${validVoices.join(', ')}`, 400);
    }

    // Validate speech rate
    if (rate < 0.5 || rate > 2.0) {
        return sendError(res, 'Speech rate must be between 0.5 and 2.0', 400);
    }

    // Generate TTS job
    const ttsJobId = `tts-${Date.now()}`;
    const audioUrl = `/audio/${ttsJobId}.mp3`;
    const estimatedDuration = (text.length / 150) * (1 / rate); // Rough estimate: 150 chars per second

    sendSuccess(res, {
        jobId: ttsJobId,
        audioUrl,
        text: text.substring(0, 100) + (text.length > 100 ? '...' : ''),
        language,
        voice,
        rate,
        estimatedDuration: Math.max(Math.ceil(estimatedDuration), 1),
        status: 'processing',
        createdAt: new Date().toISOString()
    }, 'TTS generation job created', 201);
}));

/**
 * GET /api/audio/voices
 * Get available text-to-speech voices
 */
router.get('/voices', asyncHandler(async (req: Request, res: Response) => {
    const voices = [
        { id: 'default', name: 'Default', gender: 'neutral', description: 'Standard voice' },
        { id: 'male', name: 'Male', gender: 'male', description: 'Standard male voice' },
        { id: 'female', name: 'Female', gender: 'female', description: 'Standard female voice' },
        { id: 'male-deep', name: 'Deep Male', gender: 'male', description: 'Deep, resonant male voice' },
        { id: 'female-high', name: 'High Female', gender: 'female', description: 'Higher pitched female voice' },
        { id: 'neutral', name: 'Neutral', gender: 'neutral', description: 'Neutral robotic voice' }
    ];

    sendSuccess(res, { voices, count: voices.length }, 'Voices retrieved', 200);
}));

export default router;
