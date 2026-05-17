/**
 * Social Media Components
 * Export all social media components for easy integration
 */

export { default as SocialMediaSettings } from './SocialMediaSettings';
export { default as SocialMediaPostForm } from './SocialMediaPostForm';
export { default as SocialMediaJobHistory } from './SocialMediaJobHistory';

// Helper hook for social media operations
import { useState, useCallback } from 'react';
import axios from 'axios';

export const useSocialMedia = (userId: string) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const postVideo = useCallback(
    async (
      videoPath: string,
      platforms: string[],
      title: string,
      description: string,
      tags?: string[],
      scheduledTime?: number
    ) => {
      setLoading(true);
      setError(null);

      try {
        const response = await axios.post('/api/social-media/post', {
          userId,
          videoPath,
          platforms,
          title,
          description,
          tags,
          scheduledTime
        });

        return response.data.data.jobId;
      } catch (err: any) {
        const errorMsg = err.response?.data?.message || err.message;
        setError(errorMsg);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [userId]
  );

  const getJobStatus = useCallback(
    async (jobId: string) => {
      try {
        const response = await axios.get(`/api/social-media/jobs/${jobId}`);
        return response.data.data;
      } catch (err) {
        throw err;
      }
    },
    []
  );

  const getAccounts = useCallback(
    async () => {
      try {
        const response = await axios.get(`/api/social-media/accounts?userId=${userId}`);
        return response.data.data.accounts;
      } catch (err) {
        throw err;
      }
    },
    [userId]
  );

  const connectAccount = useCallback(
    async (platform: string) => {
      try {
        const response = await axios.get(
          `/api/social-media/auth/${platform}?userId=${userId}`
        );
        window.location.href = response.data.data.authUrl;
      } catch (err: any) {
        const errorMsg = err.response?.data?.message || err.message;
        setError(errorMsg);
        throw err;
      }
    },
    [userId]
  );

  const disconnectAccount = useCallback(
    async (platform: string) => {
      try {
        await axios.post(`/api/social-media/disconnect/${platform}`, { userId });
      } catch (err: any) {
        const errorMsg = err.response?.data?.message || err.message;
        setError(errorMsg);
        throw err;
      }
    },
    [userId]
  );

  return {
    loading,
    error,
    postVideo,
    getJobStatus,
    getAccounts,
    connectAccount,
    disconnectAccount
  };
};
