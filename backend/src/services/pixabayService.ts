import axios from 'axios';

const PIXABAY_API_KEY = process.env.PIXABAY_API_KEY || '';
const PIXABAY_API_URL = 'https://pixabay.com/api';

export interface PixabayVideo {
    id: number;
    pageURL: string;
    type: string;
    tags: string;
    duration: number;
    videos: {
        large?: { url: string; width: number; height: number; size: number };
        medium?: { url: string; width: number; height: number; size: number };
        small?: { url: string; width: number; height: number; size: number };
        tiny?: { url: string; width: number; height: number; size: number };
    };
}

export interface PixabaySearchResponse {
    total: number;
    totalHits: number;
    hits: PixabayVideo[];
}

/**
 * Search for videos on Pixabay
 */
export async function searchVideos(
    query: string,
    perPage: number = 10
): Promise<PixabayVideo[]> {
    if (!PIXABAY_API_KEY) {
        console.warn('Pixabay API key not configured');
        return [];
    }

    try {
        const response = await axios.get<PixabaySearchResponse>(
            `${PIXABAY_API_URL}/videos/`,
            {
                params: {
                    key: PIXABAY_API_KEY,
                    q: query,
                    per_page: perPage,
                    safesearch: true,
                },
            }
        );

        return response.data.hits;
    } catch (error: any) {
        console.error('Pixabay API error:', error.message);
        return [];
    }
}

/**
 * Search for images on Pixabay
 */
export async function searchImages(
    query: string,
    perPage: number = 10
): Promise<any[]> {
    if (!PIXABAY_API_KEY) {
        console.warn('Pixabay API key not configured');
        return [];
    }

    try {
        const response = await axios.get(
            PIXABAY_API_URL,
            {
                params: {
                    key: PIXABAY_API_KEY,
                    q: query,
                    per_page: perPage,
                    safesearch: true,
                    image_type: 'photo',
                },
            }
        );

        return response.data.hits || [];
    } catch (error: any) {
        console.error('Pixabay API error:', error.message);
        return [];
    }
}

/**
 * Convert Pixabay video to MediaAsset format
 */
export function convertToMediaAsset(video: PixabayVideo, keywords: string[]): any {
    // Prefer large, then medium, then small
    const videoFile = video.videos.large || video.videos.medium || video.videos.small || video.videos.tiny;

    if (!videoFile) {
        return null;
    }

    return {
        id: `pixabay-${video.id}`,
        type: 'video',
        url: videoFile.url,
        thumbnailUrl: video.pageURL, // Pixabay doesn't provide direct thumbnail URLs
        source: 'pixabay',
        sourceId: video.id.toString(),
        duration: video.duration,
        width: videoFile.width,
        height: videoFile.height,
        keywords,
    };
}
