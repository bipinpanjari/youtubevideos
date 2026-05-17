/**
 * Twitter/X Service - Post videos with attachments
 * Uses OAuth 2.0 and Twitter API v2
 */

import axios from 'axios';
import * as fs from 'fs';
import { SocialMediaCredentials } from './socialMediaService';

interface PostingJob {
  videoPath: string;
  title: string;
  description: string;
  tags?: string[];
}

export class TwitterService {
  private clientId: string;
  private clientSecret: string;
  private redirectUrl: string;
  private bearerToken: string;
  private socialMediaService: any;

  constructor(socialMediaService: any) {
    this.socialMediaService = socialMediaService;
    
    this.clientId = process.env.TWITTER_CLIENT_ID || '';
    this.clientSecret = process.env.TWITTER_CLIENT_SECRET || '';
    this.redirectUrl = process.env.TWITTER_REDIRECT_URL || 'http://localhost:3000/api/social-media/callback/twitter';
    this.bearerToken = process.env.TWITTER_BEARER_TOKEN || '';
    
    if (!this.clientId || !this.clientSecret) {
      console.warn('Twitter credentials not configured. Set TWITTER_CLIENT_ID and TWITTER_CLIENT_SECRET');
    }
  }

  /**
   * Get OAuth URL for user authentication
   */
  getOAuthUrl(userId: string, callbackUrl: string): string {
    const params = new URLSearchParams({
      client_id: this.clientId,
      response_type: 'code',
      redirect_uri: this.redirectUrl,
      scope: 'tweet.write tweet.read users.read',
      state: userId,
      code_challenge: this.generateCodeChallenge(),
      code_challenge_method: 'S256'
    });
    
    return `https://twitter.com/i/oauth2/authorize?${params.toString()}`;
  }

  /**
   * Handle OAuth callback
   */
  async handleCallback(userId: string, code: string, state: string): Promise<SocialMediaCredentials> {
    try {
      // Exchange code for access token
      const response = await axios.post(
        `https://api.twitter.com/2/oauth2/token`,
        {
          code,
          grant_type: 'authorization_code',
          redirect_uri: this.redirectUrl,
          client_id: this.clientId,
          client_secret: this.clientSecret
        },
        {
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
        }
      );
      
      const { access_token, refresh_token, expires_in } = response.data;
      
      // Get user info
      const userResponse = await axios.get(
        `https://api.twitter.com/2/users/me`,
        {
          headers: { Authorization: `Bearer ${access_token}` },
          params: { 'user.fields': 'name,username' }
        }
      );
      
      const { name, username } = userResponse.data.data;
      
      const credential: SocialMediaCredentials = {
        platform: 'twitter',
        userId,
        accountName: name || username,
        accessToken: access_token,
        refreshToken: refresh_token,
        expiresAt: Date.now() + expires_in * 1000,
        scope: ['tweet.write', 'tweet.read', 'users.read'],
        encryptedAt: Date.now()
      };
      
      this.socialMediaService.storeCredential(credential);
      
      return credential;
    } catch (error: any) {
      throw new Error(`Twitter OAuth callback failed: ${error.response?.data?.error_description || error.message}`);
    }
  }

  /**
   * Post video to Twitter
   */
  async postVideo(credential: SocialMediaCredentials, job: PostingJob): Promise<any> {
    try {
      // Step 1: Upload media
      const videoBuffer = fs.readFileSync(job.videoPath);
      const mediaResponse = await this.uploadMedia(credential, videoBuffer);
      const mediaId = mediaResponse.media_id_string;
      
      // Step 2: Post tweet with media
      const text = this.generateTweetText(job);
      
      const tweetResponse = await axios.post(
        `https://api.twitter.com/2/tweets`,
        {
          text,
          media: {
            media_ids: [mediaId]
          }
        },
        {
          headers: { Authorization: `Bearer ${credential.accessToken}` }
        }
      );
      
      const tweetId = tweetResponse.data.data.id;
      
      return {
        success: true,
        platform: 'twitter',
        tweetId,
        url: `https://twitter.com/user/status/${tweetId}`,
        message: 'Video posted to Twitter successfully'
      };
    } catch (error: any) {
      console.error('Twitter post failed:', error);
      throw error;
    }
  }

  /**
   * Upload media to Twitter
   */
  private async uploadMedia(credential: SocialMediaCredentials, videoBuffer: Buffer): Promise<any> {
    try {
      const fileSize = videoBuffer.length;
      const totalBytes = fileSize;
      
      // Initialize upload
      const initResponse = await axios.post(
        `https://upload.twitter.com/1.1/media/upload.json`,
        {
          command: 'INIT',
          media_type: 'video/mp4',
          media_category: 'dm_video',
          total_bytes: totalBytes
        },
        {
          headers: { Authorization: `Bearer ${credential.accessToken}` }
        }
      );
      
      const mediaId = initResponse.data.media_id;
      
      // Upload video chunks
      const chunkSize = 5 * 1024 * 1024; // 5MB chunks
      for (let i = 0; i < fileSize; i += chunkSize) {
        const chunk = videoBuffer.slice(i, Math.min(i + chunkSize, fileSize));
        const segmentIndex = Math.floor(i / chunkSize);
        
        const form = new FormData();
        form.append('command', 'APPEND');
        form.append('media_id', mediaId);
        form.append('segment_index', segmentIndex.toString());
        form.append('media', chunk, 'video.mp4');
        
        await axios.post(
          `https://upload.twitter.com/1.1/media/upload.json`,
          form,
          {
            headers: {
              ...form.getHeaders(),
              Authorization: `Bearer ${credential.accessToken}`
            }
          }
        );
      }
      
      // Finalize upload
      const finalizeResponse = await axios.post(
        `https://upload.twitter.com/1.1/media/upload.json`,
        { command: 'FINALIZE', media_id: mediaId },
        {
          headers: { Authorization: `Bearer ${credential.accessToken}` }
        }
      );
      
      return finalizeResponse.data;
    } catch (error: any) {
      throw new Error(`Failed to upload media: ${error.message}`);
    }
  }

  /**
   * Generate tweet text from job
   */
  private generateTweetText(job: PostingJob): string {
    let text = job.title + '\n\n' + job.description;
    
    if (job.tags && job.tags.length > 0) {
      const tags = job.tags.slice(0, 3).map(tag => `#${tag}`).join(' ');
      text += '\n\n' + tags;
    }
    
    // Twitter limit is 280 characters
    if (text.length > 280) {
      text = text.substring(0, 275) + '...';
    }
    
    return text;
  }

  /**
   * Generate code challenge for OAuth
   */
  private generateCodeChallenge(): string {
    const crypto = require('crypto');
    const codeVerifier = crypto.randomBytes(32).toString('base64url');
    const codeChallenge = crypto
      .createHash('sha256')
      .update(codeVerifier)
      .digest('base64url');
    
    return codeChallenge;
  }
}

export default TwitterService;
