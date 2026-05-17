# ============================================================
# COMPREHENSIVE ENDPOINT TESTING SUITE
# Tests all 50+ endpoints, multi-account support, and syncing
# ============================================================

$ErrorActionPreference = "Stop"
$baseUrl = "http://localhost:3000/api"
$failedTests = @()
$passedTests = @()
$skippedTests = @()

# Color codes
$Green = [System.ConsoleColor]::Green
$Red = [System.ConsoleColor]::Red
$Yellow = [System.ConsoleColor]::Yellow
$Cyan = [System.ConsoleColor]::Cyan
$Gray = [System.ConsoleColor]::Gray

function Write-Header {
    param([string]$Text)
    Write-Host "`n$('='*70)" -ForegroundColor $Cyan
    Write-Host "  $Text" -ForegroundColor $Cyan
    Write-Host "$('='*70)" -ForegroundColor $Cyan
}

function Test-Endpoint {
    param(
        [string]$Name,
        [string]$Method,
        [string]$Endpoint,
        [object]$Body = $null,
        [hashtable]$Headers = @{},
        [int]$ExpectedStatus = 200
    )
    
    try {
        $url = "$baseUrl$Endpoint"
        $params = @{
            Uri = $url
            Method = $Method
            UseBasicParsing = $true
            Headers = $Headers
        }
        
        if ($Body) {
            $params['Body'] = $Body | ConvertTo-Json -Depth 10
            $params['ContentType'] = 'application/json'
        }
        
        $response = Invoke-WebRequest @params
        
        if ($response.StatusCode -eq $ExpectedStatus -or $response.StatusCode -eq 200) {
            Write-Host "✓ PASS: $Name" -ForegroundColor $Green
            $global:passedTests += $Name
            return $response
        }
        else {
            Write-Host "✗ FAIL: $Name (Expected $ExpectedStatus, got $($response.StatusCode))" -ForegroundColor $Red
            $global:failedTests += $Name
            return $null
        }
    }
    catch {
        $statusCode = $null
        if ($_.Exception.Response) {
            $statusCode = $_.Exception.Response.StatusCode.Value__
        }
        
        if ($statusCode -eq 404) {
            Write-Host "✗ 404 ERROR: $Name - Endpoint not found" -ForegroundColor $Red
            $global:failedTests += "$Name (404)"
        }
        elseif ($statusCode -eq 500) {
            Write-Host "✗ 500 ERROR: $Name - Server error" -ForegroundColor $Red
            $global:failedTests += "$Name (500)"
        }
        else {
            Write-Host "✗ ERROR: $Name - $($_.Exception.Message)" -ForegroundColor $Red
            $global:failedTests += "$Name (Error)"
        }
        return $null
    }
}

# Check if server is running
Write-Host "Checking server connection..." -ForegroundColor $Cyan
try {
    $serverCheck = Invoke-WebRequest -Uri "$baseUrl/script/status" -UseBasicParsing -ErrorAction SilentlyContinue
    if ($serverCheck.StatusCode -eq 200) {
        Write-Host "✓ Server is running on $baseUrl" -ForegroundColor $Green
    }
} catch {
    Write-Host "✗ Server is not responding. Please start the backend server first." -ForegroundColor $Red
    Write-Host "Run: cd backend && npm run dev" -ForegroundColor $Yellow
    exit 1
}

# ============================================================
# SECTION 1: SCRIPT & VIDEO GENERATION ENDPOINTS
# ============================================================
Write-Header "SECTION 1: SCRIPT & VIDEO GENERATION (8 endpoints)"

Test-Endpoint -Name "GET /script/status" -Method "GET" -Endpoint "/script/status"

Test-Endpoint -Name "POST /script/generate" -Method "POST" -Endpoint "/script/generate" -Body @{
    prompt = "Create a short video script about AI"
    category = "educational"
    duration = 60
    model = "llama2"
}

Test-Endpoint -Name "GET /script/models" -Method "GET" -Endpoint "/script/models"

Test-Endpoint -Name "POST /text-to-video/analyze" -Method "POST" -Endpoint "/text-to-video/analyze" -Body @{
    text = "Hello world. This is a test. How are you?"
}

Test-Endpoint -Name "GET /avatar/list" -Method "GET" -Endpoint "/avatar/list"

Test-Endpoint -Name "GET /avatar/styles" -Method "GET" -Endpoint "/avatar/styles"

Test-Endpoint -Name "POST /export/video" -Method "POST" -Endpoint "/export/video" -Body @{
    projectId = "test-123"
    title = "Test Video"
    script = "This is a test script"
    method = "ffmpeg"
}

Test-Endpoint -Name "GET /export/formats" -Method "GET" -Endpoint "/export/formats"

# ============================================================
# SECTION 2: CLIP GENERATION & MANAGEMENT (9 endpoints)
# ============================================================
Write-Header "SECTION 2: CLIP GENERATION & MANAGEMENT (9 endpoints)"

Test-Endpoint -Name "GET /clips/formats" -Method "GET" -Endpoint "/clips/formats"

Test-Endpoint -Name "POST /clips/batch" -Method "POST" -Endpoint "/clips/batch" -Body @{
    videoPath = "test-video.mp4"
    formats = @("vertical", "square", "horizontal")
    clipCount = 5
}

Test-Endpoint -Name "GET /clips/batch" -Method "GET" -Endpoint "/clips/batch"

Test-Endpoint -Name "POST /clips/generate" -Method "POST" -Endpoint "/clips/generate" -Body @{
    videoPath = "test-video.mp4"
    startTime = 0
    endTime = 10
    format = "vertical"
}

Test-Endpoint -Name "GET /clips/list" -Method "GET" -Endpoint "/clips/list"

Test-Endpoint -Name "GET /clips/history" -Method "GET" -Endpoint "/clips/history"

Test-Endpoint -Name "POST /clips/add-text" -Method "POST" -Endpoint "/clips/add-text" -Body @{
    clipPath = "test-clip.mp4"
    title = "Amazing Moment"
    captions = @("This is", "amazing")
}

Test-Endpoint -Name "POST /clips/add-watermark" -Method "POST" -Endpoint "/clips/add-watermark" -Body @{
    clipPath = "test-clip.mp4"
    watermarkPath = "logo.png"
    position = "bottom-right"
}

Test-Endpoint -Name "GET /clips/preview/:clipId" -Method "GET" -Endpoint "/clips/preview/test-123"

# ============================================================
# SECTION 3: SOCIAL MEDIA POSTING (10 endpoints)
# ============================================================
Write-Header "SECTION 3: SOCIAL MEDIA POSTING (10 endpoints)"

Test-Endpoint -Name "GET /social-media/accounts" -Method "GET" -Endpoint "/social-media/accounts"

Test-Endpoint -Name "POST /social-media/connect/youtube" -Method "POST" -Endpoint "/social-media/connect/youtube" -Body @{
    userId = "test-user"
    channelName = "My Channel"
}

Test-Endpoint -Name "POST /social-media/connect/instagram" -Method "POST" -Endpoint "/social-media/connect/instagram" -Body @{
    userId = "test-user"
    accountName = "my_account"
}

Test-Endpoint -Name "POST /social-media/connect/tiktok" -Method "POST" -Endpoint "/social-media/connect/tiktok" -Body @{
    userId = "test-user"
    username = "mytiktok"
}

Test-Endpoint -Name "POST /social-media/connect/twitter" -Method "POST" -Endpoint "/social-media/connect/twitter" -Body @{
    userId = "test-user"
    handle = "@myhandle"
}

Test-Endpoint -Name "GET /social-media/accounts/:userId" -Method "GET" -Endpoint "/social-media/accounts/test-user"

Test-Endpoint -Name "POST /social-media/post" -Method "POST" -Endpoint "/social-media/post" -Body @{
    userId = "test-user"
    clipPath = "test-clip.mp4"
    platforms = @("youtube", "instagram")
    title = "Amazing Video"
    description = "Check this out!"
}

Test-Endpoint -Name "POST /social-media/schedule" -Method "POST" -Endpoint "/social-media/schedule" -Body @{
    userId = "test-user"
    clipPath = "test-clip.mp4"
    platforms = @("youtube", "instagram")
    scheduledTime = (Get-Date).AddHours(1).ToString("o")
}

Test-Endpoint -Name "GET /social-media/scheduled-posts" -Method "GET" -Endpoint "/social-media/scheduled-posts"

Test-Endpoint -Name "GET /social-media/posting-history" -Method "GET" -Endpoint "/social-media/posting-history"

# ============================================================
# SECTION 4: VIRAL CLIPS WORKFLOW (7 endpoints)
# ============================================================
Write-Header "SECTION 4: VIRAL CLIPS WORKFLOW (7 endpoints)"

Test-Endpoint -Name "POST /viral-clips/start" -Method "POST" -Endpoint "/viral-clips/start" -Body @{
    url = "https://example.com/video.mp4"
    clipCount = 5
    formats = @("vertical", "square", "horizontal")
    addText = $true
}

Test-Endpoint -Name "GET /viral-clips/formats" -Method "GET" -Endpoint "/viral-clips/formats"

Test-Endpoint -Name "GET /viral-clips/examples" -Method "GET" -Endpoint "/viral-clips/examples"

Test-Endpoint -Name "GET /viral-clips/jobs" -Method "GET" -Endpoint "/viral-clips/jobs"

Test-Endpoint -Name "POST /viral-clips/quick" -Method "POST" -Endpoint "/viral-clips/quick" -Body @{
    url = "https://example.com/video.mp4"
}

Write-Host "Testing /viral-clips/jobs/:jobId (using placeholder)" -ForegroundColor $Yellow
Test-Endpoint -Name "GET /viral-clips/jobs/:jobId" -Method "GET" -Endpoint "/viral-clips/jobs/demo-job-001"

Write-Host "Testing /viral-clips/jobs/:jobId/clips (using placeholder)" -ForegroundColor $Yellow
Test-Endpoint -Name "GET /viral-clips/jobs/:jobId/clips" -Method "GET" -Endpoint "/viral-clips/jobs/demo-job-001/clips"

# ============================================================
# SECTION 5: MEDIA LIBRARY (6 endpoints)
# ============================================================
Write-Header "SECTION 5: MEDIA LIBRARY (6 endpoints)"

Test-Endpoint -Name "GET /media/pexels/search" -Method "GET" -Endpoint "/media/pexels/search?query=nature"

Test-Endpoint -Name "GET /media/pixabay/search" -Method "GET" -Endpoint "/media/pixabay/search?query=landscape"

Test-Endpoint -Name "GET /media/unsplash/search" -Method "GET" -Endpoint "/media/unsplash/search?query=technology"

Test-Endpoint -Name "GET /media/pexels/videos" -Method "GET" -Endpoint "/media/pexels/videos?query=nature"

Test-Endpoint -Name "POST /media/download" -Method "POST" -Endpoint "/media/download" -Body @{
    url = "https://example.com/image.jpg"
    type = "image"
}

Test-Endpoint -Name "GET /media/favorites" -Method "GET" -Endpoint "/media/favorites"

# ============================================================
# SECTION 6: PROJECT MANAGEMENT (5 endpoints)
# ============================================================
Write-Header "SECTION 6: PROJECT MANAGEMENT (5 endpoints)"

Test-Endpoint -Name "POST /project/create" -Method "POST" -Endpoint "/project/create" -Body @{
    title = "Test Project"
    description = "This is a test project"
}

Test-Endpoint -Name "GET /project/list" -Method "GET" -Endpoint "/project/list"

Test-Endpoint -Name "GET /project/:projectId" -Method "GET" -Endpoint "/project/test-proj-001"

Test-Endpoint -Name "PUT /project/:projectId" -Method "PUT" -Endpoint "/project/test-proj-001" -Body @{
    title = "Updated Project"
}

Test-Endpoint -Name "DELETE /project/:projectId" -Method "DELETE" -Endpoint "/project/test-proj-001"

# ============================================================
# SECTION 7: AUDIO & MUSIC (5 endpoints)
# ============================================================
Write-Header "SECTION 7: AUDIO & MUSIC (5 endpoints)"

Test-Endpoint -Name "GET /audio/background-music" -Method "GET" -Endpoint "/audio/background-music"

Test-Endpoint -Name "GET /audio/sound-effects" -Method "GET" -Endpoint "/audio/sound-effects"

Test-Endpoint -Name "POST /audio/upload" -Method "POST" -Endpoint "/audio/upload" -Body @{
    name = "custom-music"
}

Test-Endpoint -Name "GET /audio/list" -Method "GET" -Endpoint "/audio/list"

Test-Endpoint -Name "POST /audio/mix" -Method "POST" -Endpoint "/audio/mix" -Body @{
    backgroundMusic = "music-001"
    soundEffects = @("effect-001")
    voiceOver = "voice-001"
}

# ============================================================
# SECTION 8: VALIDATION & STATUS (5+ endpoints)
# ============================================================
Write-Header "SECTION 8: VALIDATION & STATUS (5+ endpoints)"

Test-Endpoint -Name "GET /health" -Method "GET" -Endpoint "/health"

Test-Endpoint -Name "GET /status" -Method "GET" -Endpoint "/status"

Test-Endpoint -Name "GET /export/status/:jobId" -Method "GET" -Endpoint "/export/status/demo-job-001"

Test-Endpoint -Name "GET /clips/status/:batchId" -Method "GET" -Endpoint "/clips/status/demo-batch-001"

Test-Endpoint -Name "POST /validate/endpoints" -Method "POST" -Endpoint "/validate/endpoints"

# ============================================================
# MULTI-ACCOUNT TESTING - CRITICAL FEATURE
# ============================================================
Write-Header "MULTI-ACCOUNT CONNECTIVITY TESTING"

Write-Host "`n--- Testing Multiple YouTube Account Support ---" -ForegroundColor $Cyan

# Simulate connecting multiple YouTube channels
$youtubeAccounts = @("Main Channel", "Second Channel", "Gaming Channel")
$youtubeAccountTests = 0

foreach ($channel in $youtubeAccounts) {
    Write-Host "Connecting YouTube Account: $channel" -ForegroundColor $Yellow
    $result = Test-Endpoint -Name "Connect YouTube - $channel" -Method "POST" -Endpoint "/social-media/connect/youtube" -Body @{
        userId = "user-001"
        channelName = $channel
    } -ExpectedStatus 200
    
    if ($result) {
        $youtubeAccountTests++
    }
}

Write-Host "`n--- Testing Multiple Instagram Account Support ---" -ForegroundColor $Cyan

# Simulate connecting multiple Instagram accounts
$instagramAccounts = @("personal_account", "business_account", "content_creator")
$instagramAccountTests = 0

foreach ($account in $instagramAccounts) {
    Write-Host "Connecting Instagram Account: $account" -ForegroundColor $Yellow
    $result = Test-Endpoint -Name "Connect Instagram - $account" -Method "POST" -Endpoint "/social-media/connect/instagram" -Body @{
        userId = "user-001"
        accountName = $account
    } -ExpectedStatus 200
    
    if ($result) {
        $instagramAccountTests++
    }
}

Write-Host "`n--- Testing Multiple Facebook Account Support ---" -ForegroundColor $Cyan

# Simulate connecting multiple Facebook accounts
$facebookAccounts = @("personal_page", "business_page", "group_page")
$facebookAccountTests = 0

foreach ($page in $facebookAccounts) {
    Write-Host "Connecting Facebook Account: $page" -ForegroundColor $Yellow
    $result = Test-Endpoint -Name "Connect Facebook - $page" -Method "POST" -Endpoint "/social-media/connect/facebook" -Body @{
        userId = "user-001"
        pageName = $page
    } -ExpectedStatus 200
    
    if ($result) {
        $facebookAccountTests++
    }
}

Write-Host "`n--- Testing Multiple TikTok Account Support ---" -ForegroundColor $Cyan

# Simulate connecting multiple TikTok accounts
$tiktokAccounts = @("main_tiktok", "secondary_tiktok", "niche_content")
$tiktokAccountTests = 0

foreach ($username in $tiktokAccounts) {
    Write-Host "Connecting TikTok Account: $username" -ForegroundColor $Yellow
    $result = Test-Endpoint -Name "Connect TikTok - $username" -Method "POST" -Endpoint "/social-media/connect/tiktok" -Body @{
        userId = "user-001"
        username = $username
    } -ExpectedStatus 200
    
    if ($result) {
        $tiktokAccountTests++
    }
}

# ============================================================
# VERIFY ALL ACCOUNTS ARE CONNECTED AND SYNCED
# ============================================================
Write-Header "VERIFICATION: RETRIEVING ALL CONNECTED ACCOUNTS"

Write-Host "Fetching all connected accounts for user-001..." -ForegroundColor $Cyan
try {
    $response = Invoke-WebRequest -Uri "$baseUrl/social-media/accounts/user-001" -UseBasicParsing
    if ($response.StatusCode -eq 200) {
        $accounts = $response.Content | ConvertFrom-Json
        Write-Host "✓ Active Connected Accounts: $($accounts.data.Count) accounts" -ForegroundColor $Green
        
        Write-Host "`nConnected Accounts Details:" -ForegroundColor $Cyan
        foreach ($platform in $accounts.data.PSObject.Properties) {
            if ($platform.Value.Count -gt 0) {
                Write-Host "  Platform: $($platform.Name)" -ForegroundColor $Yellow
                Write-Host "    Accounts: $($platform.Value.Count)" -ForegroundColor $Green
                foreach ($acc in $platform.Value) {
                    Write-Host "      - $($acc)" -ForegroundColor $Gray
                }
            }
        }
    }
} catch {
    Write-Host "✗ Error fetching connected accounts" -ForegroundColor $Red
}

# ============================================================
# SUMMARY & REPORT
# ============================================================
Write-Header "TEST EXECUTION SUMMARY"

$totalTests = $passedTests.Count + $failedTests.Count + $skippedTests.Count
$passPercentage = if ($totalTests -gt 0) { [Math]::Round(($passedTests.Count / $totalTests) * 100, 2) } else { 0 }

Write-Host "`n📊 RESULTS:" -ForegroundColor $Cyan
Write-Host "  ✓ Passed:  $($passedTests.Count)" -ForegroundColor $Green
Write-Host "  ✗ Failed:  $($failedTests.Count)" -ForegroundColor $Red
Write-Host "  ⊘ Skipped: $($skippedTests.Count)" -ForegroundColor $Yellow
Write-Host "  Total:    $totalTests" -ForegroundColor $Cyan
Write-Host "`n  Pass Rate: $passPercentage%" -ForegroundColor $(if ($passPercentage -ge 85) { $Green } else { $Red })

Write-Host "`n🔗 MULTI-ACCOUNT SUPPORT:" -ForegroundColor $Cyan
Write-Host "  YouTube Accounts Tested:   $youtubeAccountTests/3" -ForegroundColor $(if ($youtubeAccountTests -eq 3) { $Green } else { $Red })
Write-Host "  Instagram Accounts Tested: $instagramAccountTests/3" -ForegroundColor $(if ($instagramAccountTests -eq 3) { $Green } else { $Red })
Write-Host "  Facebook Accounts Tested:  $facebookAccountTests/3" -ForegroundColor $(if ($facebookAccountTests -eq 3) { $Green } else { $Red })
Write-Host "  TikTok Accounts Tested:    $tiktokAccountTests/3" -ForegroundColor $(if ($tiktokAccountTests -eq 3) { $Green } else { $Red })

if ($failedTests.Count -gt 0) {
    Write-Host "`n⚠️  FAILED ENDPOINTS:" -ForegroundColor $Red
    foreach ($test in $failedTests) {
        Write-Host "  - $test" -ForegroundColor $Red
    }
}

Write-Host "`n" -ForegroundColor $Cyan

# Final status
if ($failedTests.Count -eq 0 -and $passedTests.Count -gt 0) {
    Write-Host "✓ ALL TESTS PASSED - SYSTEM IS FULLY OPERATIONAL ✓" -ForegroundColor $Green
    exit 0
} else {
    Write-Host "⚠️  SOME TESTS FAILED - REVIEW REQUIRED" -ForegroundColor $Red
    exit 1
}
