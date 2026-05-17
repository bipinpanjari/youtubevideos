import { Router, Request, Response } from 'express';
import { avatarService } from '../services/avatarService';
import { validateApiKeyFormat } from '../utils/validation';
import { asyncHandler, sendSuccess, sendError } from '../utils/errorHandler';

const router = Router();

/**
 * GET /api/avatar/list
 * Get available avatars
 */
router.get('/list', asyncHandler(async (req: Request, res: Response) => {
    const avatars = [
        { id: 'avatar-001', name: 'Avatar 1', style: 'professional', gender: 'female' },
        { id: 'avatar-002', name: 'Avatar 2', style: 'casual', gender: 'male' },
        { id: 'avatar-003', name: 'Avatar 3', style: 'energetic', gender: 'female' },
        { id: 'avatar-004', name: 'Avatar 4', style: 'friendly', gender: 'male' }
    ];
    
    sendSuccess(res, { avatars, count: avatars.length }, 'Avatars retrieved', 200);
}));

/**
 * GET /api/avatar/styles
 * Get available avatar styles
 */
router.get('/styles', asyncHandler(async (req: Request, res: Response) => {
    const styles = [
        { name: 'professional', description: 'Professional business style' },
        { name: 'casual', description: 'Casual everyday style' },
        { name: 'energetic', description: 'High-energy animated style' },
        { name: 'friendly', description: 'Friendly and approachable style' },
        { name: 'corporate', description: 'Corporate formal style' }
    ];
    
    sendSuccess(res, { styles, count: styles.length }, 'Avatar styles retrieved', 200);
}));

router.post('/generate', asyncHandler(async (req: Request, res: Response) => {
    const { avatarConfig, productInput, videoConfig } = req.body;

    // Validate required fields
    if (!avatarConfig || !productInput || !videoConfig) {
        return sendError(res, 'Missing required fields: avatarConfig, productInput, videoConfig', 400);
    }

    // Validate avatar config has required properties
    if (!avatarConfig.avatarId || !avatarConfig.name) {
        return sendError(res, 'avatarConfig must include avatarId and name', 400);
    }

    const result = await avatarService.createCompleteVideo(
        avatarConfig,
        productInput,
        videoConfig
    );

    sendSuccess(res, result, 'Avatar video generated successfully', 201);
}));

router.get('/status/:id', asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;

    if (!id || id.trim().length === 0) {
        return sendError(res, 'Avatar ID is required', 400);
    }

    // Mock status endpoint
    sendSuccess(res, {
        id,
        status: 'completed',
        progress: 100,
    }, 'Status retrieved successfully');
}));

export default router;
