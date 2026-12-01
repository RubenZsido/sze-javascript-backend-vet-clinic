# Vet Clinic backend

TypeScript and Express backend for the Vet Assistant project.

## Development prerequisites

- Node.js 24 (the project baseline is recorded in `.nvmrc`)
- npm
- Docker Desktop running for integration tests

Install dependencies:

```bash
npm install
```

## TDD workflow

1. Start the fast red-green-refactor loop:

   ```bash
   npm run test:watch
   ```

2. Run the complete unit suite:

   ```bash
   npm run test:unit
   ```

3. Check types and the production build:

   ```bash
   npm run typecheck
   npm run build
   ```

4. Run integration tests against disposable PostgreSQL 16 and Redis 8
   containers:

   ```bash
   npm run test:integration
   ```

5. Run every available test layer:

   ```bash
   npm test
   ```

Unit tests must stay independent of Docker. Integration tests use the same
TypeORM migrations as the application and keep `synchronize: false`, so schema
drift is detected instead of hidden by automatic synchronization.

## Test boundaries

- `tests/unit`: pure domain and application behavior with fake clocks and
  mocked ports.
- `tests/integration`: TypeORM, PostgreSQL constraints, Redis behavior, and
  migration verification using Testcontainers.
- `tests/http`: Express request/response contracts with Supertest.
- MSW is reserved for deterministic tests of external breed API calls.

The initial domain slice covers appointment slots and aggregate state rules.
The clinic timezone is `Europe/Budapest`; domain APIs store instants as
`Date` values and validate clinic hours in that timezone.

The API and infrastructure adapters are intentionally not implemented yet.
Their tests should be added before each corresponding production slice.
