import { useState, useCallback } from 'react';

interface Clip {
  id: string;
  format: 'vertical' | 'square' | 'horizontal';
  duration: number;
  startTime: number;
  endTime: number;
  title: string;
  description: string;
  tags: string[];
  filePath: string;
  size: number;
  createdAt: string;
}

interface ClipJob {
  jobId: string;
  status: 'processing' | 'completed' | 'failed';
  progress: number;
  clipCount: number;
  formats: string[];
  createdAt: string;
  error?: string;
}

interface UseClipsResult {
  // State
  clips: Clip[];
  job: ClipJob | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  generateClips: (videoPath: string, formats?: string[], clipCount?: number) => Promise<string>;
  getJobStatus: (jobId: string) => Promise<ClipJob>;
  getClips: (jobId: string, format?: string) => Promise<Clip[]>;
  getClip: (clipId: string) => Promise<Clip>;
  updateClip: (clipId: string, metadata: Partial<Clip>) => Promise<void>;
  deleteClip: (clipId: string) => Promise<void>;
  shareClip: (clipId: string, platforms: string[]) => Promise<void>;
  batchPost: (jobId: string, clipIds: string[], platforms: string[]) => Promise<void>;
  getRecommendations: (jobId: string) => Promise<Record<string, string[]>>;
}

/**
 * useClips Hook
 * Manage video-to-clips workflow
 *
 * @example
 * const { generateClips, clips, isLoading } = useClips();
 *
 * const handleGenerate = async () => {
 *   const jobId = await generateClips('/path/to/video.mp4', ['vertical', 'square']);
 *   console.log('Job started:', jobId);
 * };
 */
export function useClips(): UseClipsResult {
  const [clips, setClips] = useState<Clip[]>([]);
  const [job, setJob] = useState<ClipJob | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearError = () => setError(null);

  /**
   * Generate clips from a video
   */
  const generateClips = useCallback(
    async (
      videoPath: string,
      formats: string[] = ['vertical', 'square', 'horizontal'],
      clipCount: number = 5
    ): Promise<string> => {
      clearError();
      setIsLoading(true);

      try {
        const response = await fetch('/api/clips/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            videoPath,
            formats,
            clipCount
          })
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.message || 'Failed to generate clips');
        }

        const data = await response.json();
        return data.data.jobId;
      } catch (err: any) {
        const errorMsg = err.message || 'Unknown error';
        setError(errorMsg);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  /**
   * Get job status
   */
  const getJobStatus = useCallback(async (jobId: string): Promise<ClipJob> => {
    clearError();
    setIsLoading(true);

    try {
      const response = await fetch(`/api/clips/jobs/${jobId}`);

      if (!response.ok) {
        throw new Error('Failed to fetch job status');
      }

      const data = await response.json();
      const jobData: ClipJob = {
        jobId: data.data.jobId,
        status: data.data.status,
        progress: data.data.progress,
        clipCount: data.data.clipCount,
        formats: data.data.formats,
        createdAt: data.data.createdAt,
        error: data.data.error
      };

      setJob(jobData);
      return jobData;
    } catch (err: any) {
      const errorMsg = err.message || 'Unknown error';
      setError(errorMsg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Get clips for a job
   */
  const getClips = useCallback(
    async (jobId: string, format?: string): Promise<Clip[]> => {
      clearError();
      setIsLoading(true);

      try {
        const url = new URL('/api/clips/jobs/:jobId/clips'.replace(':jobId', jobId), window.location.origin);
        if (format) url.searchParams.append('format', format);

        const response = await fetch(url.toString());

        if (!response.ok) {
          throw new Error('Failed to fetch clips');
        }

        const data = await response.json();
        setClips(data.data.clips);
        return data.data.clips;
      } catch (err: any) {
        const errorMsg = err.message || 'Unknown error';
        setError(errorMsg);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  /**
   * Get single clip
   */
  const getClip = useCallback(async (clipId: string): Promise<Clip> => {
    clearError();
    setIsLoading(true);

    try {
      const response = await fetch(`/api/clips/${clipId}`);

      if (!response.ok) {
        throw new Error('Failed to fetch clip');
      }

      const data = await response.json();
      return data.data;
    } catch (err: any) {
      const errorMsg = err.message || 'Unknown error';
      setError(errorMsg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Update clip metadata
   */
  const updateClip = useCallback(
    async (clipId: string, metadata: Partial<Clip>): Promise<void> => {
      clearError();
      setIsLoading(true);

      try {
        const response = await fetch(`/api/clips/${clipId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: metadata.title,
            description: metadata.description,
            tags: metadata.tags
          })
        });

        if (!response.ok) {
          throw new Error('Failed to update clip');
        }

        // Update local state
        setClips((prevClips) =>
          prevClips.map((c) =>
            c.id === clipId
              ? {
                  ...c,
                  title: metadata.title || c.title,
                  description: metadata.description || c.description,
                  tags: metadata.tags || c.tags
                }
              : c
          )
        );
      } catch (err: any) {
        const errorMsg = err.message || 'Unknown error';
        setError(errorMsg);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  /**
   * Delete clip
   */
  const deleteClip = useCallback(async (clipId: string): Promise<void> => {
    clearError();
    setIsLoading(true);

    try {
      const response = await fetch(`/api/clips/${clipId}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        throw new Error('Failed to delete clip');
      }

      // Update local state
      setClips((prevClips) => prevClips.filter((c) => c.id !== clipId));
    } catch (err: any) {
      const errorMsg = err.message || 'Unknown error';
      setError(errorMsg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Share clip to social media
   */
  const shareClip = useCallback(
    async (clipId: string, platforms: string[]): Promise<void> => {
      clearError();
      setIsLoading(true);

      try {
        const response = await fetch(`/api/clips/${clipId}/post-to-social`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: localStorage.getItem('userId'),
            platforms,
            title: clips.find((c) => c.id === clipId)?.title,
            description: clips.find((c) => c.id === clipId)?.description,
            tags: clips.find((c) => c.id === clipId)?.tags
          })
        });

        if (!response.ok) {
          throw new Error('Failed to share clip');
        }
      } catch (err: any) {
        const errorMsg = err.message || 'Unknown error';
        setError(errorMsg);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [clips]
  );

  /**
   * Batch post multiple clips to social media
   */
  const batchPost = useCallback(
    async (jobId: string, clipIds: string[], platforms: string[]): Promise<void> => {
      clearError();
      setIsLoading(true);

      try {
        const response = await fetch('/api/clips/batch-post', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: localStorage.getItem('userId'),
            jobId,
            platforms,
            scheduleInterval: 3600000 // 1 hour
          })
        });

        if (!response.ok) {
          throw new Error('Failed to schedule batch posts');
        }
      } catch (err: any) {
        const errorMsg = err.message || 'Unknown error';
        setError(errorMsg);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  /**
   * Get platform recommendations for a job
   */
  const getRecommendations = useCallback(
    async (jobId: string): Promise<Record<string, string[]>> => {
      clearError();
      setIsLoading(true);

      try {
        const response = await fetch(`/api/clips/jobs/${jobId}/recommendations`);

        if (!response.ok) {
          throw new Error('Failed to fetch recommendations');
        }

        const data = await response.json();
        return data.data.recommendations;
      } catch (err: any) {
        const errorMsg = err.message || 'Unknown error';
        setError(errorMsg);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  return {
    clips,
    job,
    isLoading,
    error,
    generateClips,
    getJobStatus,
    getClips,
    getClip,
    updateClip,
    deleteClip,
    shareClip,
    batchPost,
    getRecommendations
  };
}

export default useClips;
