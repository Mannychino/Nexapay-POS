# Nexapay POS backend

Standalone TypeScript/Fastify API foundation. Requires Node.js 24.21 or later in the 24.x line.

## Local development

Copy `.env.example` to `.env`, then install dependencies and start the API:

```sh
npm install
npm run dev
```

The health endpoint is available at `http://127.0.0.1:3000/health`; interactive API docs are at `/docs`.
`DATABASE_URL` is configured for the PostgreSQL stage. Database integration and migrations are Phase 2.

## Simulated payment demo

In development, create and confirm an in-memory CKB testnet payment using `/demo/transactions` and `/demo/transactions/{id}/confirm`. These endpoints are not registered in production. Responses are marked `simulated: true`; they do not contact Fiber, create an on-chain transaction, or change a balance. Amounts are positive integer shannons (for example, `100000000` is 1 CKB).

Create a simulated payment with:

```sh
curl -X POST http://127.0.0.1:3000/demo/transactions \
  -H 'content-type: application/json' \
  -d '{"amountBaseUnits":"100000000"}'
```

Use the returned `data.id` to confirm it with `POST /demo/transactions/{id}/confirm`, then fetch its status with `GET /demo/transactions/{id}`.

Run `npm test`, `npm run typecheck`, `npm run lint`, and `npm run format:check` before completing changes.

The pre-existing SQLite merchant foundation remains in `src/merchants.js`; its tests continue to run under `npm test`. It has not yet been migrated into the new service/repository architecture. See `PROGRESS.md` for existing testnet notes.
