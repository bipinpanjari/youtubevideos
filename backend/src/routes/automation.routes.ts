/**
 * Automation Workflow Routes
 * API endpoints for full automation: generate → download → edit → upload
 */

import { Router, Request, Response } from 'express';
import { automationWorkflowService, AutomationWorkflow } from '../services/automationWorkflowService';
import { asyncHandler, sendSuccess, sendError } from '../utils/errorHandler';
import { batchVideoQueueService } from '../services/batchVideoQueueService';

const router = Router();

/**
 * POST /api/automation/start
 * Start a full automation workflow
 */
router.post('/start', asyncHandler(async (req: Request, res: Response) => {
  const {
    prompt,
    title,
    description,
    tags,
    aspectRatios = ['16:9', '9:16'],
    addCaptions = true,
    addWatermark = false,
    watermarkPath,
    uploadPlatforms = ['youtube'],
    autoPost = true,
    scheduleTime,
    category = 'educational'
  } = req.body;

  // Validate inputs
  if (!prompt || !title) {
    return sendError(res, 'Prompt and title are required', 400);
  }

  if (!Array.isArray(uploadPlatforms) || uploadPlatforms.length === 0) {
    return sendError(res, 'At least one upload platform must be selected', 400);
  }

  try {
    // Step 1: Create video generation job
    const genJob = await batchVideoQueueService.createSingleJob(
      prompt,
      '16:9', // Primary format
      category
    );

    // Step 2: Start automation workflow
    const workflow = await automationWorkflowService.startWorkflow({
      jobId: genJob.jobId,
      prompt,
      title,
      description,
      tags,
      aspectRatios: aspectRatios as Array<'16:9' | '9:16' | '1:1'>,
      addCaptions,
      addWatermark,
      watermarkPath,
      uploadPlatforms,
      autoPost,
      scheduleTime: scheduleTime ? new Date(scheduleTime) : undefined
    });

    sendSuccess(
      res,
      {
        workflowId: workflow.workflowId,
        jobId: workflow.jobId,
        status: workflow.status,
        progress: workflow.progress
      },
      'Automation workflow started',
      202
    );
  } catch (error: any) {
    sendError(res, error.message || 'Failed to start automation workflow', 500);
  }
}));

/**
 * POST /api/automation/batch
 * Start batch automation workflows (multiple videos)
 */
router.post('/batch', asyncHandler(async (req: Request, res: Response) => {
  const {
    videos,
    addCaptions = true,
    addWatermark = false,
    watermarkPath,
    uploadPlatforms = ['youtube'],
    autoPost = true
  } = req.body;

  if (!Array.isArray(videos) || videos.length === 0) {
    return sendError(res, 'Videos array is required', 400);
  }

  if (videos.length > 20) {
    return sendError(res, 'Maximum 20 videos per batch', 400);
  }

  try {
    const workflows: AutomationWorkflow[] = [];

    for (const video of videos) {
      if (!video.prompt || !video.title) {
        continue; // Skip invalid entries
      }

      // Create video generation job
      const genJob = await batchVideoQueueService.createSingleJob(
        video.prompt,
        video.aspectRatio || '16:9',
        video.category || 'educational'
      );

      // Start automation workflow
      const workflow = await automationWorkflowService.startWorkflow({
        jobId: genJob.jobId,
        prompt: video.prompt,
        title: video.title,
        description: video.description,
        tags: video.tags,
        aspectRatios: video.aspectRatios || ['16:9', '9:16'],
        addCaptions,
        addWatermark,
        watermarkPath,
        uploadPlatforms,
        autoPost
      });

      workflows.push(workflow);
    }

    sendSuccess(
      res,
      {
        workflowsStarted: workflows.length,
        workflows: workflows.map(w => ({
          workflowId: w.workflowId,
          jobId: w.jobId,
          title: w.title,
          status: w.status
        }))
      },
      `${workflows.length} automation workflows started`,
      202
    );
  } catch (error: any) {
    sendError(res, error.message || 'Failed to start batch workflows', 500);
  }
}));

/**
 * GET /api/automation/workflow/:workflowId
 * Get workflow status and progress
 */
router.get('/workflow/:workflowId', asyncHandler(async (req: Request, res: Response) => {
  const { workflowId } = req.params;

  if (!workflowId) {
    return sendError(res, 'Workflow ID is required', 400);
  }

  const workflow = automationWorkflowService.getWorkflow(workflowId);

  if (!workflow) {
    return sendError(res, `Workflow not found: ${workflowId}`, 404);
  }

  sendSuccess(
    res,
    {
      workflowId: workflow.workflowId,
      jobId: workflow.jobId,
      status: workflow.status,
      progress: workflow.progress,
      currentStep: workflow.currentStep,
      title: workflow.title,
      description: workflow.description,
      uploadPlatforms: workflow.uploadPlatforms,
      downloadPath: workflow.downloadPath,
      processedVideos: workflow.processedVideos,
      uploadResults: workflow.uploadResults,
      createdAt: workflow.createdAt,
      completedAt: workflow.completedAt,
      error: workflow.error
    },
    'Workflow status retrieved'
  );
}));

/**
 * GET /api/automation/all
 * Get all workflows (admin)
 */
router.get('/all', asyncHandler(async (req: Request, res: Response) => {
  const workflows = automationWorkflowService.getAllWorkflows();

  sendSuccess(
    res,
    {
      totalWorkflows: workflows.length,
      workflows: workflows.map(w => ({
        workflowId: w.workflowId,
        status: w.status,
        progress: w.progress,
        title: w.title,
        createdAt: w.createdAt,
        completedAt: w.completedAt
      }))
    },
    'All workflows retrieved'
  );
}));

/**
 * POST /api/automation/cancel/:workflowId
 * Cancel a running workflow
 */
router.post('/cancel/:workflowId', asyncHandler(async (req: Request, res: Response) => {
  const { workflowId } = req.params;

  if (!workflowId) {
    return sendError(res, 'Workflow ID is required', 400);
  }

  const success = automationWorkflowService.cancelWorkflow(workflowId);

  if (!success) {
    return sendError(res, `Workflow not found: ${workflowId}`, 404);
  }

  sendSuccess(res, { workflowId }, 'Workflow cancelled');
}));

/**
 * GET /api/automation/summary/:workflowId
 * Get workflow summary for display
 */
router.get('/summary/:workflowId', asyncHandler(async (req: Request, res: Response) => {
  const { workflowId } = req.params;

  if (!workflowId) {
    return sendError(res, 'Workflow ID is required', 400);
  }

  const summary = automationWorkflowService.getWorkflowSummary(workflowId);

  if (!summary) {
    return sendError(res, `Workflow not found: ${workflowId}`, 404);
  }

  sendSuccess(res, summary, 'Workflow summary retrieved');
}));

/**
 * POST /api/automation/cleanup
 * Clean up old workflows (admin)
 */
router.post('/cleanup', asyncHandler(async (req: Request, res: Response) => {
  const { hoursOld = 24 } = req.body;

  automationWorkflowService.cleanupOldWorkflows(hoursOld);

  sendSuccess(res, { message: `Cleaned up workflows older than ${hoursOld} hours` });
}));

export default router;
