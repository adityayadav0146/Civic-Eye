$ErrorActionPreference = 'Stop'
$workspaceRoot = Split-Path -Parent $PSScriptRoot
$backendRoot = Join-Path $workspaceRoot 'backend'
$envFile = Join-Path $backendRoot '.env'
$existingBackend = $null

try {
    $existingBackend = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/config' -TimeoutSec 2
} catch {
}

if ($null -ne $existingBackend) {
    if ($existingBackend.gemini_retry_attempts -ne 3) {
        throw 'An older CivicEye backend is responding on port 8000. Stop that backend and rerun this task to load the current code.'
    }
    if ($existingBackend.ai_configured) {
        Write-Output 'Current CivicEye backend is already running with Gemini configured.'
    } else {
        Write-Output 'Current CivicEye backend is already running, but Gemini is not configured. Check backend\.env and restart the backend.'
    }
    exit 0
}

$backendListener = Get-NetTCPConnection -State Listen -LocalPort 8000 -ErrorAction SilentlyContinue
if ($backendListener) {
    throw 'Port 8000 is occupied, but the CivicEye API health check failed. Stop that process before starting the backend.'
}

if (-not (Test-Path $envFile)) {
    throw 'backend\.env is missing. Create it from backend\.env.example and set GEMINI_API_KEY.'
}

$python = Join-Path $backendRoot '.venv312\Scripts\python.exe'
if (-not (Test-Path $python)) {
    $python = Join-Path $backendRoot '.venv\Scripts\python.exe'
}
if (-not (Test-Path $python)) {
    throw 'Python environment not found. Create backend\.venv312 or backend\.venv and install backend\requirements.txt.'
}

Set-Location $backendRoot
& $python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
exit $LASTEXITCODE
