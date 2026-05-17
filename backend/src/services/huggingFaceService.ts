import axios from 'axios';

const HF_INFERENCE_URL = 'https://api-inference.huggingface.co/models';

// Get token dynamically at runtime instead of at import time
function getHuggingFaceApiKey(): string {
    return process.env.HUGGINGFACE_API_KEY || '';
}

// Debug logging
console.log('🔑 Hugging Face Service Initialized');
console.log('🔐 HF Token Present at load:', !!process.env.HUGGINGFACE_API_KEY);
if (process.env.HUGGINGFACE_API_KEY) {
    console.log('✅ Token (first 10 chars):', process.env.HUGGINGFACE_API_KEY.substring(0, 10) + '...');
}

/**
 * Generate image using Stable Diffusion
 */
export async function generateImage(
    prompt: string,
    negativePrompt?: string
): Promise<Buffer> {
    const apiKey = getHuggingFaceApiKey();
    
    if (!apiKey) {
        throw new Error('Hugging Face API key not configured');
    }

    try {
        // Try multiple models in order of preference
        const models = [
            'stabilityai/stable-diffusion-2-1',
            'runwayml/stable-diffusion-v1-5',
            'stabilityai/stable-diffusion-xl-base-1.0'
        ];

        let lastError = null;

        for (const model of models) {
            try {
                console.log(`🎨 Trying model: ${model}`);
                const response = await axios.post(
                    `${HF_INFERENCE_URL}/${model}`,
                    {
                        inputs: prompt,
                        parameters: {
                            negative_prompt: negativePrompt || 'blurry, low quality, distorted',
                            num_inference_steps: 30,
                            guidance_scale: 7.5
                        }
                    },
                    {
                        headers: {
                            'Authorization': `Bearer ${apiKey}`,
                            'Content-Type': 'application/json'
                        },
                        responseType: 'arraybuffer',
                        timeout: 120000
                    }
                );

                console.log(`✅ Successfully generated image with ${model}`);
                return Buffer.from(response.data);
            } catch (error: any) {
                lastError = error;
                console.warn(`⚠️ Model ${model} failed:`, error.response?.status, error.message);
                
                // If it's a 410 or 403, try next model
                if (error.response?.status === 410 || error.response?.status === 403) {
                    continue;
                }
                // For other errors, throw immediately
                throw error;
            }
        }

        // If all models failed, throw the last error
        throw lastError || new Error('All image generation models failed');

    } catch (error: any) {
        console.error('Hugging Face image generation error:', {
            message: error.message,
            status: error.response?.status,
            data: error.response?.data
        });
        throw new Error(`Image generation failed: ${error.message || error.response?.data?.error || 'Unknown error'}`);
    }
}

/**
 * Generate character reference sheet
 */
export async function generateCharacterReference(
    characterDescription: string,
    visualStyle: string
): Promise<{
    frontView: Buffer;
    sideView: Buffer;
    threeQuarterView: Buffer;
}> {
    const apiKey = getHuggingFaceApiKey();
    if (!apiKey) {
        throw new Error('Hugging Face API key is required for character reference generation. Please set HUGGINGFACE_API_KEY in your environment.');
    }

    const basePrompt = `${characterDescription}, ${visualStyle} style, character reference sheet, model sheet, white background, high quality, detailed`;

    try {
        const [frontView, sideView, threeQuarterView] = await Promise.all([
            generateImage(`${basePrompt}, front view`, 'multiple people, inconsistent design'),
            generateImage(`${basePrompt}, side view`, 'multiple people, inconsistent design'),
            generateImage(`${basePrompt}, 3/4 view`, 'multiple people, inconsistent design')
        ]);

        return { frontView, sideView, threeQuarterView };
    } catch (error: any) {
        console.error('Character reference generation failed:', error);
        throw new Error(`Failed to generate character references: ${error.message}`);
    }
}

/**
 * Classify text emotion using Hugging Face
 */
export async function classifyEmotion(text: string): Promise<{
    label: string;
    score: number;
}> {
    const apiKey = getHuggingFaceApiKey();
    if (!apiKey) {
        // Fallback to simple keyword matching
        return simpleEmotionDetection(text);
    }

    try {
        const response = await axios.post(
            `${HF_INFERENCE_URL}/j-hartmann/emotion-english-distilroberta-base`,
            { inputs: text },
            {
                headers: {
                    'Authorization': `Bearer ${apiKey}`
                }
            }
        );

        const result = response.data[0][0];
        return { label: result.label, score: result.score };
    } catch (error: any) {
        console.error('Emotion classification error:', error.message);
        return simpleEmotionDetection(text);
    }
}

/**
 * Classify genre using zero-shot classification
 */
export async function classifyGenre(text: string): Promise<{
    genre: string;
    score: number;
}> {
    const apiKey = getHuggingFaceApiKey();
    if (!apiKey) {
        return { genre: 'drama', score: 0.5 };
    }

    try {
        const response = await axios.post(
            `${HF_INFERENCE_URL}/facebook/bart-large-mnli`,
            {
                inputs: text,
                parameters: {
                    candidate_labels: [
                        'horror', 'mystery', 'thriller', 'romance', 'comedy',
                        'action', 'adventure', 'drama', 'science fiction', 'fantasy',
                        'documentary', 'educational'
                    ]
                }
            },
            {
                headers: {
                    'Authorization': `Bearer ${apiKey}`
                }
            }
        );

        return {
            genre: response.data.labels[0],
            score: response.data.scores[0]
        };
    } catch (error: any) {
        console.error('Genre classification error:', error.message);
        return { genre: 'drama', score: 0.5 };
    }
}

/**
 * Simple emotion detection fallback
 */
function simpleEmotionDetection(text: string): { label: string; score: number } {
    const emotions = {
        joy: ['happy', 'joy', 'excited', 'wonderful', 'amazing', 'love', 'smile', 'laugh'],
        sadness: ['sad', 'cry', 'tears', 'sorrow', 'grief', 'depressed', 'lonely'],
        anger: ['angry', 'rage', 'furious', 'mad', 'hate', 'annoyed'],
        fear: ['afraid', 'scared', 'terror', 'frightened', 'panic', 'anxious'],
        surprise: ['surprised', 'shocked', 'amazed', 'astonished', 'unexpected'],
        tension: ['tense', 'suspense', 'nervous', 'worried', 'uneasy'],
        calm: ['calm', 'peaceful', 'serene', 'relaxed', 'tranquil']
    };

    const lowerText = text.toLowerCase();

    for (const [emotion, keywords] of Object.entries(emotions)) {
        for (const keyword of keywords) {
            if (lowerText.includes(keyword)) {
                return { label: emotion, score: 0.7 };
            }
        }
    }

    return { label: 'neutral', score: 0.5 };
}

/**
 * Generate video using ModelScope (placeholder - requires Python backend)
 */
export async function generateVideoModelScope(
    prompt: string,
    duration: number = 2
): Promise<{
    status: string;
    message: string;
    videoUrl?: string;
}> {
    // This would call a Python backend service running the model
    // For now, return a placeholder
    return {
        status: 'not_implemented',
        message: 'ModelScope video generation requires Python backend with GPU. Use Runway/Pika APIs instead.'
    };
}

/**
 * Check if Hugging Face API is configured
 */
export function isHuggingFaceConfigured(): boolean {
    return !!getHuggingFaceApiKey();
}
