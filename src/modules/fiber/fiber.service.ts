import { env } from '../../config/env.js';
import { FiberRpcClient } from './fiber-rpc.client.js';
import type {
  FiberGetInvoiceResult,
  FiberInvoiceResult,
  FiberNewInvoiceParams,
  FiberNodeInfo,
} from './fiber.types.js';

export function createFiberService(
  client = new FiberRpcClient({
    url: env.FIBER_RPC_URL,
    timeoutMs: env.FIBER_RPC_TIMEOUT_MS,
  }),
) {
  return {
    getNodeInfo(): Promise<FiberNodeInfo> {
      return client.getNodeInfo();
    },

    createInvoice(
      params: FiberNewInvoiceParams,
    ): Promise<FiberInvoiceResult> {
      return client.newInvoice(params);
    },

    getInvoice(paymentHash: string): Promise<FiberGetInvoiceResult> {
      return client.getInvoice(paymentHash);
    },

    cancelInvoice(paymentHash: string): Promise<FiberGetInvoiceResult> {
      return client.cancelInvoice(paymentHash);
    },
  };
}

export type FiberService = ReturnType<typeof createFiberService>;
