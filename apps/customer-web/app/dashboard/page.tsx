'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRightLeft, CreditCard, ShieldCheck, WalletCards } from 'lucide-react';
import { api, vnd } from '../../lib/api';
import { TransactionTable } from '../transactions-table';
import { EmptyState, PageHeader } from '../ui';

export default function DashboardPage() {
  const [accounts, setAccounts] = useState<Array<{ id: string; accountNumber: string; balance: string }>>([]);
  const [transactions, setTransactions] = useState<Array<{ id: string; transactionCode: string; amount: string; status: string }>>([]);

  useEffect(() => {
    api<typeof accounts>('/accounts').then(setAccounts).catch(() => {});
    api<typeof transactions>('/transactions').then(setTransactions).catch(() => {});
  }, []);

  return (
    <section className="grid gap-6">
      <PageHeader
        title="Tong quan tai khoan"
        description="Theo doi so du, giao dich gan day va tao lenh chuyen tien demo. He thong fraud scoring se tu dong danh gia moi giao dich."
        action={
        <Link className="inline-flex items-center gap-2 rounded-md bg-mint px-4 py-2 text-white" href="/transfer">
          <ArrowRightLeft className="h-4 w-4" /> Transfer
        </Link>
        }
      />
      <div className="grid gap-3 md:grid-cols-[1fr_1fr_1.2fr]">
        <div className="rounded-lg border bg-white p-4">
          <WalletCards className="mb-3 h-5 w-5 text-mint" />
          <p className="text-sm text-slate-500">Total balance</p>
          <p className="mt-1 text-2xl font-semibold">{vnd(accounts.reduce((sum, account) => sum + Number(account.balance), 0))}</p>
        </div>
        <div className="rounded-lg border bg-white p-4">
          <ShieldCheck className="mb-3 h-5 w-5 text-mint" />
          <p className="text-sm text-slate-500">Security mode</p>
          <p className="mt-1 text-2xl font-semibold">Protected</p>
        </div>
        <div className="rounded-lg border bg-emerald-50 p-4">
          <p className="font-medium text-emerald-900">Demo transfer targets</p>
          <p className="mt-2 text-sm text-emerald-800">Normal: 1000000201. Watchlist: 1000000998. Blacklist: 1000000999.</p>
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {accounts.length ? accounts.map((account) => (
          <div className="rounded-lg border bg-white p-4" key={account.id}>
            <CreditCard className="mb-3 h-5 w-5 text-mint" />
            <p className="text-sm text-slate-500">{account.accountNumber}</p>
            <p className="mt-1 text-2xl font-semibold">{vnd(account.balance)}</p>
          </div>
        )) : <EmptyState title="No accounts loaded" description="Login lai bang customer demo neu dashboard chua hien du lieu." />}
      </div>
      <TransactionTable transactions={transactions.slice(0, 8)} />
    </section>
  );
}
