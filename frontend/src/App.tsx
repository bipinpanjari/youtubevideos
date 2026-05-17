import { useState } from 'react';
import Layout from './components/Layout/Layout';
import ThemeToggle from './components/ThemeToggle';
import CategorySelector from './components/ScriptEditor/CategorySelector';
import ScriptGenerator from './components/ScriptEditor/ScriptGenerator';
import TextToVideoGenerator from './components/TextToVideo/TextToVideoGenerator';
import MovieMaker from './components/MovieMaker/MovieMaker';
import AvatarCreator from './components/Avatar/AvatarCreator';
import HuggingFaceTest from './components/HuggingFaceTest/HuggingFaceTest';
import VideoExpressSettings from './components/Settings/VideoExpressSettings';
import SocialMediaSettings from './components/Settings/SocialMediaSettings';
import VideoScheduler from './components/VideoScheduler/VideoScheduler';
import ContentConverter from './components/ContentConverter/ContentConverter';
import VideoGenerator from './components/VideoGenerator/VideoGenerator';
import AutomationWorkflow from './components/AutomationWorkflow/AutomationWorkflow';
import { VideoCategory } from '../../shared/types';

// Backend API for video explainer (unified API)
const EXPLAINER_API = 'http://localhost:3000/api/explainer';

type AppMode = 'home' | 'script-to-video' | 'text-to-video' | 'movie-maker' | 'avatar' | 'test-hugging-face' | 'content-converter' | 'social-media' | 'scheduler' | 'video-generator' | 'automation';

function App() {
    const [mode, setMode] = useState<AppMode>('home');
    const [selectedCategory, setSelectedCategory] = useState<VideoCategory | null>(null);
    const [initialScript, setInitialScript] = useState<string>('');
    const [showVideoExpressSettings, setShowVideoExpressSettings] = useState(false);

    const handleCategorySelect = (category: VideoCategory) => {
        setSelectedCategory(category);
        setMode('script-to-video');
    };

    const handleBackToHome = () => {
        setMode('home');
        setSelectedCategory(null);
    };

    const handleScriptGenerated = (script: string) => {
        setInitialScript(script);
        setMode('movie-maker');
    };

    const handleLaunchExplainer = async () => {
        try {
            // First, try to launch the explainer
            const launchResponse = await fetch(`${EXPLAINER_API}/launch`, {
                method: 'POST'
            });
            
            if (!launchResponse.ok) {
                alert('❌ Failed to launch Video Explainer. Please ensure Python and Streamlit are installed.');
                return;
            }

            // Wait for explainer to start
            const launchData = await launchResponse.json();
            console.log('✅ Video Explainer launch response:', launchData);

            // Wait longer if it's freshly launching
            const waitTime = launchData.message?.includes('already running') ? 1000 : 3000;
            
            setTimeout(async () => {
                // Check if it's actually healthy before opening
                try {
                    const healthResponse = await fetch(`${EXPLAINER_API}/health`);
                    if (healthResponse.ok) {
                        // Open the Streamlit app directly on port 8501
                        window.open('http://localhost:8501', 'video-explainer', 'width=1400,height=900');
                    } else {
                        alert('⏳ Video Explainer is still loading. Please try again in a moment.');
                    }
                } catch (error) {
                    alert('⏳ Video Explainer is still loading. Please try again in a moment.');
                }
            }, waitTime);

        } catch (error) {
            console.error('Error launching explainer:', error);
            alert('❌ Error launching Video Explainer. Check console for details.');
        }
    };

    return (
        <div className="h-screen w-screen overflow-hidden bg-background">
            {mode === 'home' ? (
                <div className="flex flex-col h-full">
                    <header className="border-b border-border bg-card px-6 py-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-blue-600 bg-clip-text text-transparent">
                                    AI Video Maker
                                </h1>
                                <p className="text-sm text-muted-foreground mt-1">
                                    Create professional videos with AI-powered automation
                                </p>
                            </div>
                            <div className="flex items-center gap-3">
                                <ThemeToggle />
                                <button 
                                    onClick={() => setMode('scheduler')}
                                    className="btn-outline text-xs px-3 py-2"
                                    title="Schedule videos to auto-post"
                                >
                                    📅 Scheduler
                                </button>
                                <button 
                                    onClick={() => setMode('social-media')}
                                    className="btn-outline text-xs px-3 py-2"
                                    title="Connect social media accounts"
                                >
                                    🔗 Social Media
                                </button>
                                <button 
                                    onClick={handleLaunchExplainer}
                                    className="btn-outline text-xs px-3 py-2"
                                    title="Launch Video Explainer & Auto-Editor through unified API"
                                >
                                    🎬 Video Explainer
                                </button>
                                <button 
                                    onClick={() => setShowVideoExpressSettings(true)}
                                    className="btn-outline text-xs px-3 py-2"
                                    title="Connect VideoExpress.ai"
                                >
                                    🎬 VideoExpress
                                </button>
                                <button 
                                    onClick={() => setMode('content-converter')}
                                    className="btn-outline text-xs px-3 py-2"
                                    title="Extract content, generate study guides"
                                >
                                    📚 Content Converter
                                </button>
                                <button 
                                    onClick={() => setMode('test-hugging-face')}
                                    className="btn-outline text-xs px-3 py-2"
                                    title="Test Hugging Face integration"
                                >
                                    🧪 Test HF
                                </button>
                                <button className="btn-outline">
                                    Open Project
                                </button>
                            </div>
                        </div>
                    </header>

                    <main className="flex-1 overflow-auto custom-scrollbar p-8">
                        <div className="max-w-7xl mx-auto">
                            {/* Mode Selection */}
                            <div className="mb-8">
                                <h2 className="text-2xl font-semibold mb-4">Choose Creation Mode</h2>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                                    {/* Script-to-Video Mode */}
                                    <button
                                        onClick={() => document.getElementById('category-selector')?.scrollIntoView({ behavior: 'smooth' })}
                                        className="card p-6 text-left hover:shadow-lg hover:border-primary/50 transition-all group"
                                    >
                                        <div className="text-4xl mb-3 group-hover:scale-110 transition-transform">📝</div>
                                        <h3 className="text-xl font-semibold mb-2">Script-to-Video</h3>
                                        <p className="text-muted-foreground mb-4 text-sm">
                                            Generate AI script, then match with stock footage from Pexels, Pixabay, and Unsplash
                                        </p>
                                        <div className="flex items-center gap-2 text-sm flex-wrap">
                                            <span className="bg-green-500/20 text-green-600 px-2 py-1 rounded text-xs">Stock Footage</span>
                                            <span className="bg-blue-500/20 text-blue-600 px-2 py-1 rounded text-xs">Fast</span>
                                        </div>
                                    </button>

                                    {/* Text-to-Video Mode */}
                                    <button
                                        onClick={() => setMode('text-to-video')}
                                        className="card p-6 text-left hover:shadow-lg hover:border-primary/50 transition-all group relative"
                                    >
                                        <div className="absolute top-4 right-4 bg-gradient-to-r from-purple-500 to-pink-500 text-white text-xs px-2 py-1 rounded font-semibold">
                                            ADVANCED
                                        </div>
                                        <div className="text-4xl mb-3 group-hover:scale-110 transition-transform">🎬</div>
                                        <h3 className="text-xl font-semibold mb-2">Text-to-Video</h3>
                                        <p className="text-muted-foreground mb-4 text-sm">
                                            AI generates custom videos with character consistency, theme detection, and intelligent scene creation
                                        </p>
                                        <div className="flex items-center gap-2 text-sm flex-wrap">
                                            <span className="bg-purple-500/20 text-purple-600 px-2 py-1 rounded text-xs">AI Generated</span>
                                            <span className="bg-orange-500/20 text-orange-600 px-2 py-1 rounded text-xs">Character Consistency</span>
                                        </div>
                                    </button>

                                    {/* Movie Maker Mode */}
                                    <button
                                        onClick={() => setMode('movie-maker')}
                                        className="card p-6 text-left hover:shadow-lg hover:border-primary/50 transition-all group relative"
                                    >
                                        <div className="absolute top-4 right-4 bg-gradient-to-r from-red-500 to-orange-500 text-white text-xs px-2 py-1 rounded font-semibold">
                                            PRO
                                        </div>
                                        <div className="text-4xl mb-3 group-hover:scale-110 transition-transform">🎥</div>
                                        <h3 className="text-xl font-semibold mb-2">AI Movie Maker</h3>
                                        <p className="text-muted-foreground mb-4 text-sm">
                                            Create full movies with multiple characters, dialogues, and synchronized character voices
                                        </p>
                                        <div className="flex items-center gap-2 text-sm flex-wrap">
                                            <span className="bg-red-500/20 text-red-600 px-2 py-1 rounded text-xs">Multi-Character</span>
                                            <span className="bg-yellow-500/20 text-yellow-600 px-2 py-1 rounded text-xs">Voice Synthesis</span>
                                        </div>
                                    </button>

                                    {/* AI Avatar Studio Mode */}
                                    <button
                                        onClick={() => setMode('avatar')}
                                        className="card p-6 text-left hover:shadow-lg hover:border-primary/50 transition-all group relative"
                                    >
                                        <div className="absolute top-4 right-4 bg-gradient-to-r from-blue-500 to-cyan-500 text-white text-xs px-2 py-1 rounded font-semibold">
                                            NEW
                                        </div>
                                        <div className="text-4xl mb-3 group-hover:scale-110 transition-transform">🤖</div>
                                        <h3 className="text-xl font-semibold mb-2">AI Avatar Studio</h3>
                                        <p className="text-muted-foreground mb-4 text-sm">
                                            Lifelike talking avatars directly from text scripts
                                        </p>
                                        <div className="flex items-center gap-2 text-sm flex-wrap">
                                            <span className="bg-blue-500/20 text-blue-600 px-2 py-1 rounded text-xs">HeyGen / D-ID</span>
                                            <span className="bg-cyan-500/20 text-cyan-600 px-2 py-1 rounded text-xs">Talking Heads</span>
                                        </div>
                                    </button>

                                    {/* VideoExpress Generator Mode */}
                                    <button
                                        onClick={() => setMode('video-generator')}
                                        className="card p-6 text-left hover:shadow-lg hover:border-primary/50 transition-all group relative"
                                    >
                                        <div className="absolute top-4 right-4 bg-gradient-to-r from-green-500 to-emerald-500 text-white text-xs px-2 py-1 rounded font-semibold">
                                            FAST
                                        </div>
                                        <div className="text-4xl mb-3 group-hover:scale-110 transition-transform">⚡</div>
                                        <h3 className="text-xl font-semibold mb-2">VideoExpress Generator</h3>
                                        <p className="text-muted-foreground mb-4 text-sm">
                                            Quick text-to-video generator for long-form & shorts with batch generation and auto-upload to social media
                                        </p>
                                        <div className="flex items-center gap-2 text-sm flex-wrap">
                                            <span className="bg-green-500/20 text-green-600 px-2 py-1 rounded text-xs">Batch</span>
                                            <span className="bg-emerald-500/20 text-emerald-600 px-2 py-1 rounded text-xs">Auto-Upload</span>
                                        </div>
                                    </button>

                                    {/* Full Automation Pipeline */}
                                    <button
                                        onClick={() => setMode('automation')}
                                        className="card p-6 text-left hover:shadow-lg hover:border-primary/50 transition-all group relative"
                                    >
                                        <div className="absolute top-4 right-4 bg-gradient-to-r from-pink-500 to-rose-500 text-white text-xs px-2 py-1 rounded font-semibold">
                                            PRO
                                        </div>
                                        <div className="text-4xl mb-3 group-hover:scale-110 transition-transform">🚀</div>
                                        <h3 className="text-xl font-semibold mb-2">Full Automation</h3>
                                        <p className="text-muted-foreground mb-4 text-sm">
                                            Complete pipeline: Generate → Download → Edit → Auto-Upload. One-click creation to YouTube, TikTok, Instagram
                                        </p>
                                        <div className="flex items-center gap-2 text-sm flex-wrap">
                                            <span className="bg-pink-500/20 text-pink-600 px-2 py-1 rounded text-xs">End-to-End</span>
                                            <span className="bg-rose-500/20 text-rose-600 px-2 py-1 rounded text-xs">Captions+Upload</span>
                                        </div>
                                    </button>
                                </div>
                            </div>

                            {/* Category Selection for Script-to-Video */}
                            <div className="mb-8" id="category-selector">
                                <h2 className="text-2xl font-semibold mb-2">Or Choose a Video Category</h2>
                                <p className="text-muted-foreground mb-4">
                                    Select a category to get started with AI-powered script generation
                                </p>
                            </div>

                            {/* Distribution & Scheduling Tools */}
                            <div className="mt-12 pt-8 border-t border-border">
                                <h2 className="text-2xl font-semibold mb-4">📢 Distribute & Schedule</h2>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {/* Video Scheduler */}
                                    <button
                                        onClick={() => setMode('scheduler')}
                                        className="card p-6 text-left hover:shadow-lg hover:border-primary/50 transition-all group"
                                    >
                                        <div className="text-4xl mb-3 group-hover:scale-110 transition-transform">📅</div>
                                        <h3 className="text-xl font-semibold mb-2">Video Scheduler</h3>
                                        <p className="text-muted-foreground mb-4 text-sm">
                                            Schedule videos to auto-post on YouTube, Instagram, TikTok, Twitter & Facebook at optimal times
                                        </p>
                                        <div className="flex items-center gap-2 text-sm flex-wrap">
                                            <span className="bg-blue-500/20 text-blue-600 px-2 py-1 rounded text-xs">Multi-Platform</span>
                                            <span className="bg-green-500/20 text-green-600 px-2 py-1 rounded text-xs">Auto-Post</span>
                                        </div>
                                    </button>

                                    {/* Social Media Settings */}
                                    <button
                                        onClick={() => setMode('social-media')}
                                        className="card p-6 text-left hover:shadow-lg hover:border-primary/50 transition-all group"
                                    >
                                        <div className="text-4xl mb-3 group-hover:scale-110 transition-transform">🔗</div>
                                        <h3 className="text-xl font-semibold mb-2">Social Media Settings</h3>
                                        <p className="text-muted-foreground mb-4 text-sm">
                                            Connect your social media accounts securely with OAuth and manage all posting from one place
                                        </p>
                                        <div className="flex items-center gap-2 text-sm flex-wrap">
                                            <span className="bg-purple-500/20 text-purple-600 px-2 py-1 rounded text-xs">OAuth</span>
                                            <span className="bg-pink-500/20 text-pink-600 px-2 py-1 rounded text-xs">5 Platforms</span>
                                        </div>
                                    </button>
                                </div>
                            </div>

                            <CategorySelector onSelectCategory={handleCategorySelect} />
                        </div>
                    </main>
                </div>
            ) : mode === 'script-to-video' ? (
                <Layout>
                    <ScriptGenerator
                        category={selectedCategory!}
                        onBack={handleBackToHome}
                        onComplete={handleScriptGenerated}
                    />
                </Layout>
            ) : mode === 'text-to-video' ? (
                <TextToVideoGenerator onBack={handleBackToHome} />
            ) : mode === 'movie-maker' ? (
                <MovieMaker
                    initialScript={initialScript}
                    onBack={handleBackToHome}
                />
            ) : mode === 'content-converter' ? (
                <Layout onBack={handleBackToHome}>
                    <ContentConverter />
                </Layout>
            ) : mode === 'social-media' ? (
                <Layout onBack={handleBackToHome}>
                    <SocialMediaSettings />
                </Layout>
            ) : mode === 'scheduler' ? (
                <Layout onBack={handleBackToHome}>
                    <div className="p-8">
                        <h1 className="text-3xl font-bold mb-6">Video Scheduler</h1>
                        <VideoScheduler 
                            videoPath={initialScript}
                            onSchedule={() => console.log('Video scheduled!')}
                            existingSchedules={[]}
                        />
                    </div>
                </Layout>
            ) : mode === 'video-generator' ? (
                <VideoGenerator onBack={handleBackToHome} />
            ) : mode === 'automation' ? (
                <AutomationWorkflow onBack={handleBackToHome} />
            ) : mode === 'test-hugging-face' ? (
                <Layout onBack={handleBackToHome}>
                    <HuggingFaceTest />
                </Layout>
            ) : (
                <AvatarCreator onBack={handleBackToHome} />
            )}

            {/* VideoExpress Settings Modal */}
            {showVideoExpressSettings && (
                <VideoExpressSettings onClose={() => setShowVideoExpressSettings(false)} />
            )}
        </div>
    );
}

export default App;
