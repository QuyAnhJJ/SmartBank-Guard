/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, expect, it, vi } from 'vitest';
import { TransactionsService } from '../src/transactions/transactions.service';

function makeHarness(decision: 'APPROVE' | 'BLOCK' = 'APPROVE') {
  const sender = { id: 'sender-1', customerId: 'customer-1', balance: 10000000, status: 'ACTIVE', createdAt: new Date() };
  const receiver = { id: 'receiver-1', customerId: 'customer-2', accountNumber: '1000000201', balance: 1000000 };
  const transactions: Record<string, any> = {};
  const ledgerEntries: Array<{ entryType: string; amount: number }> = [];
  const prisma: any = {
    bankAccount: {
      findUnique: vi.fn(({ where }) => {
        if (where.id === sender.id) return sender;
        if (where.accountNumber === receiver.accountNumber) return receiver;
        return null;
      }),
      update: vi.fn(({ where, data }) => {
        const account = where.id === sender.id ? sender : receiver;
        if (data.balance?.decrement) account.balance -= Number(data.balance.decrement);
        if (data.balance?.increment) account.balance += Number(data.balance.increment);
        return account;
      })
    },
    transaction: {
      findUnique: vi.fn(({ where }) => {
        if (where.customerId_idempotencyKey) {
          return Object.values(transactions).find((tx) => tx.idempotencyKey === where.customerId_idempotencyKey.idempotencyKey) ?? null;
        }
        return transactions[where.id] ?? null;
      }),
      findUniqueOrThrow: vi.fn(({ where }) => transactions[where.id]),
      create: vi.fn(({ data }) => {
        const transaction = { id: `tx-${Object.keys(transactions).length + 1}`, ...data, senderAccount: sender, receiverAccount: receiver };
        transactions[transaction.id] = transaction;
        return transaction;
      }),
      update: vi.fn(({ where, data }) => {
        transactions[where.id] = { ...transactions[where.id], ...data };
        return transactions[where.id];
      })
    },
    ledgerTransaction: { create: vi.fn(() => ({ id: 'ledger-1' })) },
    ledgerEntry: {
      createMany: vi.fn(({ data }) => {
        ledgerEntries.push(...data.map((entry: any) => ({ entryType: entry.entryType, amount: Number(entry.amount) })));
      })
    },
    auditLog: { create: vi.fn() },
    fraudAlert: { create: vi.fn((payload) => ({ id: 'alert-1', ...payload.data })) },
    user: { findMany: vi.fn(() => []) },
    notification: { createMany: vi.fn() },
    $transaction: vi.fn((callback) => callback(prisma))
  };
  const fraud = {
    evaluate: vi.fn(() => ({
      transactionId: 'tx-1',
      ruleScore: decision === 'BLOCK' ? 100 : 0,
      behaviorScore: 0,
      mlScore: 0,
      finalRiskScore: decision === 'BLOCK' ? 100 : 0,
      riskLevel: decision === 'BLOCK' ? 'CRITICAL' : 'LOW',
      decision,
      reasons: ['test decision'],
      triggeredRules: [],
      modelVersion: 'test',
      processingTimeMs: 1
    })),
    saveResult: vi.fn()
  };
  const queue = { enabled: false, enqueue: vi.fn() };
  const service = new TransactionsService(prisma, fraud as any, queue as any, { create: vi.fn(), verify: vi.fn() } as any, { emit: vi.fn() } as any);
  return { service, sender, receiver, ledgerEntries, fraud, queue };
}

const user = { sub: 'user-1', email: 'customer1@smartbank.local', role: 'CUSTOMER' as const, customerId: 'customer-1' };
const dto = {
  senderAccountId: 'sender-1',
  receiverAccountNumber: '1000000201',
  amountMinor: 2000000,
  description: 'Integration transfer',
  idempotencyKey: 'idem-1',
  deviceId: 'device-known-001'
};

describe('transaction flow integration', () => {
  it('posts balanced ledger entries for approved transactions', async () => {
    const { service, sender, receiver, ledgerEntries } = makeHarness('APPROVE');
    const result = await service.create(user, dto);
    expect(result.status).toBe('COMPLETED');
    expect(sender.balance).toBe(8000000);
    expect(receiver.balance).toBe(3000000);
    expect(ledgerEntries).toEqual([
      { entryType: 'DEBIT', amount: 2000000 },
      { entryType: 'CREDIT', amount: 2000000 }
    ]);
  });

  it('honors idempotency keys', async () => {
    const { service, fraud } = makeHarness('APPROVE');
    await service.create(user, dto);
    await service.create(user, dto);
    expect(fraud.evaluate).toHaveBeenCalledTimes(1);
  });

  it('does not move balances for blocked transactions', async () => {
    const { service, sender, receiver, ledgerEntries } = makeHarness('BLOCK');
    const result = await service.create(user, { ...dto, idempotencyKey: 'blocked-1' });
    expect(result.status).toBe('BLOCKED');
    expect(sender.balance).toBe(10000000);
    expect(receiver.balance).toBe(1000000);
    expect(ledgerEntries).toHaveLength(0);
  });

  it('queues fraud evaluation when async processing is enabled', async () => {
    const { service, fraud, queue } = makeHarness('APPROVE');
    queue.enabled = true;
    queue.enqueue.mockResolvedValue(true);
    const result = await service.create(user, { ...dto, idempotencyKey: 'queued-1' });
    expect(result.status).toBe('PROCESSING');
    expect(queue.enqueue).toHaveBeenCalledWith({ transactionId: result.id, actorUserId: user.sub });
    expect(fraud.evaluate).not.toHaveBeenCalled();
  });
});
