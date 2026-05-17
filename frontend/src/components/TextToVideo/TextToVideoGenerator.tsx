import { useState } from 'react';
import * as textToVideoService from '../../services/textToVideoService';

interface TextToVideoGeneratorProps {
    onBack: () => void;
}

interface SceneWithVideo {
    id: string;
    text: string;
    index: number;
    duration: number;
    videoData?: {
        videoPrompt: string;
        negativePrompt: string;
        metadata: any;
        estimatedDuration: number;
    };
    imageData?: {
        frontView: string;
        sideView: string;
        threeQuarterView: string;
    };
    isGenerating?: boolean;
    error?: string;
}

interface CharacterWithImages {
    name: string;
    role: string;
    physicalDescription?: string;
    referenceImages?: {
        frontView: string;
        sideView: string;
        threeQuarterView: string;
    };
    isGenerating?: boolean;
    error?: string;
}

export default function TextToVideoGenerator({ onBack }: TextToVideoGeneratorProps) {
    const [prompt, setPrompt] = useState('');
    const [category, setCategory] = useState('drama');
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [analysis, setAnalysis] = useState<any>(null);
    const [currentStep, setCurrentStep] = useState<'input' | 'analyzing' | 'results'>('input');
    const [scenes, setScenes] = useState<SceneWithVideo[]>([]);
    const [characters, setCharacters] = useState<CharacterWithImages[]>([]);

    const handleAnalyze = async () => {
        if (!prompt.trim()) return;

        setIsAnalyzing(true);
        setCurrentStep('analyzing');

        try {
            // Step 1: Analyze the script
            const result = await textToVideoService.analyzeScript(prompt, category);

            setAnalysis(result);
            
            // Convert sentences to scenes
            const scenesData: SceneWithVideo[] = result.sentences.map((s: any) => ({
                id: s.id,
                text: s.text,
                index: s.index,
                duration: s.duration,
                isGenerating: false
            }));
            setScenes(scenesData);
            
            // Convert characters
            const charactersData: CharacterWithImages[] = (result.analysis.characters || []).map((c: any) => ({
                name: c.name,
                role: c.role,
                physicalDescription: c.physicalDescription,
                isGenerating: false
            }));
            setCharacters(charactersData);
            
            setCurrentStep('results');
        } catch (error: any) {
            console.error('Analysis failed:', error);
            alert('Failed to analyze script: ' + error.message);
            setCurrentStep('input');
        } finally {
            setIsAnalyzing(false);
        }
    };

    const handleGenerateCharacterReferences = async (characterIndex: number) => {
        const character = characters[characterIndex];
        
        if (!character.physicalDescription) {
            alert('Character description not available');
            return;
        }

        const updatedCharacters = [...characters];
        updatedCharacters[characterIndex].isGenerating = true;
        setCharacters(updatedCharacters);

        try {
            const references = await textToVideoService.generateCharacterReference(
                character.physicalDescription,
                analysis.analysis.theme?.visualStyle || 'cinematic'
            );

            updatedCharacters[characterIndex].referenceImages = references;
            updatedCharacters[characterIndex].isGenerating = false;
            setCharacters(updatedCharacters);
        } catch (error: any) {
            console.error('Character reference generation failed:', error);
            updatedCharacters[characterIndex].error = error.message;
            updatedCharacters[characterIndex].isGenerating = false;
            setCharacters(updatedCharacters);
            alert('Failed to generate character references: ' + error.message);
        }
    };

    const handleGenerateSceneVideo = async (sceneIndex: number) => {
        const scene = scenes[sceneIndex];
        const previousContext = sceneIndex > 0 ? scenes[sceneIndex - 1].text : undefined;

        const updatedScenes = [...scenes];
        updatedScenes[sceneIndex].isGenerating = true;
        setScenes(updatedScenes);

        try {
            const videoData = await textToVideoService.generateVideo(
                scene.text,
                scene.index,
                characters,
                analysis.analysis.theme || { primaryGenre: 'drama', visualStyle: 'cinematic' },
                previousContext
            );

            updatedScenes[sceneIndex].videoData = videoData;
            updatedScenes[sceneIndex].isGenerating = false;
            setScenes(updatedScenes);
        } catch (error: any) {
            console.error('Video generation failed:', error);
            updatedScenes[sceneIndex].error = error.message;
            updatedScenes[sceneIndex].isGenerating = false;
            setScenes(updatedScenes);
            alert('Failed to generate video: ' + error.message);
        }
    };

    const handleGenerateAllVideos = async () => {
        for (let i = 0; i < scenes.length; i++) {
            await handleGenerateSceneVideo(i);
        }
    };

    return (
        <div className="h-full flex flex-col bg-background">
            {/* Header */}
            <div className="border-b border-border bg-card px-6 py-4">
                <div className="flex items-center justify-between">
                    <div>
                        <button onClick={onBack} className="btn-ghost mb-2">
                            ← Back
                        </button>
                        <h2 className="text-2xl font-bold">AI Text-to-Video Generator</h2>
                        <p className="text-sm text-muted-foreground mt-1">
                            Describe your video and let AI create it with character consistency and intelligent scene matching
                        </p>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 overflow-auto custom-scrollbar p-6">
                {currentStep === 'input' && (
                    <div className="max-w-4xl mx-auto space-y-6">
                        <div className="card p-6">
                            <h3 className="text-lg font-semibold mb-4">📝 Describe Your Video</h3>

                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium mb-2">
                                        Video Description / Story
                                    </label>
                                    <textarea
                                        value={prompt}
                                        onChange={(e) => setPrompt(e.target.value)}
                                        placeholder="Example: A brave knight embarks on a quest to save a kingdom from a dragon. He travels through dark forests, crosses treacherous mountains, and finally confronts the beast in an epic battle..."
                                        className="input min-h-[200px] resize-none"
                                        rows={10}
                                    />
                                    <p className="text-xs text-muted-foreground mt-1">
                                        {prompt.length} characters • Be descriptive about characters, settings, and actions
                                    </p>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium mb-2">
                                        Video Category
                                    </label>
                                    <select
                                        value={category}
                                        onChange={(e) => setCategory(e.target.value)}
                                        className="input"
                                    >
                                        <option value="action">Action & Adventure</option>
                                        <option value="drama">Drama</option>
                                        <option value="comedy">Comedy</option>
                                        <option value="horror">Horror</option>
                                        <option value="scifi">Sci-Fi</option>
                                        <option value="fantasy">Fantasy</option>
                                        <option value="romance">Romance</option>
                                        <option value="mystery">Mystery</option>
                                        <option value="documentary">Documentary</option>
                                    </select>
                                </div>

                                <button
                                    onClick={handleAnalyze}
                                    disabled={!prompt.trim() || isAnalyzing}
                                    className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {isAnalyzing ? (
                                        <span className="flex items-center justify-center gap-2">
                                            <span className="spinner" />
                                            Analyzing Script...
                                        </span>
                                    ) : (
                                        '🎬 Analyze & Generate Video Plan'
                                    )}
                                </button>
                            </div>
                        </div>

                        {/* Feature Highlights */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="card p-4">
                                <div className="text-2xl mb-2">👤</div>
                                <h4 className="font-semibold mb-1">Character Consistency</h4>
                                <p className="text-sm text-muted-foreground">
                                    AI maintains the same character appearance throughout your video
                                </p>
                            </div>

                            <div className="card p-4">
                                <div className="text-2xl mb-2">🎨</div>
                                <h4 className="font-semibold mb-1">Smart Theme Detection</h4>
                                <p className="text-sm text-muted-foreground">
                                    Automatically detects visual style, colors, and mood
                                </p>
                            </div>

                            <div className="card p-4">
                                <div className="text-2xl mb-2">🎵</div>
                                <h4 className="font-semibold mb-1">Intelligent Music</h4>
                                <p className="text-sm text-muted-foreground">
                                    Matches background music to each scene's emotion
                                </p>
                            </div>
                        </div>
                    </div>
                )}

                {currentStep === 'analyzing' && (
                    <div className="max-w-2xl mx-auto text-center py-12">
                        <div className="spinner w-16 h-16 mx-auto mb-4" />
                        <h3 className="text-xl font-semibold mb-2">Analyzing Your Script...</h3>
                        <p className="text-muted-foreground mb-6">
                            AI is detecting characters, themes, locations, and emotional arcs
                        </p>

                        <div className="space-y-3 text-left max-w-md mx-auto">
                            <div className="flex items-center gap-3 p-3 bg-muted/30 rounded">
                                <div className="spinner w-4 h-4" />
                                <span className="text-sm">Identifying characters and their traits...</span>
                            </div>
                            <div className="flex items-center gap-3 p-3 bg-muted/30 rounded">
                                <div className="spinner w-4 h-4" />
                                <span className="text-sm">Detecting visual style and theme...</span>
                            </div>
                            <div className="flex items-center gap-3 p-3 bg-muted/30 rounded">
                                <div className="spinner w-4 h-4" />
                                <span className="text-sm">Breaking down into scenes...</span>
                            </div>
                        </div>
                    </div>
                )}

                {currentStep === 'results' && analysis && (
                    <div className="max-w-6xl mx-auto space-y-6">
                        {/* Analysis Summary */}
                        <div className="card p-6">
                            <h3 className="text-xl font-semibold mb-4">📊 Analysis Complete!</h3>

                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                                <div className="bg-muted/30 p-4 rounded">
                                    <div className="text-2xl font-bold text-primary">
                                        {analysis.sentences.length}
                                    </div>
                                    <div className="text-sm text-muted-foreground">Scenes</div>
                                </div>

                                <div className="bg-muted/30 p-4 rounded">
                                    <div className="text-2xl font-bold text-primary">
                                        {analysis.analysis.characters?.length || 0}
                                    </div>
                                    <div className="text-sm text-muted-foreground">Characters</div>
                                </div>

                                <div className="bg-muted/30 p-4 rounded">
                                    <div className="text-2xl font-bold text-primary">
                                        {Math.floor(analysis.totalDuration / 60)}:{Math.floor(analysis.totalDuration % 60).toString().padStart(2, '0')}
                                    </div>
                                    <div className="text-sm text-muted-foreground">Est. Duration</div>
                                </div>

                                <div className="bg-muted/30 p-4 rounded">
                                    <div className="text-2xl font-bold text-primary capitalize">
                                        {analysis.analysis.theme?.visualStyle || 'Cinematic'}
                                    </div>
                                    <div className="text-sm text-muted-foreground">Visual Style</div>
                                </div>
                            </div>

                            <div className="flex gap-3">
                                <button 
                                    onClick={handleGenerateAllVideos}
                                    className="btn-primary flex-1"
                                >
                                    ▶️ Generate Videos for All Scenes
                                </button>
                                <button className="btn-outline">
                                    ✏️ Edit Analysis
                                </button>
                                <button onClick={() => setCurrentStep('input')} className="btn-ghost">
                                    🔄 Start Over
                                </button>
                            </div>
                        </div>

                        {/* Characters */}
                        {characters && characters.length > 0 && (
                            <div className="card p-6">
                                <h3 className="text-lg font-semibold mb-4">👥 Detected Characters</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {characters.map((char, i) => (
                                        <div key={i} className="border border-border rounded-lg p-4">
                                            <div className="flex items-center justify-between mb-2">
                                                <h4 className="font-semibold">{char.name}</h4>
                                                <span className="text-xs bg-primary/20 text-primary px-2 py-1 rounded">
                                                    {char.role}
                                                </span>
                                            </div>
                                            <p className="text-sm text-muted-foreground mb-3">
                                                {char.physicalDescription || 'Generating description...'}
                                            </p>
                                            
                                            {char.referenceImages ? (
                                                <div className="space-y-2">
                                                    <p className="text-xs font-semibold text-green-600">✓ Reference Images Generated</p>
                                                    <div className="grid grid-cols-3 gap-2">
                                                        <img src={char.referenceImages.frontView} alt="Front" className="w-full h-20 object-cover rounded" />
                                                        <img src={char.referenceImages.sideView} alt="Side" className="w-full h-20 object-cover rounded" />
                                                        <img src={char.referenceImages.threeQuarterView} alt="3/4" className="w-full h-20 object-cover rounded" />
                                                    </div>
                                                </div>
                                            ) : (
                                                <button 
                                                    onClick={() => handleGenerateCharacterReferences(i)}
                                                    disabled={char.isGenerating}
                                                    className="text-xs text-primary hover:underline disabled:opacity-50"
                                                >
                                                    {char.isGenerating ? '⏳ Generating...' : 'Generate Reference Images →'}
                                                </button>
                                            )}
                                            
                                            {char.error && (
                                                <p className="text-xs text-red-500 mt-2">{char.error}</p>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Scenes */}
                        <div className="card p-6">
                            <h3 className="text-lg font-semibold mb-4">🎬 Scene Breakdown</h3>
                            <div className="space-y-3">
                                {scenes.map((scene, i) => (
                                    <div key={scene.id} className="border border-border rounded-lg p-4 hover:border-primary/50 transition-colors">
                                        <div className="flex items-start gap-4">
                                            <div className="flex-shrink-0 w-12 h-12 bg-primary/10 rounded flex items-center justify-center font-bold text-primary">
                                                #{i + 1}
                                            </div>
                                            <div className="flex-1">
                                                <p className="text-sm mb-2">{scene.text}</p>
                                                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                                                    <span>⏱️ {scene.duration.toFixed(1)}s</span>
                                                    <span>🎨 {analysis.analysis.theme?.visualStyle || 'Cinematic'}</span>
                                                </div>
                                                
                                                {scene.videoData && (
                                                    <div className="mt-3 p-3 bg-green-50 dark:bg-green-950 rounded border border-green-200 dark:border-green-800">
                                                        <p className="text-xs font-semibold text-green-700 dark:text-green-300 mb-2">✓ Video Prompt Generated</p>
                                                        <p className="text-xs text-green-600 dark:text-green-400 line-clamp-2">{scene.videoData.videoPrompt}</p>
                                                    </div>
                                                )}
                                                
                                                {scene.error && (
                                                    <div className="mt-3 p-3 bg-red-50 dark:bg-red-950 rounded border border-red-200 dark:border-red-800">
                                                        <p className="text-xs text-red-600 dark:text-red-400">{scene.error}</p>
                                                    </div>
                                                )}
                                            </div>
                                            <button 
                                                onClick={() => handleGenerateSceneVideo(i)}
                                                disabled={scene.isGenerating}
                                                className="btn-outline text-sm px-3 py-1 disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
                                            >
                                                {scene.isGenerating ? '⏳...' : 'Generate'}
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
