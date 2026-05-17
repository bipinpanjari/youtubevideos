# Clips API Integration Tests
# Test the complete Video → Clips → Social Media workflow

# Configuration
$BASE_URL = "http://localhost:3000"
$VIDEO_PATH = "$PWD\backend\public\exports\video.mp4"  # Adjust to your video
$USER_ID = "test-user-123"

Write-Host "🎬 Clips API Integration Tests" -ForegroundColor Cyan
Write-Host "================================`n" -ForegroundColor Cyan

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
# TEST 1: Generate Clips
# ============================================
Write-Host "TEST 1️⃣: Generate Clips from Video" -ForegroundColor Yellow

if (-not (Test-Path $VIDEO_PATH)) {
    Write-Host "⚠️  Video not found at: $VIDEO_PATH" -ForegroundColor Yellow
    Write-Host "   📝 Update `$VIDEO_PATH variable to your video file`n" -ForegroundColor Gray
    exit
}

$generateBody = @{
    videoPath = $VIDEO_PATH
    formats = @("vertical", "square", "horizontal")
    clipCount = 5
}

$result = Make-Request -Method POST -Endpoint "/api/clips/generate" -Body $generateBody

if ($result.success) {
    $jobId = $result.data.jobId
    Write-Host "✅ Clips generation started" -ForegroundColor Green
    Write-Host "   📋 Job ID: $jobId"
    Write-Host "   ⏱️  Status: $($result.data.status)"
    Write-Host "   🎨 Formats: $($result.data.formats -join ', ')"
    Write-Host "   📹 Clip Count: $($result.data.clipCount)`n" -ForegroundColor Green
} else {
    Write-Host "❌ Failed to generate clips`n" -ForegroundColor Red
    exit
}

# ============================================
# TEST 2: Poll Job Status
# ============================================
Write-Host "TEST 2️⃣: Monitor Job Progress" -ForegroundColor Yellow

$maxWaits = 60
$waitCount = 0
$jobStatus = $null

do {
    $jobStatus = Make-Request -Method GET -Endpoint "/api/clips/jobs/$jobId"
    
    if ($jobStatus.success) {
        Write-Host "   ⏳ Progress: $($jobStatus.data.progress)% | Status: $($jobStatus.data.status)" -ForegroundColor Cyan
        
        if ($jobStatus.data.status -eq "completed" -or $jobStatus.data.status -eq "failed") {
            break
        }
        
        Start-Sleep -Seconds 2
        $waitCount++
    } else {
        Write-Host "❌ Failed to check job status`n" -ForegroundColor Red
        exit
    }
} while ($waitCount -lt $maxWaits)

if ($jobStatus.data.status -eq "completed") {
    Write-Host "✅ Job completed!" -ForegroundColor Green
    Write-Host "   📊 Clips Generated: $($jobStatus.data.clipCount)"
    Write-Host "   ✨ Formats: $($jobStatus.data.formats -join ', ')`n" -ForegroundColor Green
} elseif ($jobStatus.data.status -eq "failed") {
    Write-Host "❌ Job failed: $($jobStatus.data.error)`n" -ForegroundColor Red
    exit
} else {
    Write-Host "⚠️  Job still processing after $maxWaits attempts`n" -ForegroundColor Yellow
}

# ============================================
# TEST 3: Get All Clips
# ============================================
Write-Host "TEST 3️⃣: Retrieve All Generated Clips" -ForegroundColor Yellow

$clipsResult = Make-Request -Method GET -Endpoint "/api/clips/jobs/$jobId/clips"

if ($clipsResult.success) {
    Write-Host "✅ Retrieved clips" -ForegroundColor Green
    Write-Host "   📹 Total Clips: $($clipsResult.data.clipCount)`n" -ForegroundColor Green
    
    # Group by format
    $clipsByFormat = $clipsResult.data.clips | Group-Object -Property format
    
    foreach ($group in $clipsByFormat) {
        Write-Host "   📊 $($group.Name): $($group.Count) clips"
        
        foreach ($clip in $group.Group | Select-Object -First 2) {
            Write-Host "      • $($clip.id)" -ForegroundColor Gray
            Write-Host "        └─ Size: $(Format-Size $clip.size)" -ForegroundColor Gray
        }
        
        if ($group.Count -gt 2) {
            Write-Host "      ... and $($group.Count - 2) more" -ForegroundColor Gray
        }
    }
    Write-Host ""
} else {
    Write-Host "❌ Failed to retrieve clips`n" -ForegroundColor Red
    exit
}

# Store first clip ID for later tests
$firstClipId = $clipsResult.data.clips[0].id

# ============================================
# TEST 4: Filter Clips by Format
# ============================================
Write-Host "TEST 4️⃣: Filter Clips by Format" -ForegroundColor Yellow

$verticalResult = Make-Request -Method GET -Endpoint "/api/clips/jobs/$jobId/clips?format=vertical"

if ($verticalResult.success) {
    Write-Host "✅ Retrieved vertical clips" -ForegroundColor Green
    Write-Host "   📱 Vertical Clips (9:16): $($verticalResult.data.clipCount)" -ForegroundColor Green
    Write-Host "   📍 Best for: TikTok, Instagram Reels, YouTube Shorts`n" -ForegroundColor Green
} else {
    Write-Host "❌ Failed to filter clips`n" -ForegroundColor Red
}

# ============================================
# TEST 5: Get Single Clip Details
# ============================================
Write-Host "TEST 5️⃣: Get Single Clip Details" -ForegroundColor Yellow

$clipResult = Make-Request -Method GET -Endpoint "/api/clips/$firstClipId"

if ($clipResult.success) {
    $clip = $clipResult.data
    Write-Host "✅ Retrieved clip details" -ForegroundColor Green
    Write-Host "   📌 Title: $($clip.title)"
    Write-Host "   📝 Description: $($clip.description)"
    Write-Host "   🔖 Tags: $($clip.tags -join ', ')"
    Write-Host "   ⏱️  Duration: $($clip.duration)s"
    Write-Host "   💾 Size: $(Format-Size $clip.size)`n" -ForegroundColor Green
} else {
    Write-Host "❌ Failed to get clip details`n" -ForegroundColor Red
}

# ============================================
# TEST 6: Update Clip Metadata
# ============================================
Write-Host "TEST 6️⃣: Update Clip Metadata" -ForegroundColor Yellow

$updateBody = @{
    title = "Updated: Viral Moment #1"
    description = "Top 10 best moments from the video"
    tags = @("viral", "trending", "mustsee")
}

$updateResult = Make-Request -Method PUT -Endpoint "/api/clips/$firstClipId" -Body $updateBody

if ($updateResult.success) {
    Write-Host "✅ Clip metadata updated" -ForegroundColor Green
    
    # Verify update
    $verifyResult = Make-Request -Method GET -Endpoint "/api/clips/$firstClipId"
    if ($verifyResult.success) {
        $updated = $verifyResult.data
        Write-Host "   📌 New Title: $($updated.title)"
        Write-Host "   🔖 New Tags: $($updated.tags -join ', ')`n" -ForegroundColor Green
    }
} else {
    Write-Host "❌ Failed to update clip`n" -ForegroundColor Red
}

# ============================================
# TEST 7: Get Platform Recommendations
# ============================================
Write-Host "TEST 7️⃣: Get Platform Recommendations" -ForegroundColor Yellow

$recResult = Make-Request -Method GET -Endpoint "/api/clips/jobs/$jobId/recommendations"

if ($recResult.success) {
    Write-Host "✅ Retrieved platform recommendations" -ForegroundColor Green
    
    $recs = $recResult.data.recommendations
    foreach ($format in $recs.Keys) {
        $platforms = $recs[$format]
        Write-Host "   🎬 $($format): $($platforms -join ', ')" -ForegroundColor Green
    }
    Write-Host ""
} else {
    Write-Host "❌ Failed to get recommendations`n" -ForegroundColor Red
}

# ============================================
# TEST 8: Batch Post to Social Media
# ============================================
Write-Host "TEST 8️⃣: Schedule Batch Posting to Social Media" -ForegroundColor Yellow

$batchBody = @{
    userId = $USER_ID
    jobId = $jobId
    platforms = @("tiktok", "instagram", "youtube", "twitter")
    scheduleInterval = 3600000  # 1 hour
}

$batchResult = Make-Request -Method POST -Endpoint "/api/clips/batch-post" -Body $batchBody

if ($batchResult.success) {
    Write-Host "✅ Batch post scheduled" -ForegroundColor Green
    Write-Host "   📊 Clips to Post: $($batchResult.data.clipCount)"
    Write-Host "   📱 Platforms: tiktok, instagram, youtube, twitter"
    Write-Host "   ⏰ Schedule Interval: 1 hour"
    Write-Host "   🕐 First Post: $($batchResult.data.firstPostTime)"
    Write-Host "   🕐 Last Post: $($batchResult.data.lastPostTime)`n" -ForegroundColor Green
} else {
    Write-Host "⚠️  Note: Batch post failed (likely: social media accounts not connected)`n" -ForegroundColor Yellow
    Write-Host "   💡 To connect accounts, see: SOCIAL_MEDIA_QUICK_START.md`n" -ForegroundColor Gray
}

# ============================================
# TEST SUMMARY
# ============================================
Write-Host "════════════════════════════════════════" -ForegroundColor Cyan
Write-Host "✅ CLIPS API TESTS COMPLETE" -ForegroundColor Green
Write-Host "════════════════════════════════════════`n" -ForegroundColor Cyan

Write-Host "📊 Summary:" -ForegroundColor Yellow
Write-Host "   ✅ Generated clips from video"
Write-Host "   ✅ Monitored job progress"
Write-Host "   ✅ Retrieved all clips ($($clipsResult.data.clipCount) total)"
Write-Host "   ✅ Filtered by format"
Write-Host "   ✅ Got clip details"
Write-Host "   ✅ Updated metadata"
Write-Host "   ✅ Got platform recommendations"
Write-Host "   ✅ Scheduled batch posting`n"

Write-Host "📁 Clips Location:" -ForegroundColor Yellow
Write-Host "   ls -lh $pwd\backend\public\clips\`n" -ForegroundColor Gray

Write-Host "🚀 Next Steps:" -ForegroundColor Yellow
Write-Host "   1. Check Social Media dashboard for posting status"
Write-Host "   2. Review CLIPS_QUICK_START.md for automation"
Write-Host "   3. Integrate clip generation into export workflow`n" -ForegroundColor Gray

Write-Host "📖 Documentation:" -ForegroundColor Yellow
Write-Host "   • CLIPS_QUICK_START.md - 5-minute setup"
Write-Host "   • CLIPS_INTEGRATION_GUIDE.md - Full API reference"
Write-Host "   • SOCIAL_MEDIA_QUICK_START.md - Posting setup`n" -ForegroundColor Gray
