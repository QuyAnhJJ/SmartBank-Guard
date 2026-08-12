'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { api, vnd } from '../../../lib/api';

type Detail = {
  id: string;
  transactionCode: string;
  amount: string;
  description: string;
  status: string;
  channel: string;
  deviceId?: string;
  ipAddress?: string;
  city?: string;
  senderAccount?: { accountNumber: string };
  receiverAccountNumber: string;
  riskResult?: {
    ruleScore: number;
    behaviorScore: number;
    mlScore: number;
    finalRiskScore: number;
    riskLevel: string;
    decision: string;
    reasons: string[];
    modelVersion?: string;
    processingTimeMs: number;
  };
};

export default function TransactionDetailPage() {
  const params = useParams<{ id: string }>();
  const [detail, setDetail] = useState<Detail | null>(null);

  useEffect(() => {
    api<Detail>(`/transactions/${params.id}`).then(setDetail).catch(() => {});
  }, [params.id]);

  if (!detail) return <p>Loading...</p>;
  const risk = detail.riskResult;

  return (
    <section className="grid gap-5">
      <h1 className="text-2xl font-semibold">{detail.transactionCode}</h1>
      <div className="grid gap-3 rounded-lg border bg-white p-4 md:grid-cols-2">
        <p>Sender: {detail.senderAccount?.accountNumber}</p>
        <p>Receiver: {detail.receiverAccountNumber}</p>
        <p>Amount: {vnd(detail.amount)}</p>
        <p>Status: {detail.status}</p>
        <p>Channel: {detail.channel}</p>
        <p>Device: {detail.deviceId ?? '-'}</p>
        <p>IP: {detail.ipAddress ?? '-'}</p>
        <p>Location: {detail.city ?? '-'}</p>
      </div>
      {risk ? (
        <div className="rounded-lg border bg-white p-4">
          <h2 className="mb-3 font-semibold">Risk Analysis</h2>
          <div className="grid gap-2 text-sm md:grid-cols-3">
            <p>Rule score: {risk.ruleScore}</p>
            <p>Behavior score: {risk.behaviorScore}</p>
            <p>ML score: {risk.mlScore}</p>
            <p>Final score: {risk.finalRiskScore}</p>
            <p>Risk level: {risk.riskLevel}</p>
            <p>Decision: {risk.decision}</p>
            <p>Model: {risk.modelVersion ?? '-'}</p>
            <p>Latency: {risk.processingTimeMs} ms</p>
          </div>
          <ul className="mt-3 list-disc pl-5 text-sm">{risk.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>
        </div>
      ) : null}
    </section>
  );
}
