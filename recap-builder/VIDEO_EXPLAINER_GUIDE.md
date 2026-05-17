# 🎬 AI Video Explainer & Auto-Editor - Complete Guide

## Overview

The **AI Video Explainer & Auto-Editor** is a powerful Python application that:

1. **Analyzes** any video (YouTube or uploaded file) using AI
2. **Generates** comprehensive scripts in multiple languages and formats
3. **Creates** polished explainer videos with automatic editing
4. **Supports** custom scripts and editing preferences

---

## 🚀 Quick Start (5 minutes)

### Installation

```bash
# 1. Navigate to the directory
cd recap-builder

# 2. Install dependencies
pip install -r requirements_full.txt

# 3. Get Gemini API key
# Visit: https://ai.google.dev and create an API key

# 4. Run the app
streamlit run video_explainer.py
```

Your app will open at `http://localhost:8501`

---

## 📋 Features

### Input Options
- ✅ YouTube URLs (analyzes without downloading)
- ✅ Upload video files (MP4, AVI, MOV, MKV, FLV, WMV)
- ✅ Automatic metadata extraction
- ✅ Duration preview

### AI Analysis
- **Analysis Types:**
  - `comprehensive` - Detailed script with full timeline
  - `summary` - Concise overview with key points
  - `keypoints` - Most important moments scored
  - `tutorial` - Step-by-step guide format
  - `documentary` - Documentary-style narration

- **Output Formats:**
  - `narrative` - Story-driven chronological flow
  - `documentary` - Educational and informative
  - `tutorial` - Step-by-step instructional
  - `highlights` - Fast-paced recap
  - `analytical` - Deep analytical breakdown

- **Languages Supported:**
  - English, Spanish, French, German, Italian
  - Portuguese, Russian, Japanese, Chinese, Korean
  - (Easily extensible to more languages)

### AI Providers
- **Gemini 2.5-Flash** (primary - recommended)
  - Best video understanding
  - Supports YouTube URLs directly
  - No video download needed for analysis
  - More accurate and detailed

- **Ollama** (fallback - local processing)
  - Privacy-focused (everything local)
  - No API costs
  - Requires: `ollama run llama2` (or mistral, neural-chat)

### Video Editing
- ✅ Automatic segment identification
- ✅ Title card insertion
- ✅ Chapter numbering
- ✅ Multiple quality options (low/medium/high/ultra)
- ✅ Multiple export formats

---

## 🎯 Complete Workflow

### Step 1: Choose Input Source

**Option A: YouTube URL**
```python
1. Paste YouTube link
2. Preview video metadata
3. AI analyzes directly (no download)
```

**Option B: Upload File**
```python
1. Upload MP4/AVI/MOV file
2. Video plays in preview
3. AI analyzes uploaded file
```

### Step 2: Configure Analysis

```python
Analysis Type:
  - Comprehensive: Full script with timeline
  - Summary: Quick overview
  - Key Points: Most important moments
  - Tutorial: Step-by-step guide
  - Documentary: Narrative style

Format:
  - Narrative: Chronological story
  - Documentary: Educational
  - Tutorial: How-to guide
  - Highlights: Fast-paced clips
  - Analytical: Deep analysis

Language:
  - English, Spanish, French, German, Italian
  - Portuguese, Russian, Japanese, Chinese, Korean
```

### Step 3: (Optional) Add Custom Script

Instead of AI analysis, provide your own:
- Custom analysis prompt
- Pre-written script
- Specific editing instructions

### Step 4: Configure Editing

```python
Editing Options:
  - Add title cards between segments
  - Add chapter numbers
  - Choose export quality (low/medium/high/ultra)
```

### Step 5: Generate

The app will:
1. Download video (if YouTube)
2. Upload to Gemini for analysis
3. Generate comprehensive script
4. Extract timestamps and segments
5. Create edited video with titles
6. Export and provide downloads

---

## 🔧 Technical Details

### Video Acquisition
```python
from video_explainer import VideoAcquisition

# Get YouTube metadata without downloading
metadata = VideoAcquisition.get_video_metadata(url)
# Returns: title, duration, uploader, description, thumbnail, etc.

# Download YouTube video
video_path = VideoAcquisition.download_youtube_video(url)

# Save uploaded file
video_path = VideoAcquisition.save_uploaded_file(uploaded_file)
```

### AI Analysis
```python
from video_explainer import VideoAnalyzer

analyzer = VideoAnalyzer(gemini_key="your_api_key")

# Analyze YouTube directly (fastest)
analysis = analyzer.analyze_youtube_direct(
    url="https://www.youtube.com/watch?v=...",
    analysis_type="comprehensive",
    format_type="narrative",
    language="en"
)

# Analyze uploaded file
analysis = analyzer.analyze_with_gemini(
    video_path="video.mp4",
    analysis_type="comprehensive",
    format_type="documentary",
    language="es"
)

# Extract editing segments
segments = analyzer.identify_editing_segments(analysis)
# Returns: List of {start_time, end_time, description, importance}
```

### Video Editing
```python
from video_explainer import ScriptBasedEditor

editor = ScriptBasedEditor("video.mp4")

# Create highlight reel
edited_clip = editor.create_highlight_reel(
    segments=segments,
    add_titles=True,
    add_numbers=True
)

# Export video
output_path = editor.export_video(
    clip=edited_clip,
    output_path="output.mp4",
    quality="high"
)

editor.close()
```

---

## 🎨 Analysis Type Details

### Comprehensive Analysis
**What it does:**
- Watches entire video
- Creates detailed script with timeline
- Identifies all key moments with timestamps
- Describes visual elements
- Provides complete explanation

**Best for:**
- Long educational videos
- Tutorials that need full detail
- Content that needs comprehensive coverage
- Archive documentation

**Output example:**
```
## VIDEO OVERVIEW
This video teaches Python programming fundamentals...

## TIMELINE WITH TIMESTAMPS
[00:00-00:30] - Introduction to Python
[00:30-02:15] - Installing Python and IDEs
[02:15-05:45] - Variables and data types
...

## KEY MOMENTS
[3:45] - First variable assignment example
[8:20] - Common beginner mistakes
...
```

### Summary Analysis
**What it does:**
- Extracts main points
- Creates 500-800 word summary
- Includes key timestamps
- Omits less important details

**Best for:**
- Quick overviews
- Busy viewers
- Conference talks
- Product reviews

### Key Points Analysis
**What it does:**
- Finds 5-10 most important moments
- Scores each by importance (1-10)
- Provides timestamps
- Explains why each matters

**Best for:**
- Highlight reels
- Quick reference
- Study material
- Social media clips

### Tutorial Analysis
**What it does:**
- Creates step-by-step guide
- Lists required materials/tools
- Provides timestamped instructions
- Notes common mistakes
- Lists tips and tricks

**Best for:**
- How-to videos
- DIY content
- Cooking shows
- Assembly instructions

### Documentary Analysis
**What it does:**
- Documentary-style narration
- Historical/contextual information
- Thematic analysis
- Narrative flow
- Professional tone

**Best for:**
- Historical content
- Nature documentaries
- News analysis
- Educational series

---

## 🌍 Language Support

Supported languages (can request AI analysis in any):

| Code | Language |
|------|----------|
| en | English |
| es | Español |
| fr | Français |
| de | Deutsch |
| it | Italiano |
| pt | Português |
| ru | Русский |
| ja | 日本語 |
| zh | 中文 |
| ko | 한국어 |

**Example:** Analysis in Spanish documentary format:
```python
analysis = analyzer.analyze_youtube_direct(
    url="https://www.youtube.com/watch?v=...",
    analysis_type="documentary",
    format_type="documentary",
    language="es"  # Spanish
)
```

---

## 📊 Output Formats Explained

### Narrative Format
- Chronological storytelling
- Follows video sequence exactly
- Natural flow
- Good for documentaries and stories

### Documentary Format
- Educational, informative tone
- Structured sections
- Professional narration style
- Good for educational content

### Tutorial Format
- Step-by-step structure
- Action-oriented
- Clear instructions
- Good for how-to videos

### Highlights Format
- Fast-paced
- Condensed key moments
- Exciting tone
- Good for social media

### Analytical Format
- Deep breakdown
- In-depth analysis
- Themes and patterns
- Good for academic content

---

## ⚙️ Editing Options

### Add Title Cards
- Inserts 2-second title card between segments
- Shows chapter number or description
- Black background with white text
- Smooth fade transitions

### Add Chapter Numbers
- Overlays "Chapter X" on each segment
- Helps with navigation
- Professional appearance
- Optional timestamp display

### Export Quality

| Quality | Bitrate | FPS | File Size | Use Case |
|---------|---------|-----|-----------|----------|
| Low | 500k | 24 | Very small | Web preview |
| Medium | 2000k | 30 | Medium | Streaming |
| High | 5000k | 30 | Large | Archive |
| Ultra | 10000k | 60 | Very large | Cinema |

---

## 🔑 API Configuration

### Getting Gemini API Key

1. Visit: https://ai.google.dev
2. Click "Get API Key"
3. Create or select project
4. Generate API key
5. Paste into app settings

**Free tier includes:**
- 60 requests per minute
- Up to 50,000 requests per day
- Perfect for most use cases

### Using Ollama (Local Alternative)

```bash
# 1. Install Ollama
# Download from: https://ollama.ai

# 2. Start Ollama
ollama serve

# 3. Pull a model
ollama pull llama2
# or: ollama pull mistral
# or: ollama pull neural-chat

# 4. App will automatically detect Ollama
# Run video_explainer.py
streamlit run video_explainer.py
```

**Advantages:**
- ✅ Completely private (local processing)
- ✅ No API costs
- ✅ Works offline
- ✅ No rate limits

**Disadvantages:**
- ❌ Slower than Gemini
- ❌ No native video analysis (uses text fallback)
- ❌ Requires GPU for good performance

---

## 🎬 Example Workflows

### Workflow 1: Create YouTube Tutorial Summary

```
Input: YouTube tutorial link
Analysis Type: Tutorial
Format: Tutorial
Language: English
Add Titles: Yes
Export Quality: Medium

Output:
- Step-by-step guide (text)
- Edited video with chapter markers
- Downloadable script
```

### Workflow 2: International Documentary

```
Input: Uploaded video file
Analysis Type: Documentary
Format: Documentary
Language: Spanish (Español)
Add Titles: Yes
Export Quality: High

Output:
- Spanish narrative script
- Professional edited video
- Ready for dubbed audio
```

### Workflow 3: Course Content Creator

```
Input: YouTube lecture
Analysis Type: Comprehensive
Format: Analytical
Language: English
Add Titles: Yes
Export Quality: Ultra

Output:
- Full transcript with timestamps
- Key concept extraction
- Study materials
- Professional highlight reel
```

### Workflow 4: Social Media Content

```
Input: Long video
Analysis Type: Key Points
Format: Highlights
Language: English
Add Titles: Yes
Export Quality: Medium

Output:
- Top 5-10 moments identified
- Fast-paced edited clip
- Perfect for TikTok/YouTube Shorts
- Timestamps for reference
```

---

## 🛠️ Troubleshooting

### Issue: "FFmpeg not found"
**Solution:** Install FFmpeg from https://ffmpeg.org/
- Windows: Download and add to PATH
- macOS: `brew install ffmpeg`
- Linux: `sudo apt-get install ffmpeg`

### Issue: "Gemini API key invalid"
**Solution:**
1. Visit https://ai.google.dev
2. Generate new API key
3. Ensure key is not expired
4. Check for accidental spaces

### Issue: "Video upload timeout"
**Solution:**
1. Try YouTube URL instead (faster)
2. Use smaller video file
3. Check internet connection
4. Try again (temp server issue)

### Issue: "No segments identified"
**Solution:**
1. Try different analysis type
2. Provide custom script
3. Ensure video has clear structure
4. Check video quality

### Issue: "Export failed"
**Solution:**
1. Ensure sufficient disk space
2. Check video codec compatibility
3. Try lower quality setting
4. Restart Streamlit app

---

## 📈 Performance Tips

### For Faster Processing
1. **Use YouTube URLs** - No download needed
2. **Lower analysis detail** - Use "summary" instead of "comprehensive"
3. **Reduce export quality** - Use "medium" instead of "ultra"
4. **Shorter videos** - Process < 30 minutes first
5. **Skip title cards** - Saves rendering time

### For Better Quality
1. **Use Gemini** - Better than Ollama for video
2. **Choose "high" quality** - Better compression
3. **Use comprehensive analysis** - More detailed script
4. **Add title cards** - More professional look
5. **Use custom format** - Match your needs exactly

---

## 📝 Custom Script Format

If providing custom script, structure it as:

```markdown
# Main Topic

Brief introduction explaining video content and purpose.

## Section 1 [00:00-02:30]
Description of first segment with what happens visually
and what's explained or important.

## Section 2 [02:30-05:45]
Description of next segment...

## Key Moments
- [1:23] - Important quote or action
- [3:45] - Technique demonstration
- [7:20] - Critical information

## Conclusion [end timestamp]
Summary and takeaways...
```

---

## 🔒 Privacy & Data

### Data Handling

**Gemini API:**
- Videos uploaded to Google servers
- Processed for analysis
- Not stored after processing
- Read Google's privacy policy

**Ollama (Local):**
- Everything stays on your computer
- No data sent anywhere
- 100% private
- Recommended for sensitive content

### Best Practices
- Don't include sensitive info in videos
- Use Ollama for confidential content
- Review Gemini's terms before use
- Download results and delete temp files

---

## 🚀 Advanced Usage

### Batch Processing Script

```python
import os
from video_explainer import VideoAnalyzer, ScriptBasedEditor

# List of YouTube videos
videos = [
    "https://www.youtube.com/watch?v=...",
    "https://www.youtube.com/watch?v=...",
    # ... more videos
]

analyzer = VideoAnalyzer("your_gemini_key")

for i, url in enumerate(videos):
    print(f"Processing video {i+1}/{len(videos)}...")
    
    # Analyze
    analysis = analyzer.analyze_youtube_direct(
        url,
        analysis_type="summary",
        format_type="narrative"
    )
    
    # Save script
    with open(f"script_{i}.txt", "w") as f:
        f.write(analysis)
    
    print(f"✅ Saved script_{i}.txt")
```

### Integration with Other Tools

```python
# Export to SRT (subtitle format)
def create_srt_from_analysis(analysis, output_file):
    segments = analyzer.identify_editing_segments(analysis)
    
    with open(output_file, 'w') as f:
        for i, seg in enumerate(segments, 1):
            f.write(f"{i}\n")
            f.write(f"{seg['start_time']} --> {seg['end_time']}\n")
            f.write(f"{seg['description']}\n\n")

# Use with video editors
# - DaVinci Resolve
# - Adobe Premiere
# - Final Cut Pro
# - OBS Studio
```

---

## 📞 Support Resources

- **Gemini API Docs**: https://ai.google.dev/docs
- **MoviePy Docs**: https://zulko.github.io/moviepy/
- **yt-dlp Docs**: https://github.com/yt-dlp/yt-dlp
- **Streamlit Docs**: https://docs.streamlit.io/
- **FFmpeg Docs**: https://ffmpeg.org/documentation.html
- **Ollama**: https://ollama.ai/

---

## 📝 Version History

**v1.0.0** (Jan 2025)
- Initial release
- YouTube + file upload support
- Gemini integration
- Multi-language support
- Multiple analysis types
- Automatic video editing
- Ollama integration

---

## 📄 License

Free to use for personal and commercial projects.

---

**Ready to create amazing explainer videos? 🎬**

```bash
streamlit run video_explainer.py
```
