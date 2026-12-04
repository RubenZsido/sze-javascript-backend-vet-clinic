# Vet Clinic API

A TypeScript and Express API prototype for a veterinary clinic. The current
implementation provides appointment-slot availability with domain-level date
validation and automated unit and HTTP tests.

## Requirements

- Node.js `>= 22.12.0`
- npm

## Installation

```powershell
npm install
```

## Run in development

```powershell
npm run dev
```

The API listens on `http://localhost:3000` by default. Set `PORT` to use a
different port:

```powershell
$env:PORT = "4000"
npm run dev
```

Stop the development server with `Ctrl+C`.

## Available commands

```powershell
npm test              # Run all tests once
npm run test:watch    # Run tests in watch mode
npm run typecheck     # Check TypeScript without emitting files
npm run build         # Compile TypeScript to dist/
```

Run the compiled application:

```powershell
npm run build
node dist/src/main.js
```

## API

### Get appointment slots

```http
GET /api/v1/appointments/slots?date=2026-12-07
```

PowerShell example:

```powershell
Invoke-RestMethod `
  "http://localhost:3000/api/v1/appointments/slots?date=2026-12-07" |
  ConvertTo-Json -Depth 5
```

Weekdays return 30-minute slots between 08:00 and 16:00 in the
`Europe/Budapest` time zone. Weekends return an empty list.

Example response:

```json
{
  "data": {
    "date": "2026-12-07",
    "slots": [
      "2026-12-07T07:00:00.000Z",
      "2026-12-07T07:30:00.000Z"
    ]
  }
}
```

Invalid dates return HTTP `400`:

```json
{
  "error": {
    "code": "INVALID_DATE",
    "message": "Date must use YYYY-MM-DD format."
  }
}
```

## Tests

The test suite currently contains:

- Domain tests for weekday, weekend, and invalid-date slot rules
- HTTP tests for successful, weekend, and invalid-date requests

Run them with:

```powershell
npm test
```

## Project structure

```text
src/
  api/          Express routers and HTTP handling
  application/  Application use cases
  domain/       Domain rules and domain errors
  main.ts       Express application and server entry point
tests/
  unit/         Domain tests
  http/         API tests
```

The domain layer does not depend on Express. HTTP errors are converted into a
consistent JSON format by the central error handler.

## Assignment status

This repository is the foundation for the veterinary-clinic semester project.
The current vertical slice is working, but the complete assignment still
requires:

- Four entities: owner, animal, appointment, and treatment
- Database persistence and full CRUD
- Authentication, JWT, password hashing, and admin authorization
- Dependency injection, logging, CORS, and email delivery
- Redis caching and a Dog API or Cat API integration
- Docker Compose, `.env.example`, a Postman collection, and design
  documentation

Keep secrets in environment variables. Do not commit `.env` files.
