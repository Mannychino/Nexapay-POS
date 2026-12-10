# Architecture

The initial application module uses Node.js and SQLite, both available without installing a database service or registry dependencies. SQLite serializes the registration transaction so tenant, credential, and liability account rows commit together. This choice is provisional. Payment storage and reconciliation will need exact base-unit encoding and transactional concurrent settlement tests before accepting payments.
