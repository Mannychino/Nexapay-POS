import Fastify from 'fastify';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import { env } from './config/env.js';
import { createDemoTransactionService } from './modules/demo/demo-transaction.service.js';
import { createFiberService } from './modules/fiber/fiber.service.js';
import { registerRoutes } from './routes/index.js';

export async function buildApp() {
  const app = Fastify({ logger: env.NODE_ENV !== 'test' });

  await app.register(swagger, {
    openapi: {
      info: {
        title: 'Nexapay POS API',
        description: 'Nexapay backend API',
        version: '0.1.0',
      },
      servers: [{ url: `http://${env.HOST}:${env.PORT}` }],
      tags: [
        { name: 'Health', description: 'Service health checks' },
        { name: 'Demo', description: 'Development-only simulated payments' },
        { name: 'Payments', description: 'Fiber payment invoices and node status' },
      ],
    },
  });

  await app.register(swaggerUi, { routePrefix: '/docs' });

  await registerRoutes(
    app,
    createDemoTransactionService(),
    createFiberService(),
  );

  return app;
}
