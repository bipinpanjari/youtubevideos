import axios from 'axios';

const API_BASE = '/api/video-express';

export interface VideoGenerationJob {
    jobId: string;
    status: 'pending' | 'generating' | 'completed' | 'failed';
    progress: number;
    videoUrl?: string;
    error?: string;
    createdAt: string;
}

/**
 * Connect to VideoExpress.ai
 */
export async function connectVideoExpress(email: string, password: string): Promise<{
    connected: boolean;
    email: string;
}> {
    const response = await axios.post(`${API_BASE}/connect`, {
        email,
        password
    });
    return response.data.data;
}

/**
 * Check if connected to VideoExpress.ai
 */
export async function checkVideoExpressStatus(): Promise<{
    connected: boolean;
    message: string;
}> {
    const response = await axios.get(`${API_BASE}/status`);
    return response.data.data;
}

/**
 * Disconnect from VideoExpress.ai
 */
export async function disconnectVideoExpress(): Promise<void> {
    await axios.delete(`${API_BASE}/disconnect`);
}

/**
 * Generate video using VideoExpress.ai
 */
export async function generateVideoWithExpress(
    videoPrompt: string,
    negativePrompt?: string,
    prompt?: string
): Promise<{
    jobId: string;
    status: string;
    progress: number;
    message: string;
}> {
    const response = await axios.post(`${API_BASE}/generate`, {
        videoPrompt,
        negativePrompt,
        prompt
    });
    return response.data.data;
}

/**
 * Get video generation job status
 */
export async function getVideoJobStatus(jobId: string): Promise<VideoGenerationJob> {
    const response = await axios.get(`${API_BASE}/job/${jobId}`);
    return response.data.data;
}
