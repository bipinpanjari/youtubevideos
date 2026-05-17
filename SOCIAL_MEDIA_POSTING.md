# Social Media Auto-Posting System

Complete implementation for automatically posting videos to YouTube, Instagram, TikTok, and Twitter/X with account management, scheduled posting, and secure credential storage.

## 📋 Features

### ✅ Supported Platforms
- **YouTube** - Full video upload with metadata, thumbnails, descriptions
- **Instagram** - Video Reels and Feed posts via Meta Business API
- **TikTok** - Native video uploads with optimization
- **Twitter/X** - Tweet video posts with captions and hashtags

### ✅ Core Features
1. **OAuth 2.0 Authentication** - Secure user account connection
2. **Multi-Account Management** - Connect multiple accounts per platform
3. **Batch Posting** - Post to multiple platforms simultaneously
4. **Scheduled Posting** - Queue videos for later publishing
5. **Secure Credentials** - AES-256 encryption for stored credentials
6. **Job Management** - Track posting status and results
7. **Error Handling** - Detailed error reporting per platform
8. **Resume Capability** - Reschedule failed or cancelled jobs

---

## 🔧 Setup Instructions

### 1. Install Dependencies

```bash
cd backend
npm install googleapis axios form-data node-cron
npm install --save-dev @types/node-cron
```

### 2. Configure Environment Variables

Copy the template and add your API credentials:

```bash
cp SOCIAL_MEDIA_ENV_TEMPLATE.txt .env
```

Then edit `.env` with your credentials.

### 3. Get API Credentials for Each Platform

#### YouTube
1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create a new project
3. Enable YouTube Data API v3
4. Create OAuth 2.0 credentials (Desktop application)
5. Download the client ID and secret

#### Instagram/Meta
1. Go to [Meta Developers](https://developers.facebook.com)
2. Create a new app (Business type)
3. Add Instagram Graph API
4. Get App ID and Secret
5. Create a Meta Business Account with Instagram

#### TikTok
1. Go to [TikTok Developer](https://developers.tiktok.com)
2. Create a new app
3. Get Client Key and Secret
4. Request access to User Video Upload endpoint

#### Twitter/X
1. Go to [Twitter Developer Portal](https://developer.twitter.com)
2. Create a new app in your project
3. Get API Key, Secret, and Bearer Token
4. Set OAuth 2.0 scopes: `tweet.write tweet.read users.read`

---

## 📡 API Endpoints

### Account Management

#### Get Connected Accounts
```http
GET /api/social-media/accounts?userId=user123
```

Response:
```json
{
  "success": true,
  "data": {
    "accounts": [
      {
        "platform": "youtube",
        "accountName": "John Doe",
        "scope": ["youtube.upload"],
        "expiresAt": 1234567890
      }
    ],
    "count": 1
  }
}
```

#### Disconnect Account
```http
POST /api/social-media/disconnect/youtube
Content-Type: application/json

{
  "userId": "user123"
}
```

### OAuth Flow

#### Step 1: Get OAuth URL
```http
GET /api/social-media/auth/youtube?userId=user123
```

Response:
```json
{
  "success": true,
  "data": {
    "authUrl": "https://accounts.google.com/o/oauth2/v2/auth?..."
  }
}
```

#### Step 2: Redirect User
Redirect user to the `authUrl`. After authentication, they'll be redirected to:
```
/api/social-media/callback/youtube?code=...&state=user123
```

### Video Posting

#### Post Video Immediately
```http
POST /api/social-media/post
Content-Type: application/json

{
  "userId": "user123",
  "platforms": ["youtube", "instagram", "tiktok"],
  "videoPath": "/exports/video-123.mp4",
  "title": "Amazing Video Title",
  "description": "This is an amazing video about...",
  "tags": ["technology", "tutorial", "tips"],
  "thumbnail": "/exports/thumb-123.jpg"
}
```

Response:
```json
{
  "success": true,
  "message": "Video posted",
  "data": {
    "jobId": "post-1776484502817-b89ukfcc0",
    "status": "processing",
    "platforms": ["youtube", "instagram", "tiktok"]
  }
}
```

#### Schedule Video for Later
```http
POST /api/social-media/post
Content-Type: application/json

{
  "userId": "user123",
  "platforms": ["youtube"],
  "videoPath": "/exports/video-123.mp4",
  "title": "Scheduled Video",
  "description": "Posted tomorrow",
  "scheduledTime": 1776571302817
}
```

Response:
```json
{
  "success": true,
  "message": "Video scheduled for posting",
  "data": {
    "jobId": "post-1776484502817-b89ukfcc0",
    "status": "pending",
    "scheduledTime": 1776571302817
  }
}
```

### Job Management

#### Get User's Posting Jobs
```http
GET /api/social-media/jobs?userId=user123&limit=50
```

Response:
```json
{
  "success": true,
  "data": {
    "jobs": [
      {
        "id": "post-1776484502817-b89ukfcc0",
        "status": "completed",
        "platforms": ["youtube", "instagram"],
        "results": {
          "youtube": {
            "success": true,
            "videoId": "dQw4w9WgXcQ",
            "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ"
          },
          "instagram": {
            "success": true,
            "mediaId": "12345678",
            "url": "https://instagram.com/p/12345678"
          }
        }
      }
    ],
    "count": 1
  }
}
```

#### Get Specific Job Details
```http
GET /api/social-media/jobs/post-1776484502817-b89ukfcc0
```

#### Reschedule Pending Job
```http
POST /api/social-media/reschedule/post-1776484502817-b89ukfcc0
Content-Type: application/json

{
  "scheduledTime": 1776571302817
}
```

#### Cancel Pending Job
```http
POST /api/social-media/cancel/post-1776484502817-b89ukfcc0
```

---

## 🔐 Security

### Credential Storage
- Credentials are encrypted using AES-256-CBC
- Encryption key should be changed in production
- **Never** store credentials in plain text
- Stored in `backend/data/social_credentials.json` (encrypted)

### Best Practices
1. Use environment variables for all API keys
2. Rotate encryption keys periodically
3. Use HTTPS in production
4. Implement rate limiting on API endpoints
5. Add user authentication to all endpoints
6. Log security events
7. Implement audit trails

### Credential Encryption
```typescript
// The system automatically encrypts/decrypts:
- Access tokens
- Refresh tokens
- Account credentials

// Credentials are never exposed in API responses
```

---

## 📅 Scheduled Posting

### How It Works
1. User creates post with `scheduledTime` parameter
2. System stores job as "pending"
3. Schedule Manager checks every 60 seconds
4. When scheduled time arrives, job is processed
5. Video is posted to all requested platforms

### Example: Schedule Post for Tomorrow at 2 PM
```javascript
const tomorrow = new Date();
tomorrow.setDate(tomorrow.getDate() + 1);
tomorrow.setHours(14, 0, 0, 0);

const scheduledTime = tomorrow.getTime();

// POST to /api/social-media/post with scheduledTime parameter
```

### Rescheduling
```http
POST /api/social-media/reschedule/post-1776484502817-b89ukfcc0
Content-Type: application/json

{
  "scheduledTime": 1776657702817
}
```

---

## 🎯 Platform-Specific Features

### YouTube
- Privacy Levels: Public, Unlisted, Private
- Category: Entertainment (auto-selected)
- Automatic thumbnail upload
- Metadata: Title, Description, Tags
- Returns: Watch URL

### Instagram
- Video Types: Reels, Feed Videos
- Max Duration: 60 minutes
- Auto-caption generation
- Hashtag support
- Returns: Instagram URL

### TikTok
- Auto upload to "For You" page
- Video optimization
- Hashtag loading
- Description support
- Returns: TikTok video URL

### Twitter/X
- Thread support (split long captions)
- Media attachments
- 280 character description limit
- Hashtag support
- Returns: Tweet URL

---

## 🧪 Testing

### Test Account Connection
```bash
# Start backend
npm run dev

# In another terminal:
curl -X GET "http://localhost:3000/api/social-media/auth/youtube?userId=test-user"
```

### Test Immediate Posting
```bash
curl -X POST "http://localhost:3000/api/social-media/post" \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "test-user",
    "platforms": ["youtube"],
    "videoPath": "backend/public/exports/sample.mp4",
    "title": "Test Video",
    "description": "This is a test"
  }'
```

### Monitor Job Status
```bash
curl -X GET "http://localhost:3000/api/social-media/jobs?userId=test-user"
```

---

## 📊 Job Status Flow

```
pending → processing → completed ✓
                    → failed ✗
                    → cancelled ✗
```

### Status Meanings
- **pending**: Waiting to be processed (or scheduled)
- **processing**: Currently uploading to platforms
- **completed**: Successfully posted to all platforms
- **failed**: Error occurred during posting

---

## 🚀 Next Steps

1. **Frontend Integration**
   - Create account connection UI
   - Video posting form with platform selection
   - Job history dashboard
   - Scheduled posting calendar

2. **Analytics**
   - Track posting performance
   - View engagement metrics
   - Best posting times
   - Platform-specific analytics

3. **Advanced Features**
   - Auto-tagging based on video content
   - AI-generated captions per platform
   - Multi-language support
   - A/B testing different descriptions
   - Trending hashtag suggestions

4. **Platform Support**
   - LinkedIn
   - Twitch
   - Pinterest
   - Snapchat

---

## ❌ Troubleshooting

### "No credentials found"
- User hasn't connected their account
- Account connection expired
- Credentials were removed

### "Invalid OAuth URL"
- API credentials not configured in .env
- Redirect URL mismatch

### "Failed to upload"
- Video file not found
- Insufficient permissions on platform
- Platform API rate limited

### "Token expired"
- Refresh token logic needed for long-lived access
- Re-authenticate user account

---

## 📝 Architecture

```
SocialMediaService (Main orchestrator)
├── YouTubeService
├── InstagramService
├── TikTokService
├── TwitterService
└── ScheduleManager

Routes: /api/social-media/*
├── Account management
├── OAuth callback handling
├── Video posting
└── Job management
```

---

## 📚 References

- [YouTube Data API](https://developers.google.com/youtube)
- [Instagram Graph API](https://developers.facebook.com/docs/instagram-api)
- [TikTok Open API](https://developers.tiktok.com)
- [Twitter API v2](https://developer.twitter.com/en/docs/twitter-api)
