#!/usr/bin/env powershell
<#
.SYNOPSIS
Social Media API Integration Tests
Tests all social media posting endpoints and workflows

.DESCRIPTION
Comprehensive test suite for YouTube, Instagram, TikTok, and Twitter posting

.EXAMPLE
./test-social-media.ps1
#>

param(
    [string]$BackendUrl = "http://localhost:3000",
    [string]$UserId = "test-user-$(Get-Random -Maximum 10000)",
    [string]$VideoPath = "backend/public/exports/video-project-1776484502641-1776484502817-pzqwz6dez.mp4"
)

$ErrorActionPreference = "Continue"
$testsPassed = 0
$testsFailed = 0

function Test-Endpoint {
    param(
        [string]$Name,
        [string]$Method = "GET",
        [string]$Endpoint,
        [object]$Body = $null,
        [int]$ExpectedStatus = 200,
        [string]$Description
    )
    
    Write-Host "`n▶ TEST: $Name" -ForegroundColor Cyan
    Write-Host "   Description: $Description" -ForegroundColor Gray
    
    try {
        $url = "$BackendUrl$Endpoint"
        $headers = @{ "Content-Type" = "application/json" }
        
        $params = @{
            Uri     = $url
            Method  = $Method
            Headers = $headers
            UseBasicParsing = $true
        }
        
        if ($Body) {
            $params["Body"] = $Body | ConvertTo-Json -Depth 10
        }
        
        $response = Invoke-WebRequest @params
        $statusCode = $response.StatusCode
        $content = $response.Content | ConvertFrom-Json
        
        if ($statusCode -eq $ExpectedStatus) {
            Write-Host "   ✅ PASS - Status: $statusCode" -ForegroundColor Green
            Write-Host "   Response: $($content.message)" -ForegroundColor Green
            $script:testsPassed++
            return $content
        } else {
            Write-Host "   ❌ FAIL - Expected $ExpectedStatus, got $statusCode" -ForegroundColor Red
            $script:testsFailed++
            return $null
        }
    } catch {
        if ($_.Exception.Response.StatusCode -eq $ExpectedStatus) {
            Write-Host "   ✅ PASS - Status: $($_.Exception.Response.StatusCode)" -ForegroundColor Green
            $script:testsPassed++
            return $null
        } else {
            Write-Host "   ❌ FAIL - $($_.Exception.Message)" -ForegroundColor Red
            Write-Host "   Error: $($_ | ConvertTo-Json)" -ForegroundColor Red
            $script:testsFailed++
            return $null
        }
    }
}

# ============================================
# TESTS START
# ============================================

Write-Host @"
╔════════════════════════════════════════════════════════════════╗
║     SOCIAL MEDIA API INTEGRATION TEST SUITE                   ║
║     Testing: YouTube, Instagram, TikTok, Twitter/X            ║
╚════════════════════════════════════════════════════════════════╝

Test Config:
  Backend: $BackendUrl
  User ID: $UserId
  Video: $VideoPath

"@ -ForegroundColor Cyan

# Test 1: Get Connected Accounts (should be empty)
Test-Endpoint `
    -Name "Get Connected Accounts (Empty)" `
    -Method "GET" `
    -Endpoint "/api/social-media/accounts?userId=$UserId" `
    -ExpectedStatus 200 `
    -Description "Get list of connected social media accounts (empty on first run)"

# Test 2: Get OAuth URL for YouTube
Test-Endpoint `
    -Name "Get YouTube OAuth URL" `
    -Method "GET" `
    -Endpoint "/api/social-media/auth/youtube?userId=$UserId" `
    -ExpectedStatus 200 `
    -Description "Generate OAuth authentication URL for YouTube"

# Test 3: Get OAuth URL for Instagram
Test-Endpoint `
    -Name "Get Instagram OAuth URL" `
    -Method "GET" `
    -Endpoint "/api/social-media/auth/instagram?userId=$UserId" `
    -ExpectedStatus 200 `
    -Description "Generate OAuth authentication URL for Instagram"

# Test 4: Get OAuth URL for TikTok
Test-Endpoint `
    -Name "Get TikTok OAuth URL" `
    -Method "GET" `
    -Endpoint "/api/social-media/auth/tiktok?userId=$UserId" `
    -ExpectedStatus 200 `
    -Description "Generate OAuth authentication URL for TikTok"

# Test 5: Get OAuth URL for Twitter
Test-Endpoint `
    -Name "Get Twitter OAuth URL" `
    -Method "GET" `
    -Endpoint "/api/social-media/auth/twitter?userId=$UserId" `
    -ExpectedStatus 200 `
    -Description "Generate OAuth authentication URL for Twitter/X"

# Test 6: Post without connected accounts (should fail)
Test-Endpoint `
    -Name "Post Video (No Connected Accounts)" `
    -Method "POST" `
    -Endpoint "/api/social-media/post" `
    -Body @{
        userId = $UserId
        platforms = @("youtube")
        videoPath = $VideoPath
        title = "Test Video"
        description = "Test description"
    } `
    -ExpectedStatus 400 `
    -Description "Verify posting fails when no platforms connected"

# Test 7: Post with invalid data
Test-Endpoint `
    -Name "Post Video (Missing Title)" `
    -Method "POST" `
    -Endpoint "/api/social-media/post" `
    -Body @{
        userId = $UserId
        platforms = @("youtube")
        videoPath = $VideoPath
        description = "Test description"
    } `
    -ExpectedStatus 400 `
    -Description "Verify posting fails with missing required fields"

# Test 8: Post with invalid platform
Test-Endpoint `
    -Name "Post Video (Invalid Platform)" `
    -Method "POST" `
    -Endpoint "/api/social-media/post" `
    -Body @{
        userId = $UserId
        platforms = @("facebook")
        videoPath = $VideoPath
        title = "Test Video"
        description = "Test description"
    } `
    -ExpectedStatus 400 `
    -Description "Verify posting fails with unsupported platform"

# Test 9: Schedule video for future
Write-Host "`n▶ Preparing scheduled video test..." -ForegroundColor Yellow
$futureTime = [int]([datetime]::UtcNow.AddHours(1).Subtract([datetime]"1970-01-01").TotalMilliseconds)

$scheduledResponse = Test-Endpoint `
    -Name "Schedule Video (Future Time)" `
    -Method "POST" `
    -Endpoint "/api/social-media/post" `
    -Body @{
        userId = $UserId
        platforms = @("youtube", "instagram")
        videoPath = $VideoPath
        title = "Scheduled Test Video"
        description = "This video is scheduled for 1 hour from now"
        tags = @("test", "scheduled")
        scheduledTime = $futureTime
    } `
    -ExpectedStatus 200 `
    -Description "Schedule video for future posting"

# Test 10: Get Jobs - if scheduled was created
if ($scheduledResponse) {
    $jobId = $scheduledResponse.data.jobId
    
    Test-Endpoint `
        -Name "Get Posting Jobs" `
        -Method "GET" `
        -Endpoint "/api/social-media/jobs?userId=$UserId&limit=10" `
        -ExpectedStatus 200 `
        -Description "Retrieve all posting jobs for user"
    
    # Test 11: Get Specific Job Status
    Test-Endpoint `
        -Name "Get Job Details" `
        -Method "GET" `
        -Endpoint "/api/social-media/jobs/$jobId" `
        -ExpectedStatus 200 `
        -Description "Get details for specific posting job"
    
    # Test 12: Reschedule Job
    $newFutureTime = [int]([datetime]::UtcNow.AddHours(2).Subtract([datetime]"1970-01-01").TotalMilliseconds)
    
    Test-Endpoint `
        -Name "Reschedule Job" `
        -Method "POST" `
        -Endpoint "/api/social-media/reschedule/$jobId" `
        -Body @{ scheduledTime = $newFutureTime } `
        -ExpectedStatus 200 `
        -Description "Reschedule pending job to new time"
    
    # Test 13: Cancel Job
    Test-Endpoint `
        -Name "Cancel Job" `
        -Method "POST" `
        -Endpoint "/api/social-media/cancel/$jobId" `
        -ExpectedStatus 200 `
        -Description "Cancel pending job"
}

# Test 14: Disconnect (without connection)
Test-Endpoint `
    -Name "Disconnect Account (Not Connected)" `
    -Method "POST" `
    -Endpoint "/api/social-media/disconnect/youtube" `
    -Body @{ userId = $UserId } `
    -ExpectedStatus 200 `
    -Description "Attempt to disconnect account that was never connected"

# ============================================
# TEST SUMMARY
# ============================================

Write-Host @"

╔════════════════════════════════════════════════════════════════╗
║                    TEST SUMMARY                               ║
╚════════════════════════════════════════════════════════════════╝

Total Tests: $($testsPassed + $testsFailed)
Passed: $testsPassed ✅
Failed: $testsFailed ❌

" -ForegroundColor Cyan

if ($testsFailed -eq 0) {
    Write-Host "🎉 ALL TESTS PASSED!" -ForegroundColor Green
    exit 0
} else {
    Write-Host "⚠️  SOME TESTS FAILED - Review errors above" -ForegroundColor Yellow
    exit 1
}
