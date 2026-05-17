/**
 * Instagram Service - Post videos via Meta Business API
 * Uses OAuth 2.0 and requires Business Account
 */

import axios from 'axios';
import * as fs from 'fs';
import * as FormData from 'form-data';
import { SocialMediaCredentials } from './socialMediaService';

interface PostingJob {
  videoPath: string;
  title: string;
  description: string;
  tags?: string[];
}

export class InstagramService {
  private appId: string;
  private appSecret: string;
  private redirectUrl: string;
  private apiVersion: string = 'v17.0';
  private socialMediaService: any;

  constructor(socialMediaService: any) {
    this.socialMediaService = socialMediaService;
    
    this.appId = process.env.INSTAGRAM_APP_ID || '';
    this.appSecret = process.env.INSTAGRAM_APP_SECRET || '';
    this.redirectUrl = process.env.INSTAGRAM_REDIRECT_URL || 'http://localhost:3000/api/social-media/callback/instagram';
    
    if (!this.appId || !this.appSecret) {
      console.warn('Instagram credentials not configured. Set INSTAGRAM_APP_ID and INSTAGRAM_APP_SECRET');
    }
  }

  /**
   * Get OAuth URL for user authentication
   */
  getOAuthUrl(userId: string, callbackUrl: string): string {
    const params = new URLSearchParams({
      client_id: this.appId,
      redirect_uri: this.redirectUrl,
      scope: 'instagram_business_basic,instagram_business_content_publish,pages_read_engagement',
      state: userId,
      response_type: 'code'
    });
    
    return `https://www.instagram.com/oauth/authorize?${params.toString()}`;
  }

  /**
   * Handle OAuth callback
   */
  async handleCallback(userId: string, code: string, state: string): Promise<SocialMediaCredentials> {
    try {
      // Exchange code for access token
      const response = await axios.post(
        `https://graph.instagram.com/v${this.apiVersion}/oauth/access_token`,
        {
          client_id: this.appId,
          client_secret: this.appSecret,
          grant_type: 'authorization_code',
          redirect_uri: this.redirectUrl,
          code
        }
      );
      
      const { access_token, user_id } = response.data;
      
      // Get account info
      const accountResponse = await axios.get(
        `https://graph.instagram.com/v${this.apiVersion}/${user_id}`,
        { params: { fields: 'username,name', access_token } }
      );
      
      const accountName = accountResponse.data.username || accountResponse.data.name || 'Instagram Account';
      
      const credential: SocialMediaCredentials = {
        platform: 'instagram',
        userId,
        accountName,
        accessToken: access_token,
        scope: ['instagram_business_basic', 'instagram_business_content_publish'],
        encryptedAt: Date.now()
      };
      
      this.socialMediaService.storeCredential(credential);
      
      return credential;
    } catch (error: any) {
      throw new Error(`Instagram OAuth callback failed: ${error.response?.data?.error_description || error.message}`);
    }
  }

  /**
   * Post video to Instagram (via Reels or Feed)
   */
  async postVideo(credential: SocialMediaCredentials, job: PostingJob): Promise<any> {
    try {
      // Get user's Instagram Business Account ID
      const userResponse = await axios.get(
        `https://graph.instagram.com/v${this.apiVersion}/me`,
        {
          params: {
            fields: 'ig_user_id,username',
            access_token: credential.accessToken
          }
        }
      );
      
      const igUserId = userResponse.data.ig_user_id;
      
      // Upload video file
      const videoStream = fs.createReadStream(job.videoPath);
      const form = new FormData();
      form.append('media_type', 'VIDEO');
      form.append('video', videoStream);
      form.append('caption', this.generateCaption(job));
      
      // Create container for video upload
      const uploadResponse = await axios.post(
        `https://graph.instagram.com/v${this.apiVersion}/${igUserId}/media`,
        form,
        {
          headers: {
            ...form.getHeaders(),
            'Authorization': `Bearer ${credential.accessToken}`
          }
        }
      );
      
      const containerId = uploadResponse.data.id;
      
      // Publish the media
      const publishResponse = await axios.post(
        `https://graph.instagram.com/v${this.apiVersion}/${igUserId}/media_publish`,
        { creation_id: containerId },
        {
          params: { access_token: credential.accessToken }
        }
      );
      
      return {
        success: true,
        platform: 'instagram',
        mediaId: publishResponse.data.id,
        url: `https://instagram.com/p/${publishResponse.data.id}`,
        message: 'Video posted to Instagram successfully'
      };
    } catch (error: any) {
      console.error('Instagram post failed:', error);
      throw error;
    }
  }

  /**
   * Generate caption from job
   */
  private generateCaption(job: PostingJob): string {
    let caption = job.title + '\n\n' + job.description;
    
    if (job.tags && job.tags.length > 0) {
      caption += '\n\n' + job.tags.map(tag => `#${tag}`).join(' ');
    }
    
    return caption;
  }

  /**
   * Get media insights
   */
  async getMediaInfo(credential: SocialMediaCredentials, mediaId: string): Promise<any> {
    try {
      const response = await axios.get(
        `https://graph.instagram.com/v${this.apiVersion}/${mediaId}`,
        {
          params: {
            fields: 'id,caption,media_type,media_product_type,timestamp,like_count,comments_count',
            access_token: credential.accessToken
          }
        }
      );
      
      return response.data;
    } catch (error: any) {
      throw new Error(`Failed to get media info: ${error.message}`);
    }
  }
}

export default InstagramService;
