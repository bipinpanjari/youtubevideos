import axios from 'axios';

const OLLAMA_API_URL = process.env.OLLAMA_API_URL || 'http://localhost:11434';

export interface OllamaGenerateRequest {
    model: string;
    prompt: string;
    stream?: boolean;
    system?: string;
}

export interface OllamaGenerateResponse {
    model: string;
    created_at: string;
    response: string;
    done: boolean;
}

/**
 * Generate text using Ollama
 */
export async function generateText(
    prompt: string,
    systemPrompt?: string,
    model: string = 'llama2'
): Promise<string> {
    try {
        const response = await axios.post<OllamaGenerateResponse>(
            `${OLLAMA_API_URL}/api/generate`,
            {
                model,
                prompt,
                system: systemPrompt,
                stream: false,
            },
            {
                timeout: 120000, // 2 minutes timeout
            }
        );

        return response.data.response;
    } catch (error: any) {
        console.error('Ollama API error:', error.message);

        // Check if Ollama is running
        if (error.code === 'ECONNREFUSED') {
            throw new Error('Ollama is not running. Please start Ollama and try again.');
        }

        if (error.response?.status === 404) {
            throw new Error(`Model '${model}' not found. Please run "ollama pull ${model}" to install it.`);
        }

        throw new Error(`Failed to generate text: ${error.message}`);
    }
}

/**
 * Check if Ollama is available
 */
export async function checkOllamaStatus(): Promise<boolean> {
    try {
        await axios.get(`${OLLAMA_API_URL}/api/tags`, { timeout: 5000 });
        return true;
    } catch (error) {
        return false;
    }
}

/**
 * List available models
 */
export async function listModels(): Promise<string[]> {
    try {
        const response = await axios.get(`${OLLAMA_API_URL}/api/tags`);
        return response.data.models?.map((m: any) => m.name) || [];
    } catch (error) {
        console.error('Failed to list models:', error);
        return [];
    }
}

/**
 * Generate a video script using Ollama
 */
export async function generateVideoScript(
    prompt: string,
    category: string,
    language: string,
    tone: string,
    duration: number,
    model: string = 'llama2'
): Promise<string> {
    const systemPrompt = `You are a professional scriptwriter for ${category} videos.
Write engaging, concise scripts that are visually descriptive.
Each sentence should contain clear visual elements that can be matched to stock footage.
Target language: ${language}
Tone: ${tone}
Target duration: approximately ${Math.floor(duration / 60)} minutes

Guidelines:
- Write in ${language}
- Use a ${tone} tone
- Each sentence should be on a new line
- Be descriptive about visual elements (people, places, objects, actions)
- Keep sentences concise (10-20 words each)
- Total script should be around ${Math.floor((duration / 60) * 150)} words (based on 150 words per minute)
- Do not include stage directions or camera instructions
- Focus on narration that describes what viewers will see`;

    const fullPrompt = `${prompt}\n\nPlease write a video script following the guidelines above.`;

    return await generateText(fullPrompt, systemPrompt, model);
}
