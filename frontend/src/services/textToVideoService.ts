import axios from 'axios';

const API_BASE = '/api/text-to-video';

export interface ScriptAnalysis {
    characters: any[];
    theme: any;
    locations: any[];
    emotionalArc: string[];
}

export interface AnalysisResponse {
    analysis: ScriptAnalysis;
    sentences: Array<{
        id: string;
        text: string;
        index: number;
        duration: number;
    }>;
    totalDuration: number;
}

/**
 * Analyze script for characters, themes, and structure
 */
export async function analyzeScript(
    script: string,
    category: string
): Promise<AnalysisResponse> {
    const response = await axios.post(`${API_BASE}/analyze`, {
        script,
        category
    });
    return response.data.data;
}

/**
 * Generate detailed character profile
 */
export async function generateCharacterProfile(
    characterName: string,
    scriptContext: string,
    genre: string
): Promise<{
    characterName: string;
    description: string;
    referencePrompt: string;
}> {
    const response = await axios.post(`${API_BASE}/generate-character-profile`, {
        characterName,
        scriptContext,
        genre
    });
    return response.data.data;
}

/**
 * Generate character reference images
 */
export async function generateCharacterReference(
    characterDescription: string,
    visualStyle: string
): Promise<{
    frontView: string;
    sideView: string;
    threeQuarterView: string;
}> {
    const response = await axios.post(`${API_BASE}/generate-character-reference`, {
        characterDescription,
        visualStyle
    });
    return response.data.data;
}

/**
 * Convert sentence to video generation prompt
 */
export async function convertToVideoPrompt(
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
    const response = await axios.post(`${API_BASE}/convert-to-video-prompt`, {
        sentence,
        sentenceIndex,
        characters,
        theme,
        previousContext
    });
    return response.data.data;
}

/**
 * Detect emotion in text
 */
export async function detectEmotion(text: string): Promise<{
    label: string;
    score: number;
}> {
    const response = await axios.post(`${API_BASE}/detect-emotion`, {
        text
    });
    return response.data.data;
}

/**
 * Generate video for a scene/sentence
 */
export async function generateVideo(
    sentence: string,
    sentenceIndex: number,
    characters: any[],
    theme: any,
    previousContext?: string
): Promise<{
    videoPrompt: string;
    negativePrompt: string;
    metadata: any;
    estimatedDuration: number;
    message: string;
}> {
    const response = await axios.post(`${API_BASE}/generate-video`, {
        sentence,
        sentenceIndex,
        characters,
        theme,
        previousContext
    });
    return response.data.data;
}
