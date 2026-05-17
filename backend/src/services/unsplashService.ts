import axios from 'axios';

const UNSPLASH_ACCESS_KEY = process.env.UNSPLASH_ACCESS_KEY || '';
const UNSPLASH_API_URL = 'https://api.unsplash.com';

export interface UnsplashImage {
    id: string;
    width: number;
    height: number;
    description: string | null;
    urls: {
        raw: string;
        full: string;
        regular: string;
        small: string;
        thumb: string;
    };
    links: {
        download: string;
    };
}

export interface UnsplashSearchResponse {
    total: number;
    total_pages: number;
    results: UnsplashImage[];
}

/**
 * Search for images on Unsplash
 */
export async function searchImages(
    query: string,
    perPage: number = 10,
    orientation: 'landscape' | 'portrait' | 'squarish' = 'landscape'
): Promise<UnsplashImage[]> {
    if (!UNSPLASH_ACCESS_KEY) {
        console.warn('Unsplash API key not configured');
        return [];
    }

    try {
        const response = await axios.get<UnsplashSearchResponse>(
            `${UNSPLASH_API_URL}/search/photos`,
            {
                params: {
                    query,
                    per_page: perPage,
                    orientation,
                },
                headers: {
                    Authorization: `Client-ID ${UNSPLASH_ACCESS_KEY}`,
                },
            }
        );

        return response.data.results;
    } catch (error: any) {
        console.error('Unsplash API error:', error.message);
        return [];
    }
}

/**
 * Convert Unsplash image to MediaAsset format
 */
export function convertToMediaAsset(image: UnsplashImage, keywords: string[]): any {
    return {
        id: `unsplash-${image.id}`,
        type: 'image',
        url: image.urls.regular,
        thumbnailUrl: image.urls.thumb,
        source: 'unsplash',
        sourceId: image.id,
        width: image.width,
        height: image.height,
        keywords,
    };
}
