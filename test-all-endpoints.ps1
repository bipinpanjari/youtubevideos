#!/usr/bin/env pwsh
# Comprehensive API Endpoint Test Suite

$BASE_URL = "http://localhost:3000"
$TESTS_PASSED = 0
$TESTS_FAILED = 0

function Test-Endpoint {
    param(
        [string]$Name,
        [string]$Method,
        [string]$Endpoint,
        [hashtable]$Body,
        [int]$ExpectedStatus = 200,
        [bool]$ValidateSuccess = $true
    )
    
    Write-Host "`n[$Name]" -ForegroundColor Cyan
    Write-Host "  $Method $Endpoint" -ForegroundColor Gray
    
    try {
        $uri = "$BASE_URL$Endpoint"
        $params = @{
            Uri = $uri
            Method = $Method
            UseBasicParsing = $true
            Headers = @{"Content-Type" = "application/json"}
            ErrorAction = "Stop"
        }
        
        if ($Body) {
            $params.Body = $Body | ConvertTo-Json -Depth 10
        }
        
        $response = Invoke-WebRequest @params
        $content = $response.Content | ConvertFrom-Json
        
        # Check response format
        $hasSuccess = $content.PSObject.Properties.Name -contains "success"
        $hasMessage = $content.PSObject.Properties.Name -contains "message"
        $hasTimestamp = $content.PSObject.Properties.Name -contains "timestamp"
        
        if ($response.StatusCode -eq $ExpectedStatus -and $hasSuccess -and $hasMessage -and $hasTimestamp) {
            if ($ValidateSuccess -and $content.success -eq $false) {
                Write-Host "  ❌ FAILED: Expected success=true but got false" -ForegroundColor Red
                Write-Host "     Error: $($content.error)" -ForegroundColor Red
                $TESTS_FAILED++
            } else {
                Write-Host "  ✅ PASSED (Status: $($response.StatusCode))" -ForegroundColor Green
                if ($content.data) {
                    Write-Host "     Data keys: $($content.data.PSObject.Properties.Name -join ', ')" -ForegroundColor DarkGray
                }
                $TESTS_PASSED++
            }
        } else {
            Write-Host "  ❌ FAILED" -ForegroundColor Red
            Write-Host "     Expected status $ExpectedStatus, got $($response.StatusCode)" -ForegroundColor Red
            Write-Host "     Response: $($content | ConvertTo-Json -Depth 2)" -ForegroundColor Red
            $TESTS_FAILED++
        }
    }
    catch {
        $errorResponse = $_.Exception.Response
        if ($errorResponse) {
            $reader = New-Object System.IO.StreamReader($errorResponse.GetResponseStream())
            $content = $reader.ReadToEnd() | ConvertFrom-Json
            $statusCode = $errorResponse.StatusCode.value__
            
            if ($statusCode -eq $ExpectedStatus) {
                Write-Host "  ✅ PASSED (Status: $statusCode - Expected Error)" -ForegroundColor Green
                Write-Host "     Error: $($content.error)" -ForegroundColor DarkGray
                $TESTS_PASSED++
            } else {
                Write-Host "  ❌ FAILED" -ForegroundColor Red
                Write-Host "     Expected status $ExpectedStatus, got $statusCode" -ForegroundColor Red
                Write-Host "     Error: $($content.error)" -ForegroundColor Red
                $TESTS_FAILED++
            }
        } else {
            Write-Host "  ❌ FAILED: $($_.Exception.Message)" -ForegroundColor Red
            $TESTS_FAILED++
        }
    }
}

Write-Host "
================================
  API ENDPOINT TEST SUITE
================================
" -ForegroundColor Yellow

# --- HEALTH CHECK ---
Write-Host "`n=== HEALTH CHECK ===" -ForegroundColor Yellow
Test-Endpoint -Name "Health Check" -Method "GET" -Endpoint "/health"

# --- SCRIPT ROUTES ---
Write-Host "`n=== SCRIPT ROUTES ===" -ForegroundColor Yellow
Test-Endpoint -Name "Script Status" -Method "GET" -Endpoint "/api/script/status"
Test-Endpoint -Name "Analyze Script (Valid)" -Method "POST" -Endpoint "/api/script/analyze" `
    -Body @{script = "This is segment one. This is segment two. This is segment three"; category = "educational"}
Test-Endpoint -Name "Analyze Script (Empty)" -Method "POST" -Endpoint "/api/script/analyze" `
    -Body @{script = ""; category = "educational"} -ExpectedStatus 400 -ValidateSuccess $false

# --- MEDIA ROUTES ---
Write-Host "`n=== MEDIA ROUTES ===" -ForegroundColor Yellow
Test-Endpoint -Name "Media Search (Valid)" -Method "GET" -Endpoint "/api/media/search?query=nature&type=video"
Test-Endpoint -Name "Media Search (Empty Query)" -Method "GET" -Endpoint "/api/media/search?query=" -ExpectedStatus 400
Test-Endpoint -Name "Pexels Search" -Method "GET" -Endpoint "/api/media/pexels?query=nature&type=video"

# --- EXPORT ROUTES ---
Write-Host "`n=== EXPORT ROUTES ===" -ForegroundColor Yellow
Test-Endpoint -Name "Export Render" -Method "POST" -Endpoint "/api/export/render" `
    -Body @{projectId = "test-project-123"}
Test-Endpoint -Name "Export Status" -Method "GET" -Endpoint "/api/export/status/job-123"

# --- AVATAR ROUTES ---
Write-Host "`n=== AVATAR ROUTES ===" -ForegroundColor Yellow
Test-Endpoint -Name "Avatar Status" -Method "GET" -Endpoint "/api/avatar/status/avatar-1"
Test-Endpoint -Name "Generate Avatar (Invalid)" -Method "POST" -Endpoint "/api/avatar/generate" `
    -Body @{} -ExpectedStatus 400 -ValidateSuccess $false

# --- PROJECT ROUTES ---
Write-Host "`n=== PROJECT ROUTES ===" -ForegroundColor Yellow
Test-Endpoint -Name "Project List" -Method "GET" -Endpoint "/api/project" -ExpectedStatus 200
Test-Endpoint -Name "Project Save" -Method "POST" -Endpoint "/api/project/save" `
    -Body @{metadata = @{title = "Test Project"; category = "test"}} -ExpectedStatus 201
Test-Endpoint -Name "Project Get (Not Found)" -Method "GET" -Endpoint "/api/project/nonexistent-id" -ExpectedStatus 404

# --- AUDIO ROUTES ---
Write-Host "`n=== AUDIO ROUTES ===" -ForegroundColor Yellow
Test-Endpoint -Name "Audio Search" -Method "GET" -Endpoint "/api/audio/search?query=jazz&genre=music"
Test-Endpoint -Name "TTS (Valid)" -Method "POST" -Endpoint "/api/audio/tts" `
    -Body @{text = "This is a test message"; language = "en"; voice = "default"}
Test-Endpoint -Name "TTS (Empty)" -Method "POST" -Endpoint "/api/audio/tts" `
    -Body @{text = ""; language = "en"} -ExpectedStatus 400 -ValidateSuccess $false

# --- MOVIE ROUTES ---
Write-Host "`n=== MOVIE ROUTES ===" -ForegroundColor Yellow
Test-Endpoint -Name "Parse Script" -Method "POST" -Endpoint "/api/movie/parse-script" `
    -Body @{script = "INT. OFFICE - DAY`nJohn walks in."}
Test-Endpoint -Name "Generate Character Voices" -Method "POST" -Endpoint "/api/movie/generate-character-voices" `
    -Body @{characters = @(@{id = "char1"; name = "Sarah"}; @{id = "char2"; name = "John"})}

# --- TEXT-TO-VIDEO ROUTES ---
Write-Host "`n=== TEXT-TO-VIDEO ROUTES ===" -ForegroundColor Yellow
Test-Endpoint -Name "Analyze (Valid)" -Method "POST" -Endpoint "/api/text-to-video/analyze" `
    -Body @{script = "Scene one. Scene two. Scene three"; category = "drama"}
Test-Endpoint -Name "Classify Genre" -Method "POST" -Endpoint "/api/text-to-video/classify-genre" `
    -Body @{text = "A young hero discovers an ancient secret..."}
Test-Endpoint -Name "Detect Emotion" -Method "POST" -Endpoint "/api/text-to-video/detect-emotion" `
    -Body @{text = "I am so happy and excited about this!"}

# --- VIDEO-EXPRESS ROUTES ---
Write-Host "`n=== VIDEO-EXPRESS ROUTES ===" -ForegroundColor Yellow
Test-Endpoint -Name "VideoExpress Status" -Method "GET" -Endpoint "/api/video-express/status"
Test-Endpoint -Name "VideoExpress Job Status" -Method "GET" -Endpoint "/api/video-express/job/job-123" -ExpectedStatus 404

# --- EXPLAINER ROUTES ---
Write-Host "`n=== EXPLAINER ROUTES ===" -ForegroundColor Yellow
Test-Endpoint -Name "Explainer Status" -Method "GET" -Endpoint "/api/explainer/status"
Test-Endpoint -Name "Explainer Health" -Method "GET" -Endpoint "/api/explainer/health"

# --- VALIDATION TESTS ---
Write-Host "`n=== INPUT VALIDATION TESTS ===" -ForegroundColor Yellow
Test-Endpoint -Name "Script Analysis (Missing Category)" -Method "POST" -Endpoint "/api/script/analyze" `
    -Body @{script = "Valid script text"} -ExpectedStatus 400 -ValidateSuccess $false
Test-Endpoint -Name "Media Search (Missing Query)" -Method "GET" -Endpoint "/api/media/search" -ExpectedStatus 400
Test-Endpoint -Name "Project Delete (Empty ID)" -Method "DELETE" -Endpoint "/api/project/" -ExpectedStatus 404

# --- SUMMARY ---
Write-Host "`
================================
  TEST SUMMARY
================================
" -ForegroundColor Yellow
Write-Host "✅ PASSED: $TESTS_PASSED" -ForegroundColor Green
Write-Host "❌ FAILED: $TESTS_FAILED" -ForegroundColor Red
Write-Host "Total: $($TESTS_PASSED + $TESTS_FAILED)" -ForegroundColor Cyan

if ($TESTS_FAILED -eq 0) {
    Write-Host "`n🎉 ALL TESTS PASSED!" -ForegroundColor Green
} else {
    Write-Host "`n⚠️  Some tests failed. Review above for details." -ForegroundColor Yellow
}
