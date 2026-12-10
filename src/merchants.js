import { randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { promisify } from 'node:util';

const derive = promisify(scrypt);

export function openDatabase(path) {
  const db = new DatabaseSync(path);
  db.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000; BEGIN IMMEDIATE');
  try {
    if (db.prepare('PRAGMA user_version').get().user_version === 0) {
      db.exec(readFileSync(new URL('./001-foundation.sql', import.meta.url), 'utf8'));
      db.exec('PRAGMA user_version = 1');
    }
    db.exec('COMMIT');
    return db;
  } catch (error) {
    db.exec('ROLLBACK');
    db.close();
    throw error;
  }
}

export function merchantForUser(db, userId) {
  return db.prepare(`
    SELECT merchants.id, business_name, country, category, verification
    FROM merchants JOIN users ON users.merchant_id = merchants.id
    WHERE users.id = ?
  `).get(userId);
}

export async function registerMerchant(db, input) {
  const { businessName, country, category, email, password } = input;
  if (![businessName, category].every(value =>
    typeof value === 'string' && value.trim().length > 0 && value.length <= 120
  ) || typeof country !== 'string' || !/^[A-Z]{2}$/.test(country)
    || typeof email !== 'string' || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    || typeof password !== 'string' || password.length < 12 || password.length > 128) {
    throw Object.assign(new Error('Invalid registration fields'), { code: 'VALIDATION_ERROR' });
  }

  const salt = randomBytes(16);
  const hash = await derive(password, salt, 64);
  const merchantId = randomUUID();
  const userId = randomUUID();

  db.exec('BEGIN IMMEDIATE');
  try {
    const identity = email.toLowerCase();
    if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(identity)) {
      throw Object.assign(new Error('Registration conflicts with an existing account'), { code: 'CONFLICT' });
    }

    db.prepare('INSERT INTO merchants (id, business_name, country, category) VALUES (?, ?, ?, ?)')
      .run(merchantId, businessName.trim(), country, category.trim());
    db.prepare('INSERT INTO users VALUES (?, ?, ?, ?)')
      .run(userId, identity, `${salt.toString('hex')}:${hash.toString('hex')}`, merchantId);
    db.prepare(`
      INSERT INTO ledger_accounts
      SELECT ?, id, 'merchant_liability' FROM assets WHERE enabled = 1
    `).run(merchantId);
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  return { userId, merchant: merchantForUser(db, userId) };
}

export async function authenticate(db, email, password) {
  if (typeof email !== 'string' || email.length > 254
    || typeof password !== 'string' || password.length > 128) return null;

  const account = db.prepare('SELECT id, password_hash FROM users WHERE email = ?').get(email.toLowerCase());
  const [salt, hash] = account?.password_hash.split(':') ?? ['00'.repeat(16), '00'.repeat(64)];
  const candidate = await derive(password, Buffer.from(salt, 'hex'), 64);
  return timingSafeEqual(candidate, Buffer.from(hash, 'hex')) && account ? account.id : null;
}
