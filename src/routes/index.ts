import type { FastifyInstance } from 'fastify';
import { env } from '../config/env.js';
import type { DemoTransactionService } from '../modules/demo/demo-transaction.service.js';
import type { FiberService } from '../modules/fiber/fiber.service.js';
import { demoTransactionRoutes } from './demo-transaction.routes.js';
import { fiberPaymentRoutes } from './fiber-payment.routes.js';
import { healthRoutes } from './health.routes.js';

export async function registerRoutes(
  app: FastifyInstance,
  demoTransactions: DemoTransactionService,
  fiber: FiberService,
) {
  await app.register(healthRoutes);
  await app.register(fiberPaymentRoutes, { service: fiber });

  if (env.NODE_ENV !== 'production') {
    await app.register(demoTransactionRoutes, { service: demoTransactions });
  }
}
