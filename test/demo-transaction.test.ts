import { afterEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';

describe('simulated demo transactions', () => {
  let app: FastifyInstance | undefined;

  afterEach(async () => {
    await app?.close();
    app = undefined;
  });

  it('creates, confirms, and retrieves a clearly simulated payment', async () => {
    app = await buildApp();
    const created = await app.inject({
      method: 'POST',
      url: '/demo/transactions',
      payload: { amountBaseUnits: '100000000' },
    });
    const transaction = created.json().data;

    expect(created.statusCode).toBe(201);
    expect(transaction).toMatchObject({
      network: 'ckb-testnet',
      assetSymbol: 'CKB',
      amountBaseUnits: '100000000',
      status: 'pending',
      simulated: true,
    });

    const confirmed = await app.inject({
      method: 'POST',
      url: `/demo/transactions/${transaction.id}/confirm`,
    });
    expect(confirmed.statusCode).toBe(200);
    expect(confirmed.json().data).toMatchObject({ status: 'confirmed', simulated: true });
    expect(confirmed.json().data.confirmedAt).toBeTypeOf('string');
    expect(confirmed.json().data.transactionHash).toBeUndefined();

    const retrieved = await app.inject({
      method: 'GET',
      url: `/demo/transactions/${transaction.id}`,
    });
    expect(retrieved.statusCode).toBe(200);
    expect(retrieved.json().data.status).toBe('confirmed');
  });

  it('rejects non-positive integer base-unit amounts', async () => {
    app = await buildApp();
    const response = await app.inject({
      method: 'POST',
      url: '/demo/transactions',
      payload: { amountBaseUnits: '0' },
    });

    expect(response.statusCode).toBe(400);
  });
});
