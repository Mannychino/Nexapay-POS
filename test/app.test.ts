import { afterEach, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import type { FastifyInstance } from 'fastify';

describe('Fastify application', () => {
  let app: FastifyInstance | undefined;

  afterEach(async () => {
    await app?.close();
    app = undefined;
  });

  it('builds and serves the health endpoint and OpenAPI document', async () => {
    app = await buildApp();
    const health = await app.inject({ method: 'GET', url: '/health' });
    const docs = await app.inject({ method: 'GET', url: '/docs/json' });

    expect(health.statusCode).toBe(200);
    expect(health.json()).toEqual({ status: 'ok' });
    expect(docs.statusCode).toBe(200);
    expect(docs.json().paths['/health']).toBeDefined();
  });
});
