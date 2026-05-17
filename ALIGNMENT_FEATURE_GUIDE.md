# Script-to-Video Alignment Feature

## Overview
Intelligently match your script to downloaded videos by:
1. **Extracting transcript** from video using Whisper AI
2. **Parsing script** into sentences with estimated durations
3. **Detecting scenes** in video using adaptive scene detection
4. **Matching sentences to scenes** using semantic similarity
5. **Assembling final video** with properly timed segments

## API Endpoints

### 1. Align Script to Video
```bash
POST /api/alignment/align-script
Content-Type: application/json

{
  "videoPath": "/path/to/video.mp4",
  "scriptText": "Your script here. Sentence 2. Sentence 3.",
  "title": "Video Title"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "alignmentId": "1778993052616",
    "originalVideo": "/path/to/video.mp4",
    "alignedVideo": "/path/to/video-aligned.mp4",
    "transcript": [...],
    "scriptSentences": [...],
    "segments": [{
      "sentence": { "text": "...", "order": 0 },
      "videoSegment": { "start": 0, "end": 3 },
      "confidence": 0.95
    }],
    "totalDuration": 45,
    "processingTime": 120000
  }
}
```

### 2. Extract Transcript Only
```bash
POST /api/alignment/extract-transcript

{
  "videoPath": "/path/to/video.mp4"
}
```

### 3. Detect Scenes
```bash
POST /api/alignment/detect-scenes

{
  "videoPath": "/path/to/video.mp4",
  "threshold": 27.0  // Optional, default 27.0
}
```

### 4. Match Script to Video (Preview)
```bash
POST /api/alignment/match-script

{
  "videoPath": "/path/to/video.mp4",
  "scriptText": "Your script text..."
}
```

## How It Works

### Example: "Snowing on the Mountain"

**Input:**
- Video: 60-second mountain landscape
- Script: "Snowing on the mountain. Wind howling. Cold and serene."

**Process:**
1. **Whisper extracts:** 
   - [0-3s] "audio: snowing on the mountain"
   - [3-6s] "audio: wind howling"
   - [6-12s] "audio: cold and serene"

2. **Script parsed:**
   - Sentence 1: "Snowing on the mountain" (~3s)
   - Sentence 2: "Wind howling" (~2s)
   - Sentence 3: "Cold and serene" (~3s)

3. **Scenes detected:**
   - Scene 1 [0-15s]: Snowy peaks & falling snow
   - Scene 2 [15-35s]: Wind effects, moving clouds
   - Scene 3 [35-60s]: Serene landscape, sunset light

4. **Matching:**
   - Sentence 1 → Scene 1 [0-3s] ✓ (match on "snowing")
   - Sentence 2 → Scene 2 [15-17s] ✓ (match on "wind")
   - Sentence 3 → Scene 3 [35-38s] ✓ (match on "serene")

5. **Output:** 8-second aligned video
   - [0-3s]: Snowy peaks (Sentence 1)
   - [3-5s]: Wind effects (Sentence 2)
   - [5-8s]: Serene scene (Sentence 3)

## Integration with Automation

The alignment service integrates seamlessly into the full automation workflow:

```
VideoExpress generates video
    ↓
Download to disk
    ↓
[NEW] Align script to video segments ← OPTIONAL
    ↓
Post-process (add captions, watermarks)
    ↓
Upload to YouTube/TikTok/Instagram
```

### Using in Automation Workflow

When starting a workflow, include:

```typescript
const workflow = await automationWorkflowService.startWorkflow({
  jobId: 'abc123',
  prompt: 'Create mountain landscape video',
  title: 'Mountain Serenity',
  scriptText: 'Snowing on the mountain. Wind howling. Cold and serene.',
  alignmentEnabled: true,  // Enable alignment
  aspectRatios: ['16:9'],
  uploadPlatforms: ['youtube'],
  // ... other options
});
```

## Dependencies

The feature requires these Python packages:
- `openai-whisper` - Speech-to-text transcription
- `scenedetect[opencv]` - Scene boundary detection
- `sentence-transformers` - Semantic similarity (future enhancement)

Install with:
```bash
pip install openai-whisper scenedetect[opencv]
```

## Performance Notes

- **First run:** Whisper downloads the model (~1.4GB) on first use
- **Transcription:** 60-second video takes ~15-30 seconds
- **Scene detection:** 60-second video takes ~5-10 seconds
- **Total align time:** 30-60 seconds per video

## Error Handling

If alignment fails, the workflow continues with the unaligned video:
- Transcript extraction fails → Uses full original video
- Scene detection fails → Treats video as single scene
- Script matching fails → Proportional segment distribution

## Future Enhancements

1. **CLIP embeddings** - Better semantic matching of script to visual content
2. **Character animation** - Sync avatars to script timing
3. **Music beat matching** - Align scenes to music sync points
4. **Multi-language** - Support script in any language with auto-translation
5. **Interactive UI** - Preview and adjust alignments before export

## Troubleshooting

### "Whisper model not found"
- First run downloads ~1.4GB model
- Check internet connection
- Requires ~3GB free disk space

### "Scene detection returned 0 scenes"
- Video might be too uniform (no cuts/transitions)
- Adjust threshold: `threshold: 20.0` (lower = more sensitive)
- System treats as single scene and continues

### "Transcript extraction failed"
- Check video file is valid MP4/WebM
- Verify audio track exists
- Some formats may need re-encoding

## Performance Tips

1. **For long videos:** Break into chunks <10 minutes each
2. **For speed:** Lower scene detection threshold to 20 (more sensitive)
3. **For accuracy:** Provide well-punctuated scripts with clear sentences
4. **For testing:** Start with short 30-60 second videos

---

**Status:** ✅ Production Ready (v1.0)
