$ErrorActionPreference = 'Stop'
$workspaceRoot = Split-Path -Parent $PSScriptRoot
$frontendRoot = Join-Path $workspaceRoot 'frontend'
$frontendListener = Get-NetTCPConnection -State Listen -LocalPort 5173 -ErrorAction SilentlyContinue

if ($frontendListener) {
    try {
        $response = Invoke-WebRequest -Uri 'http://localhost:5173/' -TimeoutSec 3 -UseBasicParsing
        if ($response.StatusCode -ne 200) {
            throw 'Unexpected HTTP status.'
        }
    } catch {
        throw 'Port 5173 is already occupied but CivicEye did not respond. Stop the process using that port, then reopen the workspace.'
    }
    Write-Output 'CivicEye frontend is already running at http://localhost:5173/.'
    exit 0
}

if (-not (Test-Path (Join-Path $frontendRoot 'node_modules\.bin\vite.cmd'))) {
    throw 'Frontend dependencies are missing. Run npm install in the frontend folder.'
}

$nodeDirectory = 'C:\Program Files\nodejs'
if (Test-Path (Join-Path $nodeDirectory 'node.exe')) {
    $env:Path = $nodeDirectory + ';' + $env:Path
}
if (-not (Get-Command npm.cmd -ErrorAction SilentlyContinue)) {
    throw 'Node.js and npm were not found. Install Node.js 20 or newer.'
}

Set-Location $frontendRoot
npm.cmd run dev
exit $LASTEXITCODE
