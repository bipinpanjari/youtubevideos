import ffmpeg from 'fluent-ffmpeg';
import ffmpegPath from '@ffmpeg-installer/ffmpeg';
import path from 'path';
import fs from 'fs';
import { generateId } from '../../../../shared/constants';
import { VideoExpressService } from '../videoExpressService';

// Set FFmpeg path
ffmpeg.setFfmpegPath(ffmpegPath.path);

export interface ExportJob {
    id: string;
    projectId: string;
    status: 'pending' | 'processing' | 'completed' | 'failed';
    progress: number;
    outputPath?: string;
    error?: string;
    createdAt: Date;
    method?: 'videoexpress' | 'ffmpeg'; // Track which method was used
}

export interface ProjectData {
    id: string;
    metadata?: {
        title?: string;
        category?: string;
        description?: string;
        script?: string;
    };
    analysis?: {
        sentences?: Array<{ text: string }>;
        totalDuration?: number;
    };
}

export class ExportService {
    private jobs: Map<string, ExportJob> = new Map();
    private activeJobs: number = 0;
    private maxConcurrentJobs: number = 1;
    private videoExpressService: VideoExpressService;
    private projects: Map<string, ProjectData> = new Map();

    constructor() {
        this.videoExpressService = new VideoExpressService();
    }

    /**
     * Register a project for export service to use
     */
    registerProject(projectData: ProjectData): void {
        this.projects.set(projectData.id, projectData);
    }

    /**
     * Generate an intelligent video prompt from script analysis
     */
    private generateVideoPrompt(project: ProjectData): string {
        const title = project.metadata?.title || 'Generated Video';
        const category = project.metadata?.category || 'general';
        const description = project.metadata?.description || '';
        const script = project.metadata?.script || '';
        const sentences = project.analysis?.sentences || [];

        // Extract key themes from script
        const keyPhrases = this.extractKeyPhrases(script);

        // Build intelligent prompt
        let prompt = `Create a professional ${category} video titled "${title}".`;
        
        if (description) {
            prompt += ` Description: ${description}.`;
        }

        // Add key themes
        if (keyPhrases.length > 0) {
            prompt += ` Topics: ${keyPhrases.join(', ')}.`;
        }

        // Add visual guidance based on category
        const visualGuidance = this.getVisualGuidanceForCategory(category, script);
        if (visualGuidance) {
            prompt += ` ${visualGuidance}`;
        }

        return prompt;
    }

    /**
     * Extract key phrases from script for visual generation
     */
    private extractKeyPhrases(script: string): string[] {
        const phrases: string[] = [];
        
        // Extract noun phrases and key terms
        const words = script.split(/[\s,.!?;:]+/).filter(w => w.length > 3);
        const uniqueWords = [...new Set(words)].slice(0, 5);
        
        return uniqueWords;
    }

    /**
     * Get visual guidance based on category
     */
    private getVisualGuidanceForCategory(category: string, script: string): string {
        const guidance: { [key: string]: string } = {
            'educational': 'Use clear, informative visuals with diagrams and animations. Professional and engaging tone.',
            'tutorial': 'Use step-by-step visuals, screenshots, and close-ups. Focus on clarity and ease of understanding.',
            'marketing': 'Use vibrant, eye-catching visuals with smooth transitions. Modern and dynamic presentation.',
            'entertainment': 'Use entertaining and engaging visuals with effects. Fun and upbeat tone.',
            'news': 'Use news-style graphics, stock footage, and professional layout. Neutral and informative tone.',
            'product': 'Showcase the product clearly with close-ups and demonstrations. Professional and persuasive.',
            'documentary': 'Use cinematic visuals with thematic music. Narrative and immersive presentation.',
            'motivational': 'Use inspiring visuals with powerful imagery. Emotional and uplifting tone.',
        };

        return guidance[category] || 'Professional, high-quality visuals with smooth transitions.';
    }

    /**
     * Queue a project for export
     */
    async queueExport(projectId: string, options?: { forceFFmpeg?: boolean }): Promise<ExportJob> {
        const job: ExportJob = {
            id: generateId(),
            projectId,
            status: 'pending',
            progress: 0,
            createdAt: new Date(),
        };

        this.jobs.set(job.id, job);
        this.processQueue(); // Trigger processing
        return job;
    }

    /**
     * Get job status
     */
    getJobStatus(jobId: string): ExportJob | undefined {
        return this.jobs.get(jobId);
    }

    /**
     * Process the export queue
     */
    private async processQueue() {
        if (this.activeJobs >= this.maxConcurrentJobs) return;

        // Find next pending job
        const nextJob = Array.from(this.jobs.values())
            .find(job => job.status === 'pending');

        if (!nextJob) return;

        try {
            this.activeJobs++;
            nextJob.status = 'processing';
            nextJob.progress = 0;
            this.updateJob(nextJob);

            // Try VideoExpress first, fall back to FFmpeg
            const project = this.projects.get(nextJob.projectId);
            
            if (project && await this.videoExpressService.isConnected()) {
                console.log(`🎬 Using VideoExpress for job ${nextJob.id}`);
                await this.renderVideoWithVideoExpress(nextJob, project);
                nextJob.method = 'videoexpress';
            } else {
                console.log(`🎥 Using FFmpeg for job ${nextJob.id}`);
                await this.renderVideoWithFFmpeg(nextJob, project);
                nextJob.method = 'ffmpeg';
            }

            nextJob.status = 'completed';
            nextJob.progress = 100;
        } catch (error: any) {
            console.error(`Export failed for job ${nextJob.id}:`, error);
            nextJob.status = 'failed';
            nextJob.error = error.message;
        } finally {
            this.activeJobs--;
            this.updateJob(nextJob);
            this.processQueue(); // Process next
        }
    }

    private updateJob(job: ExportJob) {
        this.jobs.set(job.id, job);
    }

    /**
     * Render video using VideoExpress.ai
     */
    private async renderVideoWithVideoExpress(job: ExportJob, project?: ProjectData): Promise<string> {
        try {
            console.log(`Starting VideoExpress render for job ${job.id}...`);
            job.progress = 25;
            this.updateJob(job);

            // Generate intelligent video prompt from project data
            const videoPrompt = project ? this.generateVideoPrompt(project) : `Create a professional video for project ${job.projectId}`;
            
            console.log(`🎬 VideoExpress Prompt: ${videoPrompt}`);
            job.progress = 35;
            this.updateJob(job);

            // Call VideoExpress API
            const result = await this.videoExpressService.generateVideo(
                videoPrompt,
                videoPrompt,
                'low quality, blurry, distorted' // Negative prompt
            );

            console.log(`✅ VideoExpress job created: ${result.id}`);
            job.progress = 60;
            this.updateJob(job);

            // Poll for completion (max 5 minutes)
            let completed = false;
            let attempts = 0;
            const maxAttempts = 60; // 60 * 5 seconds = 5 minutes

            while (!completed && attempts < maxAttempts) {
                const status = this.videoExpressService.getJobStatus(result.id);
                
                if (status?.status === 'completed' && status.videoUrl) {
                    job.outputPath = status.videoUrl;
                    job.progress = 100;
                    this.updateJob(job);
                    console.log(`✅ VideoExpress video ready: ${status.videoUrl}`);
                    completed = true;
                    return status.videoUrl;
                } else if (status?.status === 'failed') {
                    throw new Error(`VideoExpress generation failed: ${status.error}`);
                }

                // Update progress
                job.progress = 60 + (attempts * 30 / maxAttempts); // Progress from 60% to 90%
                this.updateJob(job);

                // Wait before polling again
                await new Promise(r => setTimeout(r, 5000));
                attempts++;
            }

            if (!completed) {
                throw new Error('VideoExpress video generation timed out');
            }

            return '';
        } catch (error: any) {
            console.error('❌ VideoExpress render failed, falling back to FFmpeg:', error.message);
            // Fall back to FFmpeg
            return this.renderVideoWithFFmpeg(job, project);
        }
    }

    /**
     * Render the video using FFmpeg
     */
    private async renderVideoWithFFmpeg(job: ExportJob, project?: ProjectData): Promise<string> {
        return new Promise((resolve, reject) => {
            const outputDir = path.join(process.cwd(), 'public', 'exports');
            if (!fs.existsSync(outputDir)) {
                fs.mkdirSync(outputDir, { recursive: true });
            }

            const fileName = `video-${job.projectId}-${job.id}.mp4`;
            const outputPath = path.join(outputDir, fileName);

            // Use project duration if available, otherwise default to 5 seconds
            const duration = project?.analysis?.totalDuration || 5;
            const category = project?.metadata?.category || 'general';

            console.log(`Starting FFmpeg render for job ${job.id}`);
            console.log(`  Duration: ${duration}s`);
            console.log(`  Category: ${category}`);
            console.log(`  Title: ${project?.metadata?.title || 'Untitled'}`);
            
            job.progress = 20;
            this.updateJob(job);

            // Use different background colors based on category
            const colorMap: { [key: string]: string } = {
                'educational': 'darkblue',
                'marketing': 'navy',
                'entertainment': 'purple',
                'documentary': 'black',
                'news': 'darkgray',
                'product': 'white',
                'tutorial': 'lightgray',
                'motivational': 'gold'
            };

            const backgroundColor = colorMap[category] || 'blue';

            ffmpeg()
                .input(`color=c=${backgroundColor}:s=1280x720:d=${duration}`)
                .inputFormat('lavfi')
                .outputOptions([
                    '-c:v libx264',
                    '-pix_fmt yuv420p',
                    '-preset ultrafast'
                ])
                .save(outputPath)
                .on('start', (commandLine) => {
                    console.log('FFmpeg spawned:', commandLine);
                    job.progress = 30;
                    this.updateJob(job);
                })
                .on('progress', (progress) => {
                    // Update progress based on time processed
                    if (progress.timemark) {
                        job.progress = Math.min(90, 30 + (progress.percent || 0) * 0.6);
                        this.updateJob(job);
                    }
                })
                .on('end', () => {
                    console.log('FFmpeg finished successfully');
                    job.outputPath = `/exports/${fileName}`;
                    job.progress = 100;
                    this.updateJob(job);
                    resolve(job.outputPath);
                })
                .on('error', (err) => {
                    console.error('FFmpeg error:', err);
                    reject(err);
                });
        });
    }
}

// Singleton instance
export const exportService = new ExportService();
