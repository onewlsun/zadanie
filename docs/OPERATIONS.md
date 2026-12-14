# Deployment and Operations

## Local environment

```sh
npm install
docker compose -f infra/docker-compose.yml up --build
```

## Health and metrics

- Liveness: `GET /health/live`
- Readiness: `GET /health/ready`
- Metrics: `GET /metrics`

## Database backup

```powershell
./infra/scripts/backup.ps1
```

## Database restore

```powershell
./infra/scripts/restore.ps1 -BackupFile ./infra/backups/postgres-YYYYMMDD-HHmmss.sql
```
