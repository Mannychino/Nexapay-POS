import type { FastifyReply, FastifyRequest } from 'fastify';
import type {
  CreateDemoTransactionInput,
  DemoTransactionService,
} from '../modules/demo/demo-transaction.service.js';

type TransactionParams = { transactionId: string };

export function createDemoTransactionController(service: DemoTransactionService) {
  return async function createDemoTransaction(
    request: FastifyRequest<{ Body: CreateDemoTransactionInput }>,
    reply: FastifyReply,
  ) {
    const transaction = service.create(request.body);
    return reply.code(201).send({ data: transaction });
  };
}

export function getDemoTransactionController(service: DemoTransactionService) {
  return async function getDemoTransaction(
    request: FastifyRequest<{ Params: TransactionParams }>,
    reply: FastifyReply,
  ) {
    const transaction = service.get(request.params.transactionId);
    if (!transaction) {
      return reply.code(404).send({
        error: { code: 'NOT_FOUND', message: 'Demo transaction not found' },
      });
    }
    return reply.code(200).send({ data: transaction });
  };
}

export function confirmDemoTransactionController(service: DemoTransactionService) {
  return async function confirmDemoTransaction(
    request: FastifyRequest<{ Params: TransactionParams }>,
    reply: FastifyReply,
  ) {
    const transaction = service.confirm(request.params.transactionId);
    if (!transaction) {
      return reply.code(404).send({
        error: { code: 'NOT_FOUND', message: 'Demo transaction not found' },
      });
    }
    return reply.code(200).send({ data: transaction });
  };
}
