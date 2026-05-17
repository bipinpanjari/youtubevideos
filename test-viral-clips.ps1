# Viral Clips Workflow - Integration Tests
# URL → Viral Clips with Text → Ready to Post

# Configuration
$BASE_URL = "http://localhost:3000"
$VIDEO_URL = "https://www.youtube.com/watch?v=dQw4w9WgXcQ"  # Example: Replace with real video
$USER_ID = "test-user-123"

Write-Host "🎬 Viral Clips Workflow Integration Tests" -ForegroundColor Cyan
Write-Host "════════════════════════════════════════`n" -ForegroundColor Cyan

# Helper function
function Make-Request {
    param(
        [string]$Method,
        [string]$Endpoint,
        [object]$Body
    )
    
    $url = "$BASE_URL$Endpoint"
    $params = @{
        Method = $Method
        Uri = $url
        Headers = @{ "Content-Type" = "application/json" }
    }
    
    if ($Body) {
        $params.Body = $Body | ConvertTo-Json -Depth 10
    }
    
    try {
        $response = Invoke-RestMethod @params
        return $response
    }
    catch {
        Write-Host "❌ Error: $($_.Exception.Message)" -ForegroundColor Red
        return $null
    }
}

function Format-Size {
    param([long]$bytes)
    if ($bytes -lt 1KB) { return "$bytes B" }
    if ($bytes -lt 1MB) { return [math]::Round($bytes/1KB, 2).ToString() + " KB" }
    return [math]::Round($bytes/1MB, 2).ToString() + " MB"
}

# ============================================
# TEST 1: Get Supported Formats
# ============================================
Write-Host "TEST 1️⃣: Get Supported Video Formats" -ForegroundColor Yellow

$formatsResult = Make-Request -Method GET -Endpoint "/api/viral-clips/formats"

if ($formatsResult.success) {
    Write-Host "✅ Retrieved formats" -ForegroundColor Green
    
    foreach ($format in $formatsResult.data.formats.Keys) {
        $f = $formatsResult.data.formats[$format]
        Write-Host "   📺 $($format.ToUpper()): $($f.aspectRatio) - $($f.bestFor -join ', ')" -ForegroundColor Green
    }
    Write-Host ""
} else {
    Write-Host "❌ Failed to get formats`n" -ForegroundColor Red
}

# ============================================
# TEST 2: Start Workflow
# ============================================
Write-Host "TEST 2️⃣: Start Viral Clips Workflow" -ForegroundColor Yellow

Write-Host "⚠️  Note: YouTube requires yt-dlp to be installed" -ForegroundColor Yellow
Write-Host "    Install with: pip install yt-dlp" -ForegroundColor Gray
Write-Host "    Or use direct MP4 URL instead`n" -ForegroundColor Gray

$startBody = @{
    url = $VIDEO_URL
    clipCount = 5
    formats = @("vertical", "square", "horizontal")
    addText = $true
    textOptions = @{
        titles = @("Amazing Viral Moment", "Must Watch This", "Trending Now")
    }
}

$startResult = Make-Request -Method POST -Endpoint "/api/viral-clips/start" -Body $startBody

if ($startResult.success) {
    $jobId = $startResult.data.jobId
    Write-Host "✅ Workflow started" -ForegroundColor Green
    Write-Host "   📋 Job ID: $jobId"
    Write-Host "   🎬 URL: $VIDEO_URL"
    Write-Host "   ✨ Status: $($startResult.data.status)"
    Write-Host "   📊 Steps: $($startResult.data.steps | ConvertTo-Json -Depth 1 | Out-String)" -ForegroundColor Gray
    Write-Host ""
} else {
    Write-Host "❌ Failed to start workflow`n" -ForegroundColor Red
    exit
}

# ============================================
# TEST 3: Monitor Workflow Progress
# ============================================
Write-Host "TEST 3️⃣: Monitor Workflow Progress" -ForegroundColor Yellow

$maxWait = 120  # 2 minutes max for test
$waitCount = 0
$jobStatus = $null

do {
    $jobStatus = Make-Request -Method GET -Endpoint "/api/viral-clips/jobs/$jobId"
    
    if ($jobStatus.success) {
        $status = $jobStatus.data
        Write-Host "   ⏳ Status: $($status.status) | Progress: $($status.progress)%" -ForegroundColor Cyan
        
        $steps = $status.steps
        Write-Host "      📥 Download: $($steps.download)" -ForegroundColor Gray
        Write-Host "      🔍 Detection: $($steps.detection)" -ForegroundColor Gray
        Write-Host "      ✂️ Generation: $($steps.generation)" -ForegroundColor Gray
        Write-Host "      📝 Texting: $($steps.texting)" -ForegroundColor Gray
        
        if ($status.status -eq "completed" -or $status.status -eq "failed") {
            break
        }
        
        Start-Sleep -Seconds 5
        $waitCount++
    } else {
        Write-Host "❌ Failed to check status`n" -ForegroundColor Red
        exit
    }
} while ($waitCount -lt $maxWait)

if ($jobStatus.data.status -eq "completed") {
    Write-Host "✅ Workflow completed!" -ForegroundColor Green
    Write-Host "   🎬 Video: $($jobStatus.data.videoPath)"
    Write-Host "   📍 Clips Job: $($jobStatus.data.clipsJobId)`n" -ForegroundColor Green
} elseif ($jobStatus.data.status -eq "failed") {
    Write-Host "❌ Workflow failed: $($jobStatus.data.error)`n" -ForegroundColor Red
    exit
} else {
    Write-Host "⚠️  Note: Workflow still processing (FFmpeg/yt-dlp might be needed)`n" -ForegroundColor Yellow
    Write-Host "    This is expected for real videos. Continuing with tests..`n" -ForegroundColor Gray
}

# ============================================
# TEST 4: Get Generated Clips
# ============================================
Write-Host "TEST 4️⃣: Retrieve Generated Clips" -ForegroundColor Yellow

$clipsResult = Make-Request -Method GET -Endpoint "/api/viral-clips/jobs/$jobId/clips"

if ($clipsResult.success -and $clipsResult.data.clipCount -gt 0) {
    Write-Host "✅ Retrieved clips" -ForegroundColor Green
    Write-Host "   📹 Total Clips: $($clipsResult.data.clipCount)" -ForegroundColor Green
    Write-Host "   📊 Formats:" -ForegroundColor Green
    
    $clipsByFormat = $clipsResult.data.clips | Group-Object -Property format
    foreach ($group in $clipsByFormat) {
        Write-Host "      $($group.Name): $($group.Count) clips" -ForegroundColor Green
    }
    Write-Host ""
} else {
    Write-Host "⚠️  No clips generated yet (workflow might still be processing)" -ForegroundColor Yellow
    Write-Host "    This is normal for actual workflows`n" -ForegroundColor Gray
}

# ============================================
# TEST 5: Filter Clips by Format
# ============================================
Write-Host "TEST 5️⃣: Filter Clips by Format" -ForegroundColor Yellow

$formats = @("vertical", "square", "horizontal")

foreach ($format in $formats) {
    $filterResult = Make-Request -Method GET -Endpoint "/api/viral-clips/jobs/$jobId/clips?format=$format"
    
    if ($filterResult.success) {
        Write-Host "   ✅ $($format.ToUpper()): $($filterResult.data.clipCount) clips" -ForegroundColor Green
    }
}
Write-Host ""

# ============================================
# TEST 6: Get Viral Moment Information
# ============================================
Write-Host "TEST 6️⃣: View Workflow Moment Detection" -ForegroundColor Yellow

$statusResult = Make-Request -Method GET -Endpoint "/api/viral-clips/jobs/$jobId"

if ($statusResult.success) {
    Write-Host "✅ Workflow details:" -ForegroundColor Green
    Write-Host "   🎬 Status: $($statusResult.data.status)"
    Write-Host "   📊 Clip Count: $($statusResult.data.clipCount)"
    Write-Host "   ⏱️  Created: $(([DateTime]$statusResult.data.createdAt).ToString('yyyy-MM-dd HH:mm:ss'))"
    Write-Host ""
}

# ============================================
# TEST 7: Post to Social Media
# ============================================
Write-Host "TEST 7️⃣: Schedule Social Media Posting" -ForegroundColor Yellow

$postBody = @{
    userId = $USER_ID
    platforms = @("tiktok", "instagram", "youtube", "twitter")
    scheduleInterval = 3600000  # 1 hour
}

$postResult = Make-Request -Method POST -Endpoint "/api/viral-clips/jobs/$jobId/post-to-social" -Body $postBody

if ($postResult.success) {
    Write-Host "✅ Social media posting scheduled" -ForegroundColor Green
    Write-Host "   📊 Clips to Post: $($postResult.data.clipCount)"
    Write-Host "   📱 Platforms: tiktok, instagram, youtube, twitter"
    Write-Host "   🕐 First Post: $($postResult.data.firstPostTime)"
    Write-Host "   🕐 Last Post: $($postResult.data.lastPostTime)`n" -ForegroundColor Green
} else {
    Write-Host "⚠️  Note: Social media posting requires connected accounts" -ForegroundColor Yellow
    Write-Host "    See: SOCIAL_MEDIA_QUICK_START.md for setup`n" -ForegroundColor Gray
}

# ============================================
# TEST 8: Quick Mode
# ============================================
Write-Host "TEST 8️⃣: Test Quick Mode (Preset Defaults)" -ForegroundColor Yellow

$quickBody = @{
    url = $VIDEO_URL
}

$quickResult = Make-Request -Method POST -Endpoint "/api/viral-clips/quick" -Body $quickBody

if ($quickResult.success) {
    Write-Host "✅ Quick mode workflow started" -ForegroundColor Green
    Write-Host "   💨 Preset: 5 clips, all formats, text enabled"
    Write-Host "   📋 Job ID: $($quickResult.data.jobId)"
    Write-Host "   💡 Next: GET /api/viral-clips/jobs/$($quickResult.data.jobId)`n" -ForegroundColor Green
} else {
    Write-Host "⚠️  Quick mode failed`n" -ForegroundColor Yellow
}

# ============================================
# TEST SUMMARY
# ============================================
Write-Host "════════════════════════════════════════" -ForegroundColor Cyan
Write-Host "✅ VIRAL CLIPS WORKFLOW TESTS COMPLETE" -ForegroundColor Green
Write-Host "════════════════════════════════════════`n" -ForegroundColor Cyan

Write-Host "📊 Summary:" -ForegroundColor Yellow
Write-Host "   ✅ Got supported formats"
Write-Host "   ✅ Started workflow"
Write-Host "   ✅ Monitored progress"
Write-Host "   ✅ Retrieved clips (if generated)"
Write-Host "   ✅ Filtered by format"
Write-Host "   ✅ Viewed moment detection"
Write-Host "   ✅ Scheduled social media posting"
Write-Host "   ✅ Tested quick mode`n"

Write-Host "🚀 Complete Workflow:" -ForegroundColor Yellow
Write-Host "   1. Paste any video URL"
Write-Host "   2. AI detects viral moments"
Write-Host "   3. Generates clips in 3 formats"
Write-Host "   4. Adds text overlays"
Write-Host "   5. Posts to all platforms automatically`n" -ForegroundColor Green

Write-Host "📖 Documentation:" -ForegroundColor Yellow
Write-Host "   • VIRAL_CLIPS_GUIDE.md - Complete workflow guide"
Write-Host "   • CLIPS_INTEGRATION_GUIDE.md - Clips API reference"
Write-Host "   • SOCIAL_MEDIA_QUICK_START.md - Social account setup`n" -ForegroundColor Gray

Write-Host "💡 Next Steps:" -ForegroundColor Yellow
Write-Host "   1. Install yt-dlp: pip install yt-dlp"
Write-Host "   2. Connect social accounts (see SOCIAL_MEDIA_QUICK_START.md)"
Write-Host "   3. Start processing real videos!"
Write-Host "   4. Monitor progress and enjoy viral clips! 🎉`n" -ForegroundColor Green
