import axios from 'axios';
import { generateText } from './ollamaClient';

interface AvatarConfig {
    gender: 'male' | 'female';
    age: 'young' | 'adult' | 'elderly';
    ethnicity: string;
    personality: string;
    voice: string;
}

interface ProductInput {
    method: 'url' | 'description' | 'image';
    productName: string;
    description?: string;
    features?: string;
    url?: string;
}

interface VideoConfig {
    style: string;
    duration: number;
    aspectRatio: string;
}

export class AvatarService {
    private localAiUrl = "http://localhost:8000";

    /**
     * Create a complete video workflow using Local AI Stack
     */
    async createCompleteVideo(
        avatarConfig: AvatarConfig,
        productInput: ProductInput,
        videoConfig: VideoConfig
    ) {
        console.log('Starting Local Avatar Video Creation...', { avatarConfig, productInput });

        // 1. Create Avatar Profile
        const avatarProfile = this.createAvatarProfile(avatarConfig);

        // 2. Process Product Data
        const productData = await this.processProductData(productInput);

        // 3. Generate Script (via Ollama)
        const script = await this.generateProductScript(
            productData,
            videoConfig.style,
            videoConfig.duration
        );

        // 4. Generate Video (via Local Python Service)
        const videoResult = await this.createVideoLocal(avatarProfile, script);

        return {
            status: 'success',
            avatarProfile,
            productData,
            script,
            videoResult,
            videoUrl: videoResult.video_url
        };
    }

    private createAvatarProfile(config: AvatarConfig) {
        return {
            avatar_id: `custom_${config.gender}_${config.ethnicity}`,
            config: config,
            voice_settings: config.voice
        };
    }

    private async processProductData(input: ProductInput) {
        return {
            name: input.productName,
            description: input.description || "Amazing product description",
            features: input.features ? input.features.split(',') : ["Feature 1", "Feature 2"],
            price: "$99.99"
        };
    }

    private async generateProductScript(product: any, style: string, duration: number) {
        const prompt = `Write a ${duration} second ${style} video script for a product named "${product.name}".
        Features: ${product.features.join(', ')}.
        Description: ${product.description}.
        Tone: Enthusiastic and professional.
        Format: Just the spoken text, no scene directions.`;

        try {
            return await generateText(prompt, 'You are a professional marketing scriptwriter.');
        } catch (error) {
            console.error('LLM generation failed, using fallback script');
            return `Check out ${product.name}! It features ${product.features[0]}. It is absolutely amazing!`;
        }
    }

    private async createVideoLocal(profile: any, script: string) {
        try {
            const response = await axios.post(`${this.localAiUrl}/avatar/generate`, {
                avatar_id: profile.avatar_id,
                script: script,
                voice_id: profile.voice_settings
            });
            return response.data;
        } catch (error: any) {
            console.error('Local AI Service failed:', error.message);
            // Fallback for UI testing if Python server is not running
            return {
                status: 'mock_success',
                video_url: 'https://cdn.pixabay.com/video/2024/02/05/199349-910497559_large.mp4'
            };
        }
    }
}

export const avatarService = new AvatarService();
