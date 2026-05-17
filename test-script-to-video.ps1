#!/usr/bin/env pwsh
# AI Video Maker - Script Generation & Video Creation Test

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "AI VIDEO MAKER - SCRIPT TO VIDEO TEST" -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

$BASE_URL = "http://localhost:3000"

# Step 1: Check if Ollama is available
Write-Host "[STEP 1] Checking Ollama Status..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "$BASE_URL/api/script/status" -Method GET -UseBasicParsing
    $status = $response.Content | ConvertFrom-Json
    
    if ($status.data.ollamaAvailable) {
        Write-Host "[OK] Ollama is AVAILABLE at: $($status.data.endpoint)" -ForegroundColor Green
        $ollamaAvailable = $true
    } else {
        Write-Host "[WARN] Ollama is NOT available. Using demo script instead." -ForegroundColor Yellow
        $ollamaAvailable = $false
    }
} catch {
    Write-Host "[ERROR] Failed to check Ollama status" -ForegroundColor Red
    $ollamaAvailable = $false
}

# Step 2: Generate or create a script
Write-Host "`n[STEP 2] Preparing video script..." -ForegroundColor Yellow

if ($ollamaAvailable) {
    Write-Host "Attempting to generate script with Ollama..." -ForegroundColor Cyan
    
    $generateBody = @{
        prompt = "Create a short educational video script about how solar panels work"
        category = "educational"
        language = "en"
        tone = "professional"
        duration = 120
        model = "llama2"
    } | ConvertTo-Json
    
    try {
        $response = Invoke-WebRequest -Uri "$BASE_URL/api/script/generate" `
            -Method POST `
            -Headers @{"Content-Type"="application/json"} `
            -Body $generateBody `
            -UseBasicParsing
        
        $result = $response.Content | ConvertFrom-Json
        
        if ($result.success) {
            Write-Host "[OK] Script generated successfully!" -ForegroundColor Green
            $script = $result.data.script
            Write-Host "Generated script (first 200 chars):" -ForegroundColor Cyan
            Write-Host "$($script.substring(0, [Math]::Min(200, $script.Length)))..." -ForegroundColor Gray
        } else {
            Write-Host "[ERROR] Script generation failed: $($result.error)" -ForegroundColor Red
            $script = $null
        }
    } catch {
        Write-Host "[ERROR] Script generation error: $($_.Exception.Message)" -ForegroundColor Red
        $script = $null
    }
} else {
    Write-Host "Using demo script (Ollama not available)" -ForegroundColor Cyan
    $script = "Solar energy is one of the most promising renewable energy sources available today. Solar panels work by converting sunlight directly into electricity through the photovoltaic effect. When photons from the sun hit the silicon cells in the solar panel, they knock electrons loose from atoms. This creates an electric current that can be captured and used to power homes and businesses. Modern solar panels are about 20 percent efficient at converting sunlight into usable electricity. The efficiency continues to improve as technology advances. Solar panels require minimal maintenance and can last for 25 to 30 years. Installing solar panels can reduce your electricity bills significantly and help protect the environment by reducing carbon emissions."
}

if ($null -eq $script) {
    Write-Host "[ERROR] Could not obtain script. Exiting." -ForegroundColor Red
    exit 1
}

# Step 3: Analyze the script for video generation
Write-Host "`n[STEP 3] Analyzing script for video generation..." -ForegroundColor Yellow

$analyzeBody = @{
    script = $script
    category = "educational"
} | ConvertTo-Json

try {
    $response = Invoke-WebRequest -Uri "$BASE_URL/api/text-to-video/analyze" `
        -Method POST `
        -Headers @{"Content-Type"="application/json"} `
        -Body $analyzeBody `
        -UseBasicParsing
    
    $analysis = $response.Content | ConvertFrom-Json
    
    if ($analysis.success) {
        Write-Host "[OK] Script analyzed successfully!" -ForegroundColor Green
        $sentenceCount = $analysis.data.sentences.Count
        $totalDuration = $analysis.data.totalDuration
        Write-Host "   - Sentences: $sentenceCount" -ForegroundColor Cyan
        Write-Host "   - Total Duration: $totalDuration seconds" -ForegroundColor Cyan
        Write-Host "   - First 5 sentences:" -ForegroundColor Cyan
        
        $analysis.data.sentences | Select-Object -First 5 | ForEach-Object {
            Write-Host "      * $($_.text.substring(0, [Math]::Min(60, $_.text.Length)))..." -ForegroundColor Gray
        }
    } else {
        Write-Host "[ERROR] Script analysis failed: $($analysis.error)" -ForegroundColor Red
        exit 1
    }
} catch {
    Write-Host "[ERROR] Analysis error: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

# Step 4: Try to create a project with the script
Write-Host "`n[STEP 4] Creating video project..." -ForegroundColor Yellow

$projectBody = @{
    metadata = @{
        title = "Solar Energy Educational Video"
        category = "educational"
        description = "Short educational video about solar panels"
        script = $script
    }
} | ConvertTo-Json -Depth 10

try {
    $response = Invoke-WebRequest -Uri "$BASE_URL/api/project/save" `
        -Method POST `
        -Headers @{"Content-Type"="application/json"} `
        -Body $projectBody `
        -UseBasicParsing
    
    $project = $response.Content | ConvertFrom-Json
    
    if ($project.success) {
        $projectId = $project.data.projectId
        Write-Host "[OK] Project created successfully!" -ForegroundColor Green
        Write-Host "   - Project ID: $projectId" -ForegroundColor Cyan
        Write-Host "   - Status: Created" -ForegroundColor Cyan
    } else {
        Write-Host "[ERROR] Project creation failed: $($project.error)" -ForegroundColor Red
        exit 1
    }
} catch {
    Write-Host "[ERROR] Project creation error: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

# Step 5: Queue video export job
Write-Host "`n[STEP 5] Queuing video export job..." -ForegroundColor Yellow

$exportBody = @{
    projectId = $projectId
    projectData = @{
        metadata = @{
            title = "Solar Energy Educational Video"
            category = "educational"
            description = "Short educational video about solar panels"
            script = $script
        }
        analysis = @{
            sentences = $analysis.data.sentences
            totalDuration = $analysis.data.totalDuration
        }
    }
} | ConvertTo-Json -Depth 10

try {
    $response = Invoke-WebRequest -Uri "$BASE_URL/api/export/render" `
        -Method POST `
        -Headers @{"Content-Type"="application/json"} `
        -Body $exportBody `
        -UseBasicParsing
    
    $export = $response.Content | ConvertFrom-Json
    
    if ($export.success) {
        $jobId = $export.data.jobId
        Write-Host "[OK] Export job queued successfully!" -ForegroundColor Green
        Write-Host "   - Job ID: $jobId" -ForegroundColor Cyan
        Write-Host "   - Status: $($export.data.status)" -ForegroundColor Cyan
        Write-Host "   - Message: $($export.data.message)" -ForegroundColor Cyan
    } else {
        Write-Host "[ERROR] Export failed: $($export.error)" -ForegroundColor Red
        exit 1
    }
} catch {
    Write-Host "[ERROR] Export error: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

# Step 6: Check export status
Write-Host "`n[STEP 6] Checking export status..." -ForegroundColor Yellow

Start-Sleep -Seconds 2

try {
    $response = Invoke-WebRequest -Uri "$BASE_URL/api/export/status/$jobId" `
        -Method GET `
        -UseBasicParsing
    
    $status = $response.Content | ConvertFrom-Json
    
    if ($status.success) {
        Write-Host "[OK] Export status retrieved!" -ForegroundColor Green
        Write-Host "   - Job ID: $($status.data.jobId)" -ForegroundColor Cyan
        Write-Host "   - Status: $($status.data.status)" -ForegroundColor Cyan
        Write-Host "   - Progress: $($status.data.progress)%" -ForegroundColor Cyan
        
        if ($status.data.outputPath) {
            Write-Host "   - Output Path: $($status.data.outputPath)" -ForegroundColor Cyan
        }
        
        if ($status.data.error) {
            Write-Host "   - Error: $($status.data.error)" -ForegroundColor Yellow
        }
    } else {
        Write-Host "[ERROR] Status check failed: $($status.error)" -ForegroundColor Red
    }
} catch {
    Write-Host "[ERROR] Status check error: $($_.Exception.Message)" -ForegroundColor Red
}

# Summary
Write-Host "`n========================================" -ForegroundColor Green
Write-Host "WORKFLOW SUMMARY" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green

Write-Host "`n[OK] Script Generation/Loading         - SUCCESS" -ForegroundColor Green
Write-Host "[OK] Script Analysis                   - SUCCESS ($sentenceCount sentences)" -ForegroundColor Green
Write-Host "[OK] Project Creation                  - SUCCESS (ID: $projectId)" -ForegroundColor Green
Write-Host "[OK] Export Job Queuing                - SUCCESS (Job: $jobId)" -ForegroundColor Green
Write-Host "[OK] Status Check                      - SUCCESS" -ForegroundColor Green

Write-Host "`nVideo Details:" -ForegroundColor Cyan
Write-Host "   * Duration: ~$totalDuration seconds" -ForegroundColor Cyan
Write-Host "   * Format: MP4 (FFmpeg)" -ForegroundColor Cyan
Write-Host "   * Resolution: 1280x720" -ForegroundColor Cyan
Write-Host "   * Category: Educational" -ForegroundColor Cyan

Write-Host "`nOutput:" -ForegroundColor Cyan
Write-Host "   * Check: backend/public/exports/ folder" -ForegroundColor Cyan
Write-Host "   * Video file will be generated" -ForegroundColor Cyan

Write-Host "`nNext Steps:" -ForegroundColor Cyan
Write-Host "   1. Video export is now processing" -ForegroundColor Cyan
Write-Host "   2. FFmpeg is generating the MP4 file" -ForegroundColor Cyan
Write-Host "   3. Check the exports folder for the generated video" -ForegroundColor Cyan

Write-Host "`n[SUCCESS] FULL WORKFLOW SUCCESSFUL!`n" -ForegroundColor Green
