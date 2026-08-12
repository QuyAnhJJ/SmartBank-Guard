'use client';

import { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { TransactionTable } from '../transactions-table';

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Array<{ id: string; transactionCode: string; amount: string; status: string; riskResult?: { decision: string; finalRiskScore: number } }>>([]);
  useEffect(() => { api<typeof transactions>('/transactions').then(setTransactions).catch(() => {}); }, []);
  return <section className="grid gap-5"><h1 className="text-2xl font-semibold">Transactions</h1><TransactionTable transactions={transactions} /></section>;
}
