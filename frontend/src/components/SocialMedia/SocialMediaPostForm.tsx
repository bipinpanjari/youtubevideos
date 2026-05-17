import React, { useState, useEffect } from 'react';
import axios from 'axios';

interface SocialAccount {
  platform: 'youtube' | 'instagram' | 'tiktok' | 'twitter';
  accountName: string;
}

interface PostFormProps {
  userId: string;
  videoPath: string;
  defaultTitle?: string;
  defaultDescription?: string;
  onPostSuccess?: (jobId: string) => void;
}

export const SocialMediaPostForm: React.FC<PostFormProps> = ({
  userId,
  videoPath,
  defaultTitle = '',
  defaultDescription = '',
  onPostSuccess
}) => {
  const [accounts, setAccounts] = useState<SocialAccount[]>([]);
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([]);
  const [title, setTitle] = useState(defaultTitle);
  const [description, setDescription] = useState(defaultDescription);
  const [tags, setTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState('');
  const [thumbnail, setThumbnail] = useState<string>('');
  const [useScheduled, setUseScheduled] = useState(false);
  const [scheduledDate, setScheduledDate] = useState('');
  const [scheduledTime, setScheduledTime] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    loadAccounts();
  }, [userId]);

  const loadAccounts = async () => {
    try {
      const response = await axios.get(`/api/social-media/accounts?userId=${userId}`);
      setAccounts(response.data.data.accounts);
    } catch (error) {
      console.error('Failed to load accounts:', error);
    }
  };

  const handleTogglePlatform = (platform: string) => {
    setSelectedPlatforms(prev =>
      prev.includes(platform)
        ? prev.filter(p => p !== platform)
        : [...prev, platform]
    );
  };

  const handleAddTag = () => {
    if (newTag.trim() && !tags.includes(newTag.trim())) {
      setTags([...tags, newTag.trim()]);
      setNewTag('');
    }
  };

  const handleRemoveTag = (tag: string) => {
    setTags(tags.filter(t => t !== tag));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      // Validation
      if (selectedPlatforms.length === 0) {
        throw new Error('Select at least one platform');
      }
      if (!title.trim()) {
        throw new Error('Title is required');
      }
      if (!description.trim()) {
        throw new Error('Description is required');
      }

      let scheduledTimestamp: number | undefined;
      if (useScheduled) {
        if (!scheduledDate || !scheduledTime) {
          throw new Error('Please set scheduled date and time');
        }
        const dateTime = new Date(`${scheduledDate}T${scheduledTime}`);
        scheduledTimestamp = dateTime.getTime();

        if (scheduledTimestamp <= Date.now()) {
          throw new Error('Scheduled time must be in the future');
        }
      }

      const response = await axios.post('/api/social-media/post', {
        userId,
        videoPath,
        platforms: selectedPlatforms,
        title: title.trim(),
        description: description.trim(),
        tags,
        thumbnail: thumbnail || undefined,
        scheduledTime: scheduledTimestamp
      });

      setSuccess(
        `Video ${useScheduled ? 'scheduled' : 'posted'} to ${selectedPlatforms.join(', ')}`
      );

      if (onPostSuccess) {
        onPostSuccess(response.data.data.jobId);
      }

      // Reset form
      setSelectedPlatforms([]);
      setTitle(defaultTitle);
      setDescription(defaultDescription);
      setTags([]);
      setUseScheduled(false);
    } catch (err: any) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 rounded-lg border">
      {error && <div className="p-4 bg-red-100 border border-red-400 text-red-700 rounded">{error}</div>}
      {success && <div className="p-4 bg-green-100 border border-green-400 text-green-700 rounded">{success}</div>}

      {/* Platform Selection */}
      <div>
        <label className="block text-sm font-medium mb-3">Post to Platforms</label>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {['youtube', 'instagram', 'tiktok', 'twitter'].map(platform => {
            const account = accounts.find(acc => acc.platform === platform as any);
            return (
              <button
                key={platform}
                type="button"
                onClick={() => handleTogglePlatform(platform)}
                disabled={!account}
                className={`p-3 rounded border-2 font-medium capitalize transition ${
                  selectedPlatforms.includes(platform)
                    ? 'border-blue-500 bg-blue-50 text-blue-900'
                    : account
                    ? 'border-gray-300 hover:border-blue-300'
                    : 'border-gray-200 opacity-50 cursor-not-allowed'
                }`}
              >
                {platform}
                {!account && <span className="text-xs block">Not connected</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Title */}
      <div>
        <label className="block text-sm font-medium mb-2">Video Title</label>
        <input
          type="text"
          value={title}
          onChange={e => setTitle(e.target.value)}
          placeholder="Enter video title"
          className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Description */}
      <div>
        <label className="block text-sm font-medium mb-2">Description</label>
        <textarea
          value={description}
          onChange={e => setDescription(e.target.value)}
          placeholder="Enter video description"
          rows={4}
          className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Tags */}
      <div>
        <label className="block text-sm font-medium mb-2">Tags/Hashtags</label>
        <div className="flex gap-2 mb-2">
          <input
            type="text"
            value={newTag}
            onChange={e => setNewTag(e.target.value)}
            onKeyPress={e => e.key === 'Enter' && (e.preventDefault(), handleAddTag())}
            placeholder="Add tag and press Enter"
            className="flex-1 px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="button"
            onClick={handleAddTag}
            className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
          >
            Add
          </button>
        </div>
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {tags.map(tag => (
              <span
                key={tag}
                className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm flex items-center gap-2"
              >
                #{tag}
                <button
                  type="button"
                  onClick={() => handleRemoveTag(tag)}
                  className="font-bold hover:text-red-600"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Scheduling */}
      <div>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={useScheduled}
            onChange={e => setUseScheduled(e.target.checked)}
            className="rounded"
          />
          <span className="font-medium">Schedule for later</span>
        </label>

        {useScheduled && (
          <div className="mt-3 grid grid-cols-2 gap-3">
            <input
              type="date"
              value={scheduledDate}
              onChange={e => setScheduledDate(e.target.value)}
              className="px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <input
              type="time"
              value={scheduledTime}
              onChange={e => setScheduledTime(e.target.value)}
              className="px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        )}
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={loading || selectedPlatforms.length === 0}
        className="w-full px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:opacity-50 font-medium"
      >
        {loading ? 'Posting...' : useScheduled ? 'Schedule Video' : 'Post Video'}
      </button>
    </form>
  );
};

export default SocialMediaPostForm;
