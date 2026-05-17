# 🎬 Video Explainer - Setup & Usage Guide

## Quick Setup

### 1. Install Python (One-time)

If you don't have Python installed:
1. Visit: https://www.python.org/downloads/
2. Download Python 3.8 or higher
3. **IMPORTANT:** During installation, check "Add Python to PATH"
4. Click Install

### 2. Launch from AI Video Maker

Once Python is installed:

1. **Start your backend & frontend** (as you normally do):
   ```bash
   # Terminal 1 - Backend
   cd backend && npm run dev
   
   # Terminal 2 - Frontend  
   cd frontend && npm run dev
   ```

2. **Open AI Video Maker** at http://localhost:5173

3. **Click the "🎬 Video Explainer" button** in the top header

   That's it! The app will:
   - Detect if Video Explainer is running
   - Launch it automatically if needed
   - Open it in a new window

### 3. Alternative: Direct Launch

You can also launch it directly by running this file:
```
C:\AI-Video Maker\recap-builder\launch-explainer.bat
```

This will:
- Check/install Python dependencies
- Start Streamlit server on port 8501
- Open in browser automatically

---

## Features

Once Video Explainer is open, you can:

### 📹 Input Source
- **YouTube URL** - Paste YouTube link (instant analysis, no download)
- **Upload Video** - Upload MP4, AVI, MOV, MKV, FLV, WMV files

### 🤖 Analysis Options
- **Analysis Type:**
  - Comprehensive (full script with timeline)
  - Summary (quick overview)
  - Key Points (top moments)
  - Tutorial (step-by-step guide)
  - Documentary (narrative style)

- **Output Format:**
  - Narrative (chronological story)
  - Documentary (educational)
  - Tutorial (instructional)
  - Highlights (fast-paced)
  - Analytical (deep breakdown)

- **Language:** 10 languages supported
  - English, Spanish, French, German, Italian
  - Portuguese, Russian, Japanese, Chinese, Korean

### 📝 Custom Script
- Override AI analysis with your own script
- Provide custom editing instructions

### 🎬 Editing
- Add title cards between segments
- Add chapter numbers
- Choose export quality (low/medium/high/ultra)

---

## Requirements

### Must Have
- ✅ Python 3.8+ (with PATH configured)
- ✅ FFmpeg (for video processing)
- ✅ Gemini API Key (free tier available)

### Nice to Have
- ⚙️ Ollama (for local AI, optional)
- 🌐 Fast internet (for YouTube downloads)

---

## Getting Requirements

### Python
https://www.python.org/downloads/
- Download Python 3.8+
- Check "Add Python to PATH"

### FFmpeg
https://ffmpeg.org/download.html
- Windows: Download executable, add to PATH
- macOS: `brew install ffmpeg`
- Linux: `sudo apt-get install ffmpeg`

**To verify FFmpeg is installed:**
```bash
ffmpeg -version
```

### Gemini API Key
https://ai.google.dev
1. Click "Get API Key"
2. Create or select project
3. Generate API key
4. Paste into Video Explainer app

### Ollama (Optional)
https://ollama.ai
- Download and install
- Run: `ollama serve`
- Pull a model: `ollama pull llama2`

---

## Troubleshooting

### Issue: "Python not found"
**Solution:**
1. Install Python from https://www.python.org/
2. During installation, **CHECK "Add Python to PATH"**
3. Restart your computer
4. Try again

### Issue: "FFmpeg not found"
**Solution:**
1. Install FFmpeg from https://ffmpeg.org/download.html
2. Add to system PATH
3. Verify: `ffmpeg -version`

### Issue: "Streamlit command not found"
**Solution:**
1. Run: `python -m pip install streamlit`
2. Run: `launch-explainer.bat` again

### Issue: "Failed to connect to http://localhost:8501"
**Solution:**
1. Wait 10-30 seconds for Streamlit to start
2. Try clicking "Video Explainer" button again
3. Or manually run `launch-explainer.bat`

### Issue: "Gemini API key invalid"
**Solution:**
1. Visit https://ai.google.dev
2. Generate a new API key
3. Make sure key is not expired
4. No accidental spaces/characters

### Issue: "Video upload timeout"
**Solution:**
1. Use YouTube URL instead (faster, no download)
2. Try a shorter video first
3. Check internet connection
4. Wait and try again

---

## Usage Flow

### Example 1: Quick YouTube Analysis
```
1. Click "🎬 Video Explainer" button in AI Video Maker
2. Paste YouTube URL
3. Select "Summary" analysis type
4. Choose language
5. Click "🚀 Analyze & Create Video"
6. Done! Download script and video
```

### Example 2: Tutorial Creation
```
1. Upload your tutorial video (or YouTube link)
2. Select "Tutorial" analysis type
3. Format: "Tutorial"
4. Language: Your preference
5. Check "Add title cards"
6. Export quality: "High"
7. Click generate
8. Download edited tutorial video
```

### Example 3: International Content
```
1. Upload video
2. Analysis: "Documentary"
3. Format: "Documentary"
4. Language: "Español" (or any language)
5. Generate
6. Get Spanish narration + edited video
```

---

## Processing Times

| Video Length | YouTube | Uploaded | With Editing |
|-------------|---------|----------|-------------|
| 5 min | 1-2 min | 2-3 min | 5-8 min |
| 15 min | 2-4 min | 3-5 min | 8-12 min |
| 30 min | 3-6 min | 5-8 min | 12-18 min |
| 60 min | 5-10 min | 8-15 min | 18-30 min |

---

## Files Location

```
C:\AI-Video Maker\
├── recap-builder/
│   ├── video_explainer.py          ← Main app
│   ├── recap_builder.py            ← Recap tool
│   ├── launch-explainer.bat        ← Windows launcher
│   ├── requirements_full.txt       ← Python dependencies
│   └── VIDEO_EXPLAINER_GUIDE.md    ← Detailed docs
│
├── backend/
│   └── src/
│       └── routes/
│           └── explainer.routes.ts ← Backend integration
│
└── frontend/
    └── src/
        └── App.tsx                 ← "Video Explainer" button
```

---

## How It Works

### When You Click "Video Explainer"

```
React App (http://localhost:5173)
    ↓
    Calls: POST /api/explainer/launch
    ↓
Backend (http://localhost:3000)
    ↓
    Spawns: streamlit run video_explainer.py
    ↓
Streamlit Server (http://localhost:8501)
    ↓
    Opens in new window
    ↓
User can:
- Upload/paste YouTube video
- Select analysis type & language
- Generate script & edited video
- Download files
```

---

## Next Steps

1. **Install Python** - https://www.python.org/
2. **Install FFmpeg** - https://ffmpeg.org/
3. **Get Gemini API Key** - https://ai.google.dev
4. **Start AI Video Maker** - `npm run dev` (backend & frontend)
5. **Click "🎬 Video Explainer"** button in header
6. **Start creating!** 🎬

---

## Support

- **Video Explainer Docs:** See `VIDEO_EXPLAINER_GUIDE.md`
- **Gemini API Docs:** https://ai.google.dev/docs
- **Streamlit Docs:** https://docs.streamlit.io/
- **FFmpeg Docs:** https://ffmpeg.org/documentation.html

---

**Ready? Click "🎬 Video Explainer" in your AI Video Maker app! 🚀**
