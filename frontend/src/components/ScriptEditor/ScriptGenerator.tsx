import { useState } from 'react';
import axios from 'axios';
import { VideoCategory, ScriptTone } from '../../../../shared/types';
import { SUPPORTED_LANGUAGES, SCRIPT_TONES } from '../../../../shared/constants';

interface ScriptGeneratorProps {
    category: VideoCategory;
    onBack: () => void;
    onComplete: (script: string) => void;
}

export default function ScriptGenerator({ category, onBack, onComplete }: ScriptGeneratorProps) {
    const [prompt, setPrompt] = useState('');
    const [language, setLanguage] = useState('en');
    const [tone, setTone] = useState<ScriptTone>(category.defaultTone);
    const [duration, setDuration] = useState(category.recommendedDuration);
    const [isGenerating, setIsGenerating] = useState(false);
    const [generatedScript, setGeneratedScript] = useState('');

    const handleGenerate = async () => {
        setIsGenerating(true);
        setGeneratedScript(''); // Clear previous script

        try {
            const response = await axios.post('http://localhost:3000/api/script/generate', {
                prompt,
                category: category.id,
                language,
                tone,
                duration,
                model: 'llama2' // Default model
            });

            if (response.data.success) {
                setGeneratedScript(response.data.data.script);
            } else {
                console.error('API Error:', response.data.error);
                alert('Failed to generate script: ' + response.data.error);
            }
        } catch (error: any) {
            console.error('Failed to generate script:', error);
            const errorMessage = error.response?.data?.error || error.message || 'Unknown error occurred';

            if (errorMessage.includes('Ollama is not running')) {
                alert('⚠️ Ollama is not running! Please run "ollama serve" in your terminal.');
            } else {
                alert('Failed to generate script: ' + errorMessage);
            }
        } finally {
            setIsGenerating(false);
        }
    };

    return (
        <div className="p-6 space-y-6">
            {/* Header */}
            <div className="flex items-center gap-4">
                <button onClick={onBack} className="btn-ghost">
                    ← Back
                </button>
                <div>
                    <h2 className="text-2xl font-bold flex items-center gap-2">
                        <span>{category.icon}</span>
                        {category.name}
                    </h2>
                    <p className="text-sm text-muted-foreground">{category.description}</p>
                </div>
            </div>

            {/* Script Generation Form */}
            <div className="card p-6 space-y-4">
                <h3 className="text-lg font-semibold">Generate Script with AI</h3>

                <div>
                    <label className="block text-sm font-medium mb-2">
                        What's your video about?
                    </label>
                    <textarea
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        placeholder="Describe your video idea... (e.g., 'Create a video about Greek mythology, focusing on Zeus and his powers')"
                        className="input min-h-[100px] resize-none"
                        rows={4}
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                        {prompt.length} characters
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                        <label className="block text-sm font-medium mb-2">
                            Language
                        </label>
                        <select
                            value={language}
                            onChange={(e) => setLanguage(e.target.value)}
                            className="input"
                        >
                            {SUPPORTED_LANGUAGES.map((lang) => (
                                <option key={lang.code} value={lang.code}>
                                    {lang.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium mb-2">
                            Tone
                        </label>
                        <select
                            value={tone}
                            onChange={(e) => setTone(e.target.value as ScriptTone)}
                            className="input"
                        >
                            {SCRIPT_TONES.map((t) => (
                                <option key={t.value} value={t.value}>
                                    {t.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium mb-2">
                            Duration (seconds)
                        </label>
                        <input
                            type="number"
                            value={duration}
                            onChange={(e) => setDuration(Number(e.target.value))}
                            min={30}
                            max={600}
                            step={30}
                            className="input"
                        />
                    </div>
                </div>

                <button
                    onClick={handleGenerate}
                    disabled={!prompt.trim() || isGenerating}
                    className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {isGenerating ? (
                        <span className="flex items-center justify-center gap-2">
                            <span className="spinner" />
                            Generating Script...
                        </span>
                    ) : (
                        'Generate Script with AI'
                    )}
                </button>
            </div>

            {/* Generated Script Editor */}
            {generatedScript && (
                <div className="card p-6 space-y-4">
                    <div className="flex items-center justify-between">
                        <h3 className="text-lg font-semibold">Generated Script</h3>
                        <div className="flex gap-2">
                            <button
                                onClick={() => onComplete(generatedScript)}
                                className="btn-outline text-sm"
                            >
                                Edit
                            </button>
                            <button
                                onClick={() => onComplete(generatedScript)}
                                className="btn-primary text-sm"
                            >
                                Match Videos
                            </button>
                        </div>
                    </div>

                    <textarea
                        value={generatedScript}
                        onChange={(e) => setGeneratedScript(e.target.value)}
                        className="input min-h-[200px] resize-none font-mono text-sm"
                        rows={10}
                    />

                    <div className="flex items-center justify-between text-sm text-muted-foreground">
                        <span>{generatedScript.split('\n').filter(l => l.trim()).length} sentences</span>
                        <span>~{Math.floor(duration / 60)} min {duration % 60} sec</span>
                    </div>
                </div>
            )}

            {/* Manual Input Option */}
            {!generatedScript && (
                <div className="card p-6 space-y-4">
                    <h3 className="text-lg font-semibold">Or Paste Your Own Script</h3>
                    <textarea
                        placeholder="Paste your script here..."
                        className="input min-h-[200px] resize-none"
                        rows={10}
                    />
                    <button className="btn-outline w-full">
                        Use This Script
                    </button>
                </div>
            )}
        </div>
    );
}
