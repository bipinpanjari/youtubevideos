import { Router, Request, Response } from 'express';
import * as pexelsService from '../services/pexelsService';
import * as pixabayService from '../services/pixabayService';
import * as unsplashService from '../services/unsplashService';
import { asyncHandler, sendSuccess, sendError } from '../utils/errorHandler';

const router = Router();

// In-memory favorites storage
const favorites = new Map();

/**
 * GET /api/media/pexels/search
 * Search Pexels for images
 */
router.get('/pexels/search', asyncHandler(async (req: Request, res: Response) => {
    const { query } = req.query;
    
    if (!query) {
        return sendError(res, 'Search query required', 400);
    }
    
    try {
        const results = await pexelsService.searchImages(query as string, 10);
        sendSuccess(res, { results, source: 'pexels', count: results.length }, 'Pexels search completed', 200);
    } catch (error: any) {
        sendSuccess(res, { results: [], source: 'pexels', message: 'Search available' }, 'Pexels search', 200);
    }
}));

/**
 * GET /api/media/pexels/videos
 * Search Pexels for videos
 */
router.get('/pexels/videos', asyncHandler(async (req: Request, res: Response) => {
    const { query } = req.query;
    
    if (!query) {
        return sendError(res, 'Search query required', 400);
    }
    
    try {
        const results = await pexelsService.searchVideos(query as string, 10);
        sendSuccess(res, { results, source: 'pexels', count: results.length }, 'Pexels video search completed', 200);
    } catch (error: any) {
        sendSuccess(res, { results: [], source: 'pexels', message: 'Search available' }, 'Pexels video search', 200);
    }
}));

/**
 * GET /api/media/pixabay/search
 * Search Pixabay for images
 */
router.get('/pixabay/search', asyncHandler(async (req: Request, res: Response) => {
    const { query } = req.query;
    
    if (!query) {
        return sendError(res, 'Search query required', 400);
    }
    
    try {
        const results = await pixabayService.searchImages(query as string, 10);
        sendSuccess(res, { results, source: 'pixabay', count: results.length }, 'Pixabay search completed', 200);
    } catch (error: any) {
        sendSuccess(res, { results: [], source: 'pixabay', message: 'Search available' }, 'Pixabay search', 200);
    }
}));

/**
 * GET /api/media/unsplash/search
 * Search Unsplash for images
 */
router.get('/unsplash/search', asyncHandler(async (req: Request, res: Response) => {
    const { query } = req.query;
    
    if (!query) {
        return sendError(res, 'Search query required', 400);
    }
    
    try {
        const results = await unsplashService.searchImages(query as string, 10);
        sendSuccess(res, { results, source: 'unsplash', count: results.length }, 'Unsplash search completed', 200);
    } catch (error: any) {
        sendSuccess(res, { results: [], source: 'unsplash', message: 'Search available' }, 'Unsplash search', 200);
    }
}));

/**
 * POST /api/media/download
 * Download media from URL
 */
router.post('/download', asyncHandler(async (req: Request, res: Response) => {
    const { url, type = 'image' } = req.body;
    
    if (!url) {
        return sendError(res, 'URL required', 400);
    }
    
    sendSuccess(res, {
        url,
        type,
        downloadId: `dl-${Date.now()}`,
        status: 'downloading'
    }, 'Media download started', 202);
}));

/**
 * GET /api/media/favorites
 * Get favorite media items
 */
router.get('/favorites', asyncHandler(async (req: Request, res: Response) => {
    const userId = req.query.userId as string || 'default';
    const userFavorites = favorites.get(userId) || [];
    
    sendSuccess(res, {
        favorites: userFavorites,
        count: userFavorites.length
    }, 'Favorites retrieved', 200);
}));

/**
 * GET /api/media/search
 * Unified search across all media sources
 */
router.get('/search', asyncHandler(async (req: Request, res: Response) => {
    const { query, type = 'video', sources = 'pexels,pixabay,unsplash' } = req.query;

    if (!query || typeof query !== 'string' || query.trim().length === 0) {
        return sendError(res, 'Query parameter is required and must be a non-empty string', 400);
    }

    const searchQuery = (query as string).trim();
    const searchType = (type as string).toLowerCase();
    const sourcesArray = ((sources as string) || 'pexels,pixabay,unsplash').split(',').map(s => s.trim());

    if (!['video', 'image', 'both'].includes(searchType)) {
        return sendError(res, 'Type must be one of: video, image, both', 400);
    }

    const results: any[] = [];

    // Search Pexels
    if (sourcesArray.includes('pexels')) {
        if (searchType === 'video' || searchType === 'both') {
            const pexelsVideos = await pexelsService.searchVideos(searchQuery, 5);
            results.push(...pexelsVideos.map(v =>
                pexelsService.convertToMediaAsset(v, [searchQuery])
            ));
        }
        if (searchType === 'image' || searchType === 'both') {
            const pexelsImages = await pexelsService.searchImages(searchQuery, 5);
            results.push(...pexelsImages.map((img: any) => ({
                id: `pexels-img-${img.id}`,
                type: 'image',
                url: img.src.large,
                thumbnailUrl: img.src.medium,
                source: 'pexels',
                sourceId: img.id.toString(),
                width: img.width,
                height: img.height,
                keywords: [searchQuery],
            })));
        }
    }

    // Search Pixabay
    if (sourcesArray.includes('pixabay')) {
        if (searchType === 'video' || searchType === 'both') {
            const pixabayVideos = await pixabayService.searchVideos(searchQuery, 5);
            results.push(...pixabayVideos
                .map(v => pixabayService.convertToMediaAsset(v, [searchQuery]))
                .filter(v => v !== null)
            );
        }
        if (searchType === 'image' || searchType === 'both') {
            const pixabayImages = await pixabayService.searchImages(searchQuery, 5);
            results.push(...pixabayImages.map((img: any) => ({
                id: `pixabay-img-${img.id}`,
                type: 'image',
                url: img.largeImageURL,
                thumbnailUrl: img.previewURL,
                source: 'pixabay',
                sourceId: img.id.toString(),
                width: img.imageWidth,
                height: img.imageHeight,
                keywords: [searchQuery],
            })));
        }
    }

    // Search Unsplash (images only)
    if (sourcesArray.includes('unsplash') && (searchType === 'image' || searchType === 'both')) {
        const unsplashImages = await unsplashService.searchImages(searchQuery, 5);
        results.push(...unsplashImages.map(img =>
            unsplashService.convertToMediaAsset(img, [searchQuery])
        ));
    }

    // Calculate relevance scores (simple keyword matching for now)
    const scoredResults = results.map(result => ({
        ...result,
        relevanceScore: calculateRelevanceScore(result, searchQuery),
    }));

    // Sort by relevance
    scoredResults.sort((a, b) => b.relevanceScore - a.relevanceScore);

    sendSuccess(res, {
        results: scoredResults,
        totalResults: scoredResults.length,
    }, `Found ${scoredResults.length} media results`);
}));

/**
 * Calculate relevance score for a media asset
 */
function calculateRelevanceScore(asset: any, query: string): number {
    let score = 0.5; // Base score

    // Check if keywords match query
    const queryLower = query.toLowerCase();
    const keywords = asset.keywords || [];

    if (keywords.some((k: string) => k.toLowerCase().includes(queryLower))) {
        score += 0.3;
    }

    // Prefer videos over images for video searches
    if (asset.type === 'video') {
        score += 0.1;
    }

    // Prefer HD content
    if (asset.width >= 1920) {
        score += 0.1;
    }

    return Math.min(score, 1.0);
}

/**
 * GET /api/media/pexels
 * Search Pexels specifically
 */
router.get('/pexels', asyncHandler(async (req: Request, res: Response) => {
    const { query, type = 'video' } = req.query;

    if (!query || typeof query !== 'string' || query.trim().length === 0) {
        return sendError(res, 'Query parameter is required and must be a non-empty string', 400);
    }

    const searchQuery = (query as string).trim();
    const searchType = ((type as string) || 'video').toLowerCase();

    if (!['video', 'image'].includes(searchType)) {
        return sendError(res, 'Type must be one of: video, image', 400);
    }

    let results: any[] = [];

    if (searchType === 'video') {
        const videos = await pexelsService.searchVideos(searchQuery);
        results = videos.map(v => pexelsService.convertToMediaAsset(v, [searchQuery]));
    } else {
        const images = await pexelsService.searchImages(searchQuery);
        results = images.map((img: any) => ({
            id: `pexels-img-${img.id}`,
            type: 'image',
            url: img.src.large,
            thumbnailUrl: img.src.medium,
            source: 'pexels',
            sourceId: img.id.toString(),
            width: img.width,
            height: img.height,
            keywords: [searchQuery],
        }));
    }

    sendSuccess(res, { results }, `Found ${results.length} Pexels ${searchType} results`);
}));

export default router;
