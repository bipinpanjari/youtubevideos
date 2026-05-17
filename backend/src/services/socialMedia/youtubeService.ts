/**
 * YouTube Service - Upload videos with metadata
 * Uses OAuth 2.0 for authentication
 */

import { google } from 'googleapis';
import * as fs from 'fs';
import * as path from 'path';
import { SocialMediaCredentials } from './socialMediaService';

interface PostingJob {
  videoPath: string;
  title: string;
  description: string;
  tags?: string[];
  thumbnail?: string;
}

export class YouTubeService {
  private oauth2Client: any;
  private youtubeClient: any;
  private clientId: string;
  private clientSecret: string;
  private redirectUrl: string;
  private socialMediaService: any;

  constructor(socialMediaService: any) {
    this.socialMediaService = socialMediaService;
    
    // Get credentials from environment
    this.clientId = process.env.YOUTUBE_CLIENT_ID || '';
    this.clientSecret = process.env.YOUTUBE_CLIENT_SECRET || '';
    this.redirectUrl = process.env.YOUTUBE_REDIRECT_URL || 'http://localhost:3000/api/social-media/callback/youtube';
    
    if (!this.clientId || !this.clientSecret) {
      console.warn('YouTube credentials not configured. Set YOUTUBE_CLIENT_ID and YOUTUBE_CLIENT_SECRET');
    }
    
    // Initialize OAuth client
    this.oauth2Client = new google.auth.OAuth2(
      this.clientId,
      this.clientSecret,
      this.redirectUrl
    );
    
    this.youtubeClient = google.youtube({
      version: 'v3',
      auth: this.oauth2Client
    });
  }

  /**
   * Get OAuth URL for user authentication
   */
  getOAuthUrl(userId: string, callbackUrl: string): string {
    const scopes = [
      'https://www.googleapis.com/auth/youtube.upload',
      'https://www.googleapis.com/auth/youtube',
      'https://www.googleapis.com/auth/userinfo.profile'
    ];
    
    const url = this.oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: scopes,
      state: userId,
      prompt: 'consent'
    });
    
    return url;
  }

  /**
   * Handle OAuth callback
   */
  async handleCallback(userId: string, code: string, state: string): Promise<SocialMediaCredentials> {
    try {
      const { tokens } = await this.oauth2Client.getToken(code);
      this.oauth2Client.setCredentials(tokens);
      
      // Get user info
      const people = google.people({ version: 'v1', auth: this.oauth2Client });
      const profile = await people.people.get({
        resourceName: 'people/me',
        personFields: 'names,emailAddresses'
      });
      
      const accountName = profile.data.names?.[0]?.displayName || 'YouTube Account';
      
      const credential: SocialMediaCredentials = {
        platform: 'youtube',
        userId,
        accountName,
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        expiresAt: tokens.expiry_date,
        scope: ['youtube.upload', 'youtube', 'userinfo.profile'],
        encryptedAt: Date.now()
      };
      
      this.socialMediaService.storeCredential(credential);
      
      return credential;
    } catch (error: any) {
      throw new Error(`YouTube OAuth callback failed: ${error.message}`);
    }
  }

  /**
   * Upload video to YouTube
   */
  async uploadVideo(credential: SocialMediaCredentials, job: PostingJob): Promise<any> {
    try {
      // Set credentials
      this.oauth2Client.setCredentials({
        access_token: credential.accessToken,
        refresh_token: credential.refreshToken,
        expiry_date: credential.expiresAt
      });
      
      // Prepare video metadata
      const fileSize = fs.statSync(job.videoPath).size;
      const videoStream = fs.createReadStream(job.videoPath);
      
      const requestBody = {
        snippet: {
          title: job.title,
          description: job.description,
          tags: job.tags || [],
          categoryId: '24' // Entertainment category
        },
        status: {
          privacyStatus: 'unlisted' // or 'public' / 'private'
        }
      };
      
      // Upload video
      const response = await this.youtubeClient.videos.insert(
        {
          part: 'snippet,status',
          requestBody
        },
        {
          resumable: true,
          media: {
            mimeType: 'video/mp4',
            body: videoStream
          }
        }
      );
      
      const videoId = response.data.id;
      
      // Upload thumbnail if provided
      if (job.thumbnail && fs.existsSync(job.thumbnail)) {
        try {
          await this.youtubeClient.thumbnails.set({
            videoId,
            media: {
              mimeType: 'image/jpeg',
              body: fs.createReadStream(job.thumbnail)
            }
          });
        } catch (error) {
          console.warn('Failed to upload thumbnail:', error);
        }
      }
      
      return {
        success: true,
        platform: 'youtube',
        videoId,
        url: `https://www.youtube.com/watch?v=${videoId}`,
        message: 'Video uploaded successfully'
      };
    } catch (error: any) {
      console.error('YouTube upload failed:', error);
      throw error;
    }
  }

  /**
   * Get video from channel
   */
  async getVideoInfo(credential: SocialMediaCredentials, videoId: string): Promise<any> {
    try {
      this.oauth2Client.setCredentials({
        access_token: credential.accessToken,
        refresh_token: credential.refreshToken,
        expiry_date: credential.expiresAt
      });
      
      const response = await this.youtubeClient.videos.list({
        part: 'snippet,statistics',
        id: videoId
      });
      
      return response.data.items?.[0] || null;
    } catch (error: any) {
      throw new Error(`Failed to get video info: ${error.message}`);
    }
  }
}

export default YouTubeService;
