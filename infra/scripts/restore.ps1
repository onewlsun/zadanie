param(
  [Parameter(Mandatory = $true)]
  [string]$BackupFile
)
$ErrorActionPreference = "Stop"
if (-not (Test-Path $BackupFile)) {
  throw "Backup file not found: $BackupFile"
}
$compose = Join-Path $PSScriptRoot "..\docker-compose.yml"
Get-Content -Raw $BackupFile | docker compose -f $compose exec -T postgres psql -U ncis -d ncis
