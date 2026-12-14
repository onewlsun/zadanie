# NCIS-KVE

Monorepo for the digital complex independent expert examination system.

## Requirements

- Node.js 20+
- Docker Compose

## Local start

```sh
npm install
docker compose -f infra/docker-compose.yml up --build
```

## API

- `http://localhost:3000/health/live`
- `http://localhost:3000/health/ready`

## Tests

```sh
npm test
npm run lint
```
