# Clips Quick Start - 5 Min Setup

Get auto-clip generation + social media posting working in 5 minutes.

## Prerequisites

- ✅ Backend running on port 3000
- ✅ Frontend running on port 5173
- ✅ Video file to process

## Step 1: Generate Clips (60 seconds)

### Using React Component
```tsx
import { useClips } from '@/components/Clips';

export function MyClipsPage() {
  const { generateClips, isLoading } = useClips();

  const handleGenerate = async () => {
    // Generate all 3 formats with 5 clips each
    const jobId = await generateClips('/backend/public/exports/video.mp4');
    console.log('Job started:', jobId);
  };

  return (
    <button onClick={handleGenerate} disabled={isLoading}>
      🎬 Generate Clips
    </button>
  );
}
```

### Using API
```bash
curl -X POST http://localhost:3000/api/clips/generate \
  -H "Content-Type: application/json" \
  -d '{
    "videoPath": "/backend/public/exports/video.mp4",
    "formats": ["vertical", "square", "horizontal"],
    "clipCount": 5
  }'

# Returns: { "data": { "jobId": "clips-..." } }
jobId="clips-1699564234567-abc123"
```

## Step 2: Check Status (Polling)

Check job progress while clips are being generated:

```bash
# Check every 3 seconds
while true; do
  curl http://localhost:3000/api/clips/jobs/$jobId
  sleep 3
done

# Until status is "completed"
```

## Step 3: Review Generated Clips

### See all clips
```bash
curl "http://localhost:3000/api/clips/jobs/$jobId/clips"
```

### Filter by format
```bash
# Get only vertical clips (9:16)
curl "http://localhost:3000/api/clips/jobs/$jobId/clips?format=vertical"

# Get only square clips (1:1)
curl "http://localhost:3000/api/clips/jobs/$jobId/clips?format=square"

# Get only horizontal clips (16:9)
curl "http://localhost:3000/api/clips/jobs/$jobId/clips?format=horizontal"
```

## Step 4: Edit Clip Metadata (Optional)

Update clip title, description, tags:

```bash
clipId="clips-...-vertical-0"

curl -X PUT http://localhost:3000/api/clips/$clipId \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Viral Moment",
    "description": "Top 10 moments from the stream",
    "tags": ["viral", "trending", "mustsee"]
  }'
```

## Step 5: Get Platform Recommendations

See which platforms each format works best for:

```bash
curl "http://localhost:3000/api/clips/jobs/$jobId/recommendations"

# Returns recommendations like:
# vertical → TikTok, Instagram Reels, YouTube Shorts
# square → Instagram Feed, Twitter
# horizontal → YouTube, Twitter
```

## Step 6: Schedule Batch Posting (90 seconds)

Post all clips to social media automatically:

```bash
# First, make sure social media accounts are connected
# See: SOCIAL_MEDIA_QUICK_START.md

# Batch post all clips
curl -X POST http://localhost:3000/api/clips/batch-post \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "user-123",
    "jobId": "'$jobId'",
    "platforms": ["tiktok", "instagram", "youtube", "twitter"],
    "scheduleInterval": 3600000
  }'

# Returns:
# {
#   "data": {
#     "clipCount": 15,
#     "scheduledPosts": [
#       { "clipId": "...", "scheduledTime": "2024-11-10T14:00:00Z" },
#       { "clipId": "...", "scheduledTime": "2024-11-10T15:00:00Z" },
#       ...
#     ]
#   }
# }
```

## Done! 🎉

Your clips are now scheduled to post automatically!

Check the Social Media dashboard to monitor posting status:
```
Frontend → Social Media → Job History
```

---

## What Just Happened?

1. **Generated**: 15 clips (5 each in vertical/square/horizontal)
2. **Edited**: Updated metadata (titles, descriptions, tags)
3. **Scheduled**: Queued for posting to 4 platforms
4. **Posted**: Automatic posting @ 1 hour intervals

## File Locations

- **Clips saved to**: `/backend/public/clips/`
- **Video files**: `clips-*.mp4`
- **Job metadata**: `/backend/public/clips/jobs.json`

## Next: Automate This

Add to your export workflow:

```typescript
// After video export completes...
const jobId = await generateClips(exportedVideoPath);

// Monitor progress
let job = await getJobStatus(jobId);
while (job.status === 'processing') {
  await new Promise(r => setTimeout(r, 3000));
  job = await getJobStatus(jobId);
}

// Auto-post to social media
await batchPost(jobId, platforms, scheduleInterval);

// Done!
```

## API Reference

- `POST /api/clips/generate` - Start generating clips
- `GET /api/clips/jobs/:jobId` - Check job status
- `GET /api/clips/jobs/:jobId/clips` - List clips
- `GET /api/clips/jobs/:jobId/recommendations` - Platform recommendations
- `PUT /api/clips/:clipId` - Edit clip metadata
- `DELETE /api/clips/:clipId` - Delete clip
- `POST /api/clips/batch-post` - Schedule posting

📖 Full docs: [CLIPS_INTEGRATION_GUIDE.md](CLIPS_INTEGRATION_GUIDE.md)

## Troubleshooting

**Q: Clips still generating**
```
A: Check progress: curl http://localhost:3000/api/clips/jobs/$jobId
   Wait for status to be "completed"
```

**Q: Where are my video files?**
```
A: ls -lh /backend/public/clips/clips-*.mp4
```

**Q: Social media posts aren't working**
```
A: 1. Verify your social accounts are connected
   2. Check API credentials in .env file
   3. See: SOCIAL_MEDIA_QUICK_START.md
```

**Q: How do I delete all clips?**
```
A: rm -rf /backend/public/clips/*.mp4
   rm /backend/public/clips/jobs.json
```
