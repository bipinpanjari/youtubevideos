import axios from 'axios';

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || '';
const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';

export interface OpenRouterMessage {
    role: 'system' | 'user' | 'assistant';
    content: string;
}

export interface OpenRouterResponse {
    id: string;
    choices: Array<{
        message: {
            role: string;
            content: string;
        };
        finish_reason: string;
    }>;
    usage: {
        prompt_tokens: number;
        completion_tokens: number;
        total_tokens: number;
    };
}

/**
 * Call OpenRouter API with any model
 */
export async function callOpenRouter(
    messages: OpenRouterMessage[],
    model: string = 'anthropic/claude-3-sonnet',
    options: {
        temperature?: number;
        maxTokens?: number;
        responseFormat?: 'json' | 'text';
    } = {}
): Promise<string> {
    if (!OPENROUTER_API_KEY) {
        throw new Error('OpenRouter API key not configured');
    }

    try {
        const response = await axios.post<OpenRouterResponse>(
            OPENROUTER_URL,
            {
                model,
                messages,
                temperature: options.temperature || 0.7,
                max_tokens: options.maxTokens || 2000,
                ...(options.responseFormat === 'json' && {
                    response_format: { type: 'json_object' }
                })
            },
            {
                headers: {
                    'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
                    'Content-Type': 'application/json',
                    'HTTP-Referer': process.env.FRONTEND_URL || 'http://localhost:5173',
                    'X-Title': 'AI Video Maker'
                }
            }
        );

        return response.data.choices[0].message.content;
    } catch (error: any) {
        console.error('OpenRouter API error:', error.response?.data || error.message);
        throw new Error(`OpenRouter API failed: ${error.message}`);
    }
}

/**
 * Analyze script for characters, themes, and visual style
 */
export async function analyzeScriptAdvanced(
    script: string,
    category: string
): Promise<any> {
    const systemPrompt = `You are an expert film and video production analyst. Analyze scripts for character details, visual themes, and production requirements.`;

    const userPrompt = `Analyze this ${category} script in detail:

"${script}"

Provide a comprehensive analysis in JSON format with:

1. characters: Array of characters with:
   - name: Character name
   - role: "protagonist" | "antagonist" | "supporting"
   - appearances: Array of sentence indices where they appear
   - physicalDescription: Detailed physical traits (age, gender, ethnicity, height, build, hair, eyes, skin tone, distinctive features)
   - clothing: Style, colors, accessories
   - personality: Array of traits

2. theme:
   - primaryGenre: One of [horror, mystery, thriller, romance, comedy, action, adventure, drama, scifi, fantasy, documentary, educational]
   - visualStyle: One of [photorealistic, cinematic, animated-2d, animated-3d, anime, claymation, comic, minimalist, vintage, futuristic]
   - colorPalette: {mood: string, primary: array of color descriptions}
   - cinematicStyle: Camera and lighting style
   - era: Time period

3. locations: Array of settings with:
   - name: Location name
   - type: "indoor" | "outdoor" | "fantasy" | "historical"
   - description: Detailed environment
   - timeOfDay: Time of day
   - atmosphere: Mood/feeling

4. emotionalArc: Array describing the emotional progression through the script

Return ONLY valid JSON, no additional text.`;

    const response = await callOpenRouter(
        [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
        ],
        'anthropic/claude-3-sonnet',
        { responseFormat: 'json', maxTokens: 3000 }
    );

    return JSON.parse(response);
}

/**
 * Generate detailed character profile
 */
export async function generateCharacterProfile(
    characterName: string,
    scriptContext: string,
    genre: string
): Promise<string> {
    const prompt = `Based on this ${genre} script context, create a HIGHLY DETAILED character description for "${characterName}" that will remain 100% consistent throughout video generation.

Script context: "${scriptContext}"

Generate a single, detailed paragraph describing:
1. EXACT physical appearance (age, gender, face shape, eye color/shape, hair color/length/style, skin tone, height, build)
2. PERMANENT clothing and style (specific items, colors, accessories)
3. DISTINCTIVE features that make them instantly recognizable

This description will be used in AI image/video prompts, so be extremely specific and consistent.

Format as a single detailed paragraph suitable for AI prompts.`;

    return await callOpenRouter(
        [{ role: 'user', content: prompt }],
        'anthropic/claude-3-sonnet',
        { temperature: 0.3 } // Lower temperature for consistency
    );
}

/**
 * Convert sentence to video generation prompt
 */
export async function convertSentenceToVideoPrompt(
    sentence: string,
    sentenceIndex: number,
    characters: any[],
    theme: any,
    previousContext?: string
): Promise<{
    videoPrompt: string;
    negativePrompt: string;
    metadata: any;
}> {
    const systemPrompt = `You are an expert at converting narrative text into detailed video generation prompts for AI models like Runway, Pika, and Stable Diffusion Video.`;

    const userPrompt = `Convert this sentence into a detailed video generation prompt:

Sentence: "${sentence}"
Sentence index: ${sentenceIndex}

Context:
- Genre: ${theme.primaryGenre}
- Visual Style: ${theme.visualStyle}
- Color Mood: ${theme.colorPalette.mood}
- Available Characters: ${characters.map(c => `${c.name}: ${c.physicalDescription}`).join('; ')}
${previousContext ? `- Previous scene: "${previousContext}"` : ''}

Create a video prompt that:
1. Describes the ACTION happening in this sentence
2. Includes character descriptions if they appear (maintain consistency)
3. Describes the ENVIRONMENT/SETTING
4. Specifies CAMERA ANGLE (close-up, wide shot, medium, overhead, etc.)
5. Includes LIGHTING and MOOD
6. Maintains the ${theme.visualStyle} visual style
7. Uses ${theme.colorPalette.mood} color palette

Also provide:
- A negative prompt (what to avoid)
- Metadata: {action, presentCharacters, location, emotion, cameraAngle}

Return as JSON: {videoPrompt: string, negativePrompt: string, metadata: object}`;

    const response = await callOpenRouter(
        [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
        ],
        'anthropic/claude-3-sonnet',
        { responseFormat: 'json' }
    );

    return JSON.parse(response);
}

/**
 * Detect emotion for music selection
 */
export async function detectEmotion(sentence: string): Promise<string> {
    const prompt = `What is the primary emotion in this sentence? Choose ONE: joy, sadness, anger, fear, surprise, disgust, neutral, tension, excitement, calm

Sentence: "${sentence}"

Return ONLY the emotion word, nothing else.`;

    const response = await callOpenRouter(
        [{ role: 'user', content: prompt }],
        'mistralai/mixtral-8x7b-instruct', // Fast and cheap
        { temperature: 0.3, maxTokens: 10 }
    );

    return response.trim().toLowerCase();
}
