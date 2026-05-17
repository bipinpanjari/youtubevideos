import { useState } from 'react';
import { Calendar, Clock, Share2, AlertCircle, CheckCircle } from 'lucide-react';

interface SchedulePost {
  id: string;
  title: string;
  description: string;
  platforms: string[];
  scheduledTime: string;
  status: 'scheduled' | 'published' | 'failed';
  videoPath: string;
  thumbnail?: string;
}

interface VideoSchedulerProps {
  videoPath?: string;
  onSchedule?: (schedule: any) => void;
  existingSchedules?: SchedulePost[];
}

export default function VideoScheduler({ 
  videoPath = '',
  onSchedule,
  existingSchedules = []
}: VideoSchedulerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'schedule' | 'history'>('schedule');
  
  // Form state
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    tags: '',
    platforms: ['youtube'] as string[],
    scheduledTime: new Date().toISOString().slice(0, 16),
    videoPath: videoPath
  });

  const [isLoading, setIsLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const platforms = [
    { id: 'youtube', name: 'YouTube', icon: '▶️', color: 'bg-red-600' },
    { id: 'instagram', name: 'Instagram', icon: '📷', color: 'bg-pink-600' },
    { id: 'tiktok', name: 'TikTok', icon: '🎵', color: 'bg-black' },
    { id: 'twitter', name: 'Twitter', icon: '𝕏', color: 'bg-gray-800' },
    { id: 'facebook', name: 'Facebook', icon: '👍', color: 'bg-blue-600' }
  ];

  const togglePlatform = (platformId: string) => {
    setFormData(prev => ({
      ...prev,
      platforms: prev.platforms.includes(platformId)
        ? prev.platforms.filter(p => p !== platformId)
        : [...prev.platforms, platformId]
    }));
  };

  const handleScheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      // Validate form
      if (!formData.title.trim()) {
        throw new Error('Title is required');
      }
      if (!formData.description.trim()) {
        throw new Error('Description is required');
      }
      if (formData.platforms.length === 0) {
        throw new Error('Select at least one platform');
      }

      const scheduledDate = new Date(formData.scheduledTime);
      if (scheduledDate < new Date()) {
        throw new Error('Scheduled time must be in the future');
      }

      // Call API
      const response = await fetch('http://localhost:3000/api/social-media/schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: 'default-user', // In production, get from auth context
          videoPath: formData.videoPath || 'path/to/video.mp4',
          platforms: formData.platforms,
          title: formData.title,
          description: formData.description,
          tags: formData.tags.split(',').map(t => t.trim()).filter(t => t),
          scheduledTime: scheduledDate.toISOString()
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to schedule post');
      }

      setSuccessMessage(`✅ Video scheduled for ${new Date(formData.scheduledTime).toLocaleString()}`);
      
      // Reset form
      setFormData({
        title: '',
        description: '',
        tags: '',
        platforms: ['youtube'],
        scheduledTime: new Date().toISOString().slice(0, 16),
        videoPath: videoPath
      });

      // Notify parent
      if (onSchedule) {
        onSchedule(formData);
      }

      // Clear message after 3 seconds
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (error: any) {
      setErrorMessage(error.message || 'Failed to schedule video');
    } finally {
      setIsLoading(false);
    }
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'scheduled': return 'bg-blue-100 text-blue-700';
      case 'published': return 'bg-green-100 text-green-700';
      case 'failed': return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <div className="space-y-4">
      {/* Open Dialog Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="btn-primary w-full flex items-center justify-center gap-2"
      >
        <Share2 className="w-4 h-4" />
        Schedule Video Post
      </button>

      {/* Dialog */}
      {isOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-card rounded-lg shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="sticky top-0 bg-card border-b border-border p-6 flex items-center justify-between">
              <h2 className="text-2xl font-bold">Schedule Video Post</h2>
              <button
                onClick={() => setIsOpen(false)}
                className="text-muted-foreground hover:text-foreground"
              >
                ✕
              </button>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-border">
              <button
                onClick={() => setActiveTab('schedule')}
                className={`flex-1 py-3 px-4 font-medium transition-colors ${
                  activeTab === 'schedule'
                    ? 'border-b-2 border-primary text-primary'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                📅 Schedule
              </button>
              <button
                onClick={() => setActiveTab('history')}
                className={`flex-1 py-3 px-4 font-medium transition-colors ${
                  activeTab === 'history'
                    ? 'border-b-2 border-primary text-primary'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                📋 Scheduled Posts ({existingSchedules.length})
              </button>
            </div>

            {/* Content */}
            <div className="p-6">
              {activeTab === 'schedule' ? (
                // Schedule Form
                <form onSubmit={handleScheduleSubmit} className="space-y-6">
                  {/* Messages */}
                  {successMessage && (
                    <div className="bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 p-4 rounded-lg flex items-center gap-3">
                      <CheckCircle className="w-5 h-5 text-green-600" />
                      <p className="text-green-700 dark:text-green-300">{successMessage}</p>
                    </div>
                  )}

                  {errorMessage && (
                    <div className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 p-4 rounded-lg flex items-center gap-3">
                      <AlertCircle className="w-5 h-5 text-red-600" />
                      <p className="text-red-700 dark:text-red-300">{errorMessage}</p>
                    </div>
                  )}

                  {/* Title */}
                  <div>
                    <label className="block text-sm font-medium mb-2">Video Title *</label>
                    <input
                      type="text"
                      placeholder="Enter video title"
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      className="input w-full"
                    />
                  </div>

                  {/* Description */}
                  <div>
                    <label className="block text-sm font-medium mb-2">Description *</label>
                    <textarea
                      placeholder="Enter video description"
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      rows={4}
                      className="input w-full resize-none"
                    />
                  </div>

                  {/* Tags */}
                  <div>
                    <label className="block text-sm font-medium mb-2">Tags (comma-separated)</label>
                    <input
                      type="text"
                      placeholder="tag1, tag2, tag3"
                      value={formData.tags}
                      onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                      className="input w-full"
                    />
                  </div>

                  {/* Platforms */}
                  <div>
                    <label className="block text-sm font-medium mb-3">Post to Platforms *</label>
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                      {platforms.map(platform => (
                        <button
                          key={platform.id}
                          type="button"
                          onClick={() => togglePlatform(platform.id)}
                          className={`p-3 rounded-lg border-2 transition-all text-center ${
                            formData.platforms.includes(platform.id)
                              ? 'border-primary bg-primary/10'
                              : 'border-border hover:border-primary/50'
                          }`}
                        >
                          <div className="text-2xl mb-1">{platform.icon}</div>
                          <div className="text-xs font-medium">{platform.name}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Date & Time */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-2 flex items-center gap-2">
                        <Calendar className="w-4 h-4" /> Date & Time *
                      </label>
                      <input
                        type="datetime-local"
                        value={formData.scheduledTime}
                        onChange={(e) => setFormData({ ...formData, scheduledTime: e.target.value })}
                        min={new Date().toISOString().slice(0, 16)}
                        className="input w-full"
                      />
                    </div>
                    <div className="flex flex-col justify-end">
                      <p className="text-sm text-muted-foreground">
                        Posts at: <strong>{formatDateTime(formData.scheduledTime)}</strong>
                      </p>
                    </div>
                  </div>

                  {/* Summary */}
                  <div className="bg-muted/50 p-4 rounded-lg">
                    <p className="text-sm font-medium mb-2">📊 Posting Summary:</p>
                    <ul className="text-sm space-y-1 text-muted-foreground">
                      <li>✓ Platforms: {formData.platforms.map(p => platforms.find(pl => pl.id === p)?.name).join(', ')}</li>
                      <li>✓ Time: {formatDateTime(formData.scheduledTime)}</li>
                      <li>✓ Title: {formData.title || '(not set)'}</li>
                    </ul>
                  </div>

                  {/* Buttons */}
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setIsOpen(false)}
                      className="btn-outline flex-1"
                      disabled={isLoading}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="btn-primary flex-1"
                      disabled={isLoading}
                    >
                      {isLoading ? '⏳ Scheduling...' : '✓ Schedule Post'}
                    </button>
                  </div>
                </form>
              ) : (
                // Scheduled Posts List
                <div className="space-y-3">
                  {existingSchedules.length === 0 ? (
                    <div className="text-center py-8">
                      <p className="text-muted-foreground text-sm">No scheduled posts yet</p>
                      <p className="text-muted-foreground text-xs mt-1">Schedule your first video to get started</p>
                    </div>
                  ) : (
                    existingSchedules.map(post => (
                      <div key={post.id} className="card p-4 border-l-4 border-primary">
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <h4 className="font-semibold">{post.title}</h4>
                            <p className="text-sm text-muted-foreground mt-1">{post.description.substring(0, 100)}...</p>
                          </div>
                          <span className={`text-xs px-2 py-1 rounded ${getStatusColor(post.status)}`}>
                            {post.status}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-3">
                          <Clock className="w-4 h-4" />
                          {formatDateTime(post.scheduledTime)}
                        </div>

                        <div className="flex flex-wrap gap-1">
                          {post.platforms.map(platform => {
                            const p = platforms.find(pl => pl.id === platform);
                            return (
                              <span
                                key={platform}
                                className="text-xs bg-muted px-2 py-1 rounded flex items-center gap-1"
                              >
                                {p?.icon} {p?.name}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
