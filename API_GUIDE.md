# API Integration Guide

## Overview

The AI Video Maker integrates with multiple external APIs to provide AI script generation and stock media search capabilities.

## 1. Ollama (AI Script Generation)

### Setup
```bash
# Install Ollama
# Download from: https://ollama.ai/

# Pull a model
ollama pull llama2
# or
ollama pull mistral

# Start Ollama (if not auto-started)
ollama serve
```

### Configuration
```env
OLLAMA_API_URL=http://localhost:11434
```

### Usage in Code
```typescript
// Backend: src/services/ollamaClient.ts
import { generateVideoScript } from './services/ollamaClient';

const script = await generateVideoScript(
  prompt,
  category,
  language,
  tone,
  duration
);
```

### API Endpoint
```
POST http://localhost:11434/api/generate
{
  "model": "llama2",
  "prompt": "Your prompt here",
  "system": "System prompt",
  "stream": false
}
```

---

## 2. Pexels API (Videos & Images)

### Setup
1. Go to https://www.pexels.com/api/
2. Sign up for a free account
3. Generate an API key
4. **Rate Limit**: 200 requests/hour (free tier)

### Configuration
```env
PEXELS_API_KEY=your_pexels_api_key_here
```

### Usage in Code
```typescript
// Backend: src/services/pexelsService.ts
import { searchVideos, searchImages } from './services/pexelsService';

const videos = await searchVideos('sunset', 10, 'landscape');
const images = await searchImages('mountain', 10, 'landscape');
```

### API Endpoints
```
# Search Videos
GET https://api.pexels.com/videos/search
Headers: Authorization: YOUR_API_KEY
Params: query, per_page, orientation

# Search Images
GET https://api.pexels.com/v1/search
Headers: Authorization: YOUR_API_KEY
Params: query, per_page, orientation
```

---

## 3. Pixabay API (Videos & Images)

### Setup
1. Go to https://pixabay.com/api/docs/
2. Sign up for a free account
3. Get your API key
4. **Rate Limit**: 5,000 requests/hour (free tier)

### Configuration
```env
PIXABAY_API_KEY=your_pixabay_api_key_here
```

### Usage in Code
```typescript
// Backend: src/services/pixabayService.ts
import { searchVideos, searchImages } from './services/pixabayService';

const videos = await searchVideos('ocean', 10);
const images = await searchImages('forest', 10);
```

### API Endpoints
```
# Search Videos
GET https://pixabay.com/api/videos/
Params: key, q, per_page, safesearch

# Search Images
GET https://pixabay.com/api/
Params: key, q, per_page, safesearch, image_type
```

---

## 4. Unsplash API (Images)

### Setup
1. Go to https://unsplash.com/developers
2. Create a developer account
3. Create a new application
4. Copy your Access Key
5. **Rate Limit**: 50 requests/hour (demo tier)

### Configuration
```env
UNSPLASH_ACCESS_KEY=your_unsplash_access_key_here
```

### Usage in Code
```typescript
// Backend: src/services/unsplashService.ts
import { searchImages } from './services/unsplashService';

const images = await searchImages('nature', 10, 'landscape');
```

### API Endpoints
```
# Search Photos
GET https://api.unsplash.com/search/photos
Headers: Authorization: Client-ID YOUR_ACCESS_KEY
Params: query, per_page, orientation
```

---

## 5. YouTube Data API (Optional - for uploads)

### Setup
1. Go to https://console.cloud.google.com/
2. Create a new project
3. Enable YouTube Data API v3
4. Create OAuth 2.0 credentials
5. Add authorized redirect URIs

### Configuration
```env
YOUTUBE_CLIENT_ID=your_client_id
YOUTUBE_CLIENT_SECRET=your_client_secret
YOUTUBE_REDIRECT_URI=http://localhost:5173/auth/youtube/callback
```

### Usage
```typescript
// OAuth flow required for uploads
// Implementation: src/services/socialMediaService.ts
```

---

## 6. Facebook Graph API (Optional - for posts)

### Setup
1. Go to https://developers.facebook.com/
2. Create a new app
3. Add Facebook Login product
4. Get App ID and App Secret

### Configuration
```env
FACEBOOK_APP_ID=your_app_id
FACEBOOK_APP_SECRET=your_app_secret
FACEBOOK_REDIRECT_URI=http://localhost:5173/auth/facebook/callback
```

---

## API Rate Limits Summary

| API | Free Tier Limit | Notes |
|-----|----------------|-------|
| Ollama | Unlimited | Local installation |
| Pexels | 200/hour | Good for testing |
| Pixabay | 5,000/hour | Most generous |
| Unsplash | 50/hour | Use as fallback |
| YouTube | 10,000 units/day | 1 upload ≈ 1,600 units |
| Facebook | Varies | Depends on app review |

## Best Practices

1. **Caching**: Cache API responses to reduce requests
2. **Fallbacks**: Use multiple sources (Pexels → Pixabay → Unsplash)
3. **Error Handling**: Gracefully handle rate limits and API errors
4. **Monitoring**: Track API usage to stay within limits
5. **Local Development**: Use Ollama locally to avoid cloud API costs

## Testing API Keys

```bash
# Test Pexels
curl -H "Authorization: YOUR_PEXELS_KEY" \
  "https://api.pexels.com/videos/search?query=nature&per_page=1"

# Test Pixabay
curl "https://pixabay.com/api/videos/?key=YOUR_PIXABAY_KEY&q=nature&per_page=1"

# Test Unsplash
curl -H "Authorization: Client-ID YOUR_UNSPLASH_KEY" \
  "https://api.unsplash.com/search/photos?query=nature&per_page=1"

# Test Ollama
curl http://localhost:11434/api/tags
```

## Troubleshooting

### "Unauthorized" Error
- Check if API key is correctly set in `.env`
- Verify no extra spaces or quotes around the key
- Restart backend server after changing `.env`

### "Rate Limit Exceeded"
- Wait for the limit to reset (usually hourly)
- Implement caching to reduce requests
- Use multiple API sources as fallbacks

### "Ollama Connection Refused"
- Make sure Ollama is running: `ollama serve`
- Check if port 11434 is available
- Verify OLLAMA_API_URL in `.env`

## Security Notes

- **Never commit `.env` file** to version control
- Keep API keys secret
- Use environment variables in production
- Rotate keys if exposed
- Monitor API usage for suspicious activity
