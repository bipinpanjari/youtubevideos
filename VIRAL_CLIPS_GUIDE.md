# Viral Clips Workflow - Complete URL to Social Media Guide

**Transform any video URL into viral short-form clips with text overlays - automatically posted to all platforms!**

## 🎯 What It Does

```
1. Input: YouTube URL or any video link
   ↓
2. Auto-Download: Full video downloaded
   ↓
3. AI Analysis: Detects viral moments using:
   - Silence detection (interesting content starts)
   - Scene changes (major shifts)
   - Audio peaks (loud moments)
   ↓
4. Generate Clips: Creates clips in 3 formats:
   - Vertical (9:16) → TikTok, Instagram Reels, YouTube Shorts
   - Square (1:1) → Instagram, Twitter
   - Horizontal (16:9) → YouTube, Twitter
   ↓
5. Add Text: Each clip gets:
   - Title overlay
   - Auto-captions
   - Branding/watermark (optional)
   ↓
6. Post: Automatically scheduled to:
   - TikTok, Instagram Reels, YouTube Shorts, Twitter
   - 1-hour intervals between posts (no spam)
   ↓
7. Result: Viral clips taking over all platforms! 🚀
```

---

## 🚀 Quick Start - 2 Minutes

### Step 1: Start Workflow (30 seconds)
```bash
# Simply POST any video URL
curl -X POST http://localhost:3000/api/viral-clips/start \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    "clipCount": 5,
    "formats": ["vertical", "square", "horizontal"],
    "addText": true
  }'

# Response:
# {
#   "success": true,
#   "data": {
#     "jobId": "workflow-1699564234567-abc123",
#     "status": "downloading",
#     "progress": 0,
#     "steps": {
#       "download": "processing",
#       "detection": "pending",
#       "generation": "pending",
#       "texting": "pending"
#     }
#   }
# }

# Save the jobId!
jobId="workflow-1699564234567-abc123"
```

### Step 2: Monitor Progress (30 seconds)
```bash
# Check status every 10 seconds
while true; do
  curl http://localhost:3000/api/viral-clips/jobs/$jobId | jq '.data | {status, progress, steps}'
  sleep 10
  # Wait for status: "completed"
done
```

### Step 3: View Generated Clips (30 seconds)
```bash
# See all clips generated
curl "http://localhost:3000/api/viral-clips/jobs/$jobId/clips"

# Or filter by format:
# Vertical (mobile): 
curl "http://localhost:3000/api/viral-clips/jobs/$jobId/clips?format=vertical"
# Square:
curl "http://localhost:3000/api/viral-clips/jobs/$jobId/clips?format=square"
# Horizontal:
curl "http://localhost:3000/api/viral-clips/jobs/$jobId/clips?format=horizontal"
```

### Step 4: Post to Social Media (30 seconds)
```bash
# Schedule all clips to post automatically
curl -X POST http://localhost:3000/api/viral-clips/jobs/$jobId/post-to-social \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "your-user-id",
    "platforms": ["tiktok", "instagram", "youtube", "twitter"],
    "scheduleInterval": 3600000
  }'

# Response shows:
# - Number of clips scheduled
# - Each clip's posting time
# - First and last post timestamps
```

**Done!** Your clips are now scheduled to post across all platforms! 🎉

---

## 📚 Complete API Reference

### 1. Start Workflow

**Endpoint**: `POST /api/viral-clips/start`

**Request**:
```json
{
  "url": "https://www.youtube.com/watch?v=...",
  "clipCount": 5,
  "formats": ["vertical", "square", "horizontal"],
  "addText": true,
  "textOptions": {
    "titles": ["Amazing!", "You Won't Believe This", "Viral Moment"],
    "captions": ["Check this out", "Must watch"]
  }
}
```

**Parameters**:
- `url` (required): YouTube URL or direct video link
- `clipCount` (optional): 1-20 clips (default: 5)
- `formats` (optional): "vertical", "square", "horizontal" (default: all)
- `addText` (optional): Add titles/captions (default: true)
- `textOptions` (optional): Custom text options

**Response** (202 Accepted):
```json
{
  "success": true,
  "data": {
    "jobId": "workflow-1699564234567-abc123",
    "status": "downloading",
    "progress": 0,
    "steps": {
      "download": "processing",
      "detection": "pending",
      "generation": "pending",
      "texting": "pending"
    },
    "url": "https://youtube.com/..."
  }
}
```

---

### 2. Get Workflow Status

**Endpoint**: `GET /api/viral-clips/jobs/:jobId`

**Response**:
```json
{
  "success": true,
  "data": {
    "jobId": "workflow-1699564234567-abc123",
    "status": "analyzing",  // downloading, analyzing, generating, completed, failed
    "progress": 45,
    "steps": {
      "download": "completed",
      "detection": "processing",
      "generation": "pending",
      "texting": "pending"
    },
    "url": "https://youtube.com/...",
    "clipCount": 5,
    "videoPath": "/downloads/workflow-...-123.mp4",
    "clipsJobId": "clips-workflow-..."
  }
}
```

**Progress Stages**:
- `0-20%`: Downloading video
- `20-35%`: Detecting viral moments
- `35-90%`: Generating clips in multiple formats
- `90-99%`: Adding text overlays
- `100%`: Complete!

---

### 3. Get Generated Clips

**Endpoint**: `GET /api/viral-clips/jobs/:jobId/clips`

**Query Parameters**:
- `format`: Optional filter by "vertical", "square", or "horizontal"

**Response**:
```json
{
  "success": true,
  "data": {
    "jobId": "workflow-...",
    "status": "completed",
    "clipCount": 15,
    "clips": [
      {
        "id": "workflow-...-clip-0-vertical",
        "format": "vertical",
        "duration": 30,
        "filePath": "/viral-clips/clip-...-vertical.mp4",
        "title": "Amazing Moment",
        "description": "Auto-generated viral clip",
        "tags": ["viral", "trending"],
        "size": 2250000,
        "createdAt": "2024-11-10T14:30:00Z"
      },
      // ... more clips
    ]
  }
}
```

---

### 4. Schedule Posting to Social Media

**Endpoint**: `POST /api/viral-clips/jobs/:jobId/post-to-social`

**Request**:
```json
{
  "userId": "user-123",
  "platforms": ["tiktok", "instagram", "youtube", "twitter"],
  "scheduleInterval": 3600000
}
```

**Parameters**:
- `userId` (required): Your user ID
- `platforms` (required): Array of platform names
- `scheduleInterval` (optional): Milliseconds between posts (default: 1 hour)

**Response**:
```json
{
  "success": true,
  "data": {
    "jobId": "workflow-...",
    "clipCount": 15,
    "scheduledPosts": [
      {
        "clipId": "workflow-...-clip-0-vertical",
        "platforms": ["tiktok", "instagram", "youtube", "twitter"],
        "title": "Amazing Moment",
        "description": "Auto-generated viral clip",
        "tags": ["viral", "trending"],
        "scheduledTime": 1699650000000
      },
      // ... more clips scheduled 1 hour apart
    ],
    "firstPostTime": "2024-11-10T14:00:00Z",
    "lastPostTime": "2024-11-10T29:00:00Z"
  }
}
```

---

### 5. Quick Mode (All-in-One)

**Endpoint**: `POST /api/viral-clips/quick`

**Request**:
```json
{
  "url": "https://youtube.com/..."
}
```

Uses preset defaults:
- 5 clips
- All 3 formats
- Text enabled
- Auto-captions

**Response**: Same as `/start`

---

### 6. Get Video Formats

**Endpoint**: `GET /api/viral-clips/formats`

**Response**:
```json
{
  "success": true,
  "data": {
    "formats": {
      "vertical": {
        "aspectRatio": "9:16",
        "dimensions": "1080x1920",
        "bestFor": ["TikTok", "Instagram Reels", "YouTube Shorts"],
        "description": "Mobile-optimized vertical format"
      },
      "square": {
        "aspectRatio": "1:1",
        "dimensions": "1080x1080",
        "bestFor": ["Instagram Feed", "Twitter", "Facebook"],
        "description": "Universal square format"
      },
      "horizontal": {
        "aspectRatio": "16:9",
        "dimensions": "1920x1080",
        "bestFor": ["YouTube", "Twitter", "Web"],
        "description": "Desktop-optimized horizontal format"
      }
    }
  }
}
```

---

### 7. Get Examples

**Endpoint**: `GET /api/viral-clips/examples`

Shows workflow examples and use cases.

---

## 🎯 Real-World Examples

### Example 1: YouTube Music Video → Viral Clips

```bash
# Input: Popular music video
curl -X POST http://localhost:3000/api/viral-clips/start \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://www.youtube.com/watch?v=music-video-id",
    "clipCount": 7,
    "formats": ["vertical", "square"],
    "addText": true
  }'

# Output: 14 clips (7 vertical, 7 square) with auto-captions ready for TikTok/Instagram
```

### Example 2: Podcast Episode → Highlight Clips

```bash
# Input: Podcast episode
curl -X POST http://localhost:3000/api/viral-clips/start \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://example.com/podcast-episode.mp4",
    "clipCount": 5,
    "formats": ["horizontal"],
    "addText": true,
    "textOptions": {
      "titles": ["Podcast Highlight 1", "Best Moment", "Must Hear This"]
    }
  }'

# Output: 5 horizontal clips for YouTube/web sharing
```

### Example 3: Sports Highlight → All Platforms

```bash
# Input: Sports highlight video
curl -X POST http://localhost:3000/api/viral-clips/quick \
  -H "Content-Type: application/json" \
  -d '{"url": "https://example.com/sports-highlight.mp4"}'

# Then immediately post:
curl -X POST http://localhost:3000/api/viral-clips/jobs/workflow-.../post-to-social \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "sports-channel-123",
    "platforms": ["tiktok", "instagram", "youtube", "twitter"],
    "scheduleInterval": 1800000
  }'

# Result: 15 clips (all 3 formats) scheduled for 30-minute intervals
```

---

## ⚙️ How Viral Moment Detection Works

### Algorithm (3-Part Analysis)

**1. Silence Detection**
- Breaks in audio indicate new content starting
- Higher score for intro/outro moments

**2. Scene Detection**
- Samples video every 15 seconds
- Detects major visual changes
- Scores changes and aggregates

**3. Audio Peaks**
- Detects loud moments (dialogue emphasis, music crescendo)
- Samples 5 points throughout video
- Higher peaks = higher interest

### Scoring & Selection

```
Each moment scored: 0.0 - 1.0
- Base: 0.4
- +0.3 if in intro (first 15%)
- +0.2 if in outro (last 15%)
- +0.15 if near middle (±10% of center)
- +0.15 if audio peak detected

Top-scoring moments selected
Duplicates removed (within 5 seconds)
Result: 5-15 interesting clips per video
```

### Fallback Strategy

If automatic detection finds <5 moments:
- Falls back to segment-based detection
- Divides video into equal clips
- Applies position-based scoring
- Guarantees minimum clip count

---

## 🎨 Text Overlay Features

### Title Overlay
- Large text at top of video
- White with drop shadow
- Black semi-transparent background
- Customizable font size

### Auto-Captions
- Generated from title text
- 3-7 words per caption
- Duration: ~3 seconds each
- Position varies: top/center/bottom

### Watermark/Branding
- Optional logo placement
- Adjustable opacity
- Supported positions:
  - Top-left
  - Top-right
  - Bottom-left
  - Bottom-right

### Custom Text

```json
{
  "textOptions": {
    "titles": [
      "Amazing Moment #1",
      "You Won't Believe This",
      "Viral Content"
    ],
    "captions": [
      "Full description here",
      "More info"
    ]
  }
}
```

---

## 📊 File Storage

- **Downloaded videos**: `/backend/public/viral-clips/downloads/`
- **Generated clips**: `/backend/public/viral-clips/clips/`
- **Job metadata**: `/backend/public/viral-clips/jobs.json`

---

## ⏱️ Processing Time

| Video Length | Step | Time |
|-------------|------|------|
| 5 minutes | Download | 30 sec |
| | Detection | 2 min |
| | Generation (3 formats × 5 clips) | 5 min |
| | Text Overlay | 2 min |
| **Total** | | **9 min** |
| 30 minutes | Download | 2 min |
| | Detection | 5 min |
| | Generation (3 formats × 5 clips) | 10 min |
| | Text Overlay | 5 min |
| **Total** | | **22 min** |

---

## 🔗 Integration with Social Media

After workflow completes, use these endpoints to post automatically:

```bash
# Auto-post to all platforms
POST /api/viral-clips/jobs/:jobId/post-to-social

# Or use social media service directly:
POST /api/social-media/post

# Or use clips system:
POST /api/clips/batch-post
```

All 15 clips (3 formats × 5 clips) scheduled with:
- 1-hour intervals (configurable)
- Format-appropriate platforms
- Auto-generated captions
- Optimized for each platform

---

## 🐛 Troubleshooting

### "Download failed"
```
✅ Check URL is valid and accessible
✅ Verify video is public (not private/age-restricted)
✅ Try direct MP4 URL instead of YouTube
```

### "No clips detected"
```
✅ Video might be too short (<30 seconds)
✅ Try increasing clipCount parameter
✅ Check video has audio/visual variation
```

### "Text overlay failed"
```
✅ Verify FFmpeg is installed and working
✅ Check font files are accessible
✅ Try without custom fonts first
```

### "Social media posting failed"
```
✅ Ensure social accounts are connected
✅ Check API credentials in .env
✅ Verify rate limits not exceeded
```

---

## 📈 Use Cases

✅ **YouTube Creators**: Extract highlights automatically  
✅ **Podcasters**: Turn episodes into short clips  
✅ **Music Labels**: Create lyric videos for shorts  
✅ **News Channels**: Repurpose broadcasts instantly  
✅ **Sports Teams**: Multi-platform highlight reels  
✅ **Marketers**: Scale short-form video content  
✅ **Educators**: Turn lectures into learning clips  
✅ **Entertainment**: Go viral with automated clips  

---

## 🚀 Next Steps

1. **Start a workflow** with any video URL
2. **Monitor progress** until completion
3. **Review generated clips** (15 total: 3 formats × 5 clips)
4. **Edit text** if needed (optional)
5. **Post to all platforms** in one click
6. **Track analytics** from each social platform

---

## 📖 Related Documentation

- [SOCIAL_MEDIA_QUICK_START.md](SOCIAL_MEDIA_QUICK_START.md) - Account setup
- [CLIPS_INTEGRATION_GUIDE.md](CLIPS_INTEGRATION_GUIDE.md) - Clips system
- [CLIPS_QUICK_START.md](CLIPS_QUICK_START.md) - Manual clip generation

---

**Your content is about to go VIRAL!** 🚀📱
