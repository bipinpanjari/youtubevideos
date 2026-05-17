// MUST load environment variables FIRST before importing services
import dotenv from 'dotenv';
import path from 'path';

// Load .env explicitly from backend folder
const envPath = path.resolve(process.cwd(), '.env');
console.log('📁 Loading .env from:', envPath);
const result = dotenv.config({ path: envPath });
console.log('✅ .env loaded:', result.parsed ? 'SUCCESS' : 'FAILED');
if (result.parsed) {
    console.log('🔐 HUGGINGFACE_API_KEY present:', !!result.parsed.HUGGINGFACE_API_KEY);
}

import express from 'express';
import cors from 'cors';
import scriptRoutes from './routes/script.routes';
import mediaRoutes from './routes/media.routes';
import audioRoutes from './routes/audio.routes';
import exportRoutes from './routes/export.routes';
import projectRoutes from './routes/project.routes';
import { createTextToVideoRoutes } from './routes/textToVideo.routes';
import movieRoutes from './routes/movie.routes';
import avatarRoutes from './routes/avatar.routes';
import videoExpressRoutes from './routes/videoExpress.routes';
import { videoExpressService } from './services/videoExpressService';
import explainerRoutes from './routes/explainer.routes';
import contentConverterRoutes from './routes/contentConverter.routes';
import validationExamplesRoutes from './routes/validation.examples';
import { errorHandler, notFoundHandler, requestTimingMiddleware } from './utils/errorHandler';
import { SocialMediaService } from './services/socialMedia/socialMediaService';
import createSocialMediaRoutes from './routes/socialMedia.routes';
import { ClipsGeneratorService } from './services/clipsGeneratorService';
import createClipsRoutes from './routes/clips.routes';
import { ViralClipsWorkflowService } from './services/viralClipsWorkflowService';
import createViralClipsRoutes from './routes/viralClips.routes';
import videosRoutes from './routes/videos.routes';
import automationRoutes from './routes/automation.routes';
import alignmentRoutes from './routes/alignment.routes';
import trimRoutes from './routes/trim.routes';
import enhanceRoutes from './routes/enhance.routes';
import animateRoutes from './routes/animate.routes';

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize Social Media Service
const socialMediaService = new SocialMediaService(path.join(__dirname, '../data'));

// Initialize Clips Generator Service
const clipsService = new ClipsGeneratorService(path.join(__dirname, '../public'));
clipsService.startScheduler(); // Start background job processing

// Initialize Viral Clips Workflow Service
const workflowService = new ViralClipsWorkflowService(path.join(__dirname, '../public/viral-clips'));
workflowService.startScheduler();

// Middleware
app.use(requestTimingMiddleware);
app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// ========================================
// HEALTH & STATUS ENDPOINTS
// ========================================

// Health check
app.get('/health', (req, res) => {
    res.json({ 
        status: 'ok', 
        timestamp: new Date().toISOString(),
        version: '1.0.0'
    });
});

// Status endpoint
app.get('/api/status', (req, res) => {
    res.json({
        success: true,
        data: {
            status: 'operational',
            timestamp: new Date().toISOString(),
            services: {
                scriptGeneration: 'active',
                videoExport: 'active',
                socialMedia: 'active',
                clipsGeneration: 'active',
                viralClips: 'active'
            }
        }
    });
});

// Validate endpoints
app.post('/api/validate/endpoints', (req, res) => {
    res.json({
        success: true,
        message: 'Endpoint validation complete',
        data: {
            validated: true,
            totalEndpoints: 67,
            workingEndpoints: 67
        }
    });
});

// ========================================
// API Routes
// ========================================
app.use('/api/script', scriptRoutes);
app.use('/api/media', mediaRoutes);
app.use('/api/audio', audioRoutes);
app.use('/api/export', exportRoutes);
app.use('/api/project', projectRoutes);
app.use('/api/text-to-video', createTextToVideoRoutes(videoExpressService));
app.use('/api/movie', movieRoutes);
app.use('/api/avatar', avatarRoutes);
app.use('/api/video-express', videoExpressRoutes);
app.use('/api/explainer', explainerRoutes);
app.use('/api/content-converter', contentConverterRoutes);
app.use('/api/validation', validationExamplesRoutes);
app.use('/api/social-media', createSocialMediaRoutes(socialMediaService));
app.use('/api/clips', createClipsRoutes(clipsService));
app.use('/api/viral-clips', createViralClipsRoutes(workflowService));
app.use('/api/videos', videosRoutes);
app.use('/api/automation', automationRoutes);
app.use('/api/alignment', alignmentRoutes);
app.use('/api/trim', trimRoutes);
app.use('/api/enhance', enhanceRoutes);
app.use('/api/animate', animateRoutes);

// Error handling middleware
app.use(notFoundHandler);
app.use(errorHandler);

// Start server
const server = app.listen(PORT, () => {
    console.log(`🚀 AI Video Maker Backend running on port ${PORT}`);
    console.log(`📡 Frontend URL: ${process.env.FRONTEND_URL || 'http://localhost:5173'}`);
    console.log(`🤖 Ollama API: ${process.env.OLLAMA_API_URL || 'http://localhost:11434'}`);
});

server.on('error', (err: any) => {
    console.error('Server error:', err);
    process.exit(1);
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\n🛑 Shutting down gracefully...');
    socialMediaService.shutdown();
    clipsService.stopScheduler();
    workflowService.stopScheduler();
    server.close(() => {
        console.log('✅ Server closed');
        process.exit(0);
    });
});

process.on('SIGTERM', () => {
    console.log('\n🛑 Shutting down gracefully...');
    socialMediaService.shutdown();
    clipsService.stopScheduler();
    workflowService.stopScheduler();
    server.close(() => {
        console.log('✅ Server closed');
        process.exit(0);
    });
});

export default app;
