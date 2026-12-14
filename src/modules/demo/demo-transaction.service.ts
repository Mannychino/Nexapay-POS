import { randomUUID } from 'node:crypto';

export type DemoTransaction = {
  id: string;
  network: 'ckb-testnet';
  assetSymbol: 'CKB';
  amountBaseUnits: string;
  status: 'pending' | 'confirmed';
  simulated: true;
  createdAt: string;
  confirmedAt?: string;
};

export type CreateDemoTransactionInput = {
  amountBaseUnits: string;
};

export function createDemoTransactionService() {
  const transactions = new Map<string, DemoTransaction>();

  return {
    create(input: CreateDemoTransactionInput): DemoTransaction {
      const transaction: DemoTransaction = {
        id: randomUUID(),
        network: 'ckb-testnet',
        assetSymbol: 'CKB',
        amountBaseUnits: input.amountBaseUnits,
        status: 'pending',
        simulated: true,
        createdAt: new Date().toISOString(),
      };
      transactions.set(transaction.id, transaction);
      return transaction;
    },

    get(id: string): DemoTransaction | null {
      return transactions.get(id) ?? null;
    },

    confirm(id: string): DemoTransaction | null {
      const existing = transactions.get(id);
      if (!existing) return null;
      if (existing.status === 'confirmed') return existing;

      const confirmed: DemoTransaction = {
        ...existing,
        status: 'confirmed',
        confirmedAt: new Date().toISOString(),
      };
      transactions.set(id, confirmed);
      return confirmed;
    },
  };
}

export type DemoTransactionService = ReturnType<typeof createDemoTransactionService>;
