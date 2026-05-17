// Shared TypeScript types for AI Video Maker

export interface Project {
    id: string;
    metadata: ProjectMetadata;
    script: Script;
    timeline: Timeline;
    settings: ProjectSettings;
    createdAt: Date;
    updatedAt: Date;
}

export interface ProjectMetadata {
    title: string;
    category: VideoCategory;
    duration: number; // in seconds
    language: Language;
    description?: string;
}

export interface Script {
    language: Language;
    fullText: string;
    sentences: Sentence[];
}

export interface Sentence {
    id: string;
    text: string;
    keywords: string[];
    visualConcepts: string[];
    duration: number; // estimated reading time in seconds
    startTime: number; // position in timeline
    clipId?: string; // linked timeline clip
}

export interface Timeline {
    tracks: Track[];
    duration: number;
    playheadPosition: number;
    zoom: number;
}

export interface Track {
    id: string;
    type: TrackType;
    name: string;
    clips: Clip[];
    muted: boolean;
    locked: boolean;
    volume: number; // 0-100
}

export type TrackType = 'video' | 'audio' | 'subtitle';

export interface Clip {
    id: string;
    trackId: string;
    type: ClipType;
    startTime: number; // position in timeline (seconds)
    duration: number; // clip duration (seconds)
    trimStart: number; // trim from original media (seconds)
    trimEnd: number; // trim from original media (seconds)
    speed: number; // playback speed multiplier (0.5 - 3.0)
    volume: number; // 0-100 (for audio/video clips)
    fadeIn: number; // fade in duration (seconds)
    fadeOut: number; // fade out duration (seconds)
    transition?: Transition;
    effects: Effect[];
    media?: MediaAsset;
    subtitle?: SubtitleData;
}

export type ClipType = 'video' | 'image' | 'audio' | 'subtitle';

export interface MediaAsset {
    id: string;
    type: 'video' | 'image' | 'audio';
    url: string;
    thumbnailUrl?: string;
    source: MediaSource;
    sourceId: string;
    duration?: number; // for videos/audio
    width?: number;
    height?: number;
    keywords: string[];
    relevanceScore?: number;
}

export type MediaSource = 'pexels' | 'pixabay' | 'unsplash' | 'upload' | 'generated';

export interface Transition {
    type: TransitionType;
    duration: number; // seconds
}

export type TransitionType = 'cut' | 'fade' | 'dissolve' | 'slide-left' | 'slide-right' | 'slide-up' | 'slide-down' | 'zoom-in' | 'zoom-out';

export interface Effect {
    type: EffectType;
    intensity: number; // 0-100
    parameters?: Record<string, any>;
}

export type EffectType =
    | 'brightness'
    | 'contrast'
    | 'saturation'
    | 'blur'
    | 'sharpen'
    | 'vintage'
    | 'cinematic'
    | 'black-white'
    | 'sepia'
    | 'ken-burns'
    | 'stabilization';

export interface SubtitleData {
    text: string;
    style: SubtitleStyle;
}

export interface SubtitleStyle {
    fontFamily: string;
    fontSize: number;
    fontWeight: number;
    color: string;
    outlineColor?: string;
    outlineWidth?: number;
    shadowColor?: string;
    shadowBlur?: number;
    backgroundColor?: string;
    backgroundOpacity?: number;
    position: 'top' | 'center' | 'bottom';
    animation?: 'none' | 'fade' | 'slide' | 'typewriter';
}

export interface ProjectSettings {
    resolution: Resolution;
    frameRate: FrameRate;
    aspectRatio: AspectRatio;
    audioSettings: AudioSettings;
}

export type Resolution = '720p' | '1080p' | '4K';
export type FrameRate = 24 | 30 | 60;
export type AspectRatio = '16:9' | '9:16' | '1:1' | '4:5';

export interface AudioSettings {
    masterVolume: number; // 0-100
    audioDucking: boolean;
    duckingAmount: number; // 0-100
    normalization: boolean;
}

export interface ExportSettings {
    resolution: Resolution;
    frameRate: FrameRate;
    format: VideoFormat;
    codec: VideoCodec;
    quality: QualityPreset;
    aspectRatio: AspectRatio;
    bitrate?: number; // kbps
    destination: ExportDestination;
}

export type VideoFormat = 'mp4' | 'webm' | 'mov';
export type VideoCodec = 'h264' | 'h265' | 'vp9';
export type QualityPreset = 'low' | 'medium' | 'high' | 'maximum';
export type ExportDestination = 'download' | 'youtube' | 'facebook' | 'instagram';

export interface ExportJob {
    id: string;
    projectId: string;
    settings: ExportSettings;
    status: ExportStatus;
    progress: number; // 0-100
    currentFrame?: number;
    totalFrames?: number;
    estimatedTimeRemaining?: number; // seconds
    outputUrl?: string;
    error?: string;
    createdAt: Date;
    completedAt?: Date;
}

export type ExportStatus = 'queued' | 'processing' | 'completed' | 'failed' | 'cancelled';

export interface VideoCategory {
    id: string;
    name: string;
    description: string;
    icon: string;
    defaultTone: ScriptTone;
    recommendedDuration: number; // seconds
    visualStyle: string;
}

export type ScriptTone = 'professional' | 'casual' | 'dramatic' | 'educational' | 'entertaining' | 'inspirational';

export interface Language {
    code: string;
    name: string;
    nativeName: string;
}

export interface ScriptGenerationRequest {
    prompt: string;
    category: string;
    language: string;
    tone: ScriptTone;
    duration: number; // target duration in seconds
    model?: string; // Ollama model name
}

export interface ScriptGenerationResponse {
    script: string;
    sentences: Sentence[];
    estimatedDuration: number;
}

export interface MediaSearchRequest {
    query: string;
    type: 'video' | 'image' | 'both';
    sources: MediaSource[];
    minDuration?: number;
    maxDuration?: number;
    orientation?: 'landscape' | 'portrait' | 'square';
    minResolution?: string;
}

export interface MediaSearchResponse {
    results: MediaAsset[];
    totalResults: number;
    source: MediaSource;
}

export interface SocialMediaUpload {
    platform: 'youtube' | 'facebook' | 'instagram';
    title: string;
    description: string;
    tags?: string[];
    privacy?: 'public' | 'private' | 'unlisted';
    thumbnailUrl?: string;
    scheduledTime?: Date;
}

export interface SocialMediaCredentials {
    platform: 'youtube' | 'facebook' | 'instagram';
    accessToken: string;
    refreshToken?: string;
    expiresAt?: Date;
}

// API Response types
export interface ApiResponse<T> {
    success: boolean;
    data?: T;
    error?: string;
    message?: string;
}

export interface PaginatedResponse<T> {
    items: T[];
    total: number;
    page: number;
    pageSize: number;
    hasMore: boolean;
}
