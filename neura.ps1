$venvPy = Join-Path $PSScriptRoot "venv\Scripts\python.exe"
if (Test-Path $venvPy) {
    & $venvPy -m neura_cli @args
} else {
    python -m neura_cli @args
}
