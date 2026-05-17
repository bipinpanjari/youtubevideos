# Social Media Integration Guide

Quick start guide for integrating social media posting into the AI Video Maker frontend.

## 🚀 Quick Start

### 1. Add Social Media Section to Settings Page

In your Settings component:

```tsx
import { SocialMediaSettings } from '../components/SocialMedia';

export const SettingsPage = () => {
  const userId = 'current-user-id'; // Get from auth

  return (
    <div className="space-y-6">
      {/* Other settings sections */}
      
      <div>
        <h2 className="text-2xl font-bold mb-4">Social Media</h2>
        <SocialMediaSettings userId={userId} />
      </div>
    </div>
  );
};
```

### 2. Add Post Form to Export/Video Creation

In your Export component:

```tsx
import { SocialMediaPostForm } from '../components/SocialMedia';

export const ExportPage = () => {
  const userId = 'current-user-id';
  const videoPath = '/exports/video-123.mp4';

  return (
    <div>
      {/* Video preview and download section */}
      
      <SocialMediaPostForm
        userId={userId}
        videoPath={videoPath}
        defaultTitle="My Amazing Video"
        defaultDescription="Created with AI Video Maker"
        onPostSuccess={(jobId) => {
          console.log('Video posted! Job ID:', jobId);
          // Show success message
        }}
      />
    </div>
  );
};
```

### 3. Show Job History

In your Dashboard or History page:

```tsx
import { SocialMediaJobHistory } from '../components/SocialMedia';

export const DashboardPage = () => {
  const userId = 'current-user-id';

  return (
    <div>
      {/* Other dashboard elements */}
      
      <SocialMediaJobHistory
        userId={userId}
        limit={50}
        refreshInterval={5000} // Refresh every 5 seconds
      />
    </div>
  );
};
```

## 🎣 Using the Custom Hook

Advanced usage with the `useSocialMedia` hook:

```tsx
import { useSocialMedia } from '../components/SocialMedia';

export const CustomSocialMediaComponent = () => {
  const userId = 'current-user-id';
  const { loading, error, postVideo, getAccounts, connectAccount } = useSocialMedia(userId);

  const handlePostVideo = async () => {
    try {
      const jobId = await postVideo(
        '/exports/video-123.mp4',
        ['youtube', 'instagram'],
        'My Video Title',
        'Video description here',
        ['tag1', 'tag2']
      );
      
      console.log('Posted with job ID:', jobId);
    } catch (err) {
      console.error('Failed to post:', err);
    }
  };

  const handleLoadAccounts = async () => {
    try {
      const accounts = await getAccounts();
      console.log('Connected accounts:', accounts);
    } catch (err) {
      console.error('Failed to load accounts:', err);
    }
  };

  return (
    <div>
      {error && <div className="alert alert-error">{error}</div>}
      
      <button
        onClick={handleLoadAccounts}
        disabled={loading}
      >
        Load Accounts
      </button>
      
      <button
        onClick={handlePostVideo}
        disabled={loading}
      >
        {loading ? 'Posting...' : 'Post Video'}
      </button>
    </div>
  );
};
```

## 🔑 Configuration

### Backend Setup

1. **Install dependencies:**
   ```bash
   cd backend
   npm install
   ```

2. **Configure credentials:**
   ```bash
   cp SOCIAL_MEDIA_ENV_TEMPLATE.txt .env
   # Edit .env with your API keys
   ```

3. **Get API Credentials:**
   - [YouTube](https://console.developers.google.com) - OAuth Client ID/Secret
   - [Instagram/Meta](https://developers.facebook.com) - App ID/Secret
   - [TikTok](https://developers.tiktok.com) - Client Key/Secret
   - [Twitter/X](https://developer.twitter.com) - Client ID/Secret

### Frontend Setup (Already Configured)

Components are ready to use - just import them!

## 📡 API Endpoints Reference

### Get Connected Accounts
```bash
GET /api/social-media/accounts?userId=user123
```

### Connect Account (OAuth)
```bash
GET /api/social-media/auth/youtube?userId=user123
```

### Post Video
```bash
POST /api/social-media/post
{
  "userId": "user123",
  "platforms": ["youtube", "instagram"],
  "videoPath": "/exports/video-123.mp4",
  "title": "Video Title",
  "description": "Description",
  "tags": ["tag1", "tag2"],
  "scheduledTime": 1776571302817  // Optional
}
```

### Get Posting Jobs
```bash
GET /api/social-media/jobs?userId=user123&limit=50
```

### Reschedule Job
```bash
POST /api/social-media/reschedule/post-id
{
  "scheduledTime": 1776571302817
}
```

### Cancel Job
```bash
POST /api/social-media/cancel/post-id
```

## 🎨 Component Props

### SocialMediaSettings
```tsx
interface Props {
  userId: string;  // Required: Current user ID
}
```

### SocialMediaPostForm
```tsx
interface Props {
  userId: string;           // Required: Current user ID
  videoPath: string;        // Required: Path to video file
  defaultTitle?: string;    // Optional: Pre-fill title
  defaultDescription?: string; // Optional: Pre-fill description
  onPostSuccess?: (jobId: string) => void;  // Optional: Callback on success
}
```

### SocialMediaJobHistory
```tsx
interface Props {
  userId: string;           // Required: Current user ID
  limit?: number;           // Optional: Max jobs to display (default: 20)
  refreshInterval?: number; // Optional: Auto-refresh interval in ms (default: 5000)
}
```

## 🔒 Security Notes

- Never expose API keys in frontend code
- Credentials are encrypted on the backend
- Always validate user input
- Use HTTPS in production
- Implement rate limiting
- Add authentication to all endpoints

## 🧪 Testing

### Test Account Connection
1. Go to Settings
2. Click "Connect" on a platform
3. Authenticate with your account
4. See "Connected" status

### Test Video Posting
1. Generate or upload a video
2. Use the posting form
3. Select platforms
4. Click "Post Video"
5. Check Job History for results

### Test Scheduling
1. Use posting form
2. Check "Schedule for later"
3. Set future date/time
4. Click "Schedule Video"
5. Job appears as "pending" until scheduled time

## 🐛 Troubleshooting

### "Not connected to platform"
- Go to Settings
- Click Connect on the platform
- Complete OAuth authentication

### "Failed to upload"
- Check video file exists
- Verify file format is MP4
- Check platform is connected
- Review error message for details

### "Invalid OAuth URL"
- Verify API keys in .env
- Check redirect URLs match
- Ensure backend is running

### "Scheduled job not executing"
- Verify backend is running
- Check job status (should be "pending")
- Wait for scheduled time to pass
- Check backend logs for schedule manager output

## 📚 Advanced Usage

### Custom Styling

Modify component styles with Tailwind classes or custom CSS:

```tsx
<SocialMediaPostForm
  className="custom-form"
  // Pass custom props if modified
/>
```

### Event Listeners

Monitor posting events:

```tsx
// In backend server.ts
socialMediaService.on('job-started', (job) => {
  console.log('Job started:', job.id);
});

socialMediaService.on('job-completed', (job) => {
  console.log('Job completed:', job.id);
  console.log('Results:', job.results);
});

socialMediaService.on('job-failed', (job) => {
  console.log('Job failed:', job.id, job.error);
});
```

### Webhook Notifications (Optional)

Add webhook support for real-time updates:

```tsx
// Listen for job completion
const handleJobUpdate = async (jobId) => {
  const response = await fetch(`/api/social-media/jobs/${jobId}`);
  const job = await response.json();
  // Update UI with job status
};
```

## 📋 Supported Platforms

| Platform | Features | Status |
|----------|----------|--------|
| YouTube | Upload, Metadata, Thumbnails | ✅ Implemented |
| Instagram | Reels, Feed Posts | ✅ Implemented |
| TikTok | Native Upload | ✅ Implemented |
| Twitter/X | Tweet with Video | ✅ Implemented |

## 🗺️ Roadmap

- [ ] LinkedIn posting
- [ ] Twitch streaming
- [ ] Pinterest pinning
- [ ] Analytics dashboard
- [ ] Auto-tagging
- [ ] Multi-language support
- [ ] A/B testing
- [ ] Trending hashtags

## 📞 Support

For issues or questions:
1. Check the [Social Media Posting Documentation](./SOCIAL_MEDIA_POSTING.md)
2. Review error messages in browser console
3. Check backend logs for details
4. Verify API credentials are correct

---

**Last Updated:** April 2026
**Version:** 1.0.0
