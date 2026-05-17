import { useState } from 'react';
import axios from 'axios';

export default function HuggingFaceTest() {
    const [isLoading, setIsLoading] = useState(false);
    const [result, setResult] = useState<any>(null);
    const [error, setError] = useState<string | null>(null);

    const testHuggingFace = async () => {
        setIsLoading(true);
        setError(null);
        setResult(null);

        try {
            const response = await axios.get('/api/text-to-video/test-hugging-face');
            
            if (response.data.success) {
                setResult(response.data.data);
            } else {
                setError(response.data.error);
            }
        } catch (err: any) {
            setError(err.response?.data?.error || err.message || 'Test failed');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="p-6 max-w-2xl mx-auto">
            <div className="card p-6">
                <h2 className="text-2xl font-bold mb-4">🧪 Test Hugging Face Integration</h2>
                
                <p className="text-muted-foreground mb-6">
                    Click the button below to test if Hugging Face image generation is working correctly.
                </p>

                <button
                    onClick={testHuggingFace}
                    disabled={isLoading}
                    className="btn-primary mb-6 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {isLoading ? (
                        <span className="flex items-center gap-2">
                            <span className="spinner" />
                            Testing... (this may take 1-2 minutes)
                        </span>
                    ) : (
                        '▶️ Test Image Generation'
                    )}
                </button>

                {error && (
                    <div className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-6">
                        <p className="text-red-800 dark:text-red-200 font-semibold mb-2">❌ Error</p>
                        <p className="text-red-700 dark:text-red-300 text-sm">{error}</p>
                    </div>
                )}

                {result && (
                    <div className="bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg p-4">
                        <p className="text-green-800 dark:text-green-200 font-semibold mb-4">✅ Success!</p>
                        
                        <div className="mb-4">
                            <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Generated Image:</p>
                            <img 
                                src={result.imageUrl} 
                                alt="Generated" 
                                className="w-full max-w-md rounded-lg border border-green-300 dark:border-green-700"
                            />
                        </div>

                        <div className="bg-white dark:bg-gray-800 rounded p-3 mb-4">
                            <p className="text-xs font-mono text-gray-600 dark:text-gray-400 break-words">
                                <strong>Prompt:</strong> {result.prompt}
                            </p>
                        </div>

                        <p className="text-xs text-gray-600 dark:text-gray-400">
                            Generated at: {new Date(result.generatedAt).toLocaleTimeString()}
                        </p>

                        <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded">
                            <p className="text-sm text-blue-800 dark:text-blue-200">
                                🎉 <strong>Great news!</strong> Hugging Face is working correctly. You can now use image generation in your projects!
                            </p>
                        </div>
                    </div>
                )}

                {!error && !result && (
                    <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                        <p className="text-blue-800 dark:text-blue-200 text-sm">
                            💡 <strong>Note:</strong> Image generation typically takes 30-120 seconds depending on server load. Please be patient.
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
