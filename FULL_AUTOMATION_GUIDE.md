# 🚀 Full Automation Pipeline - Complete Guide

## Overview

The **Full Automation Pipeline** is an end-to-end system that automates the entire video creation and distribution process:

```
📝 Enter Prompt
    ↓
🎬 VideoExpress Generates Video (2-5 min)
    ↓
📥 Auto-Download to Your PC
    ↓
✏️ Auto-Edit (Captions + Watermark)
    ↓
📐 Optimize for Each Platform (16:9, 9:16, 1:1)
    ↓
🚀 Auto-Upload to YouTube, TikTok, Instagram
    ↓
✅ Done! Videos Live on All Platforms
```

**Total Time:** ~10-15 minutes per video (fully automated)
**Effort Required:** Just enter a prompt and configure platforms

---

## Features

### ✨ Complete Automation
- **Generation:** VideoExpress creates videos from text
- **Download:** Automatically saves to `/backend/public/exports/`
- **Processing:** 
  - Auto-generate captions from script
  - Add watermark/logo (optional)
  - Platform-specific optimization
- **Upload:** Direct to YouTube, TikTok, Instagram
- **Metadata:** Auto-generate titles, descriptions, tags, thumbnails

### 📐 Multi-Platform Optimization
- **YouTube:** 1920x1080 (16:9), high bitrate
- **TikTok:** 1080x1920 (9:16), optimized for mobile
- **Instagram:** 1080x1080 (1:1), square format

### ⚙️ Advanced Options
- Custom watermark/logo
- Auto-caption generation
- SEO tag management
- Scheduled posting (future feature)
- Batch automation (create 20+ videos at once)

---

## How to Use

### Step 1: Access the Pipeline

1. Open your AI Video Maker app
2. Click **"Full Automation"** button (🚀 icon) on the home screen
3. You'll see the automation interface

### Step 2: Fill in Video Details

**Required:**
- 📝 **Concept/Prompt** - What should the video show?
- 📄 **Title** - Video title

**Optional:**
- 📋 **Description** - For YouTube, TikTok
- 🏷️ **Tags** - For SEO/discoverability (e.g., `renewable energy`, `solar panels`)
- 🏷️ **Category** - Educational, Marketing, Tutorial, etc.

### Step 3: Choose Output Formats

Select which platforms you want to generate videos for:
- ☑️ **YouTube (16:9)** - Long-form content
- ☑️ **TikTok (9:16)** - Short-form vertical
- ☑️ **Instagram (1:1)** - Square format

*Tip: Select all 3 to generate versions for each platform automatically*

### Step 4: Advanced Settings (Optional)

- **Auto-Generate Captions** (default: ON) - Adds subtitles to video
- **Add Watermark** (default: OFF) - Add your logo/branding
- **Auto-Post to Platforms** (default: ON) - Automatically upload when ready

### Step 5: Choose Upload Platforms

Select where you want videos automatically posted:
- ✓ YouTube
- ✓ TikTok  
- ✓ Instagram

*You need connected accounts for each platform in Settings*

### Step 6: Click "Start Full Automation"

That's it! The system will:
1. Generate video
2. Download it
3. Process & edit it
4. Upload to your selected platforms
5. Send you links when done

### Step 7: Monitor Progress

In the **"Workflows in Progress"** section, you'll see:
- Current step (generating, downloading, processing, uploading)
- Progress percentage
- Status of each platform upload
- Any errors if they occur

---

## What Happens Behind the Scenes

### Phase 1: Generation (2-5 minutes)
```
Your Prompt
    ↓
VideoExpress AI Model
    ↓
Generates HD Video
    ↓
Downloaded to /exports/
```

### Phase 2: Processing (1-2 minutes)
```
Downloaded Video
    ↓
FFmpeg Video Processor
    ├─ Analyzes content
    ├─ Generates captions from audio/text
    ├─ Adds watermark (if enabled)
    └─ Creates platform-specific versions
        ├─ YouTube (1920x1080, 5000kbps)
        ├─ TikTok (1080x1920, 3000kbps)
        └─ Instagram (1080x1080, 3000kbps)
```

### Phase 3: Upload (2-5 minutes)
```
Processed Videos
    ↓
    ├─ YouTube Upload (with description, tags, thumbnail)
    ├─ TikTok Upload (auto-formatted vertical)
    └─ Instagram Upload (square version)
    ↓
Live on Platforms!
```

---

## API Endpoints

### Start Single Automation Workflow
```bash
POST /api/automation/start

{
  "prompt": "Create an educational video about renewable energy",
  "title": "Solar Energy 101",
  "description": "Learn how solar panels work",
  "tags": ["renewable", "solar", "energy"],
  "category": "educational",
  "aspectRatios": ["16:9", "9:16", "1:1"],
  "addCaptions": true,
  "addWatermark": false,
  "uploadPlatforms": ["youtube", "tiktok", "instagram"],
  "autoPost": true
}

Response:
{
  "workflowId": "workflow-1715934812345",
  "jobId": "job-xyz",
  "status": "pending",
  "progress": 0
}
```

### Start Batch Workflows
```bash
POST /api/automation/batch

{
  "videos": [
    {
      "prompt": "Video 1 concept...",
      "title": "Video 1 Title",
      "description": "...",
      "tags": ["tag1", "tag2"],
      "category": "educational",
      "aspectRatios": ["16:9", "9:16"]
    },
    {
      "prompt": "Video 2 concept...",
      "title": "Video 2 Title",
      ...
    }
    // Up to 20 videos
  ],
  "addCaptions": true,
  "uploadPlatforms": ["youtube", "tiktok"],
  "autoPost": true
}
```

### Check Workflow Status
```bash
GET /api/automation/workflow/{workflowId}

Response:
{
  "workflowId": "workflow-...",
  "status": "processing",
  "progress": 65,
  "currentStep": "Uploading to social media platforms...",
  "title": "Solar Energy 101",
  "uploadResults": {
    "youtube": { "status": "uploaded", "url": "https://youtube.com/..." },
    "tiktok": { "status": "uploaded", "url": "https://tiktok.com/..." },
    "instagram": { "status": "pending" }
  }
}
```

### Get Workflow Summary
```bash
GET /api/automation/summary/{workflowId}
```

### Cancel Workflow
```bash
POST /api/automation/cancel/{workflowId}
```

---

## Requirements Checklist

- ✅ VideoExpress.ai account (already set up)
- ✅ YouTube OAuth connected (in Settings)
- ✅ TikTok API access (in Settings)
- ✅ Instagram API access (in Settings)
- ✅ FFmpeg installed (for video editing)
- ✅ Internet connection

### Installing FFmpeg (if needed)

**Windows:**
```bash
# Using Chocolatey
choco install ffmpeg

# Or download from: https://ffmpeg.org/download.html
```

**Mac:**
```bash
brew install ffmpeg
```

**Linux:**
```bash
sudo apt-get install ffmpeg
```

---

## Advanced Configuration

### Custom Watermark

To add your logo/branding:

1. Prepare a PNG image (~400x100px for corner placement)
2. Upload to `/backend/public/watermarks/your-logo.png`
3. Enable "Add Watermark" and set path in advanced settings
4. The logo will appear in bottom-right corner

### Custom Captions

Options for captions:
- **Auto-Generate (Default):** Uses speech-to-text analysis
- **From Script:** Uses your description text
- **Custom:** (Future feature) Upload custom subtitle file

### Schedule Posts

*Coming in Phase 2*
- Schedule videos to post at specific times
- Optimal posting times per platform
- Queue management

---

## Typical Workflows

### Workflow 1: Quick YouTube Video
```
✓ Prompt: "5-minute educational content about topic X"
✓ Title: "Topic X Explained"
✓ Format: YouTube (16:9 only)
✓ Captions: ON
✓ Upload: YouTube only
✓ Auto-Post: ON

⏱️ Time: ~10-12 minutes → Video live on YouTube
```

### Workflow 2: Multi-Platform Campaign
```
✓ Prompt: Product/service overview
✓ Formats: 16:9 + 9:16 + 1:1 (all three)
✓ Captions: ON
✓ Watermark: ON (company logo)
✓ Upload: YouTube + TikTok + Instagram
✓ Tags: 10 SEO keywords

⏱️ Time: ~15 minutes → 3 videos on 3 platforms
```

### Workflow 3: Content Series (Batch)
```
✓ Create 5 educational videos at once
✓ Each has unique prompt & title
✓ Same format/editing/platforms
✓ Auto-post to YouTube + TikTok

⏱️ Time: ~1 hour → 10 videos across platforms
   (5 long-form + 5 short-form)
```

---

## Troubleshooting

### ❌ "FFmpeg not found"
- Install FFmpeg: https://ffmpeg.org/download.html
- Restart the backend after installation
- Captions/watermarks won't work without it (but upload still works)

### ❌ "Upload Failed"
- Verify social media credentials in Settings
- Check internet connection
- Ensure YouTube/TikTok APIs are enabled in your accounts
- Check rate limits (YouTube: 10,000 requests/day)

### ❌ "Video generation timeout"
- VideoExpress may be overloaded
- Try again in a few minutes
- Reduce batch size if running many simultaneously

### ❌ "Captions not appearing"
- FFmpeg needs to be installed
- Check `/backend/public/exports/` for video files
- Verify audio quality in original video

### 🟡 Slow uploads
- Faster upload with optimized bitrates
- Instagram/TikTok upload faster than YouTube
- Consider uploading at off-peak hours

---

## Performance Tips

1. **Batch Efficiently**
   - Process 5-10 videos per batch
   - Process larger batches in off-hours
   - Monitor system resources

2. **Format Selection**
   - YouTube only: Smaller file size, fewer formats
   - All 3 platforms: 3x processing time

3. **Disable Optional Features**
   - Only enable watermark if needed
   - Captions add ~1 minute per video
   - Toggle advanced options off if not using

4. **Quality vs Speed**
   - Higher bitrate = better quality but slower upload
   - Defaults are optimized for balance
   - Adjust in VideoPostProcessorService if needed

---

## File Locations

```
/backend/public/exports/
  ├── {workflowId}-original-*.mp4 (original from VideoExpress)
  ├── {workflowId}-captioned.mp4 (with captions)
  ├── {workflowId}-watermarked.mp4 (with logo)
  ├── {workflowId}-youtube.mp4 (optimized for YouTube)
  ├── {workflowId}-tiktok.mp4 (optimized for TikTok)
  └── {workflowId}-instagram.mp4 (optimized for Instagram)

/backend/public/watermarks/
  └── your-logo.png

Logs: Check browser console and server terminal
```

---

## Future Enhancements

Phase 2 (Roadmap):
- ✅ Scheduled posting
- ✅ Analytics integration (view counts, engagement)
- ✅ A/B testing (multiple titles/descriptions)
- ✅ Auto-reply to comments
- ✅ Content calendar / planning UI
- ✅ Database persistence (MongoDB/PostgreSQL)
- ✅ WebSocket real-time updates

---

## Support

**Issues?**
1. Check browser console for errors (F12)
2. Check server terminal for logs
3. Verify VideoExpress credentials in .env
4. Review log files in `/backend/public/exports/`

**Feature Requests?**
Add to the roadmap or implement yourself - it's all open source!

---

**Now you're ready to automate your entire video creation pipeline! 🚀**
