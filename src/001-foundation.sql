CREATE TABLE assets (
  id TEXT PRIMARY KEY,
  network TEXT NOT NULL CHECK (network = 'ckb-testnet'),
  symbol TEXT NOT NULL,
  decimals INTEGER CHECK (decimals BETWEEN 0 AND 38),
  type_script TEXT,
  enabled INTEGER NOT NULL CHECK (enabled IN (0, 1)),
  CHECK (enabled = 0 OR decimals IS NOT NULL)
) STRICT;

INSERT INTO assets VALUES ('ckb', 'ckb-testnet', 'CKB', 8, NULL, 1);
INSERT INTO assets VALUES ('rusd', 'ckb-testnet', 'RUSD', NULL, NULL, 0);

CREATE TABLE merchants (
  id TEXT PRIMARY KEY,
  business_name TEXT NOT NULL,
  country TEXT NOT NULL,
  category TEXT NOT NULL,
  verification TEXT NOT NULL DEFAULT 'pending'
    CHECK (verification IN ('pending', 'approved', 'suspended'))
) STRICT;

CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  merchant_id TEXT NOT NULL REFERENCES merchants(id)
) STRICT;

CREATE TABLE ledger_accounts (
  merchant_id TEXT NOT NULL REFERENCES merchants(id),
  asset_id TEXT NOT NULL REFERENCES assets(id),
  kind TEXT NOT NULL CHECK (kind = 'merchant_liability'),
  PRIMARY KEY (merchant_id, asset_id, kind)
) STRICT;
