// Shared constants for AI Video Maker

import { VideoCategory, Language, ScriptTone } from './types';

// Video Categories
export const VIDEO_CATEGORIES: VideoCategory[] = [
    {
        id: 'mythology',
        name: 'Mythology & Folklore',
        description: 'Ancient myths, legends, and folklore from around the world',
        icon: '⚡',
        defaultTone: 'dramatic',
        recommendedDuration: 180, // 3 minutes
        visualStyle: 'epic',
    },
    {
        id: 'history',
        name: 'History & Documentary',
        description: 'Historical events, documentaries, and educational content',
        icon: '📜',
        defaultTone: 'professional',
        recommendedDuration: 300, // 5 minutes
        visualStyle: 'documentary',
    },
    {
        id: 'adventure',
        name: 'Adventure & Travel',
        description: 'Travel destinations, adventures, and exploration',
        icon: '🗺️',
        defaultTone: 'entertaining',
        recommendedDuration: 240, // 4 minutes
        visualStyle: 'vibrant',
    },
    {
        id: 'nature',
        name: 'Nature & Wildlife',
        description: 'Nature, wildlife, and environmental content',
        icon: '🌿',
        defaultTone: 'inspirational',
        recommendedDuration: 180, // 3 minutes
        visualStyle: 'natural',
    },
    {
        id: 'food',
        name: 'Food & Culinary',
        description: 'Recipes, cooking, and food culture',
        icon: '🍳',
        defaultTone: 'casual',
        recommendedDuration: 120, // 2 minutes
        visualStyle: 'appetizing',
    },
    {
        id: 'technology',
        name: 'Technology & Innovation',
        description: 'Tech reviews, innovations, and digital trends',
        icon: '💻',
        defaultTone: 'professional',
        recommendedDuration: 240, // 4 minutes
        visualStyle: 'modern',
    },
    {
        id: 'education',
        name: 'Education & Tutorial',
        description: 'Educational content, tutorials, and how-to guides',
        icon: '📚',
        defaultTone: 'educational',
        recommendedDuration: 300, // 5 minutes
        visualStyle: 'clear',
    },
    {
        id: 'entertainment',
        name: 'Entertainment & Lifestyle',
        description: 'Entertainment, lifestyle, and pop culture',
        icon: '🎬',
        defaultTone: 'entertaining',
        recommendedDuration: 180, // 3 minutes
        visualStyle: 'dynamic',
    },
    {
        id: 'business',
        name: 'Business & Corporate',
        description: 'Business insights, corporate content, and entrepreneurship',
        icon: '💼',
        defaultTone: 'professional',
        recommendedDuration: 240, // 4 minutes
        visualStyle: 'corporate',
    },
    {
        id: 'health',
        name: 'Health & Wellness',
        description: 'Health tips, wellness, and fitness content',
        icon: '💪',
        defaultTone: 'inspirational',
        recommendedDuration: 180, // 3 minutes
        visualStyle: 'energetic',
    },
    {
        id: 'science',
        name: 'Science & Discovery',
        description: 'Scientific discoveries, research, and explanations',
        icon: '🔬',
        defaultTone: 'educational',
        recommendedDuration: 300, // 5 minutes
        visualStyle: 'scientific',
    },
    {
        id: 'sports',
        name: 'Sports & Fitness',
        description: 'Sports highlights, fitness routines, and athletic content',
        icon: '⚽',
        defaultTone: 'entertaining',
        recommendedDuration: 180, // 3 minutes
        visualStyle: 'action',
    },
];

// Supported Languages
export const SUPPORTED_LANGUAGES: Language[] = [
    { code: 'en', name: 'English', nativeName: 'English' },
    { code: 'es', name: 'Spanish', nativeName: 'Español' },
    { code: 'fr', name: 'French', nativeName: 'Français' },
    { code: 'de', name: 'German', nativeName: 'Deutsch' },
    { code: 'it', name: 'Italian', nativeName: 'Italiano' },
    { code: 'pt', name: 'Portuguese', nativeName: 'Português' },
    { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी' },
    { code: 'zh', name: 'Chinese', nativeName: '中文' },
    { code: 'ja', name: 'Japanese', nativeName: '日本語' },
    { code: 'ko', name: 'Korean', nativeName: '한국어' },
    { code: 'ar', name: 'Arabic', nativeName: 'العربية' },
];

// Script Tones
export const SCRIPT_TONES: { value: ScriptTone; label: string }[] = [
    { value: 'professional', label: 'Professional' },
    { value: 'casual', label: 'Casual' },
    { value: 'dramatic', label: 'Dramatic' },
    { value: 'educational', label: 'Educational' },
    { value: 'entertaining', label: 'Entertaining' },
    { value: 'inspirational', label: 'Inspirational' },
];

// Export Presets
export const EXPORT_PRESETS = {
    youtube: {
        resolution: '1080p' as const,
        frameRate: 30 as const,
        format: 'mp4' as const,
        codec: 'h264' as const,
        aspectRatio: '16:9' as const,
    },
    instagram_feed: {
        resolution: '1080p' as const,
        frameRate: 30 as const,
        format: 'mp4' as const,
        codec: 'h264' as const,
        aspectRatio: '1:1' as const,
    },
    instagram_story: {
        resolution: '1080p' as const,
        frameRate: 30 as const,
        format: 'mp4' as const,
        codec: 'h264' as const,
        aspectRatio: '9:16' as const,
    },
    facebook: {
        resolution: '1080p' as const,
        frameRate: 30 as const,
        format: 'mp4' as const,
        codec: 'h264' as const,
        aspectRatio: '16:9' as const,
    },
    tiktok: {
        resolution: '1080p' as const,
        frameRate: 30 as const,
        format: 'mp4' as const,
        codec: 'h264' as const,
        aspectRatio: '9:16' as const,
    },
};

// Subtitle Style Presets
export const SUBTITLE_PRESETS = {
    youtube: {
        fontFamily: 'Arial',
        fontSize: 24,
        fontWeight: 700,
        color: '#FFFFFF',
        outlineColor: '#000000',
        outlineWidth: 2,
        backgroundColor: '#000000',
        backgroundOpacity: 0.7,
        position: 'bottom' as const,
        animation: 'fade' as const,
    },
    netflix: {
        fontFamily: 'Netflix Sans',
        fontSize: 28,
        fontWeight: 400,
        color: '#FFFFFF',
        outlineColor: '#000000',
        outlineWidth: 1,
        position: 'bottom' as const,
        animation: 'none' as const,
    },
    tiktok: {
        fontFamily: 'Montserrat',
        fontSize: 36,
        fontWeight: 800,
        color: '#FFFFFF',
        outlineColor: '#000000',
        outlineWidth: 3,
        position: 'center' as const,
        animation: 'typewriter' as const,
    },
    minimal: {
        fontFamily: 'Helvetica',
        fontSize: 20,
        fontWeight: 400,
        color: '#FFFFFF',
        position: 'bottom' as const,
        animation: 'none' as const,
    },
};

// Keyboard Shortcuts
export const KEYBOARD_SHORTCUTS = {
    playPause: 'Space',
    save: 'Ctrl+S',
    undo: 'Ctrl+Z',
    redo: 'Ctrl+Y',
    cut: 'Ctrl+X',
    copy: 'Ctrl+C',
    paste: 'Ctrl+V',
    delete: 'Delete',
    zoomIn: '+',
    zoomOut: '-',
    skipForward: 'ArrowRight',
    skipBackward: 'ArrowLeft',
    toggleFullscreen: 'F',
    export: 'Ctrl+E',
};

// API Endpoints
export const API_ENDPOINTS = {
    // Script
    generateScript: '/api/script/generate',
    analyzeScript: '/api/script/analyze',
    translateScript: '/api/script/translate',

    // Media
    searchMedia: '/api/media/search',
    searchPexels: '/api/media/pexels',
    searchPixabay: '/api/media/pixabay',
    searchUnsplash: '/api/media/unsplash',
    uploadMedia: '/api/media/upload',

    // Audio
    searchAudio: '/api/audio/search',
    generateTTS: '/api/audio/tts',
    uploadAudio: '/api/audio/upload',

    // Export
    startExport: '/api/export/render',
    exportStatus: '/api/export/status',
    downloadExport: '/api/export/download',
    uploadToSocial: '/api/export/upload',

    // Project
    saveProject: '/api/project/save',
    loadProject: '/api/project',
    listProjects: '/api/project/list',
    deleteProject: '/api/project',
    getVersions: '/api/project/versions',
};

// Default Values
export const DEFAULT_PROJECT_SETTINGS = {
    resolution: '1080p' as const,
    frameRate: 30 as const,
    aspectRatio: '16:9' as const,
    audioSettings: {
        masterVolume: 100,
        audioDucking: true,
        duckingAmount: 30,
        normalization: true,
    },
};

export const DEFAULT_CLIP_DURATION = 5; // seconds
export const DEFAULT_TRANSITION_DURATION = 0.5; // seconds
export const WORDS_PER_MINUTE = 150; // for reading time calculation
export const AUTO_SAVE_INTERVAL = 120000; // 2 minutes in milliseconds

// Media Search Limits
export const MEDIA_SEARCH_LIMITS = {
    pexels: 200, // requests per hour
    pixabay: 5000, // requests per hour
    unsplash: 50, // requests per hour
};

// File Upload Limits
export const UPLOAD_LIMITS = {
    maxFileSize: 500 * 1024 * 1024, // 500 MB
    maxVideoDuration: 600, // 10 minutes
    allowedVideoFormats: ['mp4', 'mov', 'avi', 'webm', 'mkv'],
    allowedImageFormats: ['jpg', 'jpeg', 'png', 'webp', 'gif'],
    allowedAudioFormats: ['mp3', 'wav', 'aac', 'm4a', 'ogg'],
};

// Timeline Configuration
export const TIMELINE_CONFIG = {
    minZoom: 0.1,
    maxZoom: 10,
    defaultZoom: 1,
    trackHeight: 60,
    rulerHeight: 30,
    snapThreshold: 0.1, // seconds
    minClipDuration: 0.1, // seconds
};

// Helper Functions
export function generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}
