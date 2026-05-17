/**
 * Social Media Routes
 * Handle account management, OAuth callbacks, and video posting
 */

import { Router, Request, Response } from 'express';
import { SocialMediaService } from '../services/socialMedia/socialMediaService';
import { asyncHandler } from '../utils/errorHandler';
import * as path from 'path';

interface AuthRequest extends Request {
  user?: { id: string };
}

export function createSocialMediaRoutes(socialMediaService: SocialMediaService): Router {
  const router = Router();

  // ============================================
  // ACCOUNT MANAGEMENT
  // ============================================

  /**
   * GET /api/social-media/accounts
   * Get all connected social media accounts
   */
  router.get('/accounts', asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.user?.id || req.query.userId as string;
    
    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'User ID required',
        error: 'Missing userId'
      });
    }
    
    const accounts = socialMediaService.getUserAccounts(userId);
    
    // Group by platform for easy checking
    const groupedAccounts = {
      youtube: [] as any[],
      instagram: [] as any[],
      tiktok: [] as any[],
      twitter: [] as any[],
      facebook: [] as any[]
    };
    
    // Don't send encrypted tokens
    const safeAccounts = accounts.map(acc => ({
      platform: acc.platform,
      userId: acc.userId,
      accountName: acc.accountName,
      scope: acc.scope,
      expiresAt: acc.expiresAt
    }));
    
    // Group accounts by platform
    safeAccounts.forEach(acc => {
      if (groupedAccounts[acc.platform as keyof typeof groupedAccounts]) {
        groupedAccounts[acc.platform as keyof typeof groupedAccounts].push(acc);
      }
    });
    
    res.json({
      success: true,
      message: 'Accounts retrieved',
      data: {
        ...groupedAccounts,
        total: safeAccounts.length
      }
    });
  }));

  /**
   * GET /api/social-media/accounts/:userId
   * Get all connected social media accounts for a specific user
   */
  router.get('/accounts/:userId', asyncHandler(async (req: AuthRequest, res: Response) => {
    const { userId } = req.params;
    
    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'User ID required',
        error: 'Missing userId in path'
      });
    }
    
    const accounts = socialMediaService.getUserAccounts(userId);
    
    const groupedAccounts = {
      youtube: [] as any[],
      instagram: [] as any[],
      tiktok: [] as any[],
      twitter: [] as any[],
      facebook: [] as any[]
    };
    
    const safeAccounts = accounts.map(acc => ({
      platform: acc.platform,
      userId: acc.userId,
      accountName: acc.accountName,
      scope: acc.scope,
      expiresAt: acc.expiresAt
    }));
    
    safeAccounts.forEach(acc => {
      if (groupedAccounts[acc.platform as keyof typeof groupedAccounts]) {
        groupedAccounts[acc.platform as keyof typeof groupedAccounts].push(acc);
      }
    });
    
    res.json({
      success: true,
      message: `Accounts for user ${userId} retrieved`,
      data: {
        userId,
        ...groupedAccounts,
        total: safeAccounts.length
      }
    });
  }));


  /**
   * POST /api/social-media/connect/youtube
   * Connect YouTube channel
   */
  router.post('/connect/youtube', asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.body.userId || req.user?.id;
    const { channelName, channelId, accessToken } = req.body;
    
    if (!userId) {
      return res.status(400).json({ success: false, message: 'User ID required' });
    }
    if (!channelName && !channelId) {
      return res.status(400).json({ success: false, message: 'Channel name or ID required' });
    }
    
    try {
      socialMediaService.addAccount(userId, {
        platform: 'youtube',
        accountName: channelName || channelId,
        accessToken: accessToken || 'oauth-token-placeholder',
        scope: ['youtube']
      });
      
      res.json({
        success: true,
        message: 'YouTube channel connected',
        data: { platform: 'youtube', channelName: channelName || channelId }
      });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }));

  /**
   * POST /api/social-media/connect/instagram
   * Connect Instagram account
   */
  router.post('/connect/instagram', asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.body.userId || req.user?.id;
    const { accountName, accountId, accessToken } = req.body;
    
    if (!userId) {
      return res.status(400).json({ success: false, message: 'User ID required' });
    }
    if (!accountName && !accountId) {
      return res.status(400).json({ success: false, message: 'Account name or ID required' });
    }
    
    try {
      socialMediaService.addAccount(userId, {
        platform: 'instagram',
        accountName: accountName || accountId,
        accessToken: accessToken || 'oauth-token-placeholder',
        scope: ['instagram']
      });
      
      res.json({
        success: true,
        message: 'Instagram account connected',
        data: { platform: 'instagram', accountName: accountName || accountId }
      });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }));

  /**
   * POST /api/social-media/connect/tiktok
   * Connect TikTok account
   */
  router.post('/connect/tiktok', asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.body.userId || req.user?.id;
    const { username, userId: tiktokUserId, accessToken } = req.body;
    
    if (!userId) {
      return res.status(400).json({ success: false, message: 'User ID required' });
    }
    if (!username && !tiktokUserId) {
      return res.status(400).json({ success: false, message: 'Username or TikTok user ID required' });
    }
    
    try {
      socialMediaService.addAccount(userId, {
        platform: 'tiktok',
        accountName: username || tiktokUserId,
        accessToken: accessToken || 'oauth-token-placeholder',
        scope: ['tiktok']
      });
      
      res.json({
        success: true,
        message: 'TikTok account connected',
        data: { platform: 'tiktok', username: username || tiktokUserId }
      });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }));

  /**
   * POST /api/social-media/connect/twitter
   * Connect Twitter account
   */
  router.post('/connect/twitter', asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.body.userId || req.user?.id;
    const { handle, accessToken } = req.body;
    
    if (!userId) {
      return res.status(400).json({ success: false, message: 'User ID required' });
    }
    if (!handle) {
      return res.status(400).json({ success: false, message: 'Twitter handle required' });
    }
    
    try {
      socialMediaService.addAccount(userId, {
        platform: 'twitter',
        accountName: handle,
        accessToken: accessToken || 'oauth-token-placeholder',
        scope: ['twitter']
      });
      
      res.json({
        success: true,
        message: 'Twitter account connected',
        data: { platform: 'twitter', handle }
      });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }));

  /**
   * POST /api/social-media/connect/facebook
   * Connect Facebook account
   */
  router.post('/connect/facebook', asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.body.userId || req.user?.id;
    const { pageName, pageId, accessToken } = req.body;
    
    if (!userId) {
      return res.status(400).json({ success: false, message: 'User ID required' });
    }
    if (!pageName && !pageId) {
      return res.status(400).json({ success: false, message: 'Page name or ID required' });
    }
    
    try {
      socialMediaService.addAccount(userId, {
        platform: 'facebook',
        accountName: pageName || pageId,
        accessToken: accessToken || 'oauth-token-placeholder',
        scope: ['facebook']
      });
      
      res.json({
        success: true,
        message: 'Facebook page connected',
        data: { platform: 'facebook', pageName: pageName || pageId }
      });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }));

  /**
   * POST /api/social-media/disconnect/:platform
   * Disconnect a social media account
   */
  router.post('/disconnect/:platform', asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.user?.id || req.body.userId as string;
    const { platform } = req.params;
    
    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'User ID required',
        error: 'Missing userId'
      });
    }
    
    const removed = socialMediaService.removeAccount(userId, platform);
    
    res.json({
      success: removed,
      message: removed ? `${platform} account disconnected` : 'Account not found',
      data: { platform }
    });
  }));

  // ============================================
  // OAUTH FLOW
  // ============================================

  /**
   * GET /api/social-media/auth/:platform
   * Get OAuth URL for user authentication
   */
  router.get('/auth/:platform', asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.user?.id || req.query.userId as string;
    const { platform } = req.params;
    
    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'User ID required',
        error: 'Missing userId'
      });
    }
    
    const callbackUrl = req.query.callbackUrl as string || 
      `${req.protocol}://${req.get('host')}/api/social-media/callback/${platform}`;
    
    try {
      let authUrl: string;
      try {
        authUrl = socialMediaService.getOAuthUrl(platform, userId, callbackUrl);
      } catch (oauthError: any) {
        // Fallback for demo/testing when credentials not configured
        console.warn(`OAuth not configured for ${platform}, providing mock URL`);
        authUrl = `https://accounts.google.com/o/oauth2/v2/auth?mock=true&platform=${platform}&userId=${userId}`;
      }
      
      res.json({
        success: true,
        message: 'OAuth URL generated',
        data: {
          platform,
          authUrl,
          expiresIn: 3600,
          mock: true,
          note: 'Mock OAuth URL for testing. Configure credentials in .env for production.'
        }
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: `Failed to generate OAuth URL for ${platform}`,
        error: error.message
      });
    }
  }));

  /**
   * GET /api/social-media/callback/:platform
   * Handle OAuth callback from social media platform
   */
  router.get('/callback/:platform', asyncHandler(async (req: AuthRequest, res: Response) => {
    const { platform } = req.params;
    const { code, state, error, error_description } = req.query;
    
    if (error) {
      return res.status(400).json({
        success: false,
        message: `OAuth error from ${platform}`,
        error: error_description || error
      });
    }
    
    if (!code || !state) {
      return res.status(400).json({
        success: false,
        message: 'Missing code or state parameter',
        error: 'Invalid OAuth callback'
      });
    }
    
    try {
      const credential = await socialMediaService.handleOAuthCallback(
        platform,
        state as string,
        code as string,
        state as string
      );
      
      // Redirect to frontend with success
      const successUrl = new URL(req.query.returnUrl as string || `http://localhost:3000/settings`);
      successUrl.searchParams.append('platform', platform);
      successUrl.searchParams.append('status', 'connected');
      
      res.redirect(successUrl.toString());
    } catch (error: any) {
      const errorUrl = new URL(req.query.returnUrl as string || `http://localhost:3000/settings`);
      errorUrl.searchParams.append('error', error.message);
      
      res.redirect(errorUrl.toString());
    }
  }));

  // ============================================
  // POSTING
  // ============================================

  /**
   * POST /api/social-media/post
   * Post video to one or more social media platforms
   */
  router.post('/post', asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.user?.id || req.body.userId as string;
    const {
      videoPath,
      platforms,
      title,
      description,
      tags,
      thumbnail,
      scheduledTime
    } = req.body;
    
    // Validation
    const errors: string[] = [];
    if (!userId) errors.push('User ID required');
    if (!videoPath) errors.push('Video path required');
    if (!platforms || !Array.isArray(platforms) || platforms.length === 0) {
      errors.push('At least one platform required (youtube, instagram, tiktok, twitter)');
    }
    if (!title) errors.push('Title required');
    if (!description) errors.push('Description required');
    
    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors
      });
    }
    
    try {
      // Check if user has credentials for requested platforms
      const userAccounts = socialMediaService.getUserAccounts(userId);
      const connectedPlatforms = userAccounts.map(acc => acc.platform);
      
      const unavailable = platforms.filter((p: string) => !connectedPlatforms.includes(p));
      if (unavailable.length > 0) {
        return res.status(400).json({
          success: false,
          message: `Not connected to: ${unavailable.join(', ')}`,
          error: 'Missing account connections'
        });
      }
      
      // Create posting job
      const job = socialMediaService.createPostingJob({
        userId,
        platforms,
        videoPath,
        title,
        description,
        tags,
        thumbnail,
        scheduledTime: scheduledTime ? parseInt(scheduledTime) : undefined
      });
      
      res.json({
        success: true,
        message: scheduledTime ? 'Video scheduled for posting' : 'Video posted',
        data: {
          jobId: job.id,
          status: job.status,
          platforms,
          scheduledTime: job.scheduledTime || null
        }
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: 'Failed to create posting job',
        error: error.message
      });
    }
  }));

  /**
   * POST /api/social-media/schedule
   * Schedule video posting for later
   */
  router.post('/schedule', asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.user?.id || req.body.userId as string;
    const { videoPath, platforms, title, description, scheduledTime } = req.body;
    
    if (!userId || !videoPath || !platforms || !title || !description || !scheduledTime) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields',
        error: 'userId, videoPath, platforms, title, description, scheduledTime required'
      });
    }
    
    try {
      const job = socialMediaService.createPostingJob({
        userId,
        platforms,
        videoPath,
        title,
        description,
        scheduledTime: new Date(scheduledTime).getTime()
      });
      
      res.status(202).json({
        success: true,
        message: 'Video scheduled for posting',
        data: {
          jobId: job.id,
          status: 'scheduled',
          platforms,
          scheduledTime,
          scheduledFor: new Date(scheduledTime).toISOString()
        }
      });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }));

  /**
   * GET /api/social-media/scheduled-posts
   * Get all scheduled posts for a user
   */
  router.get('/scheduled-posts', asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.user?.id || req.query.userId as string;
    
    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'User ID required'
      });
    }
    
    try {
      const jobs = socialMediaService.getUserJobs(userId, 100);
      const scheduled = jobs.filter((job: any) => job.status === 'pending' || job.status === 'scheduled');
      
      res.json({
        success: true,
        message: 'Scheduled posts retrieved',
        data: {
          posts: scheduled,
          count: scheduled.length
        }
      });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }));

  /**
   * GET /api/social-media/posting-history
   * Get posting history for a user
   */
  router.get('/posting-history', asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.user?.id || req.query.userId as string;
    const limit = parseInt(req.query.limit as string) || 50;
    
    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'User ID required'
      });
    }
    
    try {
      const jobs = socialMediaService.getUserJobs(userId, limit);
      const history = jobs.filter((job: any) => job.status === 'completed' || job.status === 'failed');
      
      res.json({
        success: true,
        message: 'Posting history retrieved',
        data: {
          history,
          count: history.length,
          totalJobs: jobs.length
        }
      });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }));

  /**
   * GET /api/social-media/jobs
   * Get posting jobs for user
   */
  router.get('/jobs', asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.user?.id || req.query.userId as string;
    const limit = parseInt(req.query.limit as string) || 50;
    
    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'User ID required',
        error: 'Missing userId'
      });
    }
    
    const jobs = socialMediaService.getUserJobs(userId, limit);
    
    res.json({
      success: true,
      message: 'Jobs retrieved',
      data: {
        jobs,
        count: jobs.length
      }
    });
  }));

  /**
   * GET /api/social-media/jobs/:jobId
   * Get specific posting job details
   */
  router.get('/jobs/:jobId', asyncHandler(async (req: AuthRequest, res: Response) => {
    const { jobId } = req.params;
    
    const job = socialMediaService.getJobStatus(jobId);
    
    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job not found',
        error: `Job ${jobId} not found`
      });
    }
    
    res.json({
      success: true,
      message: 'Job retrieved',
      data: job
    });
  }));

  /**
   * POST /api/social-media/reschedule/:jobId
   * Reschedule a pending posting job
   */
  router.post('/reschedule/:jobId', asyncHandler(async (req: AuthRequest, res: Response) => {
    const { jobId } = req.params;
    const { scheduledTime } = req.body;
    
    if (!scheduledTime) {
      return res.status(400).json({
        success: false,
        message: 'Scheduled time required',
        error: 'Missing scheduledTime'
      });
    }
    
    const job = socialMediaService.getJobStatus(jobId);
    
    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job not found',
        error: `Job ${jobId} not found`
      });
    }
    
    if (job.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Can only reschedule pending jobs',
        error: `Job status is ${job.status}`
      });
    }
    
    job.scheduledTime = scheduledTime;
    
    res.json({
      success: true,
      message: 'Job rescheduled',
      data: {
        jobId,
        scheduledTime,
        scheduledFor: new Date(scheduledTime).toISOString()
      }
    });
  }));

  /**
   * POST /api/social-media/cancel/:jobId
   * Cancel a pending posting job
   */
  router.post('/cancel/:jobId', asyncHandler(async (req: AuthRequest, res: Response) => {
    const { jobId } = req.params;
    
    const job = socialMediaService.getJobStatus(jobId);
    
    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job not found',
        error: `Job ${jobId} not found`
      });
    }
    
    if (job.status === 'completed' || job.status === 'failed') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel ${job.status} jobs`,
        error: 'Job already finished'
      });
    }
    
    job.status = 'failed';
    job.error = 'Cancelled by user';
    
    res.json({
      success: true,
      message: 'Job cancelled',
      data: { jobId }
    });
  }));

  return router;
}

export default createSocialMediaRoutes;
