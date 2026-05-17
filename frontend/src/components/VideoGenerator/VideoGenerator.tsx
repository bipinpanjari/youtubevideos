import { useState } from 'react';
import { Play, Upload, Trash2, Plus, Download, Share2, Loader } from 'lucide-react';

interface VideoPrompt {
  id: string;
  prompt: string;
  aspectRatio: '16:9' | '9:16' | '1:1';
  category: string;
}

interface GeneratedVideo {
  id: string;
  jobId: string;
  prompt: string;
  aspectRatio: '16:9' | '9:16' | '1:1';
  status: 'pending' | 'processing' | 'completed' | 'failed';
  progress: number;
  videoPath?: string;
  error?: string;
  createdAt: Date;
  platforms?: {
    youtube?: { status: 'pending' | 'uploaded' | 'failed'; url?: string };
    tiktok?: { status: 'pending' | 'uploaded' | 'failed'; url?: string };
    instagram?: { status: 'pending' | 'uploaded' | 'failed'; url?: string };
  };
}

interface VideoGeneratorProps {
  onBack: () => void;
}

export default function VideoGenerator({ onBack }: VideoGeneratorProps) {
  const [prompts, setPrompts] = useState<VideoPrompt[]>([]);
  const [videos, setVideos] = useState<GeneratedVideo[]>([]);
  const [currentPrompt, setCurrentPrompt] = useState('');
  const [currentAspectRatio, setCurrentAspectRatio] = useState<'16:9' | '9:16' | '1:1'>('16:9');
  const [currentCategory, setCurrentCategory] = useState('educational');
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([]);
  const [view, setView] = useState<'generator' | 'batch' | 'videos'>('generator');

  // Aspect ratio configurations
  const aspectRatios = [
    { label: 'YouTube Long (16:9)', value: '16:9' as const, icon: '📺' },
    { label: 'TikTok/Reels (9:16)', value: '9:16' as const, icon: '📱' },
    { label: 'Instagram (1:1)', value: '1:1' as const, icon: '📷' },
  ];

  const categories = [
    'educational',
    'marketing',
    'entertainment',
    'tutorial',
    'news',
    'motivational'
  ];

  const platforms = [
    { id: 'youtube', label: 'YouTube', color: 'bg-red-500' },
    { id: 'tiktok', label: 'TikTok', color: 'bg-black' },
    { id: 'instagram', label: 'Instagram', color: 'bg-pink-500' }
  ];

  // Add single prompt to batch
  const addPrompt = () => {
    if (!currentPrompt.trim()) {
      alert('Please enter a prompt');
      return;
    }

    const newPrompt: VideoPrompt = {
      id: `prompt-${Date.now()}`,
      prompt: currentPrompt,
      aspectRatio: currentAspectRatio,
      category: currentCategory,
    };

    setPrompts([...prompts, newPrompt]);
    setCurrentPrompt('');
  };

  // Remove prompt from batch
  const removePrompt = (id: string) => {
    setPrompts(prompts.filter(p => p.id !== id));
  };

  // Generate single video
  const generateSingleVideo = async () => {
    if (!currentPrompt.trim()) {
      alert('Please enter a prompt');
      return;
    }

    setIsGenerating(true);

    try {
      const response = await fetch('http://localhost:3000/api/videos/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: currentPrompt,
          aspectRatio: currentAspectRatio,
          category: currentCategory,
          uploadPlatforms: selectedPlatforms.length > 0 ? selectedPlatforms : undefined,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        const newVideo: GeneratedVideo = {
          id: `video-${Date.now()}`,
          jobId: data.data.jobId,
          prompt: currentPrompt,
          aspectRatio: currentAspectRatio,
          status: 'pending',
          progress: 0,
          createdAt: new Date(),
        };

        setVideos([newVideo, ...videos]);
        setCurrentPrompt('');
        alert('✅ Video generation started!');
        setView('videos');
        startPollingStatus(newVideo.jobId);
      } else {
        alert('❌ Error: ' + data.message);
      }
    } catch (error: any) {
      alert('❌ Error: ' + error.message);
    } finally {
      setIsGenerating(false);
    }
  };

  // Generate batch videos
  const generateBatch = async () => {
    if (prompts.length === 0) {
      alert('Please add at least one prompt');
      return;
    }

    setIsGenerating(true);

    try {
      const response = await fetch('http://localhost:3000/api/videos/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompts: prompts.map(p => ({
            prompt: p.prompt,
            aspectRatio: p.aspectRatio,
            category: p.category,
          })),
          uploadPlatforms: selectedPlatforms.length > 0 ? selectedPlatforms : undefined,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        const newVideos = data.data.jobs.map((job: any) => ({
          id: `video-${Date.now()}-${Math.random()}`,
          jobId: job.jobId,
          prompt: job.prompt,
          aspectRatio: job.aspectRatio,
          status: 'pending',
          progress: 0,
          createdAt: new Date(),
        }));

        setVideos([...newVideos, ...videos]);
        setPrompts([]);
        alert(`✅ ${newVideos.length} videos queued for generation!`);
        setView('videos');
        
        // Start polling for all jobs
        newVideos.forEach((video: GeneratedVideo) => {
          startPollingStatus(video.jobId);
        });
      } else {
        alert('❌ Error: ' + data.message);
      }
    } catch (error: any) {
      alert('❌ Error: ' + error.message);
    } finally {
      setIsGenerating(false);
    }
  };

  // Poll video status
  const startPollingStatus = (jobId: string) => {
    const pollInterval = setInterval(async () => {
      try {
        const response = await fetch(`http://localhost:3000/api/videos/status/${jobId}`);
        const data = await response.json();

        if (response.ok) {
          const status = data.data;
          setVideos(videos =>
            videos.map(v =>
              v.jobId === jobId
                ? {
                    ...v,
                    status: status.status,
                    progress: status.progress,
                    videoPath: status.videoPath,
                    error: status.error,
                    platforms: status.platforms,
                  }
                : v
            )
          );

          if (status.status === 'completed' || status.status === 'failed') {
            clearInterval(pollInterval);
          }
        }
      } catch (error) {
        console.error('Polling error:', error);
        clearInterval(pollInterval);
      }
    }, 2000); // Poll every 2 seconds
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      {/* Header */}
      <div className="max-w-7xl mx-auto mb-8">
        <div className="flex items-center justify-between">
          <div>
            <button
              onClick={onBack}
              className="mb-4 text-slate-400 hover:text-white transition-colors"
            >
              ← Back
            </button>
            <h1 className="text-4xl font-bold text-white mb-2">AI Video Generator</h1>
            <p className="text-slate-400">Create videos with VideoExpress.ai</p>
          </div>
        </div>

        {/* View Tabs */}
        <div className="flex gap-2 mt-6">
          <button
            onClick={() => setView('generator')}
            className={`px-4 py-2 rounded-lg font-medium transition-all ${
              view === 'generator'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
            }`}
          >
            <Play className="inline mr-2 w-4 h-4" />
            Single Video
          </button>
          <button
            onClick={() => setView('batch')}
            className={`px-4 py-2 rounded-lg font-medium transition-all ${
              view === 'batch'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
            }`}
          >
            <Plus className="inline mr-2 w-4 h-4" />
            Batch ({prompts.length})
          </button>
          <button
            onClick={() => setView('videos')}
            className={`px-4 py-2 rounded-lg font-medium transition-all ${
              view === 'videos'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
            }`}
          >
            <Download className="inline mr-2 w-4 h-4" />
            Videos ({videos.length})
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto">
        {/* SINGLE VIDEO VIEW */}
        {view === 'generator' && (
          <div className="space-y-6">
            <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
              <h2 className="text-xl font-bold text-white mb-4">Generate Single Video</h2>

              {/* Prompt Input */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-slate-300 mb-3">
                  Video Prompt
                </label>
                <textarea
                  value={currentPrompt}
                  onChange={(e) => setCurrentPrompt(e.target.value)}
                  placeholder="Describe the video you want to create... (e.g., 'Create an educational video about renewable energy with vibrant visuals')"
                  className="w-full h-24 bg-slate-700 border border-slate-600 rounded-lg px-4 py-3 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>

              {/* Category */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-slate-300 mb-3">
                  Category
                </label>
                <select
                  value={currentCategory}
                  onChange={(e) => setCurrentCategory(e.target.value)}
                  className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-2 text-white focus:border-blue-500 focus:outline-none"
                >
                  {categories.map(cat => (
                    <option key={cat} value={cat}>{cat.charAt(0).toUpperCase() + cat.slice(1)}</option>
                  ))}
                </select>
              </div>

              {/* Aspect Ratio Selection */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-slate-300 mb-3">
                  Output Format
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {aspectRatios.map(ratio => (
                    <button
                      key={ratio.value}
                      onClick={() => setCurrentAspectRatio(ratio.value)}
                      className={`p-4 rounded-lg border-2 transition-all ${
                        currentAspectRatio === ratio.value
                          ? 'border-blue-500 bg-blue-500/20'
                          : 'border-slate-600 bg-slate-700 hover:border-slate-500'
                      }`}
                    >
                      <div className="text-2xl mb-2">{ratio.icon}</div>
                      <div className="text-sm font-medium text-white">{ratio.label}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Platforms for Upload */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-slate-300 mb-3">
                  Auto-Upload To (Optional)
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {platforms.map(platform => (
                    <button
                      key={platform.id}
                      onClick={() =>
                        setSelectedPlatforms(
                          selectedPlatforms.includes(platform.id)
                            ? selectedPlatforms.filter(p => p !== platform.id)
                            : [...selectedPlatforms, platform.id]
                        )
                      }
                      className={`p-3 rounded-lg border-2 transition-all ${
                        selectedPlatforms.includes(platform.id)
                          ? `${platform.color} text-white border-white`
                          : 'border-slate-600 bg-slate-700 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      <Upload className="w-4 h-4 inline mr-2" />
                      {platform.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Generate Button */}
              <button
                onClick={generateSingleVideo}
                disabled={isGenerating || !currentPrompt.trim()}
                className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 disabled:from-slate-600 disabled:to-slate-700 text-white font-bold py-3 rounded-lg transition-all flex items-center justify-center gap-2"
              >
                {isGenerating ? (
                  <>
                    <Loader className="w-5 h-5 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Play className="w-5 h-5" />
                    Generate Video
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* BATCH VIEW */}
        {view === 'batch' && (
          <div className="space-y-6">
            <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
              <h2 className="text-xl font-bold text-white mb-4">Batch Video Generation</h2>
              <p className="text-slate-400 mb-6">Add multiple prompts to generate multiple videos at once</p>

              {/* Prompt Input */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-slate-300 mb-3">
                  Video Prompt
                </label>
                <textarea
                  value={currentPrompt}
                  onChange={(e) => setCurrentPrompt(e.target.value)}
                  placeholder="Enter a prompt for the next video..."
                  className="w-full h-20 bg-slate-700 border border-slate-600 rounded-lg px-4 py-3 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4 mb-4">
                {/* Category */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Category
                  </label>
                  <select
                    value={currentCategory}
                    onChange={(e) => setCurrentCategory(e.target.value)}
                    className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-2 text-white focus:border-blue-500 focus:outline-none"
                  >
                    {categories.map(cat => (
                      <option key={cat} value={cat}>{cat.charAt(0).toUpperCase() + cat.slice(1)}</option>
                    ))}
                  </select>
                </div>

                {/* Aspect Ratio */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Format
                  </label>
                  <select
                    value={currentAspectRatio}
                    onChange={(e) => setCurrentAspectRatio(e.target.value as '16:9' | '9:16' | '1:1')}
                    className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-2 text-white focus:border-blue-500 focus:outline-none"
                  >
                    {aspectRatios.map(ratio => (
                      <option key={ratio.value} value={ratio.value}>{ratio.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Add Button */}
              <button
                onClick={addPrompt}
                disabled={!currentPrompt.trim()}
                className="w-full bg-slate-700 hover:bg-slate-600 disabled:opacity-50 text-white font-bold py-2 rounded-lg transition-all flex items-center justify-center gap-2 mb-6"
              >
                <Plus className="w-4 h-4" />
                Add to Batch
              </button>

              {/* Prompts List */}
              {prompts.length > 0 && (
                <div className="space-y-3 mb-6">
                  {prompts.map((prompt) => (
                    <div
                      key={prompt.id}
                      className="bg-slate-700 rounded-lg p-4 flex items-start justify-between"
                    >
                      <div className="flex-1">
                        <p className="text-white text-sm font-medium mb-1">{prompt.prompt}</p>
                        <div className="flex gap-2 text-xs text-slate-400">
                          <span>{prompt.category}</span>
                          <span>•</span>
                          <span>{prompt.aspectRatio}</span>
                        </div>
                      </div>
                      <button
                        onClick={() => removePrompt(prompt.id)}
                        className="ml-4 text-red-400 hover:text-red-300"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Platforms for Upload */}
              {prompts.length > 0 && (
                <div className="mb-6">
                  <label className="block text-sm font-medium text-slate-300 mb-3">
                    Auto-Upload All Videos To (Optional)
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    {platforms.map(platform => (
                      <button
                        key={platform.id}
                        onClick={() =>
                          setSelectedPlatforms(
                            selectedPlatforms.includes(platform.id)
                              ? selectedPlatforms.filter(p => p !== platform.id)
                              : [...selectedPlatforms, platform.id]
                          )
                        }
                        className={`p-3 rounded-lg border-2 transition-all ${
                          selectedPlatforms.includes(platform.id)
                            ? `${platform.color} text-white border-white`
                            : 'border-slate-600 bg-slate-700 text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        <Share2 className="w-4 h-4 inline mr-2" />
                        {platform.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Generate Batch Button */}
              {prompts.length > 0 && (
                <button
                  onClick={generateBatch}
                  disabled={isGenerating}
                  className="w-full bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 disabled:from-slate-600 disabled:to-slate-700 text-white font-bold py-3 rounded-lg transition-all flex items-center justify-center gap-2"
                >
                  {isGenerating ? (
                    <>
                      <Loader className="w-5 h-5 animate-spin" />
                      Generating {prompts.length} videos...
                    </>
                  ) : (
                    <>
                      <Play className="w-5 h-5" />
                      Generate {prompts.length} Videos
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        )}

        {/* VIDEOS VIEW */}
        {view === 'videos' && (
          <div className="space-y-4">
            {videos.length === 0 ? (
              <div className="bg-slate-800 rounded-xl p-8 border border-slate-700 text-center">
                <p className="text-slate-400">No videos generated yet. Start by creating a video above.</p>
              </div>
            ) : (
              videos.map(video => (
                <div
                  key={video.id}
                  className="bg-slate-800 rounded-xl p-6 border border-slate-700"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <p className="text-white font-medium mb-2">{video.prompt}</p>
                      <div className="flex gap-3 text-sm text-slate-400">
                        <span>{video.aspectRatio}</span>
                        <span>•</span>
                        <span>Job: {video.jobId}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="inline-block px-3 py-1 rounded-full text-xs font-medium mb-2"
                        style={{
                          backgroundColor: 
                            video.status === 'completed' ? '#10b981' :
                            video.status === 'failed' ? '#ef4444' :
                            '#3b82f6',
                          color: 'white'
                        }}
                      >
                        {video.status.toUpperCase()}
                      </div>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="mb-4">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-xs text-slate-400">Progress</span>
                      <span className="text-xs text-slate-400">{video.progress}%</span>
                    </div>
                    <div className="w-full bg-slate-700 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-blue-500 to-blue-600 h-full transition-all"
                        style={{ width: `${video.progress}%` }}
                      />
                    </div>
                  </div>

                  {/* Upload Status */}
                  {video.platforms && (
                    <div className="mb-4">
                      <p className="text-sm font-medium text-slate-300 mb-2">Upload Status:</p>
                      <div className="grid grid-cols-3 gap-2">
                        {Object.entries(video.platforms).map(([platform, status]) => (
                          <div key={platform} className="text-xs">
                            <span className="text-slate-400 capitalize">{platform}:</span>
                            <span
                              className={`ml-1 ${
                                status.status === 'uploaded'
                                  ? 'text-green-400'
                                  : status.status === 'failed'
                                  ? 'text-red-400'
                                  : 'text-yellow-400'
                              }`}
                            >
                              {status.status.toUpperCase()}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Error Message */}
                  {video.error && (
                    <div className="mb-4 p-3 bg-red-500/20 border border-red-500/50 rounded-lg text-sm text-red-300">
                      {video.error}
                    </div>
                  )}

                  {/* Download Link */}
                  {video.videoPath && (
                    <a
                      href={`http://localhost:3000/${video.videoPath}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-all"
                    >
                      <Download className="w-4 h-4" />
                      Download Video
                    </a>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
