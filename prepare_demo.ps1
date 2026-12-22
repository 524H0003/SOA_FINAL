#Requires -Version 5.1
<#
.SYNOPSIS
    Master demo preparation wrapper for Windows PowerShell.
.DESCRIPTION
    Delegates to prepare_demo.py to build/start the full Docker stack,
    wait for health checks, seed all demo accounts/data, and run E2E smoke verification.
.EXAMPLE
    .\prepare_demo.ps1
    .\prepare_demo.ps1 --fresh --open
#>
$ErrorActionPreference = "Stop"
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$PyScript = Join-Path $ScriptDir "prepare_demo.py"

$PythonCmd = Get-Command python -ErrorAction SilentlyContinue
if (-not $PythonCmd) {
    $PythonCmd = Get-Command py -ErrorAction SilentlyContinue
}
if (-not $PythonCmd) {
    Write-Error "Python 3.11+ is required in PATH to run prepare_demo.py."
    exit 1
}

& $PythonCmd.Source $PyScript @args
exit $LASTEXITCODE
