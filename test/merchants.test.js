import assert from 'node:assert/strict';
import { test } from 'node:test';
import { authenticate, merchantForUser, openDatabase, registerMerchant } from '../src/merchants.js';

const registration = {
  businessName: 'Demo shop',
  country: 'NG',
  category: 'Retail',
  email: 'shop@example.test',
  password: 'synthetic demo password',
};

test('registration provisions a pending tenant and an account for CKB only', async t => {
  const db = openDatabase(':memory:');
  t.after(() => db.close());
  const first = await registerMerchant(db, registration);
  const second = await registerMerchant(db, { ...registration, email: 'other@example.test' });

  assert.equal(first.merchant.verification, 'pending');
  assert.notEqual(first.merchant.id, second.merchant.id);
  assert.equal(merchantForUser(db, first.userId).id, first.merchant.id);
  assert.equal(merchantForUser(db, first.merchant.id), undefined);
  assert.deepEqual(
    db.prepare('SELECT asset_id FROM ledger_accounts WHERE merchant_id = ?').all(first.merchant.id)
      .map(row => row.asset_id),
    ['ckb'],
  );
  assert.equal(await authenticate(db, 'SHOP@example.test', registration.password), first.userId);
  assert.equal(await authenticate(db, registration.email, 'incorrect password'), null);
  assert.equal(await authenticate(db, 'absent@example.test', registration.password), null);
});

test('duplicate registration and failed account provisioning leave no partial tenant', async t => {
  const db = openDatabase(':memory:');
  t.after(() => db.close());
  await registerMerchant(db, registration);
  await assert.rejects(registerMerchant(db, { ...registration, email: 'SHOP@example.test' }), { code: 'CONFLICT' });
  db.exec(`CREATE TRIGGER fail_provisioning BEFORE INSERT ON ledger_accounts
    BEGIN SELECT RAISE(ABORT, 'provisioning failed'); END;`);
  await assert.rejects(registerMerchant(db, { ...registration, email: 'rollback@example.test' }), /provisioning failed/);
  for (const table of ['merchants', 'users', 'ledger_accounts']) {
    assert.equal(db.prepare(`SELECT count(*) AS total FROM ${table}`).get().total, 1);
  }
});
