param(
  [int]$Port = 4173
)

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$serverScript = Join-Path $scriptDir 'start-server.ps1'
$url = "http://127.0.0.1:$Port/"

Start-Process powershell.exe -ArgumentList "-NoProfile -ExecutionPolicy Bypass -File `"$serverScript`" -Port $Port" -WindowStyle Minimized
Start-Sleep -Milliseconds 650
Start-Process $url
Write-Host "Opened WakeSpeak demo at $url" -ForegroundColor Green
