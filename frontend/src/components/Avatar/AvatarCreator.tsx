import { useState } from 'react';
import axios from 'axios';

interface AvatarCreatorProps {
    onBack: () => void;
}

export default function AvatarCreator({ onBack }: AvatarCreatorProps) {
    const [step, setStep] = useState(1);
    const [isGenerating, setIsGenerating] = useState(false);
    const [result, setResult] = useState<any>(null);

    // Configuration State
    const [avatarConfig, setAvatarConfig] = useState({
        gender: 'female',
        age: 'young',
        ethnicity: 'asian',
        personality: 'professional',
        voice: 'female-professional'
    });

    const [productInput, setProductInput] = useState({
        method: 'description', // 'description' or 'url'
        productName: '',
        description: '',
        url: ''
    });

    const [videoConfig, setVideoConfig] = useState({
        style: 'social',
        duration: 30,
        aspectRatio: '9:16'
    });

    const handleGenerate = async () => {
        setIsGenerating(true);
        try {
            const response = await axios.post('http://localhost:3000/api/avatar/generate', {
                avatarConfig,
                productInput,
                videoConfig
            });

            if (response.data.success) {
                setResult(response.data.data);
                setStep(3); // Move to results
            } else {
                alert('Generation failed: ' + response.data.error);
            }
        } catch (error: any) {
            console.error('Error:', error);
            alert('Failed to generate video: ' + (error.response?.data?.error || error.message));
        } finally {
            setIsGenerating(false);
        }
    };

    return (
        <div className="h-full flex flex-col bg-background overflow-hidden">
            {/* Header */}
            <div className="border-b border-border bg-card px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <button onClick={onBack} className="btn-ghost">← Back</button>
                    <h2 className="text-xl font-bold">🤖 AI Avatar Studio</h2>
                </div>
                <div className="flex gap-2 text-sm text-muted-foreground">
                    <span className={step >= 1 ? 'text-primary' : ''}>1. Configure</span>
                    <span>→</span>
                    <span className={step >= 2 ? 'text-primary' : ''}>2. Script</span>
                    <span>→</span>
                    <span className={step >= 3 ? 'text-primary' : ''}>3. Result</span>
                </div>
            </div>

            <div className="flex-1 overflow-auto p-8 custom-scrollbar">
                <div className="max-w-4xl mx-auto space-y-8">

                    {/* Step 1: Avatar Configuration */}
                    {step === 1 && (
                        <div className="card p-6 space-y-6">
                            <h3 className="text-lg font-semibold">Customize Your Avatar</h3>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <label className="block text-sm font-medium mb-2">Gender</label>
                                    <select
                                        value={avatarConfig.gender}
                                        onChange={e => setAvatarConfig({ ...avatarConfig, gender: e.target.value })}
                                        className="input"
                                    >
                                        <option value="female">Female</option>
                                        <option value="male">Male</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium mb-2">Ethnicity</label>
                                    <select
                                        value={avatarConfig.ethnicity}
                                        onChange={e => setAvatarConfig({ ...avatarConfig, ethnicity: e.target.value })}
                                        className="input"
                                    >
                                        <option value="asian">Asian</option>
                                        <option value="caucasian">Caucasian</option>
                                        <option value="black">Black/African</option>
                                        <option value="hispanic">Hispanic/Latino</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium mb-2">Voice Style</label>
                                    <select
                                        value={avatarConfig.voice}
                                        onChange={e => setAvatarConfig({ ...avatarConfig, voice: e.target.value })}
                                        className="input"
                                    >
                                        <option value="female-professional">Female - Professional</option>
                                        <option value="female-warm">Female - Warm & Friendly</option>
                                        <option value="male-deep">Male - Deep & Authoritative</option>
                                        <option value="male-neutral">Male - Neutral</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium mb-2">Presentation Style</label>
                                    <select
                                        value={videoConfig.style}
                                        onChange={e => setVideoConfig({ ...videoConfig, style: e.target.value })}
                                        className="input"
                                    >
                                        <option value="social">Social Media Ad (Short & Punchy)</option>
                                        <option value="demo">Product Demo (Detailed)</option>
                                        <option value="testimonial">Testimonial (Personal)</option>
                                    </select>
                                </div>
                            </div>

                            <button onClick={() => setStep(2)} className="btn-primary w-full">
                                Next: Product Details →
                            </button>
                        </div>
                    )}

                    {/* Step 2: Product Input */}
                    {step === 2 && (
                        <div className="card p-6 space-y-6">
                            <h3 className="text-lg font-semibold">What are you promoting?</h3>

                            <div>
                                <label className="block text-sm font-medium mb-2">Product Name</label>
                                <input
                                    type="text"
                                    value={productInput.productName}
                                    onChange={e => setProductInput({ ...productInput, productName: e.target.value })}
                                    placeholder="e.g. SuperNoise Cancel Headphones"
                                    className="input"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium mb-2">Description / Capabilities</label>
                                <textarea
                                    value={productInput.description}
                                    onChange={e => setProductInput({ ...productInput, description: e.target.value })}
                                    placeholder="Describe the key features and benefits..."
                                    className="input min-h-[150px]"
                                />
                            </div>

                            <div className="flex gap-4">
                                <button onClick={() => setStep(1)} className="btn-outline flex-1">
                                    ← Back
                                </button>
                                <button
                                    onClick={handleGenerate}
                                    disabled={isGenerating || !productInput.productName}
                                    className="btn-primary flex-1"
                                >
                                    {isGenerating ? 'Generating Video...' : '✨ Create Avatar Video'}
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Step 3: Result */}
                    {step === 3 && result && (
                        <div className="card p-6 space-y-6 text-center">
                            <h3 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-500 to-pink-500">
                                Video Generated Successfully!
                            </h3>

                            <div className="aspect-[9/16] max-w-sm mx-auto bg-black rounded overflow-hidden shadow-2xl relative">
                                <video
                                    src={result.videoUrl}
                                    controls
                                    autoPlay
                                    loop
                                    className="w-full h-full object-cover"
                                />
                            </div>

                            <div className="bg-muted p-4 rounded text-left text-sm font-mono max-w-2xl mx-auto">
                                <p className="font-semibold mb-2">Generated Script:</p>
                                {result.script}
                            </div>

                            <button
                                onClick={() => {
                                    setStep(1);
                                    setResult(null);
                                }}
                                className="btn-outline"
                            >
                                Create Another Video
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
