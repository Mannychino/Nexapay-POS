import { describe, expect, it } from 'vitest';
import { FiberRpcClient } from '../src/modules/fiber/fiber-rpc.client.js';

const integrationEnabled = process.env.FIBER_INTEGRATION === '1';

describe.skipIf(!integrationEnabled)('Fiber Node A integration', () => {
  it(
    'retrieves node information from the running Fiber node',
    async () => {
      const client = new FiberRpcClient({
        url: process.env.FIBER_RPC_URL ?? 'http://127.0.0.1:8227',
        timeoutMs: 10_000,
      });

      const nodeInfo = await client.getNodeInfo();

      expect(nodeInfo.version).toBe('0.10.1');
      expect(nodeInfo.commit_hash).toContain('d9b6bbd');
      expect(nodeInfo.pubkey).toBe(
        '021a46000e9e3811c49ede74919af979128111ce46b746235b909077b65abc6d64',
      );
    },
    15_000,
  );
});