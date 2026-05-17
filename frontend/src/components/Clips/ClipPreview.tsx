import React, { useState } from 'react';
import { Edit2, Trash2, Share2, Check, X } from 'lucide-react';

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

interface ClipPreviewProps {
  clip: Clip;
  onUpdate?: (clipId: string, metadata: Partial<Clip>) => Promise<void>;
  onDelete?: (clipId: string) => Promise<void>;
  onShare?: (clipId: string, platforms: string[]) => Promise<void>;
}

/**
 * ClipPreview Component
 * Displays individual clip with metadata editor and platform sharing
 */
export const ClipPreview: React.FC<ClipPreviewProps> = ({
  clip,
  onUpdate,
  onDelete,
  onShare
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({
    title: clip.title,
    description: clip.description,
    tags: clip.tags.join(', ')
  });
  const [isLoading, setIsLoading] = useState(false);
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([]);
  const [showShareMenu, setShowShareMenu] = useState(false);

  // Format bytes to readable size
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  // Format duration
  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Get platform recommendations
  const getRecommendations = () => {
    const recommendations: Record<string, string[]> = {
      vertical: ['🎵 TikTok', '📱 Instagram Reels', '▶️ YouTube Shorts'],
      square: ['📱 Instagram Feed', '🐦 Twitter/X'],
      horizontal: ['▶️ YouTube', '🐦 Twitter/X']
    };
    return recommendations[clip.format] || [];
  };

  // Handle update
  const handleUpdate = async () => {
    if (!onUpdate) return;
    setIsLoading(true);
    try {
      await onUpdate(clip.id, {
        title: editData.title,
        description: editData.description,
        tags: editData.tags.split(',').map(t => t.trim()).filter(Boolean)
      });
      setIsEditing(false);
    } catch (error) {
      console.error('Failed to update clip:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle delete
  const handleDelete = async () => {
    if (!onDelete || !window.confirm('Delete this clip?')) return;
    setIsLoading(true);
    try {
      await onDelete(clip.id);
    } catch (error) {
      console.error('Failed to delete clip:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle share
  const handleShare = async () => {
    if (!onShare || selectedPlatforms.length === 0) return;
    setIsLoading(true);
    try {
      await onShare(clip.id, selectedPlatforms);
      setShowShareMenu(false);
      setSelectedPlatforms([]);
    } catch (error) {
      console.error('Failed to share clip:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden border border-gray-200 hover:shadow-lg transition-shadow">
      {/* Video Preview */}
      <div className="relative bg-gray-900 aspect-video flex items-center justify-center overflow-hidden">
        <video
          src={clip.filePath}
          className="w-full h-full object-cover"
          controls
          preload="metadata"
        />
        <div className="absolute top-2 right-2 bg-black/75 px-2 py-1 rounded text-white text-xs font-semibold">
          {clip.format === 'vertical' ? '9:16' : clip.format === 'square' ? '1:1' : '16:9'}
        </div>
        <div className="absolute bottom-2 right-2 bg-black/75 px-2 py-1 rounded text-white text-xs">
          {formatDuration(clip.duration)}
        </div>
      </div>

      {/* Metadata Section */}
      <div className="p-4">
        {isEditing ? (
          <div className="space-y-3">
            {/* Edit Title */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Title
              </label>
              <input
                type="text"
                value={editData.title}
                onChange={(e) => setEditData({ ...editData, title: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Clip title"
              />
            </div>

            {/* Edit Description */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <textarea
                value={editData.description}
                onChange={(e) => setEditData({ ...editData, description: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Clip description"
              />
            </div>

            {/* Edit Tags */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Tags (comma-separated)
              </label>
              <input
                type="text"
                value={editData.tags}
                onChange={(e) => setEditData({ ...editData, tags: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="tag1, tag2, tag3"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2">
              <button
                onClick={handleUpdate}
                disabled={isLoading}
                className="flex-1 bg-blue-500 hover:bg-blue-600 disabled:bg-gray-400 text-white py-2 rounded-lg font-medium flex items-center justify-center gap-2 transition-colors"
              >
                <Check size={16} />
                Save
              </button>
              <button
                onClick={() => setIsEditing(false)}
                disabled={isLoading}
                className="flex-1 bg-gray-300 hover:bg-gray-400 disabled:bg-gray-200 text-gray-700 py-2 rounded-lg font-medium flex items-center justify-center gap-2 transition-colors"
              >
                <X size={16} />
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Display Metadata */}
            <h3 className="text-lg font-bold text-gray-900 mb-2 line-clamp-2">
              {clip.title}
            </h3>

            <p className="text-sm text-gray-600 mb-3 line-clamp-2">
              {clip.description}
            </p>

            {/* Tags */}
            {clip.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-3">
                {clip.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center bg-blue-100 text-blue-800 px-2.5 py-0.5 rounded-full text-xs font-medium"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            {/* File Info */}
            <div className="text-xs text-gray-500 mb-3 space-y-1">
              <div>
                📁 {formatFileSize(clip.size)} • ⏱️ {formatDuration(clip.duration)}
              </div>
              <div>
                🕐 {new Date(clip.createdAt).toLocaleDateString()}
              </div>
            </div>

            {/* Recommendations */}
            <div className="mb-4 p-2 bg-blue-50 rounded-lg">
              <p className="text-xs font-semibold text-blue-900 mb-1">Best Platforms:</p>
              <div className="flex flex-wrap gap-1">
                {getRecommendations().map((rec) => (
                  <span key={rec} className="text-xs bg-blue-200 text-blue-900 px-2 py-1 rounded">
                    {rec}
                  </span>
                ))}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2">
              <button
                onClick={() => setIsEditing(true)}
                disabled={isLoading}
                className="flex-1 bg-blue-500 hover:bg-blue-600 disabled:bg-gray-400 text-white py-2 rounded-lg font-medium flex items-center justify-center gap-2 transition-colors"
              >
                <Edit2 size={16} />
                Edit
              </button>

              <div className="relative flex-1">
                <button
                  onClick={() => setShowShareMenu(!showShareMenu)}
                  disabled={isLoading}
                  className="w-full bg-green-500 hover:bg-green-600 disabled:bg-gray-400 text-white py-2 rounded-lg font-medium flex items-center justify-center gap-2 transition-colors"
                >
                  <Share2 size={16} />
                  Share
                </button>

                {/* Share Menu */}
                {showShareMenu && (
                  <div className="absolute right-0 top-full mt-2 bg-white border border-gray-300 rounded-lg shadow-lg z-10 w-48">
                    <div className="p-3 border-b border-gray-300">
                      <p className="text-sm font-semibold text-gray-700 mb-2">Select platforms:</p>
                      {['youtube', 'tiktok', 'instagram', 'twitter'].map((platform) => (
                        <label key={platform} className="flex items-center mb-2">
                          <input
                            type="checkbox"
                            checked={selectedPlatforms.includes(platform)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedPlatforms([...selectedPlatforms, platform]);
                              } else {
                                setSelectedPlatforms(selectedPlatforms.filter(p => p !== platform));
                              }
                            }}
                            className="w-4 h-4 text-blue-500 rounded cursor-pointer"
                          />
                          <span className="ml-2 text-sm text-gray-700 cursor-pointer capitalize">
                            {platform}
                          </span>
                        </label>
                      ))}
                    </div>
                    <div className="p-2 flex gap-2">
                      <button
                        onClick={handleShare}
                        disabled={isLoading || selectedPlatforms.length === 0}
                        className="flex-1 bg-green-500 hover:bg-green-600 disabled:bg-gray-300 text-white py-1.5 rounded font-medium text-sm transition-colors"
                      >
                        Post
                      </button>
                      <button
                        onClick={() => setShowShareMenu(false)}
                        className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-700 py-1.5 rounded font-medium text-sm transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <button
                onClick={handleDelete}
                disabled={isLoading}
                className="flex-1 bg-red-500 hover:bg-red-600 disabled:bg-gray-400 text-white py-2 rounded-lg font-medium flex items-center justify-center gap-2 transition-colors"
              >
                <Trash2 size={16} />
                Delete
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default ClipPreview;
