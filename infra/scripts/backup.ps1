$ErrorActionPreference = "Stop"
$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$output = Join-Path $PSScriptRoot "..\backups\postgres-$timestamp.sql"
New-Item -ItemType Directory -Force -Path (Split-Path $output) | Out-Null
docker compose -f (Join-Path $PSScriptRoot "..\docker-compose.yml") exec -T postgres `
  pg_dump -U ncis -d ncis > $output
Write-Output $output
