import type { FastifyInstance } from 'fastify';
import { getHealthController } from '../controllers/health.controller.js';

export async function healthRoutes(app: FastifyInstance) {
  app.get('/health', { schema: { tags: ['Health'], summary: 'Check API health' } }, getHealthController);
}
