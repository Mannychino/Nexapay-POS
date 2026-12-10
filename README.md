# Nexapay POS

Phase 1 foundation for a CKB testnet merchant terminal. Requires Node.js 24.21 or later in the 24.x line.

Run `npm ci --offline` and `npm test` in this directory. No external database service is required for this slice. The first call to `openDatabase(path)` applies the schema and asset seed transactionally. Tests use synthetic accounts and an in-memory database.

The current entry points are application functions in `src/merchants.js`. See `PROGRESS.md` for live testnet status.
