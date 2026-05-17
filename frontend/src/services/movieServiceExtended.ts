import axios from 'axios';
import { ParsedScene, ParsedCharacter } from '../../../backend/src/services/screenplay/parser';
import { Shot } from '../../../backend/src/services/movie/shotGenerator';

const API_BASE = '/api/movie';

export { parseScript, generateCharacterVoices, saveMovieProject, loadMovieProject } from './movieService';

/**
 * Generate shots for a scene
 */
export async function generateShots(scene: ParsedScene, characters: ParsedCharacter[]): Promise<Shot[]> {
    const response = await axios.post(`${API_BASE}/generate-shots`, { scene, characters });
    return response.data.data;
}
