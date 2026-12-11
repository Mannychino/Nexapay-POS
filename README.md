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

Run `npm test`, `npm run typecheck`, `npm run lint`, and `npm run format:check` before completing changes.

The pre-existing SQLite merchant foundation remains in `src/merchants.js`; its tests continue to run under `npm test`. It has not yet been migrated into the new service/repository architecture. See `PROGRESS.md` for existing testnet notes.
