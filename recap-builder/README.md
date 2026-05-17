# 🎬 Auto-Recap Builder - Complete Guide

## Quick Start

### 1. Install Dependencies
```bash
cd recap-builder
pip install -r requirements.txt
```

### 2. Run the Application
```bash
streamlit run recap_builder.py
```

The application will open in your browser at `http://localhost:8501`

---

## Features Overview

### 🎯 Core Capabilities

1. **Scene Detection**
   - Automatically detects all scene transitions in video
   - Adjustable sensitivity threshold
   - Filters out clips shorter than 2 seconds

2. **Script Parsing**
   - Intelligently splits recap text into segments
   - Supports paragraph or sentence-based splitting
   - Automatic text cleaning and normalization

3. **Scene Matching**
   - **Simple Mode**: Evenly distributes scenes across script segments
   - **AI Mode**: Uses Gemini Vision API to match scenes to script content
   - Customizable clip duration (2-15 seconds)

4. **Video Assembly**
   - Extracts selected clips from source video
   - Adds smooth fade transitions
   - Exports in MP4 format with H.264 codec

5. **Audio Synchronization**
   - Overlays voiceover audio onto video
   - Automatically adjusts video speed to match audio duration
   - Preserves video quality while syncing

6. **User Interface**
   - Clean, intuitive Streamlit interface
   - Real-time progress tracking
   - Video preview and download functionality

---

## System Requirements

### Hardware
- **Processor**: Intel i5 or equivalent (or better)
- **RAM**: 8GB minimum (16GB recommended)
- **Disk Space**: 20GB free space for temporary processing
- **GPU**: Optional (for faster processing)

### Software
- **Python**: 3.8 or higher
- **FFmpeg**: Required for video processing
  - Windows: Download from https://ffmpeg.org/download.html
  - macOS: `brew install ffmpeg`
  - Linux: `sudo apt-get install ffmpeg`

### Internet
- Required for downloading dependencies
- Required for AI matching (Gemini API)

---

## Detailed Usage

### Step 1: Upload Video
1. Click "📹 Upload Movie File" button
2. Select your movie file (MP4, AVI, MOV, MKV, FLV, WMV)
3. File uploads to temporary directory

**Supported formats:**
- MP4 (recommended)
- AVI
- MOV
- MKV
- FLV
- WMV

### Step 2: Enter Recap Script
1. Click in the script textarea
2. Paste or type your recap text
3. Use paragraph breaks for better segmentation

**Example script:**
```
The film opens with our protagonist arriving in a mysterious town. 
He discovers clues about his past hidden in the local library.

A chance encounter with a stranger reveals the truth about his family. 
Together they uncover a conspiracy that goes back decades.

The climax brings all threads together. Our hero must choose between 
justice and protecting those he loves.
```

### Step 3: Add Voiceover (Optional)
1. Click "🎵 Upload Voiceover" button
2. Select your voiceover audio file (MP3, WAV, AAC, M4A)
3. The audio will be automatically synced to video duration

### Step 4: Configure Settings
Use the sidebar to adjust:

**Scene Detection Sensitivity** (15-40, default 27)
- Lower = More scene cuts (better for action movies)
- Higher = Fewer scene cuts (better for dialog-heavy movies)
- Start at default and adjust based on results

**Target Duration** (5-30 minutes, default 15 minutes)
- Controls final video length
- System distributes clips to fit this duration

**AI Matching** (Checkbox)
- Unchecked = Fast, simple distribution (recommended for first test)
- Checked = Slower, AI-powered matching requires Gemini API key

### Step 5: Generate Video
1. Click "🚀 Generate Recap Video" button
2. Wait for processing to complete (5-20 minutes depending on video length)
3. Monitor progress bar and status updates
4. Review generated video
5. Download final MP4 file

---

## AI Matching with Gemini API

### Prerequisites
1. Google Cloud account (free tier available)
2. Gemini API key

### Getting Your API Key
1. Visit: https://makersuite.google.com/app/apikey
2. Click "Create API key"
3. Copy the key
4. Paste into "Gemini API Key" field in app

### How AI Matching Works
1. Extracts sample frames from candidate scenes
2. Sends frame + script segment to Gemini Vision API
3. API scores relevance of each scene (0-100)
4. Selects highest-scoring scene for each segment
5. Much more accurate but 3-5x slower than simple mode

### When to Use AI Matching
✅ Do use when:
- You want thematically accurate clips
- You have time (AI takes 3-5x longer)
- Your script contains specific plot points

❌ Don't use when:
- Processing large movies (2+ hours)
- You need quick results
- You have a limited API quota

---

## Processing Times

### Typical Duration (2-hour movie)

| Component | Simple Mode | AI Mode |
|-----------|------------|---------|
| Scene Detection | 3-5 min | 3-5 min |
| Script Parsing | <1 min | <1 min |
| Scene Matching | <1 min | 8-15 min |
| Video Assembly | 5-10 min | 5-10 min |
| Audio Sync | 3-5 min | 3-5 min |
| **Total** | **12-22 min** | **20-40 min** |

### Optimization Tips
- Process 720p or lower resolution videos for speed
- Use simple mode for initial tests
- Reduce target duration to decrease processing
- Close other applications to free up resources

---

## Troubleshooting

### Issue: "Scene detection failed"
**Causes:**
- Video file corrupted
- Unsupported video format
- Insufficient disk space

**Solutions:**
- Try a different video file
- Convert video to MP4: `ffmpeg -i input.mov -c:v libx264 output.mp4`
- Free up disk space (need ~3x video size)

### Issue: "Clip extraction failed"
**Causes:**
- Video codec not supported
- Missing FFmpeg installation
- Corrupted video frames

**Solutions:**
- Install FFmpeg: https://ffmpeg.org/download.html
- Re-encode video: `ffmpeg -i input.mp4 -c:v libx264 -crf 23 output.mp4`
- Try with different video file

### Issue: "Export failed"
**Causes:**
- Output path permission denied
- Disk full
- Codec not installed

**Solutions:**
- Run with administrator privileges
- Free up disk space
- Reinstall FFmpeg with full codec support

### Issue: "Audio sync failed"
**Causes:**
- Audio format not supported
- Audio file corrupted
- Duration mismatch too extreme

**Solutions:**
- Convert audio to MP3: `ffmpeg -i input.wav -c:a libmp3lame -q:a 9 output.mp3`
- Use audio close to video length
- Try without voiceover first

### Issue: Large speed adjustment warning
**Meaning:** Video and voiceover durations differ significantly
**Solutions:**
- Trim voiceover to be closer to video length
- Re-record voiceover with appropriate pacing
- Disable voiceover and add it in post-production

### Issue: "AI scoring failed"
**Causes:**
- Gemini API key invalid
- API quota exceeded
- Internet connection issues

**Solutions:**
- Verify API key is correct
- Check API quota at https://makersuite.google.com
- Restart application
- Use simple mode instead

---

## Advanced Usage

### Custom Processing with Python
```python
from recap_builder import SceneDetector, ScriptParser, SceneMatcher

# Detect scenes
detector = SceneDetector(threshold=25.0)
scenes = detector.detect_scenes("movie.mp4")

# Parse script
parser = ScriptParser()
segments = parser.parse_script("Your script text here...")

# Match scenes
matcher = SceneMatcher("movie.mp4", api_key="your_gemini_key")
matched = matcher.ai_match(segments, scenes, target_duration=900)
```

### Batch Processing
Process multiple videos with a script:
```python
import glob
from recap_builder import *

videos = glob.glob("movies/*.mp4")
for video in videos:
    print(f"Processing {video}...")
    # Add your processing logic
```

### Custom Scene Thresholds
Experiment with different sensitivity levels:
```python
for threshold in [15, 20, 25, 30, 35, 40]:
    detector = SceneDetector(threshold=threshold)
    scenes = detector.detect_scenes("movie.mp4")
    print(f"Threshold {threshold}: {len(scenes)} scenes")
```

---

## File Structure

```
recap-builder/
├── recap_builder.py          # Main application
├── requirements.txt          # Python dependencies
├── README.md                 # This file
└── temp/                     # Temporary files (auto-created)
    ├── uploads/              # User uploads
    ├── scenes/               # Extracted frames
    └── output/               # Generated videos
```

---

## Performance Optimization

### For Faster Processing
1. **Reduce Resolution**: Downscale video to 720p before processing
   ```bash
   ffmpeg -i input.mp4 -vf scale=1280:-1 output_720p.mp4
   ```

2. **Shorter Videos**: Test with movie clips first
3. **Simple Mode**: Use before AI matching
4. **Increase Threshold**: Fewer scenes = faster processing

### For Better Quality
1. **Increase FPS**: Change `fps=24` to `fps=30` in code
2. **Better Codec Settings**: Use `preset='slow'` instead of `medium`
3. **Higher Resolution**: Process original quality
4. **AI Matching**: Produces more relevant clips

---

## Python API Reference

### SceneDetector
```python
detector = SceneDetector(threshold=27.0)
scenes = detector.detect_scenes("video.mp4")          # List[(start, end)]
count = detector.get_scene_count()                    # int
filtered = detector.filter_short_scenes(min_duration=1.0)  # List[(start, end)]
frame = detector.extract_frame("video.mp4", timestamp=10.5)  # np.ndarray
```

### ScriptParser
```python
parser = ScriptParser()
segments = parser.parse_script(script_text)           # List[str]
duration = parser.estimate_duration_per_segment(900)  # float
cleaned = parser.clean_text(text)                     # str
count = parser.get_segment_count()                    # int
```

### SceneMatcher
```python
matcher = SceneMatcher("video.mp4", api_key="key")
simple = matcher.simple_match(segments, scenes, 900)  # List[Dict]
ai = matcher.ai_match(segments, scenes, 900)          # List[Dict]
score = matcher.score_scene_relevance(text, frame)    # float (0-100)
```

### VideoAssembler
```python
assembler = VideoAssembler("video.mp4")
clip = assembler.create_clip(start=10.0, end=20.0)    # MoviePy clip
clips = assembler.add_fade_transitions(clips)         # List[clip]
final = assembler.concatenate_clips(clips)            # MoviePy clip
success = assembler.export_video(final, "output.mp4") # bool
```

### AudioSynchronizer
```python
success = AudioSynchronizer.sync_audio_to_video(
    "video.mp4",
    "voiceover.mp3",
    "output.mp4"
)  # bool
```

---

## Common Issues & Solutions

### Memory Usage
If running out of memory:
1. Close other applications
2. Reduce video resolution
3. Process shorter video segments
4. Use swap file/virtual memory

### CPU Usage
High CPU is normal during:
- Video encoding (assembly & export)
- Frame extraction (AI matching)

To reduce CPU impact:
1. Lower `fps` value (24 instead of 30)
2. Use `preset='fast'` instead of `medium`
3. Process during off-peak hours

### Disk Space
Ensure adequate free space:
- Input video size: X
- Temporary files: ~3X
- Output video: X
- **Total needed: ~5X video size**

Clean up temp files:
```bash
rm -rf recap-builder/temp/*  # macOS/Linux
rmdir /s recap-builder\temp  # Windows
```

---

## Tips for Best Results

### Script Writing
- ✅ Use clear, chronological structure
- ✅ One main point per paragraph
- ✅ Include key character names and events
- ❌ Avoid overly long paragraphs (>300 words)
- ❌ Don't skip important plot points

### Video Selection
- ✅ Use well-edited movies with clear scene structure
- ✅ Movies with distinct locations work better
- ✅ Clear audio/visual transitions help detection
- ❌ Avoid heavily stylized editing
- ❌ Skip music videos or experimental films

### Sensitivity Tuning
| Sensitivity | Best For |
|------------|----------|
| 15-20 | Action movies (fast cuts) |
| 25-30 | Drama/Dialog (medium pacing) |
| 35-40 | Slow burn (few transitions) |

---

## FAQ

**Q: Can I process 4K videos?**
A: Yes, but expect 2-3x longer processing time. Consider downscaling to 1080p for faster results.

**Q: What's the maximum video length?**
A: No hard limit, but 3+ hour videos take 30-60+ minutes to process.

**Q: Can I use multiple videos?**
A: Not in the UI. Use batch processing with Python API.

**Q: Does it work offline?**
A: Yes, except AI matching requires internet connection for Gemini API.

**Q: Can I edit the output?**
A: Yes! Export as MP4 and edit in any video editor (DaVinci Resolve, Premiere, etc.).

**Q: How much storage do I need?**
A: At least 50GB free for safe processing of feature films.

---

## Support & Resources

- **Report Issues**: Include video format, script length, error message
- **FFmpeg Help**: https://ffmpeg.org/documentation.html
- **Streamlit Docs**: https://docs.streamlit.io/
- **MoviePy Docs**: https://zulko.github.io/moviepy/
- **Gemini API Docs**: https://ai.google.dev/

---

## Version History

**v1.0.0** (Jan 2025)
- Initial release
- Scene detection
- Simple & AI matching
- Video assembly
- Voiceover sync
- Streamlit UI

---

## License

This application is provided as-is for educational and commercial use.

---

**Happy recap making! 🎬**
