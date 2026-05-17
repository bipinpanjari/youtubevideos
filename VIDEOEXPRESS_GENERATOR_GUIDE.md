# VideoExpress AI Generator - Implementation Guide

## What's New ✨

A complete web UI for generating videos using VideoExpress.ai with these capabilities:

1. **Single Video Generation** - Create one video from a text prompt
2. **Batch Generation** - Create multiple videos at once (up to 50)
3. **Multi-Format Output** - Generate in 3 aspect ratios:
   - 16:9 (YouTube long-form)
   - 9:16 (TikTok/Instagram Reels)
   - 1:1 (Instagram Square)
4. **Auto-Upload to Social Media** - Queue videos for auto-upload to:
   - YouTube
   - TikTok
   - Instagram
5. **Real-Time Status Tracking** - Monitor generation progress and upload status

---

## How to Use

### Starting the System

1. **Restart the Backend** (if needed):
   ```powershell
   cd c:\AI-Video Maker\backend
   npm start
   ```

2. **Start the Frontend**:
   ```powershell
   cd c:\AI-Video Maker\frontend
   npm run dev
   ```

3. **Open the App**:
   - Go to `http://localhost:5173`
   - Look for the new **"VideoExpress Generator"** button with ⚡ icon

---

## Features Guide

### 1. Single Video Generation

Perfect for creating one video quickly:

1. Click **"VideoExpress Generator"** on home screen
2. Click **"Single Video"** tab
3. Enter your prompt (e.g., "Create an educational video about solar energy")
4. Choose category (educational, marketing, tutorial, etc.)
5. Select output format (16:9, 9:16, or 1:1)
6. *Optional:* Select social media platforms for auto-upload
7. Click **"Generate Video"**

**Time:** ~2-5 minutes per video

---

### 2. Batch Generation

Create multiple videos in one go:

1. Click **"VideoExpress Generator"**
2. Click **"Batch"** tab
3. Enter first prompt
4. Choose category and format
5. Click **"Add to Batch"**
6. Repeat steps 3-5 for more videos (up to 50)
7. *Optional:* Select platforms for all videos
8. Click **"Generate 5 Videos"** (or however many you added)

**Benefits:**
- Process up to 50 videos simultaneously
- All videos upload to same platforms
- Monitor progress in real-time

---

### 3. Monitor Progress

In the **"Videos"** tab:

- See all generated and generating videos
- Progress bar shows generation status
- Upload status shows where each video was posted
- Download button appears when complete
- See any errors if generation fails

---

## Format Guide

| Format | Best For | Aspect | Examples |
|--------|----------|--------|----------|
| **16:9** | YouTube | Landscape | Long-form content, lectures, tutorials |
| **9:16** | TikTok/Reels | Vertical | Short clips, viral content |
| **1:1** | Instagram | Square | Stories, feed posts |

Generate the same prompt in multiple formats to reach different audiences!

---

## API Endpoints

### Single Video
```
POST /api/videos/generate
{
  "prompt": "Create a video about...",
  "aspectRatio": "16:9",
  "category": "educational",
  "uploadPlatforms": ["youtube", "tiktok"]  // optional
}
```

### Batch Generation
```
POST /api/videos/batch
{
  "prompts": [
    { "prompt": "Video 1...", "aspectRatio": "16:9", "category": "educational" },
    { "prompt": "Video 2...", "aspectRatio": "9:16", "category": "marketing" }
  ],
  "uploadPlatforms": ["youtube", "tiktok"]  // optional
}
```

### Check Status
```
GET /api/videos/status/{jobId}
```

### Batch Status
```
GET /api/videos/batch/{batchId}
```

---

## Technical Details

### Files Created/Modified

**Frontend:**
- `frontend/src/components/VideoGenerator/VideoGenerator.tsx` - Main UI component
- `frontend/src/App.tsx` - Updated with new route

**Backend:**
- `backend/src/services/batchVideoQueueService.ts` - Queue management
- `backend/src/routes/videos.routes.ts` - API endpoints
- `backend/src/server.ts` - Updated to include new routes

### System Architecture

```
User Input (Text Prompt)
    ↓
VideoGenerator Component (React)
    ↓
/api/videos/generate or /api/videos/batch
    ↓
BatchVideoQueueService (manage queue & jobs)
    ↓
VideoExpress API (via Puppeteer)
    ↓
Video File Generated
    ↓
Social Media Upload (optional)
    ↓
/api/videos/upload → YouTube/TikTok/Instagram
```

### Job Management

- Jobs are stored in memory (can be extended to database)
- Max 2 concurrent generations (configurable)
- Jobs auto-clean after 24 hours
- Full event emission for real-time updates

---

## Customization

### Change Max Batch Size
Edit `backend/src/services/batchVideoQueueService.ts`:
```typescript
export class BatchVideoQueueService {
  private maxConcurrent = 2; // Change this to process more videos in parallel
}
```

### Change Cleanup Time
Edit the route handler:
```typescript
router.post('/cleanup', ...)
// Default: 24 hours old
```

### Add More Categories
Edit `frontend/src/components/VideoGenerator/VideoGenerator.tsx`:
```typescript
const categories = [
  'educational',
  'marketing',
  'entertainment',
  'tutorial',
  'news',
  'motivational',
  'comedy',  // Add new ones here
  'fitness'
];
```

---

## Troubleshooting

### Port 3000 Already in Use
```powershell
# Find and kill process on port 3000
lsof -i :3000 | grep LISTEN | awk '{print $2}' | xargs kill -9

# Or use PowerShell
Get-NetTCPConnection -LocalPort 3000 | Stop-Process -Force
```

### Videos Not Uploading
- Check social media credentials in Settings
- Verify YouTube/TikTok APIs are enabled
- Check internet connection

### Slow Generation
- VideoExpress takes 2-5 minutes per video
- Reduce batch size if overloading
- Check VideoExpress account credits

---

## Next Steps

### Phase 2 (Recommended)
1. **Database Integration** - Store jobs in MongoDB/PostgreSQL
2. **WebSocket Updates** - Real-time progress via WebSockets
3. **Upload Scheduling** - Schedule when to upload to platforms
4. **Analytics** - Track video performance metrics

### Phase 3
1. **AI Editing** - Auto-edit videos post-generation
2. **Caption Generation** - Auto-add captions/ subtitles
3. **Thumbnail Generation** - Auto-create thumbnails
4. **Content Repurposing** - Auto-clip long-form into shorts

---

## Costs

- **VideoExpress.ai:** FREE with your subscription (no per-video API charges)
- **Storage:** Local on your PC
- **Social APIs:** Free tier available for YouTube/TikTok/Instagram

---

## Support

For issues or improvements:
1. Check error messages in browser console
2. Check backend logs in terminal
3. Verify VideoExpress credentials in `.env`
4. Review generated video files in `/backend/public/exports/`

---

**Status:** ✅ Ready to use!
