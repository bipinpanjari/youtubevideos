import axios from 'axios';
import { ParsedScript } from '../../../backend/src/services/screenplay/parser';

const API_BASE = '/api/movie';

/**
 * Parse screenplay or dialogue script
 */
export async function parseScript(script: string): Promise<ParsedScript> {
    const response = await axios.post(`${API_BASE}/parse-script`, { script });
    return response.data.data;
}

/**
 * Generate voice profiles for characters
 */
export async function generateCharacterVoices(characters: any[]): Promise<any[]> {
    const response = await axios.post(`${API_BASE}/generate-character-voices`, { characters });
    return response.data.data;
}

/**
 * Save movie project
 */
export async function saveMovieProject(project: any): Promise<{ projectId: string }> {
    const response = await axios.post(`${API_BASE}/save-project`, { project });
    return response.data.data;
}

/**
 * Load movie project
 */
export async function loadMovieProject(projectId: string): Promise<any> {
    const response = await axios.get(`${API_BASE}/load-project/${projectId}`);
    return response.data.data;
}
