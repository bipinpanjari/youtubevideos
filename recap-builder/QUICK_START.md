# 🎬 Auto-Recap Builder - Quick Start Guide

## Installation (2 minutes)

### Windows
```bash
# 1. Install FFmpeg (required for video processing)
# Download from: https://ffmpeg.org/download.html
# Or use Chocolatey: choco install ffmpeg

# 2. Install Python dependencies
cd recap-builder
pip install -r requirements.txt

# 3. Run the app
streamlit run recap_builder.py
```

### macOS
```bash
# 1. Install FFmpeg
brew install ffmpeg

# 2. Install dependencies
cd recap-builder
pip install -r requirements.txt

# 3. Run
streamlit run recap_builder.py
```

### Linux
```bash
# 1. Install FFmpeg
sudo apt-get install ffmpeg

# 2. Install dependencies
cd recap-builder
pip install -r requirements.txt

# 3. Run
streamlit run recap_builder.py
```

---

## Your First Recap (5 minutes)

### Step 1: Prepare Your Script
Copy this example into a text file:
```
The hero arrives in a mysterious mansion where strange events begin to unfold.

He discovers old photographs hidden in the attic revealing family secrets.

A shadowy figure appears, leading to a tense confrontation in the study.

The truth is finally revealed through an unexpected letter from the past.

Our protagonist must choose between vengeance and forgiveness.
```

### Step 2: Start the App
```bash
streamlit run recap_builder.py
```
Your browser will open to `http://localhost:8501`

### Step 3: Upload & Configure
1. Upload your video file (MP4 recommended)
2. Paste your script into the text area
3. Use default settings (simple mode, 15-minute target)
4. Leave voiceover empty for first test

### Step 4: Generate
Click "🚀 Generate Recap Video" and wait

### Step 5: Download
Once complete, click "⬇️ Download Recap Video"

---

## Settings Quick Reference

| Setting | Value | Effect |
|---------|-------|--------|
| **Sensitivity** | 20 | More cuts (action) |
| **Sensitivity** | 27 | Balanced (default) |
| **Sensitivity** | 35 | Fewer cuts (dialog) |
| **Duration** | 300s | 5 min recap |
| **Duration** | 900s | 15 min recap (default) |
| **Duration** | 1800s | 30 min recap |
| **AI Matching** | OFF | Fast (1x speed) |
| **AI Matching** | ON | Slow (3-5x speed) |

---

## Common Scenarios

### Scenario 1: Quick Test (10 min)
- Use simple mode (AI OFF)
- Target duration: 5-10 minutes
- Upload a short clip (<30 min)
- Expected time: 2-3 minutes

### Scenario 2: Full Movie (30 min)
- Use simple mode initially
- Target duration: 10-15 minutes
- Full-length movie (1.5-2 hours)
- Expected time: 15-25 minutes

### Scenario 3: Precise Results (45 min)
- Use AI matching (ON)
- Provide Gemini API key
- Better thematic accuracy
- Expected time: 30-45 minutes

### Scenario 4: With Voiceover (35 min)
- Simple mode recommended
- Prepare voiceover audio (MP3)
- Audio length: ~10-15 minutes
- Expected time: 20-30 minutes

---

## Troubleshooting Quick Fixes

**App won't start**
```bash
# Reinstall Streamlit
pip install --upgrade streamlit

# Try again
streamlit run recap_builder.py
```

**"FFmpeg not found"**
- Install from: https://ffmpeg.org/download.html
- Windows: Add to PATH

**"Clip extraction failed"**
- Convert video: `ffmpeg -i input.mp4 -c:v libx264 output.mp4`
- Try different video file

**Out of memory**
- Close other apps
- Use shorter video
- Reduce target duration

**Takes too long**
- Use simple mode (AI OFF)
- Increase sensitivity threshold
- Process shorter video

---

## What You Get

✅ **Full-featured application** ready to use immediately  
✅ **Scene detection** with adjustable sensitivity  
✅ **Two matching modes** (simple + AI-powered)  
✅ **Voiceover support** with auto-sync  
✅ **Beautiful UI** with progress tracking  
✅ **Full documentation** and API reference  

---

## Next Steps

1. **First Time**: Run with defaults, use simple mode
2. **Fine Tune**: Adjust sensitivity based on results
3. **Scale Up**: Process full movies with AI matching
4. **Integrate**: Use Python API for custom workflows

---

## Pro Tips

- 📝 **Write better scripts**: Clear, chronological, specific scenes
- 🎬 **Test threshold**: Try 20, 25, 30 to see difference
- ⏱️ **Match audio length**: Voiceover ≈ video duration
- 🔑 **Get API key**: Free tier available at https://makersuite.google.com
- 💾 **Keep originals**: Always backup source videos

---

## Need Help?

**Check these first:**
1. Is FFmpeg installed? Run: `ffmpeg -version`
2. Are dependencies installed? Run: `pip list | grep -i moviepy`
3. Is video file valid? Try: `ffmpeg -i your_video.mp4` (should show info)
4. Read full README.md for detailed troubleshooting

---

## Ready to Start?

```bash
cd recap-builder
pip install -r requirements.txt
streamlit run recap_builder.py
```

🎬 **Start creating recaps now!**
