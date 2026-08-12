'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { api, vnd } from '../../../lib/api';

export default function TransactionDetail() {
  const params = useParams<{ id: string }>();
  const [tx, setTx] = useState<Record<string, unknown> | null>(null);
  useEffect(() => { api<Record<string, unknown>>(`/transactions/${params.id}`).then(setTx).catch(() => {}); }, [params.id]);
  if (!tx) return <p>Loading...</p>;
  const risk = tx.riskResult as { finalRiskScore?: number; decision?: string; reasons?: string[] } | undefined;
  return (
    <section className="grid gap-5">
      <h1 className="text-2xl font-semibold">{String(tx.transactionCode)}</h1>
      <div className="grid gap-3 rounded-lg border bg-white p-4 md:grid-cols-2">
        <p>Amount: {vnd(String(tx.amount))}</p>
        <p>Status: {String(tx.status)}</p>
        <p>Receiver: {String(tx.receiverAccountNumber)}</p>
        <p>Description: {String(tx.description)}</p>
      </div>
      {process.env.NODE_ENV === 'development' && risk ? (
        <div className="rounded-lg border bg-white p-4">
          <h2 className="font-semibold">Risk Decision</h2>
          <p>{risk.decision} - {risk.finalRiskScore}</p>
          <ul className="mt-2 list-disc pl-5 text-sm">{risk.reasons?.map((reason) => <li key={reason}>{reason}</li>)}</ul>
        </div>
      ) : null}
    </section>
  );
}
