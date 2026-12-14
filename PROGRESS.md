# Phase 1 progress

## Backend specification — project foundation

- Added a strict TypeScript configuration, Fastify `buildApp()` and process entry point, health route/controller, and Swagger UI at `/docs`.
- Added typed environment configuration and `.env.example`, including the PostgreSQL connection setting for the next database stage.
- Added Vitest app coverage, lint/format configuration, and package scripts while preserving the existing SQLite merchant test in `npm test`.
- The existing merchant persistence remains a separate legacy slice; the foundation does not include production payment behavior or Fiber integration.
- Dependency installation and generated lockfile refresh are pending: npm registry requests timed out in this environment. Consequently, the new app test, typecheck, lint, and format checks could not be run. Existing merchant test passed with `node --test test/merchants.test.js`.
- Added a development-only in-memory simulated CKB payment flow at `POST /demo/transactions`, `POST /demo/transactions/:transactionId/confirm`, and `GET /demo/transactions/:transactionId`. It is explicitly marked simulated, is not registered in production, and does not submit an on-chain transaction or post to a ledger. Tests were added, but remain unrun until dependencies install.

## 2026-12-10

- The parent workspace had no tracked application files or commits. Initialized a separate local repository in `nexapay-pos/`.
- `git -C ~/fiber rev-parse HEAD` and `~/.fiber/fnn --version` confirmed Fiber v0.10.1 at `d9b6bbd74faf5b168244e3ddea5b6762a04e0a71`.
- Read-only `node_info` and `list_channels` calls failed to connect to both loopback RPC ports (8227 and 8237). `ss -lnt` could not open a netlink socket in this session.
- CKB RPC `get_transaction` for `0x6432b30f9beefbd2828775c6bba32781a4cf681aa2de1ae76734b533cd2870d4` failed at DNS resolution for `testnet.ckbapp.dev`. Funding confirmation, channel state and direction, and off-chain payment remain unverified. No financial operations were attempted.
- RUSD remains disabled. Its precision, node allowlist and suitable channel balances still need verification.
- Started Gate 1 with a provisional Node 24 and SQLite implementation. PostgreSQL tooling was absent. Implemented the first migration, atomic merchant and liability account provisioning, credential validation, and lookup by authenticated user ID.
- Ran `npm install --package-lock-only --offline` and `npm test`. Tests use a real in-memory SQLite database and synthetic credentials. Coverage includes account provisioning, email normalization, credential verification, tenant lookup and rollback.
- Next infrastructure step is to inspect both existing node identities from the operator environment, confirm funding and channel readiness, and obtain operator authorization for a bounded live CKB payment. Next application step is session-backed endpoints and audited operator approval.
