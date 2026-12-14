import type { FastifyInstance } from 'fastify';
import { env } from '../config/env.js';
import type { DemoTransactionService } from '../modules/demo/demo-transaction.service.js';
import { demoTransactionRoutes } from './demo-transaction.routes.js';
import { healthRoutes } from './health.routes.js';

export async function registerRoutes(
  app: FastifyInstance,
  demoTransactions: DemoTransactionService,
) {
  await app.register(healthRoutes);
  if (env.NODE_ENV !== 'production') {
    await app.register(demoTransactionRoutes, { service: demoTransactions });
  }
}
