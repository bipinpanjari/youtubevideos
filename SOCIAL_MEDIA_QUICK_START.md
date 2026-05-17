# 🚀 Social Media Posting - Quick Start

Get your videos posting to YouTube, Instagram, TikTok, and Twitter/X in 5 minutes!

## 📋 Prerequisites

1. **AI Video Maker running** - Backend on port 3000, Frontend on port 5173
2. **Video generated** - At least one video file in exports folder
3. **Social media accounts** - YouTube, Instagram, TikTok, and/or Twitter accounts you own

## ⚡ 5-Minute Setup

### Step 1: Get API Credentials (5 min per platform)

Choose the platforms you want to use:

#### YouTube (Easiest ✅)
1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create new project
3. Enable YouTube Data API v3
4. Create OAuth 2.0 Client ID (Desktop application)
5. Download Client ID and Secret
6. Add to `.env`:
```env
YOUTUBE_CLIENT_ID=your_client_id.apps.googleusercontent.com
YOUTUBE_CLIENT_SECRET=your_secret
```

#### Instagram (Medium 🟡)
1. Go to [Meta Developers](https://developers.facebook.com)
2. Create Business app
3. Add Instagram Graph API
4. Create access token
5. Add to `.env`:
```env
INSTAGRAM_APP_ID=your_app_id
INSTAGRAM_APP_SECRET=your_app_secret
```

#### TikTok (Medium 🟡)
1. Go to [TikTok Developer](https://developers.tiktok.com)
2. Create app
3. Get Client Key and Secret
4. Add to `.env`:
```env
TIKTOK_CLIENT_KEY=your_client_key
TIKTOK_CLIENT_SECRET=your_client_secret
```

#### Twitter/X (Medium 🟡)
1. Go to [Twitter Developer Portal](https://developer.twitter.com)
2. Create app in your project
3. Get API Key, Secret, Bearer Token
4. Add to `.env`:
```env
TWITTER_CLIENT_ID=your_client_id
TWITTER_CLIENT_SECRET=your_client_secret
TWITTER_BEARER_TOKEN=your_bearer_token
```

### Step 2: Configure Backend

1. Open `.env` in backend folder
2. Add your API credentials (from Step 1)
3. Add encryption key (or use default):
```env
ENCRYPTION_KEY=your-secret-key-minimum-32-chars
```
4. Restart backend: `npm run dev`

### Step 3: Connect Your Accounts

1. **Go to Settings** → Social Media
2. **Click Connect** for each platform
3. **Authenticate** with your social media account
4. **Grant permissions** when prompted
5. See "Connected" status appear

### Step 4: Post a Video

1. **Generate or export a video** from AI Video Maker
2. **Click Post Video** in the export section
3. **Select platforms** (YouTube, Instagram, etc.)
4. **Add metadata**:
   - Title (50-100 characters works best)
   - Description (include helpful details)
   - Tags (#hashtag style)
5. **Choose posting method**:
   - **Immediate**: Click "Post Video" 
   - **Scheduled**: Check "Schedule for later", pick date/time, click "Schedule Video"
6. **Wait for processing** (usually < 2 minutes)
7. **View results** in Job History

### Step 5: Monitor & Manage

**View Jobs:**
- Go to Dashboard → Posting History
- See all posted and scheduled videos
- View platform-specific results with links

**Reschedule a Video:**
- Click job → Click Reschedule
- Pick new date/time
- Confirm

**Cancel a Video:**
- Click job → Click Cancel (only works if pending)

---

## 🎯 Common Workflows

### Workflow 1: Post Immediately
```
Generate Script
  ↓
Create Video
  ↓
Export Video
  ↓
Post to All Platforms (instant)
  ↓
Check Results in History
```

### Workflow 2: Schedule for Optimal Time
```
Generate Script
  ↓
Create Video
  ↓
Export Video
  ↓
Schedule to YouTube (3 PM Tomorrow)
Schedule to Instagram (3:30 PM Tomorrow)
  ↓
Wait for auto-posting
  ↓
Videos go live at scheduled times
```

### Workflow 3: Content Batching
```
Generate 5 Scripts
  ↓
Export 5 Videos
  ↓
Schedule all 5 to post at different times
  ↓
Content calendar automatically executed
  ↓
You focus on new content while old posts go live
```

---

## ⚙️ Settings & Fine-Tuning

### Privacy Settings
- YouTube: Auto-set to "Unlisted" (you can make Public after)
- Instagram: Auto-set to visible to followers
- TikTok: Auto-set to "For You" page
- Twitter: Public

### Character Limits
- YouTube: Unlimited
- Instagram: Limited to platform limits automatically
- TikTok: Optimized for platform
- Twitter: 280 characters (truncated automatically)

### Hashtag Best Practices
- YouTube: 5-10 tags
- Instagram: 10-30 hashtags
- TikTok: 5-10 hashtags
- Twitter: 2-5 hashtags

---

## 🔥 Pro Tips

### 1. Batch Scheduling
Schedule 10 videos at once to post throughout the week:
- Monday: 12 PM, 3 PM
- Tuesday: 12 PM, 3 PM
- ...etc

### 2. Cross-Platform Optimization
Customize title/description per platform before scheduling

### 3. Real-Time Monitoring
Keep Job History open in second tab to watch posting progress

### 4. Error Recovery
If a post fails:
- Check error message
- Fix issue (file size, format, etc.)
- Reschedule or retry

### 5. Multiple Accounts
Connect multiple YouTube channels:
1. Go to Settings > Social Media
2. Disconnect current account
3. Authenticate with different account
4. Now posting to different channel

---

## ❓ Troubleshooting

### "Not connected to platform"
→ Go to Settings, click Connect, complete OAuth

### "Failed to upload"
→ Check video file exists and is valid MP4

### "OAuth error"
→ Verify API credentials in `.env` match platform settings

### "Video didn't post"
→ Check Job History for error message, check social media platform directly

### "Scheduled video didn't post"
→ Ensure backend is running continuously, check backend logs

---

## 📊 Supported Formats

| Platform | Format | Size | Resolution |
|----------|--------|------|-------------|
| YouTube | MP4 | < 256 GB | Up to 4K |
| Instagram | MP4 | < 3.6 GB | Up to 1080p |
| TikTok | MP4 | < 2.2 GB | 9:16 aspect ratio |
| Twitter | MP4 | < 512 MB | Up to 720p |

---

## 🎓 Video Examples

### Example 1: Tutorial Video
```
Title: "How to Make Coffee - Step by Step"
Description: "Learn how to make the perfect cup of coffee in 3 minutes. 
This beginner-friendly guide covers everything from bean selection to brewing."
Tags: coffee, tutorial, howto, brewing, tips
Schedule: Tomorrow 9 AM (coffee drinking time)
```

### Example 2: Product Demo
```
Title: "New Product Features Overview"
Description: "Check out the latest features of our amazing product! 
Available now at www.example.com"
Tags: product, demo, features, news, announcement
Post To: YouTube (Public), Instagram, TikTok (Immediate)
```

### Example 3: Entertainment
```
Title: "Funniest Moments Compilation"
Description: "You won't believe what happens next! 😂
#funny #viral #trending"
Tags: funny, entertainment, viral, trending, compilation
Schedule: Weekend peak hours
```

---

## 🔐 Security Reminders

✅ Do:
- Use strong passwords on social media accounts
- Enable 2FA on social media accounts
- Keep API keys secret (never share `.env`)
- Rotate encryption key monthly
- Review connected apps permissions

❌ Don't:
- Share API credentials
- Commit `.env` to Git
- Use default encryption key in production
- Connect shared/business accounts directly
- Leave backend running publicly without auth

---

## 📞 Getting Help

1. **API Errors**: Check `/api/social-media/jobs/:jobId` for error details
2. **Connection Issues**: Verify `.env` has correct platform credentials
3. **Platform Issues**: Check platform's Status page
4. **System Issues**: Check backend console logs
5. **Documentation**: See [SOCIAL_MEDIA_POSTING.md](./SOCIAL_MEDIA_POSTING.md)

---

## ✅ Checklist

- [ ] Downloaded API credentials for platforms
- [ ] Added credentials to `.env`
- [ ] Backend is running (`npm run dev`)
- [ ] Frontend is running (`npm run dev`)
- [ ] Connected at least one social media account
- [ ] Generated a test video
- [ ] Successfully posted or scheduled a video
- [ ] Monitored job in History

---

## 🎉 You're Ready!

Your AI Video Maker now has full social media posting capabilities!

**Start with YouTube** - simplest setup
**Then add Instagram** - reach younger audience
**Add TikTok** - reach trending audience
**Add Twitter** - reach tech/discussion audience

---

**Next Steps:**
1. Generate your first video
2. Post to your favorite platform  
3. Watch it go live!
4. Share your success 🚀

---

*Questions? Check the full docs: [SOCIAL_MEDIA_POSTING.md](./SOCIAL_MEDIA_POSTING.md)*
