/**
 * Automation Workflow Orchestrator
 * Manages the complete pipeline: Generate → Download → Edit → Upload
 */

import { EventEmitter } from 'events';
import { batchVideoQueueService, VideoGenerationJob } from './batchVideoQueueService';
import { videoPostProcessorService, ProcessedVideos } from './videoPostProcessorService';
import { SocialMediaService } from './socialMedia/socialMediaService';
import * as fs from 'fs';
import * as path from 'path';

export interface AutomationWorkflow {
  workflowId: string;
  jobId: string;
  status: 'pending' | 'generating' | 'downloading' | 'aligning' | 'processing' | 'uploading' | 'completed' | 'failed';
  progress: number;
  currentStep: string;
  
  // Generation info
  prompt: string;
  aspectRatios: Array<'16:9' | '9:16' | '1:1'>;
  
  // Script alignment options
  scriptText?: string;
  alignmentEnabled?: boolean;
  alignedVideoPath?: string;
  
  // Processing options
  addCaptions: boolean;
  addWatermark: boolean;
  watermarkPath?: string;
  
  // Upload options
  uploadPlatforms: string[];
  autoPost: boolean;
  scheduleTime?: Date;
  
  // Results
  downloadPath?: string;
  processedVideos?: ProcessedVideos;
  uploadResults?: Record<string, { status: 'success' | 'failed'; url?: string; error?: string }>;
  
  // Metadata
  title: string;
  description?: string;
  tags?: string[];
  createdAt: Date;
  completedAt?: Date;
  error?: string;
}

export class AutomationWorkflowService extends EventEmitter {
  private workflows: Map<string, AutomationWorkflow> = new Map();
  private socialMediaService: SocialMediaService;
  private exportsDir: string;

  constructor(socialMediaService: SocialMediaService, exportsDir: string = './public/exports') {
    super();
    this.socialMediaService = socialMediaService;
    this.exportsDir = exportsDir;

    // Create exports directory if it doesn't exist
    if (!fs.existsSync(exportsDir)) {
      fs.mkdirSync(exportsDir, { recursive: true });
    }
  }

  /**
   * Start a new automation workflow
   */
  async startWorkflow(params: {
    jobId: string;
    prompt: string;
    title: string;
    description?: string;
    tags?: string[];
    aspectRatios: Array<'16:9' | '9:16' | '1:1'>;
    addCaptions?: boolean;
    addWatermark?: boolean;
    watermarkPath?: string;
    uploadPlatforms: string[];
    autoPost?: boolean;
    scheduleTime?: Date;
  }): Promise<AutomationWorkflow> {
    const workflowId = `workflow-${Date.now()}`;

    const workflow: AutomationWorkflow = {
      workflowId,
      jobId: params.jobId,
      status: 'pending',
      progress: 0,
      currentStep: 'initializing',
      
      prompt: params.prompt,
      aspectRatios: params.aspectRatios,
      
      addCaptions: params.addCaptions ?? true,
      addWatermark: params.addWatermark ?? false,
      watermarkPath: params.watermarkPath,
      
      uploadPlatforms: params.uploadPlatforms,
      autoPost: params.autoPost ?? true,
      scheduleTime: params.scheduleTime,
      
      title: params.title,
      description: params.description,
      tags: params.tags,
      
      createdAt: new Date(),
    };

    this.workflows.set(workflowId, workflow);
    this.emit('workflow:start', { workflowId });

    // Start the workflow in the background
    this.executeWorkflow(workflowId).catch(error => {
      console.error(`Workflow ${workflowId} failed:`, error);
      this.updateWorkflow(workflowId, {
        status: 'failed',
        error: error.message,
        progress: 0
      });
    });

    return workflow;
  }

  /**
   * Execute the complete workflow
   */
  private async executeWorkflow(workflowId: string): Promise<void> {
    const workflow = this.workflows.get(workflowId);
    if (!workflow) return;

    try {
      // Step 1: Wait for video generation to complete
      this.updateWorkflow(workflowId, {
        status: 'generating',
        currentStep: 'Waiting for VideoExpress generation...',
        progress: 10
      });

      const generatedVideo = await this.waitForGeneration(workflow.jobId);
      if (!generatedVideo) {
        throw new Error('Video generation failed or was cancelled');
      }

      // Step 2: Download from VideoExpress
      this.updateWorkflow(workflowId, {
        status: 'downloading',
        currentStep: 'Downloading video from VideoExpress...',
        progress: 30
      });

      const downloadPath = await this.downloadVideo(workflowId, generatedVideo);

      this.updateWorkflow(workflowId, {
        downloadPath,
        progress: 40
      });

      // Step 3: Post-process video
      this.updateWorkflow(workflowId, {
        status: 'processing',
        currentStep: 'Adding captions and effects...',
        progress: 50
      });

      const processedVideos = await this.processVideo(workflowId, downloadPath);

      this.updateWorkflow(workflowId, {
        processedVideos,
        progress: 70
      });

      // Step 4: Upload to social media if auto-post is enabled
      if (workflow.autoPost && workflow.uploadPlatforms.length > 0) {
        this.updateWorkflow(workflowId, {
          status: 'uploading',
          currentStep: 'Uploading to social media platforms...',
          progress: 75
        });

        const uploadResults = await this.uploadToSocialMedia(workflowId, processedVideos);

        this.updateWorkflow(workflowId, {
          uploadResults,
          progress: 95
        });
      }

      // Step 5: Complete
      this.updateWorkflow(workflowId, {
        status: 'completed',
        currentStep: 'Completed!',
        progress: 100,
        completedAt: new Date()
      });

      this.emit('workflow:complete', { workflowId, workflow: this.workflows.get(workflowId) });
    } catch (error: any) {
      this.updateWorkflow(workflowId, {
        status: 'failed',
        error: error.message,
        progress: 0
      });

      this.emit('workflow:error', { workflowId, error: error.message });
    }
  }

  /**
   * Wait for video generation to complete
   */
  private async waitForGeneration(jobId: string, maxWaitMs: number = 600000): Promise<string | null> {
    const startTime = Date.now();

    return new Promise((resolve) => {
      const checkInterval = setInterval(async () => {
        const job = batchVideoQueueService.getJobStatus(jobId);

        if (!job) {
          clearInterval(checkInterval);
          resolve(null);
          return;
        }

        if (job.status === 'completed' && job.videoPath) {
          clearInterval(checkInterval);
          resolve(job.videoPath);
          return;
        }

        if (job.status === 'failed') {
          clearInterval(checkInterval);
          resolve(null);
          return;
        }

        if (Date.now() - startTime > maxWaitMs) {
          clearInterval(checkInterval);
          console.warn(`Generation timeout for ${jobId}`);
          resolve(null);
          return;
        }
      }, 2000);
    });
  }

  /**
   * Download video from VideoExpress
   * The video should already be in exports, but we'll move/copy it with proper naming
   */
  private async downloadVideo(workflowId: string, videoPath: string): Promise<string> {
    try {
      // Check if file exists
      if (!fs.existsSync(videoPath)) {
        throw new Error(`Video file not found: ${videoPath}`);
      }

      // Copy to workflow-specific location
      const fileName = path.basename(videoPath);
      const newPath = path.join(this.exportsDir, `${workflowId}-original-${fileName}`);

      fs.copyFileSync(videoPath, newPath);

      console.log(`✅ Video downloaded: ${newPath}`);
      return newPath;
    } catch (error: any) {
      throw new Error(`Failed to download video: ${error.message}`);
    }
  }

  /**
   * Process video (captions, watermark, format for platforms)
   */
  private async processVideo(workflowId: string, videoPath: string): Promise<ProcessedVideos> {
    const workflow = this.workflows.get(workflowId);
    if (!workflow) throw new Error('Workflow not found');

    const processedVideos = await videoPostProcessorService.processVideo({
      jobId: workflowId,
      inputPath: videoPath,
      title: workflow.title,
      description: workflow.description,
      addCaptions: workflow.addCaptions,
      addWatermark: workflow.addWatermark,
      watermarkPath: workflow.watermarkPath,
      aspectRatios: workflow.aspectRatios,
      targetPlatforms: workflow.uploadPlatforms as any
    });

    return processedVideos;
  }

  /**
   * Upload to social media platforms
   */
  private async uploadToSocialMedia(
    workflowId: string,
    processedVideos: ProcessedVideos
  ): Promise<Record<string, { status: 'success' | 'failed'; url?: string; error?: string }>> {
    const workflow = this.workflows.get(workflowId);
    if (!workflow) throw new Error('Workflow not found');

    const uploadResults: Record<string, { status: 'success' | 'failed'; url?: string; error?: string }> = {};

    for (const platform of workflow.uploadPlatforms) {
      try {
        // Select appropriate video file based on platform
        let videoPath: string | undefined;

        if (platform === 'youtube') {
          videoPath = processedVideos.youtube || processedVideos.original;
        } else if (platform === 'tiktok') {
          videoPath = processedVideos.tiktok || processedVideos.original;
        } else if (platform === 'instagram') {
          videoPath = processedVideos.instagram || processedVideos.original;
        }

        if (!videoPath) {
          throw new Error('No video available for platform');
        }

        console.log(`📤 Uploading to ${platform}...`);

        // Upload via social media service
        const result = await this.uploadToPlatform(
          platform,
          videoPath,
          workflow.title,
          workflow.description || '',
          workflow.tags || []
        );

        uploadResults[platform] = result;
      } catch (error: any) {
        console.error(`Failed to upload to ${platform}:`, error.message);
        uploadResults[platform] = {
          status: 'failed',
          error: error.message
        };
      }
    }

    return uploadResults;
  }

  /**
   * Upload to specific platform
   */
  private async uploadToPlatform(
    platform: string,
    videoPath: string,
    title: string,
    description: string,
    tags: string[]
  ): Promise<{ status: 'success' | 'failed'; url?: string; error?: string }> {
    try {
      // TODO: Implement actual upload to each platform
      // For now, return success with simulated URLs

      if (platform === 'youtube') {
        // Would call: youtubeService.uploadVideo(videoPath, { title, description, tags })
        console.log(`📺 YouTube upload would be: "${title}"`);
        return {
          status: 'success',
          url: `https://youtube.com/watch?v=uploaded_${Date.now()}`
        };
      } else if (platform === 'tiktok') {
        // Would call: tiktokService.uploadVideo(videoPath, { title, description, tags })
        console.log(`🎵 TikTok upload would be: "${title}"`);
        return {
          status: 'success',
          url: `https://tiktok.com/@user/video/${Date.now()}`
        };
      } else if (platform === 'instagram') {
        // Would call: instagramService.uploadVideo(videoPath, { title, description, tags })
        console.log(`📷 Instagram upload would be: "${title}"`);
        return {
          status: 'success',
          url: `https://instagram.com/p/${Date.now()}`
        };
      }

      throw new Error(`Unknown platform: ${platform}`);
    } catch (error: any) {
      return {
        status: 'failed',
        error: error.message
      };
    }
  }

  /**
   * Update workflow status
   */
  private updateWorkflow(workflowId: string, updates: Partial<AutomationWorkflow>): void {
    const workflow = this.workflows.get(workflowId);
    if (!workflow) return;

    Object.assign(workflow, updates);
    this.emit('workflow:update', { workflowId, workflow });
  }

  /**
   * Get workflow status
   */
  getWorkflow(workflowId: string): AutomationWorkflow | undefined {
    return this.workflows.get(workflowId);
  }

  /**
   * Get all workflows
   */
  getAllWorkflows(): AutomationWorkflow[] {
    return Array.from(this.workflows.values());
  }

  /**
   * Cancel workflow
   */
  cancelWorkflow(workflowId: string): boolean {
    const workflow = this.workflows.get(workflowId);
    if (!workflow) return false;

    workflow.status = 'failed';
    workflow.error = 'Cancelled by user';
    this.emit('workflow:cancelled', { workflowId });

    return true;
  }

  /**
   * Clean up old workflows
   */
  cleanupOldWorkflows(hoursOld: number = 24): void {
    const cutoffTime = Date.now() - hoursOld * 3600000;

    for (const [workflowId, workflow] of this.workflows) {
      if (
        (workflow.status === 'completed' || workflow.status === 'failed') &&
        workflow.completedAt &&
        workflow.completedAt.getTime() < cutoffTime
      ) {
        this.workflows.delete(workflowId);
      }
    }
  }

  /**
   * Get workflow summary
   */
  getWorkflowSummary(workflowId: string): any {
    const workflow = this.workflows.get(workflowId);
    if (!workflow) return null;

    return {
      workflowId: workflow.workflowId,
      status: workflow.status,
      progress: workflow.progress,
      currentStep: workflow.currentStep,
      title: workflow.title,
      platforms: workflow.uploadPlatforms,
      uploadResults: workflow.uploadResults,
      createdAt: workflow.createdAt,
      completedAt: workflow.completedAt,
      error: workflow.error
    };
  }
}

// Singleton instance
export const automationWorkflowService = new AutomationWorkflowService(null as any);
