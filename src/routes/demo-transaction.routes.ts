import type { FastifyInstance } from 'fastify';
import {
  confirmDemoTransactionController,
  createDemoTransactionController,
  getDemoTransactionController,
} from '../controllers/demo-transaction.controller.js';
import type { DemoTransactionService } from '../modules/demo/demo-transaction.service.js';

type DemoTransactionRouteOptions = {
  service: DemoTransactionService;
};

const transactionParamsSchema = {
  type: 'object',
  required: ['transactionId'],
  properties: { transactionId: { type: 'string', format: 'uuid' } },
} as const;

export async function demoTransactionRoutes(
  app: FastifyInstance,
  options: DemoTransactionRouteOptions,
) {
  app.post(
    '/demo/transactions',
    {
      schema: {
        tags: ['Demo'],
        summary: 'Create a simulated CKB testnet payment',
        body: {
          type: 'object',
          additionalProperties: false,
          required: ['amountBaseUnits'],
          properties: {
            amountBaseUnits: {
              type: 'string',
              minLength: 1,
              maxLength: 40,
              pattern: '^[1-9][0-9]*$',
              description: 'Positive integer amount in shannons; 100000000 equals 1 CKB.',
            },
          },
        },
      },
    },
    createDemoTransactionController(options.service),
  );

  app.get(
    '/demo/transactions/:transactionId',
    {
      schema: {
        tags: ['Demo'],
        summary: 'Get a simulated payment',
        params: transactionParamsSchema,
      },
    },
    getDemoTransactionController(options.service),
  );

  app.post(
    '/demo/transactions/:transactionId/confirm',
    {
      schema: {
        tags: ['Demo'],
        summary: 'Simulate payment confirmation',
        params: transactionParamsSchema,
      },
    },
    confirmDemoTransactionController(options.service),
  );
}
