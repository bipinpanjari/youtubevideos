import { Router, Request, Response } from 'express';
import { asyncHandler, sendSuccess, sendError } from '../utils/errorHandler';

const router = Router();

// In-memory storage for now (replace with MongoDB later)
const projects = new Map();

/**
 * POST /api/project/create
 * Create a new project
 */
router.post('/create', asyncHandler(async (req: Request, res: Response) => {
    const { title, description } = req.body;
    
    if (!title) {
        return sendError(res, 'Project title is required', 400);
    }
    
    const projectId = `project-${Date.now()}`;
    const project = {
        id: projectId,
        title,
        description: description || '',
        createdAt: new Date(),
        updatedAt: new Date(),
        videos: []
    };
    
    projects.set(projectId, project);
    
    sendSuccess(res, {
        projectId,
        project
    }, 'Project created successfully', 201);
}));

/**
 * GET /api/project/list
 * Get all projects
 */
router.get('/list', asyncHandler(async (req: Request, res: Response) => {
    const projectList = Array.from(projects.values()).map(p => ({
        id: p.id,
        title: p.title,
        description: p.description,
        createdAt: p.createdAt,
        videoCount: p.videos?.length || 0
    }));
    
    sendSuccess(res, {
        projects: projectList,
        count: projectList.length
    }, 'Projects retrieved', 200);
}));

/**
 * GET /api/project/:projectId
 * Get a specific project
 */
router.get('/:projectId', asyncHandler(async (req: Request, res: Response) => {
    const { projectId } = req.params;
    
    if (!projectId) {
        return sendError(res, 'Project ID is required', 400);
    }
    
    const project = projects.get(projectId);
    
    if (!project) {
        return sendError(res, `Project ${projectId} not found`, 404);
    }
    
    sendSuccess(res, project, 'Project retrieved', 200);
}));

/**
 * PUT /api/project/:projectId
 * Update a project
 */
router.put('/:projectId', asyncHandler(async (req: Request, res: Response) => {
    const { projectId } = req.params;
    const { title, description } = req.body;
    
    if (!projectId) {
        return sendError(res, 'Project ID is required', 400);
    }
    
    const project = projects.get(projectId);
    
    if (!project) {
        return sendError(res, `Project ${projectId} not found`, 404);
    }
    
    if (title) project.title = title;
    if (description !== undefined) project.description = description;
    project.updatedAt = new Date();
    
    sendSuccess(res, project, 'Project updated', 200);
}));

/**
 * DELETE /api/project/:projectId
 * Delete a project
 */
router.delete('/:projectId', asyncHandler(async (req: Request, res: Response) => {
    const { projectId } = req.params;
    
    if (!projectId) {
        return sendError(res, 'Project ID is required', 400);
    }
    
    const deleted = projects.delete(projectId);
    
    if (!deleted) {
        return sendError(res, `Project ${projectId} not found`, 404);
    }
    
    sendSuccess(res, { projectId }, 'Project deleted', 200);
}));

/**
 * POST /api/project/save
 * Save a project
 */
router.post('/save', asyncHandler(async (req: Request, res: Response) => {
    const project = req.body;

    if (!project || typeof project !== 'object') {
        return sendError(res, 'Project data is required and must be an object', 400);
    }

    if (!project.id) {
        project.id = `project-${Date.now()}`;
    }

    project.updatedAt = new Date();
    if (!project.createdAt) {
        project.createdAt = new Date();
    }

    projects.set(project.id, project);

    sendSuccess(res, {
        projectId: project.id,
        message: 'Project saved successfully',
    }, 'Project saved', 201);
}));

/**
 * GET /api/project/:id
 * Load a project
 */
router.get('/:id', asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;

    if (!id || id.trim().length === 0) {
        return sendError(res, 'Project ID is required', 400);
    }

    const project = projects.get(id);

    if (!project) {
        return sendError(res, `Project not found: ${id}`, 404);
    }

    sendSuccess(res, project, 'Project loaded successfully');
}));

/**
 * GET /api/project/list
 * List all projects
 */
router.get('/', asyncHandler(async (req: Request, res: Response) => {
    const projectList = Array.from(projects.values()).map(p => ({
        id: p.id,
        title: p.metadata?.title || 'Untitled',
        category: p.metadata?.category,
        updatedAt: p.updatedAt,
        createdAt: p.createdAt,
    }));

    sendSuccess(res, {
        projects: projectList,
        total: projectList.length,
    }, `Found ${projectList.length} project${projectList.length === 1 ? '' : 's'}`);
}));

/**
 * DELETE /api/project/:id
 * Delete a project
 */
router.delete('/:id', asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;

    if (!id || id.trim().length === 0) {
        return sendError(res, 'Project ID is required', 400);
    }

    const deleted = projects.delete(id);

    if (!deleted) {
        return sendError(res, `Project not found: ${id}`, 404);
    }

    sendSuccess(res, {
        message: 'Project deleted successfully',
    }, 'Project deleted');
}));

/**
 * POST /api/project/:id/duplicate
 * Duplicate a project
 */
router.post('/:id/duplicate', asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;

    if (!id || id.trim().length === 0) {
        return sendError(res, 'Project ID is required', 400);
    }

    const sourceProject = projects.get(id);
    if (!sourceProject) {
        return sendError(res, `Project not found: ${id}`, 404);
    }

    const newProjectId = `project-${Date.now()}`;
    const duplicatedProject = {
        ...sourceProject,
        id: newProjectId,
        title: `${sourceProject.title} (Copy)`,
        createdAt: new Date(),
        updatedAt: new Date()
    };

    projects.set(newProjectId, duplicatedProject);

    sendSuccess(res, {
        projectId: newProjectId,
        duplicatedFrom: id,
        message: 'Project duplicated successfully'
    }, 'Project duplicated', 201);
}));

/**
 * GET /api/project/:id/export
 * Export project as JSON
 */
router.get('/:id/export', asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;

    if (!id || id.trim().length === 0) {
        return sendError(res, 'Project ID is required', 400);
    }

    const project = projects.get(id);
    if (!project) {
        return sendError(res, `Project not found: ${id}`, 404);
    }

    const timestamp = new Date().toISOString().split('T')[0];
    
    sendSuccess(res, {
        fileName: `project-${id}-${timestamp}.json`,
        data: project,
        exportedAt: new Date().toISOString(),
        format: 'json'
    }, 'Project exported successfully');
}));

/**
 * GET /api/project/stats
 * Get overall project statistics
 */
router.get('/stats/overview', asyncHandler(async (req: Request, res: Response) => {
    const projectList = Array.from(projects.values());
    
    const stats = {
        totalProjects: projectList.length,
        recentProjects: projectList.slice(-5).reverse(),
        oldestProject: projectList.length > 0 ? projectList.reduce((a, b) => 
            new Date(a.createdAt) < new Date(b.createdAt) ? a : b
        ).createdAt : null,
        newestProject: projectList.length > 0 ? projectList.reduce((a, b) => 
            new Date(a.updatedAt) > new Date(b.updatedAt) ? a : b
        ).updatedAt : null
    };

    sendSuccess(res, stats, 'Project statistics retrieved');
}));

export default router;
