/**
 * TikTok Service - Upload videos to TikTok
 * Uses OAuth 2.0 and TikTok's Open API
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

export class TikTokService {
  private clientKey: string;
  private clientSecret: string;
  private redirectUrl: string;
  private apiVersion: string = 'v1';
  private socialMediaService: any;

  constructor(socialMediaService: any) {
    this.socialMediaService = socialMediaService;
    
    this.clientKey = process.env.TIKTOK_CLIENT_KEY || '';
    this.clientSecret = process.env.TIKTOK_CLIENT_SECRET || '';
    this.redirectUrl = process.env.TIKTOK_REDIRECT_URL || 'http://localhost:3000/api/social-media/callback/tiktok';
    
    if (!this.clientKey || !this.clientSecret) {
      console.warn('TikTok credentials not configured. Set TIKTOK_CLIENT_KEY and TIKTOK_CLIENT_SECRET');
    }
  }

  /**
   * Get OAuth URL for user authentication
   */
  getOAuthUrl(userId: string, callbackUrl: string): string {
    const params = new URLSearchParams({
      client_key: this.clientKey,
      scope: 'user.info.basic,video.upload',
      response_type: 'code',
      redirect_uri: this.redirectUrl,
      state: userId
    });
    
    return `https://www.tiktok.com/v1/oauth/authorize?${params.toString()}`;
  }

  /**
   * Handle OAuth callback
   */
  async handleCallback(userId: string, code: string, state: string): Promise<SocialMediaCredentials> {
    try {
      // Exchange code for access token
      const response = await axios.post(
        `https://open.tiktokapis.com/v1/oauth/token/`,
        {
          client_key: this.clientKey,
          client_secret: this.clientSecret,
          code,
          grant_type: 'authorization_code',
          redirect_uri: this.redirectUrl
        }
      );
      
      const { access_token, refresh_token, expires_in, open_id } = response.data.data;
      
      // Get user info
      const userResponse = await axios.get(
        `https://open.tiktokapis.com/v1/user/info/`,
        {
          headers: { Authorization: `Bearer ${access_token}` },
          params: { fields: 'open_id,union_id,display_name' }
        }
      );
      
      const accountName = userResponse.data.data.user.display_name || 'TikTok Account';
      
      const credential: SocialMediaCredentials = {
        platform: 'tiktok',
        userId,
        accountName,
        accessToken: access_token,
        refreshToken: refresh_token,
        expiresAt: Date.now() + expires_in * 1000,
        scope: ['user.info.basic', 'video.upload'],
        encryptedAt: Date.now()
      };
      
      this.socialMediaService.storeCredential(credential);
      
      return credential;
    } catch (error: any) {
      throw new Error(`TikTok OAuth callback failed: ${error.response?.data?.error_description || error.message}`);
    }
  }

  /**
   * Upload video to TikTok
   */
  async uploadVideo(credential: SocialMediaCredentials, job: PostingJob): Promise<any> {
    try {
      // Step 1: Initialize video upload
      const initResponse = await axios.post(
        `https://open.tiktokapis.com/v1/video/upload/init/`,
        {
          source_info: {
            source: 'FILE_UPLOAD',
            video_size: fs.statSync(job.videoPath).size
          },
          video_info: {
            title: job.title,
            tag_list: job.tags || [],
            description: job.description,
            privacy_level: 'PUBLIC_TO_EVERYONE'
          }
        },
        {
          headers: { Authorization: `Bearer ${credential.accessToken}` }
        }
      );
      
      const uploadToken = initResponse.data.data.upload_token;
      const partSize = initResponse.data.data.chunk_size;
      
      // Step 2: Upload video in chunks
      const fileStream = fs.createReadStream(job.videoPath);
      let partNumber = 0;
      let uploadedBytes = 0;
      
      for await (const chunk of fileStream) {
        const form = new FormData();
        form.append('upload_token', uploadToken);
        form.append('chunk_number', partNumber);
        form.append('total_chunk_count', Math.ceil(fs.statSync(job.videoPath).size / partSize));
        form.append('chunk', chunk);
        
        await axios.post(
          `https://open.tiktokapis.com/v1/video/upload/`,
          form,
          {
            headers: {
              ...form.getHeaders(),
              Authorization: `Bearer ${credential.accessToken}`
            }
          }
        );
        
        partNumber++;
        uploadedBytes += chunk.length;
      }
      
      // Step 3: Complete upload
      const completeResponse = await axios.post(
        `https://open.tiktokapis.com/v1/video/upload/complete/`,
        { upload_token: uploadToken },
        {
          headers: { Authorization: `Bearer ${credential.accessToken}` }
        }
      );
      
      const videoId = completeResponse.data.data.video_id;
      
      return {
        success: true,
        platform: 'tiktok',
        videoId,
        url: `https://www.tiktok.com/@user/video/${videoId}`,
        message: 'Video uploaded to TikTok successfully'
      };
    } catch (error: any) {
      console.error('TikTok upload failed:', error);
      throw error;
    }
  }

  /**
   * Get video insights
   */
  async getVideoInfo(credential: SocialMediaCredentials, videoId: string): Promise<any> {
    try {
      const response = await axios.get(
        `https://open.tiktokapis.com/v1/video/query/`,
        {
          headers: { Authorization: `Bearer ${credential.accessToken}` },
          params: {
            filters: { video_ids: [videoId] },
            fields: ['id', 'create_time', 'view_count', 'like_count', 'comment_count', 'share_count']
          }
        }
      );
      
      return response.data.data.videos?.[0] || null;
    } catch (error: any) {
      throw new Error(`Failed to get video info: ${error.message}`);
    }
  }
}

export default TikTokService;
