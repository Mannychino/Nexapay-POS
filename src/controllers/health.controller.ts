import type { FastifyReply, FastifyRequest } from 'fastify';

export async function getHealthController(_request: FastifyRequest, reply: FastifyReply) {
  return reply.code(200).send({ status: 'ok' });
}
