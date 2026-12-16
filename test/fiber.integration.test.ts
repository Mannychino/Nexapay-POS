import { describe, expect, it } from 'vitest';
import { FiberRpcClient } from '../src/modules/fiber/fiber-rpc.client.js';

const integrationEnabled = process.env.FIBER_INTEGRATION === '1';

function createClient(): FiberRpcClient {
  return new FiberRpcClient({
    url: process.env.FIBER_RPC_URL ?? 'http://127.0.0.1:8227',
    timeoutMs: 10_000,
  });
}

describe.skipIf(!integrationEnabled)('Fiber Node A integration', () => {
  it(
    'retrieves node information from the running Fiber node',
    async () => {
      const nodeInfo = await createClient().getNodeInfo();

      expect(nodeInfo.version).toBe('0.10.1');
      expect(nodeInfo.commit_hash).toContain('d9b6bbd');
      expect(nodeInfo.pubkey).toBe(
        '021a46000e9e3811c49ede74919af979128111ce46b746235b909077b65abc6d64',
      );
    },
    15_000,
  );

  it(
    'creates a 10 CKB testnet invoice and retrieves its status',
    async () => {
      const client = createClient();

      // 1 CKB = 100,000,000 shannons.
      // 10 CKB = 1,000,000,000 shannons = 0x3b9aca00.
      const created = await client.newInvoice({
        amount: '0x3b9aca00',
        currency: 'Fibt',
        description: 'Nexapay POS integration test',
      });

      expect(created.invoice_address).toBeTruthy();
      expect(created.invoice.currency).toBe('Fibt');
      expect(created.invoice.amount).toBe('0x3b9aca00');
      expect(created.invoice.data.payment_hash).toMatch(
        /^0x[0-9a-fA-F]{64}$/,
      );

      // Creating an invoice does not mean it has been paid.
      const retrieved = await client.getInvoice(
        created.invoice.data.payment_hash,
      );

      expect(retrieved.invoice_address).toBe(created.invoice_address);
      expect(retrieved.invoice.data.payment_hash).toBe(
        created.invoice.data.payment_hash,
      );
      expect(retrieved.status).toBe('Open');
    },
    30_000,
  );
});
