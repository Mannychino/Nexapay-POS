import Fastify from 'fastify';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fiberPaymentRoutes } from '../src/routes/fiber-payment.routes.js';
import type { FiberService } from '../src/modules/fiber/fiber.service.js';

describe('Fiber payment routes', () => {
  let app: Awaited<ReturnType<typeof Fastify>> | undefined;

  afterEach(async () => {
    await app?.close();
    app = undefined;
  });

  async function createApp(service: Partial<FiberService>) {
    app = Fastify();
    await app.register(fiberPaymentRoutes, {
      service: service as FiberService,
    });
    await app.ready();
    return app;
  }

  it('creates a CKB testnet invoice using hexadecimal shannons', async () => {
    const createInvoice = vi.fn().mockResolvedValue({
      invoice_address: 'fiber-invoice-address',
      invoice: {
        currency: 'Fibt',
        amount: '0x3b9aca00',
        signature: null,
        data: {
          timestamp: '0x1',
          payment_hash: `0x${'a'.repeat(64)}`,
          attrs: [],
        },
      },
    });

    const server = await createApp({ createInvoice });

    const response = await server.inject({
      method: 'POST',
      url: '/api/payments/invoices',
      payload: {
        amountShannons: '1000000000',
        description: 'Nexapay checkout',
      },
    });

    expect(response.statusCode).toBe(201);
    expect(createInvoice).toHaveBeenCalledWith({
      amount: '0x3b9aca00',
      currency: 'Fibt',
      description: 'Nexapay checkout',
    });
    expect(response.json().invoice_address).toBe('fiber-invoice-address');
  });

  it('rejects zero, negative, and non-integer amounts', async () => {
    const createInvoice = vi.fn();
    const server = await createApp({ createInvoice });

    for (const amountShannons of ['0', '-100', '1.5', 'abc']) {
      const response = await server.inject({
        method: 'POST',
        url: '/api/payments/invoices',
        payload: { amountShannons },
      });

      expect(response.statusCode).toBe(400);
    }

    expect(createInvoice).not.toHaveBeenCalled();
  });

  it('rejects amounts larger than an unsigned 128-bit integer', async () => {
    const createInvoice = vi.fn();
    const server = await createApp({ createInvoice });

    const response = await server.inject({
      method: 'POST',
      url: '/api/payments/invoices',
      payload: {
        amountShannons: '340282366920938463463374607431768211456',
      },
    });

    expect(response.statusCode).toBe(400);
    expect(createInvoice).not.toHaveBeenCalled();
  });

  it('retrieves invoice status by payment hash', async () => {
    const paymentHash = `0x${'b'.repeat(64)}`;
    const getInvoice = vi.fn().mockResolvedValue({
      invoice_address: 'fiber-invoice-address',
      invoice: {
        currency: 'Fibt',
        amount: '0x3b9aca00',
        signature: null,
        data: {
          timestamp: '0x1',
          payment_hash: paymentHash,
          attrs: [],
        },
      },
      status: 'Paid',
    });

    const server = await createApp({ getInvoice });

    const response = await server.inject({
      method: 'GET',
      url: `/api/payments/invoices/${paymentHash}`,
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().status).toBe('Paid');
    expect(getInvoice).toHaveBeenCalledWith(paymentHash);
  });

  it('rejects an invalid payment hash', async () => {
    const getInvoice = vi.fn();
    const server = await createApp({ getInvoice });

    const response = await server.inject({
      method: 'GET',
      url: '/api/payments/invoices/not-a-payment-hash',
    });

    expect(response.statusCode).toBe(400);
    expect(getInvoice).not.toHaveBeenCalled();
  });

  it('returns a limited node connectivity summary', async () => {
    const getNodeInfo = vi.fn().mockResolvedValue({
      version: '0.10.1',
      chain_hash: '0x1234',
    });

    const server = await createApp({ getNodeInfo });

    const response = await server.inject({
      method: 'GET',
      url: '/api/fiber/node-info',
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      connected: true,
      version: '0.10.1',
      chainHash: '0x1234',
    });
  });
});
