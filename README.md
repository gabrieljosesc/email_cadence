# Email Cadence Monorepo

Small TypeScript monorepo app using:
- `apps/web` (Next.js)
- `apps/api` (NestJS)
- `apps/worker` (Temporal TypeScript Worker)

It supports:
- creating/updating cadences
- enrolling contacts
- running cadence steps in a Temporal workflow
- updating cadence steps while workflow is running

## Monorepo structure

```text
repo/
  apps/
    web/
    api/
    worker/
  packages/
    shared/
  package.json
  tsconfig.base.json
  README.md
```

## Requirements

- Node.js 18+
- npm
- Temporal server available in environment

## Temporal configuration

Set these environment variables (for API and Worker):

- `TEMPORAL_ADDRESS` (example: `localhost:7233`)
- `TEMPORAL_NAMESPACE` (example: `default`)
- `TEMPORAL_TASK_QUEUE` (example: `email-cadence`)

For web:
- `NEXT_PUBLIC_API_URL` (example: `http://localhost:3001`)

## Install

From repo root:

```bash
npm install
```

## Run apps

From repo root:

- Run all:
```bash
npm run dev
```

- Run individually:
```bash
npm run dev:web
npm run dev:api
npm run dev:worker
```

## API endpoints

### Cadences

- `POST /cadences` - create cadence
- `GET /cadences/:id` - get cadence
- `PUT /cadences/:id` - update cadence

### Enrollments

- `POST /enrollments` with body:
```json
{
  "cadenceId": "cad_123",
  "contactEmail": "user@mail.com"
}
```

- `GET /enrollments/:id` - query workflow state

- `POST /enrollments/:id/update-cadence` with body:
```json
{
  "steps": [
    { "id": "1", "type": "SEND_EMAIL", "subject": "Updated", "body": "Hi" },
    { "id": "2", "type": "WAIT", "seconds": 30 }
  ]
}
```

## Example cadence payload contract

```json
{
  "id": "cad_123",
  "name": "Welcome Flow",
  "steps": [
    { "id": "1", "type": "SEND_EMAIL", "subject": "Welcome", "body": "Hello there" },
    { "id": "2", "type": "WAIT", "seconds": 10 },
    { "id": "3", "type": "SEND_EMAIL", "subject": "Follow up", "body": "Checking in" }
  ]
}
```

## Notes

- Email sending is mocked and always succeeds.
- No authentication is implemented.
- No test suite is required for this assessment.
