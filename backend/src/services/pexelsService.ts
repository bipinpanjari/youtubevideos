import axios from 'axios';

const PEXELS_API_KEY = process.env.PEXELS_API_KEY || '';
const PEXELS_API_URL = 'https://api.pexels.com';

export interface PexelsVideo {
    id: number;
    width: number;
    height: number;
    duration: number;
    image: string;
    video_files: Array<{
        id: number;
        quality: string;
        file_type: string;
        width: number;
        height: number;
        link: string;
    }>;
}

export interface PexelsSearchResponse {
    videos: PexelsVideo[];
    page: number;
    per_page: number;
    total_results: number;
}

/**
 * Search for videos on Pexels
 */
export async function searchVideos(
    query: string,
    perPage: number = 10,
    orientation: 'landscape' | 'portrait' | 'square' = 'landscape'
): Promise<PexelsVideo[]> {
    if (!PEXELS_API_KEY) {
        console.warn('Pexels API key not configured');
        return [];
    }

    try {
        const response = await axios.get<PexelsSearchResponse>(
            `${PEXELS_API_URL}/videos/search`,
            {
                params: {
                    query,
                    per_page: perPage,
                    orientation,
                },
                headers: {
                    Authorization: PEXELS_API_KEY,
                },
            }
        );

        return response.data.videos;
    } catch (error: any) {
        console.error('Pexels API error:', error.message);
        return [];
    }
}

/**
 * Search for images on Pexels
 */
export async function searchImages(
    query: string,
    perPage: number = 10,
    orientation: 'landscape' | 'portrait' | 'square' = 'landscape'
): Promise<any[]> {
    if (!PEXELS_API_KEY) {
        console.warn('Pexels API key not configured');
        return [];
    }

    try {
        const response = await axios.get(
            `${PEXELS_API_URL}/v1/search`,
            {
                params: {
                    query,
                    per_page: perPage,
                    orientation,
                },
                headers: {
                    Authorization: PEXELS_API_KEY,
                },
            }
        );

        return response.data.photos || [];
    } catch (error: any) {
        console.error('Pexels API error:', error.message);
        return [];
    }
}

/**
 * Convert Pexels video to MediaAsset format
 */
export function convertToMediaAsset(video: PexelsVideo, keywords: string[]): any {
    // Find the best quality video file (prefer HD)
    const hdVideo = video.video_files.find(f => f.quality === 'hd') || video.video_files[0];

    return {
        id: `pexels-${video.id}`,
        type: 'video',
        url: hdVideo.link,
        thumbnailUrl: video.image,
        source: 'pexels',
        sourceId: video.id.toString(),
        duration: video.duration,
        width: hdVideo.width,
        height: hdVideo.height,
        keywords,
    };
}
