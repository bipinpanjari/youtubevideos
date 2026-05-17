#!/usr/bin/env pwsh
# Test VideoExpress Integration

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "VIDEOEXPRESS INTEGRATION TEST" -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

$BASE_URL = "http://localhost:3000"

# Demo script
$script = "Solar energy is one of the most promising renewable energy sources available today. Solar panels work by converting sunlight directly into electricity through the photovoltaic effect. When photons from the sun hit the silicon cells in the solar panel, they knock electrons loose from atoms. This creates an electric current that can be captured and used to power homes and businesses."

Write-Host "[STEP 1] Analyzing script..." -ForegroundColor Yellow
$analyzeBody = @{
    script = $script
    category = "educational"
} | ConvertTo-Json

$response = Invoke-WebRequest -Uri "$BASE_URL/api/text-to-video/analyze" -Method POST -Headers @{"Content-Type"="application/json"} -Body $analyzeBody -UseBasicParsing
$analysis = $response.Content | ConvertFrom-Json

Write-Host "[OK] Analysis complete: $($analysis.data.sentences.Count) sentences, $($analysis.data.totalDuration) seconds" -ForegroundColor Green

# Create project
Write-Host "`n[STEP 2] Creating project..." -ForegroundColor Yellow
$projectBody = @{
    metadata = @{
        title = "Solar Energy Educational Video"
        category = "educational"
        description = "Educational video about solar panels"
        script = $script
    }
} | ConvertTo-Json -Depth 10

$response = Invoke-WebRequest -Uri "$BASE_URL/api/project/save" -Method POST -Headers @{"Content-Type"="application/json"} -Body $projectBody -UseBasicParsing
$project = $response.Content | ConvertFrom-Json
$projectId = $project.data.projectId

Write-Host "[OK] Project created: $projectId" -ForegroundColor Green

# Export with VideoExpress data
Write-Host "`n[STEP 3] Queueing export with VideoExpress support..." -ForegroundColor Yellow
$exportBody = @{
    projectId = $projectId
    projectData = @{
        metadata = @{
            title = "Solar Energy Educational Video"
            category = "educational"
            description = "Educational video about solar panels"
            script = $script
        }
        analysis = @{
            sentences = $analysis.data.sentences
            totalDuration = $analysis.data.totalDuration
        }
    }
} | ConvertTo-Json -Depth 10

$response = Invoke-WebRequest -Uri "$BASE_URL/api/export/render" -Method POST -Headers @{"Content-Type"="application/json"} -Body $exportBody -UseBasicParsing
$export = $response.Content | ConvertFrom-Json
$jobId = $export.data.jobId

Write-Host "[OK] Export job queued: $jobId" -ForegroundColor Green

# Check status
Start-Sleep -Seconds 2
Write-Host "`n[STEP 4] Checking export status..." -ForegroundColor Yellow
$response = Invoke-WebRequest -Uri "$BASE_URL/api/export/status/$jobId" -Method GET -UseBasicParsing
$status = $response.Content | ConvertFrom-Json

Write-Host "`n========================================" -ForegroundColor Green
Write-Host "EXPORT RESULTS" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host "Status: $($status.data.status)" -ForegroundColor Cyan
Write-Host "Progress: $($status.data.progress)%" -ForegroundColor Cyan
Write-Host "Method: $($status.data.method)" -ForegroundColor Cyan
Write-Host "Output: $($status.data.outputPath)" -ForegroundColor Cyan

if ($status.data.status -eq "completed") {
    Write-Host "`n[SUCCESS] Video export completed!" -ForegroundColor Green
} else {
    Write-Host "`n[INFO] Video export status: $($status.data.status)" -ForegroundColor Yellow
}

Write-Host "`n"
