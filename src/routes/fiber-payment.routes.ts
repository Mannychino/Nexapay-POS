import type { FastifyInstance, FastifyReply } from 'fastify';
import type { FiberService } from '../modules/fiber/fiber.service.js';
import {
  FiberTimeoutError,
  FiberHttpError,
  FiberTransportError,
  FiberRpcError,
  FiberMalformedResponseError,
} from '../modules/fiber/fiber-rpc.client.js';

type FiberPaymentRouteOptions = {
  service: FiberService;
};

const MAX_U128 = (1n << 128n) - 1n;

const createInvoiceSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['amountShannons'],
  properties: {
    amountShannons: {
      type: 'string',
      minLength: 1,
      maxLength: 39,
      pattern: '^[1-9][0-9]*$',
      description: 'Positive integer amount in shannons. 100000000 equals 1 CKB.',
    },
    description: {
      type: 'string',
      minLength: 1,
      maxLength: 500,
    },
  },
} as const;

const paymentHashSchema = {
  type: 'object',
  required: ['paymentHash'],
  properties: {
    paymentHash: {
      type: 'string',
      pattern: '^0x[0-9a-fA-F]{64}$',
    },
  },
} as const;

function upstreamError(error: unknown, reply: FastifyReply) {
  if (error instanceof FiberTimeoutError) {
    return reply.code(504).send({ error: 'Fiber node request timed out' });
  }

  if (
    error instanceof FiberHttpError ||
    error instanceof FiberTransportError ||
    error instanceof FiberRpcError ||
    error instanceof FiberMalformedResponseError
  ) {
    return reply.code(502).send({ error: 'Fiber node request failed' });
  }

  throw error;
}

export async function fiberPaymentRoutes(
  app: FastifyInstance,
  options: FiberPaymentRouteOptions,
) {
  app.post<{ Body: { amountShannons: string; description?: string } }>(
    '/api/payments/invoices',
    {
      schema: {
        tags: ['Payments'],
        summary: 'Create a CKB testnet Fiber invoice',
        body: createInvoiceSchema,
      },
    },
    async (request, reply) => {
      const amount = BigInt(request.body.amountShannons);

      if (amount > MAX_U128) {
        return reply.code(400).send({
          error: 'amountShannons exceeds the maximum supported amount',
        });
      }

      try {
        const invoice = await options.service.createInvoice({
          amount: `0x${amount.toString(16)}`,
          currency: 'Fibt',
          ...(request.body.description
            ? { description: request.body.description }
            : {}),
        });

        return reply.code(201).send(invoice);
      } catch (error) {
        return upstreamError(error, reply);
      }
    },
  );

  app.get<{ Params: { paymentHash: string } }>(
    '/api/payments/invoices/:paymentHash',
    {
      schema: {
        tags: ['Payments'],
        summary: 'Get a Fiber invoice and its payment status',
        params: paymentHashSchema,
      },
    },
    async (request, reply) => {
      try {
        return await options.service.getInvoice(request.params.paymentHash);
      } catch (error) {
        return upstreamError(error, reply);
      }
    },
  );

  app.get(
    '/api/fiber/node-info',
    {
      schema: {
        tags: ['Payments'],
        summary: 'Check Fiber node connectivity',
      },
    },
    async (_request, reply) => {
      try {
        const info = await options.service.getNodeInfo();

        return {
          connected: true,
          version: info.version,
          chainHash: info.chain_hash,
        };
      } catch (error) {
        return upstreamError(error, reply);
      }
    },
  );
}
