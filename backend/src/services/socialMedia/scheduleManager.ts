/**
 * Schedule Manager - Handle scheduled posting of videos
 * Processes jobs when their scheduled time arrives
 */

import * as cron from 'node-cron';

interface PostingJob {
  id: string;
  userId: string;
  platforms: string[];
  videoPath: string;
  title: string;
  description: string;
  tags?: string[];
  thumbnail?: string;
  scheduledTime?: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
}

export class ScheduleManager {
  private socialMediaService: any;
  private scheduledJobs: Map<string, any> = new Map();
  private isRunning: boolean = false;
  private checkInterval: NodeJS.Timeout | null = null;

  constructor(socialMediaService: any) {
    this.socialMediaService = socialMediaService;
  }

  /**
   * Start the schedule manager
   */
  start(): void {
    if (this.isRunning) return;
    
    this.isRunning = true;
    
    // Check every minute for jobs that need to be executed
    this.checkInterval = setInterval(() => {
      this.checkScheduledJobs();
    }, 60000); // Check every 60 seconds
    
    console.log('✅ Schedule Manager started');
  }

  /**
   * Stop the schedule manager
   */
  stop(): void {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
    }
    this.isRunning = false;
    console.log('❌ Schedule Manager stopped');
  }

  /**
   * Schedule a job for later execution
   */
  scheduleJob(job: PostingJob): void {
    if (!job.scheduledTime || job.status !== 'pending') return;
    
    const now = Date.now();
    const delay = job.scheduledTime - now;
    
    if (delay <= 0) {
      // Execute immediately
      this.socialMediaService.processJob(job);
      return;
    }
    
    // Store scheduled job
    this.scheduledJobs.set(job.id, {
      job,
      scheduledTime: job.scheduledTime
    });
    
    console.log(`📅 Job ${job.id} scheduled for ${new Date(job.scheduledTime).toISOString()}`);
  }

  /**
   * Check and execute pending scheduled jobs
   */
  private checkScheduledJobs(): void {
    const now = Date.now();
    const jobsToExecute: string[] = [];
    
    for (const [jobId, { job, scheduledTime }] of this.scheduledJobs) {
      if (scheduledTime <= now && job.status === 'pending') {
        jobsToExecute.push(jobId);
      }
    }
    
    for (const jobId of jobsToExecute) {
      const { job } = this.scheduledJobs.get(jobId)!;
      
      console.log(`⏰ Executing scheduled job ${jobId}`);
      
      // Process the job
      this.socialMediaService.processJob(job);
      
      // Remove from scheduled
      this.scheduledJobs.delete(jobId);
    }
  }

  /**
   * Get all scheduled jobs
   */
  getScheduledJobs(): PostingJob[] {
    return Array.from(this.scheduledJobs.values()).map(item => item.job);
  }

  /**
   * Reschedule a job
   */
  rescheduleJob(jobId: string, newScheduledTime: number): boolean {
    const scheduled = this.scheduledJobs.get(jobId);
    if (!scheduled) return false;
    
    scheduled.job.scheduledTime = newScheduledTime;
    scheduled.scheduledTime = newScheduledTime;
    
    console.log(`📅 Job ${jobId} rescheduled for ${new Date(newScheduledTime).toISOString()}`);
    
    return true;
  }

  /**
   * Cancel a scheduled job
   */
  cancelJob(jobId: string): boolean {
    const removed = this.scheduledJobs.delete(jobId);
    
    if (removed) {
      console.log(`❌ Job ${jobId} cancelled`);
    }
    
    return removed;
  }

  /**
   * Get job schedule info
   */
  getJobSchedule(jobId: string): { scheduledTime: number | null; timeUntilExecution: number | null } | null {
    const scheduled = this.scheduledJobs.get(jobId);
    if (!scheduled) return null;
    
    const timeUntilExecution = scheduled.scheduledTime - Date.now();
    
    return {
      scheduledTime: scheduled.scheduledTime,
      timeUntilExecution: Math.max(0, timeUntilExecution)
    };
  }
}

export default ScheduleManager;
