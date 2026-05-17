import React, { useState, useEffect } from 'react';
import { Play, Download, Share2, Zap } from 'lucide-react';
import ClipPreview from './ClipPreview';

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

interface JobStatus {
  jobId: string;
  status: 'processing' | 'completed' | 'failed';
  progress: number;
  clipCount: number;
  formats: string[];
  createdAt: string;
  error?: string;
}

interface ClipBatchProps {
  jobId: string;
  initialClips?: Clip[];
  onRefresh?: () => Promise<void>;
  onBatchPost?: (clipIds: string[], platforms: string[]) => Promise<void>;
}

/**
 * ClipBatch Component
 * Displays all clips from a generation job with batch actions
 */
export const ClipBatch: React.FC<ClipBatchProps> = ({
  jobId,
  initialClips = [],
  onRefresh,
  onBatchPost
}) => {
  const [clips, setClips] = useState<Clip[]>(initialClips);
  const [jobStatus, setJobStatus] = useState<JobStatus | null>(null);
  const [selectedFormat, setSelectedFormat] = useState<string>('all');
  const [selectedClips, setSelectedClips] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(false);
  const [showBatchMenu, setShowBatchMenu] = useState(false);
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([]);
  const [recommendations, setRecommendations] = useState<Record<string, string[]>>({});

  // Fetch job status and clips on mount
  useEffect(() => {
    fetchJobStatus();
    fetchClips();
  }, [jobId]);

  // Auto-refresh if job is still processing
  useEffect(() => {
    if (jobStatus?.status === 'processing') {
      const timer = setInterval(fetchJobStatus, 3000);
      return () => clearInterval(timer);
    }
  }, [jobStatus?.status]);

  // Fetch job status
  const fetchJobStatus = async () => {
    try {
      const response = await fetch(`/api/clips/jobs/${jobId}`);
      const data = await response.json();
      if (data.success) {
        setJobStatus(data.data);
      }
    } catch (error) {
      console.error('Failed to fetch job status:', error);
    }
  };

  // Fetch clips for this job
  const fetchClips = async () => {
    try {
      const response = await fetch(`/api/clips/jobs/${jobId}/clips`);
      const data = await response.json();
      if (data.success) {
        setClips(data.data.clips);
      }
    } catch (error) {
      console.error('Failed to fetch clips:', error);
    }
  };

  // Fetch recommendations
  const fetchRecommendations = async () => {
    try {
      const response = await fetch(`/api/clips/jobs/${jobId}/recommendations`);
      const data = await response.json();
      if (data.success) {
        setRecommendations(data.data.recommendations);
      }
    } catch (error) {
      console.error('Failed to fetch recommendations:', error);
    }
  };

  // Filter clips by format
  const filteredClips =
    selectedFormat === 'all'
      ? clips
      : clips.filter((c) => c.format === selectedFormat);

  // Get unique formats
  const formats = Array.from(new Set(clips.map((c) => c.format)));

  // Toggle clip selection
  const toggleClip = (clipId: string) => {
    const newSelected = new Set(selectedClips);
    if (newSelected.has(clipId)) {
      newSelected.delete(clipId);
    } else {
      newSelected.add(clipId);
    }
    setSelectedClips(newSelected);
  };

  // Select all visible clips
  const selectAll = () => {
    const allIds = new Set(filteredClips.map((c) => c.id));
    setSelectedClips(allIds);
  };

  // Deselect all
  const deselectAll = () => {
    setSelectedClips(new Set());
  };

  // Handle batch post
  const handleBatchPost = async () => {
    if (selectedClips.size === 0 || selectedPlatforms.length === 0) return;
    
    setIsLoading(true);
    try {
      if (onBatchPost) {
        await onBatchPost(Array.from(selectedClips), selectedPlatforms);
      } else {
        // Default: call batch-post API
        const response = await fetch('/api/clips/batch-post', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: localStorage.getItem('userId'),
            jobId,
            clipIds: Array.from(selectedClips),
            platforms: selectedPlatforms,
            scheduleInterval: 3600000 // 1 hour between posts
          })
        });
        if (!response.ok) {
          throw new Error('Failed to schedule batch posts');
        }
      }
      setShowBatchMenu(false);
      setSelectedClips(new Set());
      setSelectedPlatforms([]);
      alert('✅ Clips scheduled for posting!');
    } catch (error) {
      console.error('Failed to batch post:', error);
      alert('Failed to schedule posts');
    } finally {
      setIsLoading(false);
    }
  };

  // Calculate total size
  const totalSize = clips.reduce((sum, c) => sum + c.size, 0);

  return (
    <div className="space-y-6">
      {/* Job Status Header */}
      {jobStatus && (
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-4 border border-blue-200">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-bold text-gray-900">
              📦 Job: {jobId.slice(0, 8)}
            </h3>
            <span
              className={`px-3 py-1 rounded-full text-sm font-semibold ${
                jobStatus.status === 'completed'
                  ? 'bg-green-100 text-green-800'
                  : jobStatus.status === 'processing'
                  ? 'bg-blue-100 text-blue-800'
                  : 'bg-red-100 text-red-800'
              }`}
            >
              {jobStatus.status === 'processing' ? (
                <>
                  <span className="inline-block animate-spin mr-2">⚡</span>
                  Processing
                </>
              ) : (
                jobStatus.status.toUpperCase()
              )}
            </span>
          </div>

          {/* Progress Bar */}
          {jobStatus.status === 'processing' && (
            <div className="mb-3">
              <div className="flex justify-between items-center mb-1">
                <span className="text-sm text-gray-600">Progress</span>
                <span className="text-sm font-semibold text-gray-700">
                  {jobStatus.progress}%
                </span>
              </div>
              <div className="w-full bg-gray-300 rounded-full h-2">
                <div
                  className="bg-blue-500 h-2 rounded-full transition-all"
                  style={{ width: `${jobStatus.progress}%` }}
                />
              </div>
            </div>
          )}

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4 text-sm">
            <div>
              <p className="text-gray-600">Clips Generated</p>
              <p className="text-2xl font-bold text-gray-900">{jobStatus.clipCount}</p>
            </div>
            <div>
              <p className="text-gray-600">Formats</p>
              <p className="text-lg font-semibold text-gray-900">
                {jobStatus.formats.join(', ')}
              </p>
            </div>
            <div>
              <p className="text-gray-600">Created</p>
              <p className="text-sm text-gray-700">
                {new Date(jobStatus.createdAt).toLocaleDateString()}
              </p>
            </div>
          </div>

          {jobStatus.error && (
            <div className="mt-3 p-2 bg-red-100 text-red-700 rounded text-sm">
              ⚠️ {jobStatus.error}
            </div>
          )}
        </div>
      )}

      {/* Stats Bar */}
      <div className="bg-white rounded-lg p-4 border border-gray-200 flex justify-between items-center">
        <div className="flex gap-6">
          <div>
            <p className="text-sm text-gray-600">Total Clips</p>
            <p className="text-2xl font-bold text-gray-900">{clips.length}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Total Size</p>
            <p className="text-2xl font-bold text-gray-900">
              {(totalSize / 1024 / 1024).toFixed(1)} MB
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Selected</p>
            <p className="text-2xl font-bold text-blue-600">{selectedClips.size}</p>
          </div>
        </div>

        {/* Batch Actions */}
        <div className="relative">
          <button
            onClick={() => {
              setShowBatchMenu(!showBatchMenu);
              if (!showBatchMenu) fetchRecommendations();
            }}
            disabled={selectedClips.size === 0 || isLoading}
            className="bg-green-500 hover:bg-green-600 disabled:bg-gray-400 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 transition-colors"
          >
            <Share2 size={16} />
            Post to Social ({selectedClips.size})
          </button>

          {/* Batch Menu */}
          {showBatchMenu && selectedClips.size > 0 && (
            <div className="absolute right-0 top-full mt-2 bg-white border border-gray-300 rounded-lg shadow-lg z-20 w-80">
              <div className="p-4 border-b border-gray-300">
                <h4 className="font-semibold text-gray-900 mb-3">
                  Schedule {selectedClips.size} clip{selectedClips.size > 1 ? 's' : ''} to:
                </h4>

                {/* Platform Selection */}
                <div className="space-y-2 mb-4">
                  {['youtube', 'tiktok', 'instagram', 'twitter'].map((platform) => (
                    <label key={platform} className="flex items-center">
                      <input
                        type="checkbox"
                        checked={selectedPlatforms.includes(platform)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedPlatforms([...selectedPlatforms, platform]);
                          } else {
                            setSelectedPlatforms(
                              selectedPlatforms.filter((p) => p !== platform)
                            );
                          }
                        }}
                        className="w-4 h-4 text-green-500 rounded cursor-pointer"
                      />
                      <span className="ml-2 text-sm text-gray-700 cursor-pointer capitalize">
                        {platform === 'youtube' ? '▶️ YouTube Shorts' :
                         platform === 'tiktok' ? '🎵 TikTok' :
                         platform === 'instagram' ? '📱 Instagram Reels' :
                         '🐦 Twitter/X'}
                      </span>
                    </label>
                  ))}
                </div>

                {/* Scheduling Info */}
                <p className="text-xs text-gray-600 mb-4">
                  💡 Clips will be posted 1 hour apart to avoid spam
                </p>

                {/* Action Buttons */}
                <div className="flex gap-2">
                  <button
                    onClick={handleBatchPost}
                    disabled={
                      isLoading || selectedPlatforms.length === 0
                    }
                    className="flex-1 bg-green-500 hover:bg-green-600 disabled:bg-gray-300 text-white py-2 rounded font-medium transition-colors flex items-center justify-center gap-2"
                  >
                    <Zap size={16} />
                    Schedule Posts
                  </button>
                  <button
                    onClick={() => setShowBatchMenu(false)}
                    className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-700 py-2 rounded font-medium transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Format Filter */}
      <div className="bg-white rounded-lg p-4 border border-gray-200 flex items-center gap-3">
        <span className="text-sm font-semibold text-gray-700">Filter by format:</span>
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => setSelectedFormat('all')}
            className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
              selectedFormat === 'all'
                ? 'bg-blue-500 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            All ({clips.length})
          </button>
          {formats.map((format) => (
            <button
              key={format}
              onClick={() => setSelectedFormat(format)}
              className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                selectedFormat === format
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              {format === 'vertical' ? '9:16' : format === 'square' ? '1:1' : '16:9'} (
              {clips.filter((c) => c.format === format).length})
            </button>
          ))}
        </div>

        {/* Selection Controls */}
        {filteredClips.length > 0 && (
          <div className="ml-auto flex gap-2">
            <button
              onClick={selectAll}
              className="text-sm text-blue-600 hover:text-blue-700 font-medium"
            >
              Select All
            </button>
            <span className="text-gray-300">•</span>
            <button
              onClick={deselectAll}
              className="text-sm text-blue-600 hover:text-blue-700 font-medium"
            >
              Deselect All
            </button>
          </div>
        )}
      </div>

      {/* Clips Grid */}
      {filteredClips.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredClips.map((clip) => (
            <div key={clip.id} className="relative">
              {/* Selection Checkbox */}
              <input
                type="checkbox"
                checked={selectedClips.has(clip.id)}
                onChange={() => toggleClip(clip.id)}
                className="absolute top-2 left-2 w-5 h-5 text-blue-500 rounded cursor-pointer z-10"
              />

              {/* Clip Preview */}
              <div
                className={`rounded-lg overflow-hidden transition-opacity ${
                  selectedClips.has(clip.id) ? 'opacity-100 ring-2 ring-blue-500' : 'opacity-100'
                }`}
              >
                <ClipPreview clip={clip} />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
          <Play size={48} className="mx-auto text-gray-400 mb-3" />
          <p className="text-gray-600 font-medium">No clips generated yet</p>
          <p className="text-gray-500 text-sm">
            {jobStatus?.status === 'processing'
              ? 'Processing video...'
              : 'Start generating clips from your video'}
          </p>
        </div>
      )}

      {/* Recommendations */}
      {Object.keys(recommendations).length > 0 && (
        <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
          <h4 className="font-bold text-blue-900 mb-3">📊 Platform Recommendations</h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {Object.entries(recommendations).map(([format, platforms]) => (
              <div key={format} className="bg-white rounded p-3">
                <p className="text-sm font-semibold text-gray-700 mb-2">
                  {format === 'vertical' ? '9:16 Vertical' :
                   format === 'square' ? '1:1 Square' :
                   '16:9 Horizontal'}
                </p>
                <ul className="space-y-1">
                  {platforms.map((platform) => (
                    <li key={platform} className="text-sm text-gray-600">
                      ✓ {platform}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ClipBatch;
