'use client';

import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import { AlertTriangle, Ban, Clock, Gauge, ReceiptText, type LucideIcon } from 'lucide-react';
import { api, SOCKET_URL, vnd } from '../../lib/api';
import { TransactionTable, type Tx } from '../transaction-table';
import { PageHeader } from '../ui';

export default function DashboardPage() {
  const [overview, setOverview] = useState<Record<string, number | string>>({});
  const [transactions, setTransactions] = useState<Tx[]>([]);
  useEffect(() => {
    api<Record<string, number | string>>('/reports/overview').then(setOverview).catch(() => {});
    api<Tx[]>('/reports/transactions').then(setTransactions).catch(() => {});
    const socket = io(SOCKET_URL);
    socket.on('transaction.created', (tx: Tx) => setTransactions((items) => [tx, ...items].slice(0, 100)));
    socket.on('transaction.updated', (tx: Tx) => setTransactions((items) => items.map((item) => item.id === tx.id ? { ...item, ...tx } : item)));
    return () => { socket.close(); };
  }, []);

  const stats: Array<[string, number | string, LucideIcon]> = [
    ['Transactions today', overview.transactionsToday ?? 0, ReceiptText],
    ['Total value', vnd(String(overview.totalAmountToday ?? 0)), Gauge],
    ['High risk', overview.highRiskTransactions ?? 0, AlertTriangle],
    ['Blocked', overview.blockedTransactions ?? 0, Ban],
    ['Under review', overview.underReviewTransactions ?? 0, Clock]
  ];
  const chart = transactions.slice(0, 20).map((tx) => ({ name: tx.transactionCode.slice(-4), score: tx.riskResult?.finalRiskScore ?? 0 }));

  return (
    <section className="grid gap-6">
      <PageHeader title="Fraud monitoring" description="Theo doi giao dich theo thoi gian gan thuc, uu tien case can review va xem risk score cua tung giao dich." />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {stats.map(([label, value, Icon]) => (
          <div className="rounded-lg border bg-white p-4" key={String(label)}>
            <Icon className="mb-3 h-5 w-5 text-coral" />
            <p className="text-sm text-slate-500">{String(label)}</p>
            <p className="mt-1 text-xl font-semibold">{String(value)}</p>
          </div>
        ))}
      </div>
      <div className="rounded-lg border bg-white p-4">
        <div className="mb-3">
          <p className="font-medium">Latest risk scores</p>
          <p className="text-sm text-slate-500">20 giao dich moi nhat, score cang cao cang can review.</p>
        </div>
        <div className="h-64">
        <ResponsiveContainer width="100%" height="100%"><BarChart data={chart}><XAxis dataKey="name" /><YAxis /><Bar dataKey="score" fill="#0f766e" /></BarChart></ResponsiveContainer>
        </div>
      </div>
      <TransactionTable transactions={transactions} />
    </section>
  );
}
