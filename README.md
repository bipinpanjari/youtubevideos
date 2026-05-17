# AI Video Generation Tool

A comprehensive web-based AI-powered video generation tool that automates the process of creating engaging videos from text prompts or scripts.

## 🎯 Features

- **AI Script Generation**: Generate video scripts using Ollama (local AI) in 12+ languages
- **Smart Video Matching**: Automatically find and match stock footage from Pexels, Pixabay, and Unsplash
- **Professional Timeline Editor**: Multi-track timeline with drag-and-drop, transitions, and effects
- **Audio Management**: Background music, voiceover recording, text-to-speech, and audio mixing
- **Subtitle System**: Auto-generated subtitles with customizable styles (YouTube, Netflix, TikTok)
- **Advanced Export**: Multiple resolutions (720p, 1080p, 4K), formats, and aspect ratios
- **🔥 Auto Social Media Posting**: Post to YouTube, Instagram, TikTok, & Twitter/X with scheduled posting
- **Secure Account Management**: OAuth 2.0 authentication for all platforms
- **Project Management**: Auto-save, version history, and project import/export

## 📋 Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v18 or higher) - [Download here](https://nodejs.org/)
- **Ollama** (for AI script generation) - [Download here](https://ollama.ai/)
- **MongoDB** (for project storage) - [Download here](https://www.mongodb.com/try/download/community)
- **Redis** (for job queue) - [Download here](https://redis.io/download/)
- **FFmpeg** (for video processing) - [Download here](https://ffmpeg.org/download.html)

## 🔑 API Keys Required

You'll need to obtain free API keys from:

1. **Pexels**: https://www.pexels.com/api/
2. **Pixabay**: https://pixabay.com/api/docs/
3. **Unsplash**: https://unsplash.com/developers
4. **YouTube** (optional): https://console.cloud.google.com/
5. **Facebook** (optional): https://developers.facebook.com/

## 🚀 Quick Start

### 1. Clone and Install

```bash
# Navigate to project directory
cd AI-Video\ Maker

# Install frontend dependencies
cd frontend
npm install

# Install backend dependencies
cd ../backend
npm install
```

### 2. Configure Environment Variables

```bash
# Copy the example environment file
cp .env.example .env

# Edit .env and add your API keys
# Use any text editor to fill in the values
```

### 3. Start Ollama

```bash
# Pull a model (choose one)
ollama pull llama2
# or
ollama pull mistral
# or
ollama pull llama3

# Ollama should now be running at http://localhost:11434
```

### 4. Start MongoDB and Redis

```bash
# Start MongoDB (in a new terminal)
mongod

# Start Redis (in another terminal)
redis-server
```

### 5. Run the Application

```bash
# Terminal 1: Start backend server
cd backend
npm run dev

# Terminal 2: Start frontend development server
cd frontend
npm run dev
```

The application will be available at:
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3000

## 📁 Project Structure

```
AI-Video Maker/
├── frontend/                 # React + TypeScript + Vite
│   ├── src/
│   │   ├── components/      # UI components
│   │   │   ├── Canvas/      # Video preview
│   │   │   ├── Timeline/    # Multi-track timeline
│   │   │   ├── ScriptEditor/# Script generation & editing
│   │   │   ├── MediaLibrary/# Video/image search
│   │   │   ├── Audio/       # Audio management
│   │   │   ├── Subtitles/   # Subtitle editor
│   │   │   ├── Effects/     # Transitions & filters
│   │   │   └── Export/      # Export & upload
│   │   ├── services/        # API clients
│   │   ├── store/           # Zustand state management
│   │   ├── utils/           # Helper functions
│   │   └── App.tsx          # Main app component
│   └── package.json
├── backend/                  # Node.js + Express
│   ├── src/
│   │   ├── routes/          # API endpoints
│   │   ├── services/        # Business logic
│   │   ├── workers/         # Background jobs
│   │   └── server.ts        # Express server
│   └── package.json
├── shared/                   # Shared types & constants
└── .env.example             # Environment variables template
```

## 🎨 Usage

### 1. Create a New Project

1. Select a video category (Mythology, History, Technology, etc.)
2. Choose your target language
3. Enter a prompt for AI script generation

### 2. Generate Script

- Click "Generate with AI" to use Ollama
- Or paste your own script
- Script will be automatically split into sentences

### 3. Match Videos

- Each sentence is automatically matched with stock footage
- Review and select from alternative suggestions
- Upload your own media if needed

### 4. Edit Timeline

- Drag clips to reorder
- Trim, speed up/slow down clips
- Add transitions and effects
- Mix audio tracks

### 5. Add Subtitles

- Auto-generate from script
- Choose a style preset
- Customize appearance

### 6. Export

- Select resolution and format
- Export to file or upload directly to social media

## 🛠️ Development

### Frontend Development

```bash
cd frontend
npm run dev      # Start dev server
npm run build    # Build for production
npm run preview  # Preview production build
npm run lint     # Run ESLint
```

### Backend Development

```bash
cd backend
npm run dev      # Start with hot reload
npm run build    # Compile TypeScript
npm start        # Run production build
npm run lint     # Run ESLint
```

## 📦 Building for Production

```bash
# Build frontend
cd frontend
npm run build

# Build backend
cd backend
npm run build

# The built files will be in:
# - frontend/dist/
# - backend/dist/
```

## 🔧 Configuration

### Video Categories

The tool supports 12 pre-configured categories:
- Mythology & Folklore
- History & Documentary
- Adventure & Travel
- Nature & Wildlife
- Food & Culinary
- Technology & Innovation
- Education & Tutorial
- Entertainment & Lifestyle
- Business & Corporate
- Health & Wellness
- Science & Discovery
- Sports & Fitness

### Supported Languages

- English, Spanish, French, German, Italian, Portuguese
- Hindi, Chinese, Japanese, Korean, Arabic

### Export Formats

- **Resolutions**: 720p, 1080p, 4K
- **Frame Rates**: 24fps, 30fps, 60fps
- **Formats**: MP4, WebM, MOV
- **Codecs**: H.264, H.265/HEVC
- **Aspect Ratios**: 16:9, 9:16, 1:1, 4:5

## 🐛 Troubleshooting

### Ollama Connection Error

```bash
# Check if Ollama is running
curl http://localhost:11434/api/tags

# If not running, start Ollama
ollama serve
```

### MongoDB Connection Error

```bash
# Check if MongoDB is running
mongosh

# Start MongoDB if needed
mongod --dbpath /path/to/data
```

### FFmpeg Not Found

```bash
# Install FFmpeg
# Windows: Download from https://ffmpeg.org/download.html
# Mac: brew install ffmpeg
# Linux: sudo apt-get install ffmpeg

# Verify installation
ffmpeg -version
```

### API Rate Limits

- Pexels: 200 requests/hour
- Pixabay: 5,000 requests/hour
- Unsplash: 50 requests/hour

If you hit rate limits, the app will cache results and suggest alternatives.

## 📝 License

This project is licensed under the MIT License.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📧 Support

For issues and questions, please open an issue on GitHub.

---

**Note**: This is a development version. For production deployment, ensure all API keys are secured, enable authentication, and configure proper CORS settings.
