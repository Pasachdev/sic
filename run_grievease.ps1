$ErrorActionPreference = 'Stop'

$RootDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$BackendDir = Join-Path $RootDir 'backend'
$FrontendDir = Join-Path $RootDir 'frontend'
$BackendEnv = Join-Path $BackendDir '.env'
$BackendProcess = $null
$FrontendProcess = $null

function Assert-LastExitCode([string]$Action) {
    if ($LASTEXITCODE -ne 0) {
        throw "$Action failed with exit code $LASTEXITCODE."
    }
}

function Stop-ChildProcess($Process) {
    if ($null -ne $Process -and -not $Process.HasExited) {
        $Taskkill = Get-Command taskkill.exe -ErrorAction SilentlyContinue
        if ($Taskkill) {
            & $Taskkill.Source /PID $Process.Id /T /F | Out-Null
        } else {
            Stop-Process -Id $Process.Id -Force -ErrorAction SilentlyContinue
        }
        Wait-Process -Id $Process.Id -ErrorAction SilentlyContinue
    }
}

try {
    $PythonCommand = Get-Command python -ErrorAction SilentlyContinue
    if (-not $PythonCommand) {
        $PythonCommand = Get-Command py -ErrorAction SilentlyContinue
    }
    if (-not $PythonCommand) {
        throw 'Python 3 is required. Install Python and rerun this launcher.'
    }

    if (-not (Test-Path $BackendEnv)) {
        Copy-Item (Join-Path $BackendDir '.env.example') $BackendEnv
    }

    # Generate a local signing key for a new or blank example environment.
    $EnvLines = [System.Collections.Generic.List[string]]::new()
    if (Test-Path $BackendEnv) {
        [System.IO.File]::ReadAllLines($BackendEnv) | ForEach-Object { $EnvLines.Add($_) }
    }
    $SecretLine = -1
    for ($Index = 0; $Index -lt $EnvLines.Count; $Index++) {
        if ($EnvLines[$Index] -match '^SECRET_KEY=(.*)$') {
            $SecretLine = $Index
            break
        }
    }
    $NeedsSecret = $SecretLine -lt 0 -or [string]::IsNullOrWhiteSpace(($EnvLines[$SecretLine] -replace '^SECRET_KEY=', ''))
    if ($NeedsSecret) {
        $KeyBytes = New-Object byte[] 48
        $Random = [System.Security.Cryptography.RandomNumberGenerator]::Create()
        $Random.GetBytes($KeyBytes)
        $Random.Dispose()
        $Secret = [Convert]::ToBase64String($KeyBytes).TrimEnd('=').Replace('+', '-').Replace('/', '_')
        if ($SecretLine -lt 0) {
            $EnvLines.Add("SECRET_KEY=$Secret")
        } else {
            $EnvLines[$SecretLine] = "SECRET_KEY=$Secret"
        }
        $Utf8NoBom = [System.Text.UTF8Encoding]::new($false)
        [System.IO.File]::WriteAllText($BackendEnv, (($EnvLines -join [Environment]::NewLine) + [Environment]::NewLine), $Utf8NoBom)
    }

    $VenvPython = Join-Path $BackendDir '.venv\Scripts\python.exe'
    $Uvicorn = Join-Path $BackendDir '.venv\Scripts\uvicorn.exe'
    $Alembic = Join-Path $BackendDir '.venv\Scripts\alembic.exe'
    if (-not (Test-Path $VenvPython)) {
        Write-Host 'Preparing backend Python environment...'
        Push-Location $BackendDir
        try {
            if ($PythonCommand.Name -eq 'py.exe' -or $PythonCommand.Name -eq 'py') {
                & $PythonCommand.Source -3 -m venv .venv
            } else {
                & $PythonCommand.Source -m venv .venv
            }
            Assert-LastExitCode 'Creating the backend virtual environment'
        } finally {
            Pop-Location
        }
    }
    if (-not (Test-Path $Uvicorn) -or -not (Test-Path $Alembic)) {
        Write-Host 'Installing backend dependencies...'
        Push-Location $BackendDir
        try {
            & $VenvPython -m pip install -r requirements.txt
            Assert-LastExitCode 'Installing backend dependencies'
        } finally {
            Pop-Location
        }
    }

    $NpmCommand = Get-Command npm.cmd -ErrorAction SilentlyContinue
    if (-not $NpmCommand) {
        throw 'Node.js and npm are required for the frontend. Install Node.js and rerun this launcher.'
    }
    if (-not (Test-Path (Join-Path $FrontendDir 'node_modules\.bin\vite.cmd'))) {
        Write-Host 'Installing frontend dependencies...'
        Push-Location $FrontendDir
        try {
            & $NpmCommand.Source install
            Assert-LastExitCode 'Installing frontend dependencies'
        } finally {
            Pop-Location
        }
    }

    Write-Host 'Applying database migrations...'
    Push-Location $BackendDir
    try {
        & $Alembic upgrade head
        Assert-LastExitCode 'Applying database migrations'
        Write-Host 'Preparing demo data (existing records are preserved)...'
        & $VenvPython seed.py
        Assert-LastExitCode 'Preparing demo data'
    } finally {
        Pop-Location
    }

    Write-Host 'Starting GrievEase API at http://127.0.0.1:8000...'
    $BackendProcess = Start-Process -FilePath $Uvicorn `
        -ArgumentList @('main:app', '--host', '127.0.0.1', '--port', '8000', '--reload') `
        -WorkingDirectory $BackendDir -PassThru -NoNewWindow

    Write-Host 'Waiting for the API...'
    $ApiReady = $false
    for ($Attempt = 0; $Attempt -lt 30; $Attempt++) {
        if ($BackendProcess.HasExited) {
            throw 'Backend stopped during startup. Check the API output above.'
        }
        try {
            $Health = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/health' -TimeoutSec 1
            if ($Health.status -eq 'healthy') {
                $ApiReady = $true
                break
            }
        } catch {
            Start-Sleep -Seconds 1
        }
    }
    if (-not $ApiReady) {
        throw 'Backend did not become ready within 30 seconds.'
    }

    Write-Host 'Starting GrievEase frontend at http://127.0.0.1:5173...'
    $FrontendProcess = Start-Process -FilePath $NpmCommand.Source `
        -ArgumentList @('run', 'dev', '--', '--host', '127.0.0.1', '--strictPort') `
        -WorkingDirectory $FrontendDir -PassThru -NoNewWindow

    Write-Host 'GrievEase is running. Press Ctrl+C to stop both servers.'
    while ($true) {
        Start-Sleep -Seconds 1
        if ($BackendProcess.HasExited) {
            throw 'Backend stopped. Check the API output above.'
        }
        if ($FrontendProcess.HasExited) {
            throw 'Frontend stopped. Check the frontend output above.'
        }
    }
} catch {
    Write-Error $_
    exit 1
} finally {
    Stop-ChildProcess $FrontendProcess
    Stop-ChildProcess $BackendProcess
}
