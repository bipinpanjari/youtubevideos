import { useState, useEffect } from 'react';
import { Play, Zap, Settings, AlertCircle, CheckCircle, Clock, Upload } from 'lucide-react';

interface WorkflowConfig {
  prompt: string;
  title: string;
  description: string;
  tags: string[];
  category: string;
  aspectRatios: Array<'16:9' | '9:16' | '1:1'>;
  addCaptions: boolean;
  addWatermark: boolean;
  watermarkPath?: string;
  uploadPlatforms: string[];
  autoPost: boolean;
  scheduleTime?: string;
}

interface WorkflowStatus {
  workflowId: string;
  status: 'pending' | 'generating' | 'downloading' | 'processing' | 'uploading' | 'completed' | 'failed';
  progress: number;
  currentStep: string;
  title: string;
  uploadResults?: Record<string, { status: string; url?: string; error?: string }>;
  error?: string;
}

export default function AutomationWorkflow({ onBack }: { onBack: () => void }) {
  const [config, setConfig] = useState<WorkflowConfig>({
    prompt: '',
    title: '',
    description: '',
    tags: [],
    category: 'educational',
    aspectRatios: ['16:9', '9:16'],
    addCaptions: true,
    addWatermark: false,
    uploadPlatforms: ['youtube'],
    autoPost: true
  });

  const [workflows, setWorkflows] = useState<WorkflowStatus[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [currentTag, setCurrentTag] = useState('');

  const categories = ['educational', 'marketing', 'entertainment', 'tutorial', 'news', 'motivational'];
  const platforms = [
    { id: 'youtube', label: 'YouTube', color: 'bg-red-500' },
    { id: 'tiktok', label: 'TikTok', color: 'bg-black' },
    { id: 'instagram', label: 'Instagram', color: 'bg-pink-500' }
  ];

  const aspectRatioOptions = [
    { value: '16:9', label: 'YouTube (16:9)' },
    { value: '9:16', label: 'TikTok (9:16)' },
    { value: '1:1', label: 'Instagram (1:1)' }
  ];

  // Poll workflow status
  useEffect(() => {
    if (workflows.length === 0) return;

    const pollInterval = setInterval(async () => {
      const updatedWorkflows = await Promise.all(
        workflows.map(async (wf) => {
          if (wf.status === 'completed' || wf.status === 'failed') {
            return wf;
          }

          try {
            const response = await fetch(`http://localhost:3000/api/automation/workflow/${wf.workflowId}`);
            const data = await response.json();
            return data.data;
          } catch (error) {
            return wf;
          }
        })
      );

      setWorkflows(updatedWorkflows);
    }, 2000);

    return () => clearInterval(pollInterval);
  }, [workflows]);

  const handleAddTag = () => {
    if (currentTag.trim() && !config.tags.includes(currentTag)) {
      setConfig({
        ...config,
        tags: [...config.tags, currentTag]
      });
      setCurrentTag('');
    }
  };

  const handleRemoveTag = (tag: string) => {
    setConfig({
      ...config,
      tags: config.tags.filter(t => t !== tag)
    });
  };

  const toggleAspectRatio = (ratio: '16:9' | '9:16' | '1:1') => {
    setConfig({
      ...config,
      aspectRatios: config.aspectRatios.includes(ratio)
        ? config.aspectRatios.filter(r => r !== ratio)
        : [...config.aspectRatios, ratio]
    });
  };

  const togglePlatform = (platformId: string) => {
    setConfig({
      ...config,
      uploadPlatforms: config.uploadPlatforms.includes(platformId)
        ? config.uploadPlatforms.filter(p => p !== platformId)
        : [...config.uploadPlatforms, platformId]
    });
  };

  const startWorkflow = async () => {
    if (!config.prompt.trim() || !config.title.trim()) {
      alert('Please fill in prompt and title');
      return;
    }

    setIsRunning(true);

    try {
      const response = await fetch('http://localhost:3000/api/automation/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config)
      });

      const data = await response.json();

      if (response.ok) {
        setWorkflows([...workflows, {
          workflowId: data.data.workflowId,
          status: data.data.status,
          progress: data.data.progress,
          currentStep: 'Starting generation...',
          title: config.title,
        }]);

        setConfig({
          prompt: '',
          title: '',
          description: '',
          tags: [],
          category: 'educational',
          aspectRatios: ['16:9', '9:16'],
          addCaptions: true,
          addWatermark: false,
          uploadPlatforms: ['youtube'],
          autoPost: true
        });

        alert('✅ Automation workflow started!');
      } else {
        alert('❌ Error: ' + data.message);
      }
    } catch (error: any) {
      alert('❌ Error: ' + error.message);
    } finally {
      setIsRunning(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'text-green-400';
      case 'failed': return 'text-red-400';
      case 'uploading': return 'text-purple-400';
      case 'processing': return 'text-blue-400';
      case 'generating': return 'text-yellow-400';
      default: return 'text-slate-400';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle className="w-5 h-5" />;
      case 'failed': return <AlertCircle className="w-5 h-5" />;
      default: return <Clock className="w-5 h-5" />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <button onClick={onBack} className="mb-4 text-slate-400 hover:text-white">
            ← Back
          </button>
          <h1 className="text-4xl font-bold text-white mb-2">🚀 Full Automation Pipeline</h1>
          <p className="text-slate-400">Generate → Download → Edit → Upload to YouTube, TikTok, Instagram</p>
        </div>

        <div className="grid grid-cols-3 gap-6 mb-8">
          {/* Input Section */}
          <div className="col-span-2 space-y-6">
            {/* Prompt */}
            <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
              <label className="block text-sm font-medium text-slate-300 mb-3">
                🎬 Video Concept
              </label>
              <textarea
                value={config.prompt}
                onChange={(e) => setConfig({ ...config, prompt: e.target.value })}
                placeholder="Describe the video you want to create..."
                className="w-full h-24 bg-slate-700 border border-slate-600 rounded-lg px-4 py-3 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
              />
            </div>

            {/* Title and Description */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
                <label className="block text-sm font-medium text-slate-300 mb-3">
                  📝 Title
                </label>
                <input
                  type="text"
                  value={config.title}
                  onChange={(e) => setConfig({ ...config, title: e.target.value })}
                  placeholder="Video title"
                  className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-2 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
                <label className="block text-sm font-medium text-slate-300 mb-3">
                  🏷️ Category
                </label>
                <select
                  value={config.category}
                  onChange={(e) => setConfig({ ...config, category: e.target.value })}
                  className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-2 text-white focus:border-blue-500 focus:outline-none"
                >
                  {categories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Description */}
            <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
              <label className="block text-sm font-medium text-slate-300 mb-3">
                📄 Description (Optional)
              </label>
              <textarea
                value={config.description}
                onChange={(e) => setConfig({ ...config, description: e.target.value })}
                placeholder="Video description for YouTube, etc."
                className="w-full h-16 bg-slate-700 border border-slate-600 rounded-lg px-4 py-3 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
              />
            </div>

            {/* Tags */}
            <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
              <label className="block text-sm font-medium text-slate-300 mb-3">
                🏷️ Tags (for SEO)
              </label>
              <div className="flex gap-2 mb-3">
                <input
                  type="text"
                  value={currentTag}
                  onChange={(e) => setCurrentTag(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleAddTag()}
                  placeholder="Add tag and press Enter"
                  className="flex-1 bg-slate-700 border border-slate-600 rounded-lg px-4 py-2 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
                <button
                  onClick={handleAddTag}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium"
                >
                  Add
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {config.tags.map(tag => (
                  <div
                    key={tag}
                    className="bg-blue-500/20 border border-blue-500 rounded-full px-3 py-1 text-sm text-blue-300 flex items-center gap-2"
                  >
                    {tag}
                    <button
                      onClick={() => handleRemoveTag(tag)}
                      className="hover:text-red-300"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Advanced Settings Toggle */}
            <button
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="w-full flex items-center justify-between px-6 py-4 bg-slate-800 rounded-xl border border-slate-700 hover:border-slate-600 text-white transition-all"
            >
              <span className="flex items-center gap-2">
                <Settings className="w-5 h-5" />
                Advanced Settings
              </span>
              <span className={`transform transition-transform ${showAdvanced ? 'rotate-180' : ''}`}>
                ▼
              </span>
            </button>

            {/* Advanced Settings */}
            {showAdvanced && (
              <div className="space-y-4 bg-slate-800 rounded-xl p-6 border border-slate-700">
                {/* Captions Toggle */}
                <div className="flex items-center justify-between">
                  <label className="text-slate-300">
                    📝 Auto-Generate Captions
                  </label>
                  <button
                    onClick={() => setConfig({ ...config, addCaptions: !config.addCaptions })}
                    className={`px-4 py-2 rounded-lg font-medium ${
                      config.addCaptions
                        ? 'bg-green-600 text-white'
                        : 'bg-slate-700 text-slate-400'
                    }`}
                  >
                    {config.addCaptions ? 'Enabled' : 'Disabled'}
                  </button>
                </div>

                {/* Watermark Toggle */}
                <div className="flex items-center justify-between">
                  <label className="text-slate-300">
                    🏷️ Add Watermark/Logo
                  </label>
                  <button
                    onClick={() => setConfig({ ...config, addWatermark: !config.addWatermark })}
                    className={`px-4 py-2 rounded-lg font-medium ${
                      config.addWatermark
                        ? 'bg-green-600 text-white'
                        : 'bg-slate-700 text-slate-400'
                    }`}
                  >
                    {config.addWatermark ? 'Enabled' : 'Disabled'}
                  </button>
                </div>

                {/* Auto-Post Toggle */}
                <div className="flex items-center justify-between">
                  <label className="text-slate-300">
                    ⚡ Auto-Post to Platforms
                  </label>
                  <button
                    onClick={() => setConfig({ ...config, autoPost: !config.autoPost })}
                    className={`px-4 py-2 rounded-lg font-medium ${
                      config.autoPost
                        ? 'bg-green-600 text-white'
                        : 'bg-slate-700 text-slate-400'
                    }`}
                  >
                    {config.autoPost ? 'Enabled' : 'Disabled'}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Settings Sidebar */}
          <div className="space-y-6">
            {/* Output Formats */}
            <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
              <h3 className="text-lg font-bold text-white mb-4">📐 Output Formats</h3>
              <div className="space-y-2">
                {aspectRatioOptions.map(option => (
                  <button
                    key={option.value}
                    onClick={() => toggleAspectRatio(option.value as any)}
                    className={`w-full text-left px-4 py-2 rounded-lg transition-all ${
                      config.aspectRatios.includes(option.value as any)
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                    }`}
                  >
                    {option.value === '16:9' && '📺'} 
                    {option.value === '9:16' && '📱'} 
                    {option.value === '1:1' && '📷'} 
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Upload Platforms */}
            <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
              <h3 className="text-lg font-bold text-white mb-4">🚀 Upload To</h3>
              <div className="space-y-2">
                {platforms.map(platform => (
                  <button
                    key={platform.id}
                    onClick={() => togglePlatform(platform.id)}
                    className={`w-full text-left px-4 py-3 rounded-lg transition-all flex items-center gap-2 ${
                      config.uploadPlatforms.includes(platform.id)
                        ? `${platform.color} text-white font-medium`
                        : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                    }`}
                  >
                    <Upload className="w-4 h-4" />
                    {platform.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Start Button */}
            <button
              onClick={startWorkflow}
              disabled={isRunning || !config.prompt.trim() || !config.title.trim()}
              className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 disabled:from-slate-600 disabled:to-slate-700 text-white font-bold py-4 rounded-xl transition-all flex items-center justify-center gap-2 text-lg"
            >
              {isRunning ? (
                <>
                  <span className="animate-spin">⚙️</span>
                  Starting...
                </>
              ) : (
                <>
                  <Zap className="w-6 h-6" />
                  Start Full Automation
                </>
              )}
            </button>

            {/* Info Box */}
            <div className="bg-blue-500/10 border border-blue-500/50 rounded-xl p-4 text-sm text-blue-300">
              <p className="font-medium mb-2">✨ What happens:</p>
              <ul className="space-y-1 text-xs">
                <li>✓ VideoExpress generates video</li>
                <li>✓ Auto-downloads to your PC</li>
                <li>✓ Adds captions & effects</li>
                <li>✓ Optimizes for each platform</li>
                <li>✓ Auto-uploads to YouTube, TikTok, Instagram</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Active Workflows */}
        {workflows.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-white">📊 Workflows in Progress</h2>

            {workflows.map(workflow => (
              <div key={workflow.workflowId} className="bg-slate-800 rounded-xl p-6 border border-slate-700">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-bold text-white">{workflow.title}</h3>
                    <p className="text-sm text-slate-400">ID: {workflow.workflowId}</p>
                  </div>
                  <div className={`flex items-center gap-2 font-medium ${getStatusColor(workflow.status)}`}>
                    {getStatusIcon(workflow.status)}
                    {workflow.status.toUpperCase()}
                  </div>
                </div>

                <p className="text-slate-300 text-sm mb-4">{workflow.currentStep}</p>

                {/* Progress Bar */}
                <div className="mb-4">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs text-slate-400">Progress</span>
                    <span className="text-xs font-medium text-white">{workflow.progress}%</span>
                  </div>
                  <div className="w-full bg-slate-700 rounded-full h-3 overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-blue-500 to-purple-600 h-full transition-all"
                      style={{ width: `${workflow.progress}%` }}
                    />
                  </div>
                </div>

                {/* Upload Results */}
                {workflow.uploadResults && (
                  <div className="grid grid-cols-3 gap-3">
                    {Object.entries(workflow.uploadResults).map(([platform, result]) => (
                      <div
                        key={platform}
                        className={`p-3 rounded-lg text-sm ${
                          result.status === 'success'
                            ? 'bg-green-500/20 border border-green-500/50 text-green-300'
                            : 'bg-red-500/20 border border-red-500/50 text-red-300'
                        }`}
                      >
                        <div className="font-medium capitalize">{platform}</div>
                        <div className="text-xs">
                          {result.status === 'success' ? '✓ Uploaded' : '✗ Failed'}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Error Display */}
                {workflow.error && (
                  <div className="mt-4 p-4 bg-red-500/20 border border-red-500/50 rounded-lg text-red-300 text-sm">
                    ❌ {workflow.error}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
