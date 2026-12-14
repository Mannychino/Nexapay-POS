import { env } from '../../config/env.js';
import { FiberRpcClient } from './fiber-rpc.client.js';
import type { FiberNodeInfo } from './fiber.types.js';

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
  };
}

export type FiberService = ReturnType<typeof createFiberService>;