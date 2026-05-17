/**
 * Central Social Media Service
 * Manages multi-platform video posting with OAuth, scheduling, and credential storage
 */

import { EventEmitter } from 'events';
import { YouTubeService } from './youtubeService';
import { InstagramService } from './instagramService';
import { TikTokService } from './tiktokService';
import { TwitterService } from './twitterService';
import { ScheduleManager } from './scheduleManager';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';

interface SocialMediaCredentials {
  platform: 'youtube' | 'instagram' | 'tiktok' | 'twitter';
  userId: string;
  accountName: string;
  accessToken: string;
  refreshToken?: string;
  expiresAt?: number;
  scope: string[];
  encryptedAt: number;
}

interface PostingJob {
  id: string;
  userId: string;
  platforms: string[];
  videoPath: string;
  title: string;
  description: string;
  tags?: string[];
  thumbnail?: string;
  scheduledTime?: number; // Unix timestamp
  status: 'pending' | 'processing' | 'completed' | 'failed';
  createdAt: number;
  results?: Record<string, any>;
  error?: string;
}

export class SocialMediaService extends EventEmitter {
  private youtubeService: YouTubeService;
  private instagramService: InstagramService;
  private tiktokService: TikTokService;
  private twitterService: TwitterService;
  private scheduleManager: ScheduleManager;
  
  private credentialsFile: string;
  private jobsFile: string;
  private encryptionKey: string;
  private credentials: Map<string, SocialMediaCredentials> = new Map();
  private jobs: Map<string, PostingJob> = new Map();

  constructor(dataDir: string = './data') {
    super();
    
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    
    this.credentialsFile = path.join(dataDir, 'social_credentials.json');
    this.jobsFile = path.join(dataDir, 'social_jobs.json');
    this.encryptionKey = process.env.ENCRYPTION_KEY || 'default-encryption-key-change-in-production';
    
    // Initialize services
    this.youtubeService = new YouTubeService(this);
    this.instagramService = new InstagramService(this);
    this.tiktokService = new TikTokService(this);
    this.twitterService = new TwitterService(this);
    this.scheduleManager = new ScheduleManager(this);
    
    // Load existing data
    this.loadCredentials();
    this.loadJobs();
    
    // Start schedule manager
    this.scheduleManager.start();
  }

  /**
   * Store credentials securely (encrypted)
   */
  storeCredential(credential: SocialMediaCredentials): void {
    const key = `${credential.userId}-${credential.platform}`;
    
    // Encrypt tokens
    const encrypted = this.encrypt(JSON.stringify({
      accessToken: credential.accessToken,
      refreshToken: credential.refreshToken
    }));
    
    const stored: SocialMediaCredentials = {
      ...credential,
      accessToken: encrypted,
      refreshToken: undefined,
      encryptedAt: Date.now()
    };
    
    this.credentials.set(key, stored);
    this.saveCredentials();
    
    this.emit('credential-stored', { platform: credential.platform, userId: credential.userId });
  }

  /**
   * Retrieve credentials (decrypted)
   */
  getCredential(userId: string, platform: string): SocialMediaCredentials | null {
    const key = `${userId}-${platform}`;
    const credential = this.credentials.get(key);
    
    if (!credential) return null;
    
    // Decrypt tokens
    try {
      const decrypted = JSON.parse(this.decrypt(credential.accessToken));
      return {
        ...credential,
        accessToken: decrypted.accessToken,
        refreshToken: decrypted.refreshToken
      };
    } catch (error) {
      console.error('Failed to decrypt credentials:', error);
      return null;
    }
  }

  /**
   * List all connected accounts for a user
   */
  getUserAccounts(userId: string): SocialMediaCredentials[] {
    const accounts: SocialMediaCredentials[] = [];
    for (const [key, credential] of this.credentials) {
      if (key.startsWith(userId)) {
        const decrypted = this.getCredential(userId, credential.platform);
        if (decrypted) accounts.push(decrypted);
      }
    }
    return accounts;
  }

  /**
   * Remove a connected account
   */
  removeAccount(userId: string, platform: string): boolean {
    const key = `${userId}-${platform}`;
    const removed = this.credentials.delete(key);
    if (removed) {
      this.saveCredentials();
      this.emit('account-removed', { userId, platform });
    }
    return removed;
  }

  /**
   * Create a new posting job
   */
  createPostingJob(job: Omit<PostingJob, 'id' | 'createdAt' | 'status'>): PostingJob {
    const id = `post-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    const fullJob: PostingJob = {
      ...job,
      id,
      status: 'pending',
      createdAt: Date.now()
    };
    
    this.jobs.set(id, fullJob);
    this.saveJobs();
    
    // If scheduled for later, add to scheduler
    if (job.scheduledTime && job.scheduledTime > Date.now()) {
      this.scheduleManager.scheduleJob(fullJob);
    } else {
      // Post immediately
      this.processJob(fullJob);
    }
    
    return fullJob;
  }

  /**
   * Process a posting job
   */
  async processJob(job: PostingJob): Promise<void> {
    job.status = 'processing';
    this.saveJobs();
    this.emit('job-started', job);
    
    const results: Record<string, any> = {};
    
    try {
      for (const platform of job.platforms) {
        try {
          const credential = this.getCredential(job.userId, platform);
          if (!credential) {
            results[platform] = { error: 'No credentials found' };
            continue;
          }
          
          switch (platform.toLowerCase()) {
            case 'youtube':
              results[platform] = await this.youtubeService.uploadVideo(credential, job);
              break;
            case 'instagram':
              results[platform] = await this.instagramService.postVideo(credential, job);
              break;
            case 'tiktok':
              results[platform] = await this.tiktokService.uploadVideo(credential, job);
              break;
            case 'twitter':
              results[platform] = await this.twitterService.postVideo(credential, job);
              break;
            default:
              results[platform] = { error: 'Unknown platform' };
          }
        } catch (error: any) {
          results[platform] = { error: error.message };
        }
      }
      
      job.status = 'completed';
      job.results = results;
      this.emit('job-completed', job);
    } catch (error: any) {
      job.status = 'failed';
      job.error = error.message;
      this.emit('job-failed', job);
    }
    
    this.saveJobs();
  }

  /**
   * Get job status
   */
  getJobStatus(jobId: string): PostingJob | null {
    return this.jobs.get(jobId) || null;
  }

  /**
   * Get all jobs for a user
   */
  getUserJobs(userId: string, limit: number = 50): PostingJob[] {
    const userJobs: PostingJob[] = [];
    for (const job of this.jobs.values()) {
      if (job.userId === userId) {
        userJobs.push(job);
      }
      if (userJobs.length >= limit) break;
    }
    return userJobs.sort((a, b) => b.createdAt - a.createdAt);
  }

  /**
   * Get OAuth URL for user authentication
   */
  getOAuthUrl(platform: string, userId: string, callbackUrl: string): string {
    switch (platform.toLowerCase()) {
      case 'youtube':
        return this.youtubeService.getOAuthUrl(userId, callbackUrl);
      case 'instagram':
        return this.instagramService.getOAuthUrl(userId, callbackUrl);
      case 'tiktok':
        return this.tiktokService.getOAuthUrl(userId, callbackUrl);
      case 'twitter':
        return this.twitterService.getOAuthUrl(userId, callbackUrl);
      default:
        throw new Error(`Unknown platform: ${platform}`);
    }
  }

  /**
   * Handle OAuth callback
   */
  async handleOAuthCallback(platform: string, userId: string, code: string, state: string): Promise<SocialMediaCredentials> {
    switch (platform.toLowerCase()) {
      case 'youtube':
        return await this.youtubeService.handleCallback(userId, code, state);
      case 'instagram':
        return await this.instagramService.handleCallback(userId, code, state);
      case 'tiktok':
        return await this.tiktokService.handleCallback(userId, code, state);
      case 'twitter':
        return await this.twitterService.handleCallback(userId, code, state);
      default:
        throw new Error(`Unknown platform: ${platform}`);
    }
  }

  /**
   * Encryption helper
   */
  private encrypt(text: string): string {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv('aes-256-cbc', Buffer.from(this.encryptionKey.padEnd(32, '0')), iv);
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    return iv.toString('hex') + ':' + encrypted;
  }

  /**
   * Decryption helper
   */
  private decrypt(text: string): string {
    const [iv, encrypted] = text.split(':');
    const decipher = crypto.createDecipheriv('aes-256-cbc', Buffer.from(this.encryptionKey.padEnd(32, '0')), Buffer.from(iv, 'hex'));
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  }

  /**
   * Load credentials from disk
   */
  private loadCredentials(): void {
    try {
      if (fs.existsSync(this.credentialsFile)) {
        const data = fs.readFileSync(this.credentialsFile, 'utf-8');
        const parsed = JSON.parse(data);
        for (const [key, credential] of Object.entries(parsed)) {
          this.credentials.set(key, credential as SocialMediaCredentials);
        }
      }
    } catch (error) {
      console.error('Failed to load credentials:', error);
    }
  }

  /**
   * Save credentials to disk
   */
  private saveCredentials(): void {
    try {
      const data: Record<string, SocialMediaCredentials> = {};
      for (const [key, credential] of this.credentials) {
        data[key] = credential;
      }
      fs.writeFileSync(this.credentialsFile, JSON.stringify(data, null, 2));
    } catch (error) {
      console.error('Failed to save credentials:', error);
    }
  }

  /**
   * Load jobs from disk
   */
  private loadJobs(): void {
    try {
      if (fs.existsSync(this.jobsFile)) {
        const data = fs.readFileSync(this.jobsFile, 'utf-8');
        const parsed = JSON.parse(data);
        for (const job of parsed) {
          this.jobs.set(job.id, job as PostingJob);
        }
      }
    } catch (error) {
      console.error('Failed to load jobs:', error);
    }
  }

  /**
   * Save jobs to disk
   */
  private saveJobs(): void {
    try {
      const jobs = Array.from(this.jobs.values());
      fs.writeFileSync(this.jobsFile, JSON.stringify(jobs, null, 2));
    } catch (error) {
      console.error('Failed to save jobs:', error);
    }
  }

  /**
   * Cleanup and shutdown
   */
  shutdown(): void {
    this.scheduleManager.stop();
    this.saveCredentials();
    this.saveJobs();
  }
}

export default SocialMediaService;
