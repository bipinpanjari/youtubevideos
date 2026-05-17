/**
 * Text-to-Speech Service
 * Supports Web Speech API (browser), Google Cloud TTS, and future Coqui TTS
 */

export interface VoiceProfile {
    engine: 'web' | 'google' | 'coqui';
    voiceId: string;
    gender: 'male' | 'female';
    age: 'child' | 'young' | 'adult' | 'elderly';
    accent: string;
    pitch: number; // -10 to 10
    speed: number; // 0.5 to 2.0
    emotion: string;
}

export interface TTSRequest {
    text: string;
    voiceProfile: VoiceProfile;
    emotion?: string;
}

export interface TTSResponse {
    audioUrl: string;
    duration: number;
    format: 'mp3' | 'wav' | 'webm';
}

/**
 * Web Speech API TTS (Browser-based, free, works immediately)
 */
export class WebSpeechTTS {
    private synthesis: SpeechSynthesis;
    private voices: SpeechSynthesisVoice[] = [];

    constructor() {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
            this.synthesis = window.speechSynthesis;
            this.loadVoices();
        } else {
            throw new Error('Web Speech API not supported');
        }
    }

    private loadVoices() {
        this.voices = this.synthesis.getVoices();

        if (this.voices.length === 0) {
            // Voices might load asynchronously
            this.synthesis.onvoiceschanged = () => {
                this.voices = this.synthesis.getVoices();
            };
        }
    }

    async generate(request: TTSRequest): Promise<TTSResponse> {
        return new Promise((resolve, reject) => {
            const utterance = new SpeechSynthesisUtterance(request.text);

            // Select voice
            const voice = this.selectVoice(request.voiceProfile);
            if (voice) {
                utterance.voice = voice;
            }

            // Set parameters
            utterance.pitch = this.mapPitch(request.voiceProfile.pitch);
            utterance.rate = request.voiceProfile.speed;
            utterance.volume = 1.0;

            // Record audio (requires MediaRecorder)
            const audioChunks: Blob[] = [];
            let mediaRecorder: MediaRecorder | null = null;

            // Create audio context to capture speech
            const audioContext = new AudioContext();
            const destination = audioContext.createMediaStreamDestination();

            // Start recording
            mediaRecorder = new MediaRecorder(destination.stream);
            mediaRecorder.ondataavailable = (event) => {
                audioChunks.push(event.data);
            };

            mediaRecorder.onstop = () => {
                const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
                const audioUrl = URL.createObjectURL(audioBlob);

                resolve({
                    audioUrl,
                    duration: this.estimateDuration(request.text, request.voiceProfile.speed),
                    format: 'webm'
                });
            };

            utterance.onend = () => {
                mediaRecorder?.stop();
                audioContext.close();
            };

            utterance.onerror = (event) => {
                reject(new Error(`Speech synthesis failed: ${event.error}`));
            };

            mediaRecorder.start();
            this.synthesis.speak(utterance);
        });
    }

    private selectVoice(profile: VoiceProfile): SpeechSynthesisVoice | null {
        // Try to find matching voice
        const genderMatch = this.voices.filter(v =>
            v.name.toLowerCase().includes(profile.gender)
        );

        if (genderMatch.length > 0) {
            // Prefer voices with matching accent
            const accentMatch = genderMatch.find(v =>
                v.lang.toLowerCase().includes(profile.accent.toLowerCase())
            );
            return accentMatch || genderMatch[0];
        }

        return this.voices[0] || null;
    }

    private mapPitch(pitch: number): number {
        // Map -10 to 10 range to 0 to 2 range
        return 1 + (pitch / 10);
    }

    private estimateDuration(text: string, speed: number): number {
        const words = text.split(/\s+/).length;
        const baseRate = 150; // words per minute
        const adjustedRate = baseRate * speed;
        return (words / adjustedRate) * 60;
    }

    getAvailableVoices(): SpeechSynthesisVoice[] {
        return this.voices;
    }

    cancel() {
        this.synthesis.cancel();
    }
}

/**
 * TTS Manager - Orchestrates different TTS engines
 */
export class TTSManager {
    private webSpeech: WebSpeechTTS | null = null;
    private audioCache = new Map<string, TTSResponse>();

    constructor() {
        try {
            this.webSpeech = new WebSpeechTTS();
        } catch (error) {
            console.warn('Web Speech API not available');
        }
    }

    async generateSpeech(request: TTSRequest): Promise<TTSResponse> {
        // Check cache
        const cacheKey = this.getCacheKey(request);
        if (this.audioCache.has(cacheKey)) {
            return this.audioCache.get(cacheKey)!;
        }

        let result: TTSResponse;

        // Use appropriate engine
        switch (request.voiceProfile.engine) {
            case 'web':
                if (!this.webSpeech) {
                    throw new Error('Web Speech API not available');
                }
                result = await this.webSpeech.generate(request);
                break;

            case 'google':
                // TODO: Implement Google Cloud TTS
                throw new Error('Google Cloud TTS not yet implemented');

            case 'coqui':
                // TODO: Implement Coqui TTS
                throw new Error('Coqui TTS not yet implemented');

            default:
                throw new Error(`Unknown TTS engine: ${request.voiceProfile.engine}`);
        }

        // Cache result
        this.audioCache.set(cacheKey, result);

        return result;
    }

    private getCacheKey(request: TTSRequest): string {
        return `${request.voiceProfile.engine}_${request.voiceProfile.voiceId}_${request.text}_${request.emotion || 'neutral'}`;
    }

    clearCache() {
        this.audioCache.clear();
    }

    getAvailableVoices(engine: 'web' | 'google' | 'coqui' = 'web') {
        switch (engine) {
            case 'web':
                return this.webSpeech?.getAvailableVoices() || [];
            default:
                return [];
        }
    }
}

// Default voice profiles for common character types
export const DEFAULT_VOICE_PROFILES: Record<string, Partial<VoiceProfile>> = {
    male_adult: {
        gender: 'male',
        age: 'adult',
        pitch: 0,
        speed: 1.0
    },
    female_adult: {
        gender: 'female',
        age: 'adult',
        pitch: 2,
        speed: 1.0
    },
    male_young: {
        gender: 'male',
        age: 'young',
        pitch: 3,
        speed: 1.1
    },
    female_young: {
        gender: 'female',
        age: 'young',
        pitch: 5,
        speed: 1.1
    },
    male_elderly: {
        gender: 'male',
        age: 'elderly',
        pitch: -2,
        speed: 0.9
    },
    female_elderly: {
        gender: 'female',
        age: 'elderly',
        pitch: 0,
        speed: 0.9
    }
};
