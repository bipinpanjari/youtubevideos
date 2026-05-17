import { Router, Request, Response } from 'express';
import { parseScript } from '../services/screenplay/parser';
import { asyncHandler, sendSuccess, sendError } from '../utils/errorHandler';

const router = Router();

// In-memory database for movie projects
const movieDatabase = new Map();

/**
 * POST /api/movie/parse-script
 * Parse screenplay or dialogue script
 */
router.post('/parse-script', asyncHandler(async (req: Request, res: Response) => {
    const { script } = req.body;

    if (!script || typeof script !== 'string' || script.trim().length === 0) {
        return sendError(res, 'Script text is required and must be a non-empty string', 400);
    }

    const parsed = parseScript(script);
    sendSuccess(res, parsed, 'Script parsed successfully');
}));

/**
 * POST /api/movie/generate-character-voices
 * Auto-assign voices to characters based on names/context
 */
router.post('/generate-character-voices', asyncHandler(async (req: Request, res: Response) => {
    const { characters } = req.body;

    if (!characters || !Array.isArray(characters)) {
        return sendError(res, 'Characters array is required and must be a non-empty array', 400);
    }

    if (characters.length === 0) {
        return sendError(res, 'Characters array must contain at least one character', 400);
    }

    // Validate each character has required fields
    for (let i = 0; i < characters.length; i++) {
        if (!characters[i].id || !characters[i].name) {
            return sendError(res, `Character ${i + 1} missing required fields: id and name`, 400);
        }
    }

    // Auto-assign voice profiles based on character names
    const voiceAssignments = characters.map((char: any) => {
        const voiceProfile = inferVoiceFromName(char.name);
        return {
            characterId: char.id,
            characterName: char.name,
            voiceProfile
        };
    });

    sendSuccess(res, voiceAssignments, 'Character voices assigned successfully');
}));

/**
 * POST /api/movie/save-project
 * Save movie project
 */
router.post('/save-project', asyncHandler(async (req: Request, res: Response) => {
    const { project, id } = req.body;

    if (!project || typeof project !== 'object') {
        return sendError(res, 'Project data is required and must be an object', 400);
    }

    // Generate or use provided ID
    const projectId = id || `movie_${Date.now()}`;
    
    // Validate required fields
    if (!project.title || typeof project.title !== 'string' || project.title.trim().length === 0) {
        return sendError(res, 'Project title is required', 400);
    }

    // Store to database
    const projectData = {
        id: projectId,
        title: project.title,
        description: project.description || '',
        script: project.script || '',
        characters: project.characters || [],
        scenes: project.scenes || [],
        settings: project.settings || {},
        metadata: project.metadata || {},
        createdAt: movieDatabase.has(projectId) ? movieDatabase.get(projectId).createdAt : new Date(),
        updatedAt: new Date(),
        ...project
    };

    movieDatabase.set(projectId, projectData);

    sendSuccess(res, {
        projectId,
        message: 'Project saved successfully',
        savedAt: new Date().toISOString()
    }, 'Project saved', 201);
}));

/**
 * GET /api/movie/load-project/:id
 * Load movie project
 */
router.get('/load-project/:id', asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;

    if (!id || id.trim().length === 0) {
        return sendError(res, 'Project ID is required', 400);
    }

    // Load from database
    const project = movieDatabase.get(id);
    
    if (!project) {
        return sendError(res, `Project not found: ${id}`, 404);
    }

    sendSuccess(res, project, 'Project loaded successfully', 200);
}));

// ... existing imports
import { generateShotsForScene } from '../services/movie/shotGenerator';

// ... existing endpoints

/**
 * POST /api/movie/generate-shots
 * Generate shots for a scene
 */
router.post('/generate-shots', asyncHandler(async (req: Request, res: Response) => {
    const { scene, characters } = req.body;

    if (!scene || typeof scene !== 'object') {
        return sendError(res, 'Scene data is required and must be an object', 400);
    }

    if (!scene.description || typeof scene.description !== 'string') {
        return sendError(res, 'Scene must include a description field (string)', 400);
    }

    const shots = generateShotsForScene(scene, characters || []);
    sendSuccess(res, shots, 'Shots generated successfully');
}));

// Helper function to infer voice profile (keep existing)
function inferVoiceFromName(name: string): any {
    // ... existing helper code

    const nameLower = name.toLowerCase();

    // Common male names
    const maleNames = ['john', 'mike', 'david', 'james', 'robert', 'william', 'richard', 'thomas'];
    // Common female names
    const femaleNames = ['sarah', 'emily', 'jessica', 'jennifer', 'lisa', 'mary', 'susan', 'karen'];

    let gender: 'male' | 'female' = 'male';

    if (femaleNames.some(n => nameLower.includes(n))) {
        gender = 'female';
    } else if (maleNames.some(n => nameLower.includes(n))) {
        gender = 'male';
    } else {
        // Default based on common patterns
        if (nameLower.endsWith('a') || nameLower.endsWith('ie') || nameLower.endsWith('y')) {
            gender = 'female';
        }
    }

    return {
        engine: 'web',
        gender,
        age: 'adult',
        accent: 'en-US',
        pitch: gender === 'female' ? 2 : 0,
        speed: 1.0,
        emotion: 'neutral'
    };
}

export default router;
