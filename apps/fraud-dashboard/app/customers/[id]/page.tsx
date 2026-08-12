'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { api, vnd } from '../../../lib/api';

type Customer = {
  id: string;
  user: { displayName: string; email: string };
  riskScore: number;
  previousAlertCount: number;
  accounts: Array<{ accountNumber: string; balance: string; status: string }>;
  profile?: {
    averageTransactionAmount: string;
    typicalStartHour: number;
    typicalEndHour: number;
    commonCities: string[];
  };
};

export default function CustomerRiskPage() {
  const params = useParams<{ id: string }>();
  const [customer, setCustomer] = useState<Customer | null>(null);
  useEffect(() => { api<Customer>(`/customers/${params.id}`).then(setCustomer).catch(() => {}); }, [params.id]);
  if (!customer) return <p>Loading...</p>;
  return (
    <section className="grid gap-5">
      <h1 className="text-2xl font-semibold">{customer.user.displayName}</h1>
      <div className="grid gap-3 rounded-lg border bg-white p-4 md:grid-cols-3">
        <p>Email: {customer.user.email}</p>
        <p>Risk score: {customer.riskScore}</p>
        <p>Previous alerts: {customer.previousAlertCount}</p>
        <p>Average transfer: {vnd(customer.profile?.averageTransactionAmount ?? 0)}</p>
        <p>Typical hours: {customer.profile?.typicalStartHour ?? '-'}-{customer.profile?.typicalEndHour ?? '-'}</p>
        <p>Cities: {customer.profile?.commonCities?.join(', ') ?? '-'}</p>
      </div>
      <div className="grid gap-2">{customer.accounts.map((account) => <div className="rounded-lg border bg-white p-4" key={account.accountNumber}>{account.accountNumber} - {vnd(account.balance)} - {account.status}</div>)}</div>
    </section>
  );
}
