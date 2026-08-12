'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Check, ShieldAlert, ThumbsDown, XCircle } from 'lucide-react';
import { api } from '../../../lib/api';

type AlertDetail = {
  id: string;
  title: string;
  description: string;
  riskLevel: string;
  status: string;
  transactionId: string;
  transaction?: {
    transactionCode: string;
    status: string;
    amount: string;
    riskResult?: {
      ruleScore: number;
      behaviorScore: number;
      mlScore: number;
      finalRiskScore: number;
      decision: string;
      reasons: string[];
      modelPrediction?: {
        fraudProbability: string | number;
        modelVersion: string;
        topFeatures: Array<{ feature: string; importance: number }>;
        latencyMs: number;
      };
    };
    evaluations?: Array<{ score: number; reason: string; rule?: { code: string; name: string; severity: string; action: string } }>;
  };
  customer?: { user?: { email: string; displayName: string } };
};

export default function AlertDetailPage() {
  const params = useParams<{ id: string }>();
  const [alert, setAlert] = useState<AlertDetail | null>(null);
  const load = () => api<AlertDetail>(`/fraud-alerts/${params.id}`).then(setAlert).catch(() => {});

  useEffect(() => { load(); }, [params.id]);

  async function action(path: string) {
    await api(`/fraud-alerts/${params.id}/${path}`, { method: 'POST' });
    await load();
  }

  if (!alert) return <p>Loading...</p>;

  return (
    <section className="grid gap-5">
      <h1 className="text-2xl font-semibold">{alert.title}</h1>
      <div className="rounded-lg border bg-white p-4">
        <p className="text-sm text-slate-600">{alert.description}</p>
        <div className="mt-3 grid gap-2 text-sm md:grid-cols-2">
          <p>Risk: {alert.riskLevel}</p>
          <p>Status: {alert.status}</p>
          <p>Customer: {alert.customer?.user?.displayName ?? '-'} ({alert.customer?.user?.email ?? '-'})</p>
          <p>Transaction: {alert.transaction?.transactionCode ?? alert.transactionId}</p>
        </div>
      </div>
      {alert.transaction?.riskResult ? (
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="rounded-lg border bg-white p-4">
            <p className="font-medium">Risk breakdown</p>
            <div className="mt-3 grid gap-2 text-sm text-slate-600">
              <p>Final score: {alert.transaction.riskResult.finalRiskScore}</p>
              <p>Decision: {alert.transaction.riskResult.decision}</p>
              <p>Rules: {alert.transaction.riskResult.ruleScore}</p>
              <p>Behavior: {alert.transaction.riskResult.behaviorScore}</p>
              <p>ML: {alert.transaction.riskResult.mlScore}</p>
            </div>
          </div>
          <div className="rounded-lg border bg-white p-4">
            <p className="font-medium">Model explanation</p>
            <div className="mt-3 grid gap-2 text-sm text-slate-600">
              <p>Version: {alert.transaction.riskResult.modelPrediction?.modelVersion ?? '-'}</p>
              <p>Probability: {Math.round(Number(alert.transaction.riskResult.modelPrediction?.fraudProbability ?? 0) * 100)}%</p>
              <p>Latency: {alert.transaction.riskResult.modelPrediction?.latencyMs ?? 0} ms</p>
            </div>
          </div>
          <div className="rounded-lg border bg-white p-4">
            <p className="font-medium">Top features</p>
            <div className="mt-3 grid gap-2 text-sm text-slate-600">
              {(alert.transaction.riskResult.modelPrediction?.topFeatures ?? []).map((feature) => (
                <p key={feature.feature}>{feature.feature}: {feature.importance}</p>
              ))}
              {!alert.transaction.riskResult.modelPrediction?.topFeatures?.length ? <p>-</p> : null}
            </div>
          </div>
        </div>
      ) : null}
      {alert.transaction?.evaluations?.length ? (
        <div className="rounded-lg border bg-white p-4">
          <p className="font-medium">Triggered rules</p>
          <div className="mt-3 grid gap-2 text-sm text-slate-600">
            {alert.transaction.evaluations.map((item) => (
              <p key={`${item.rule?.code ?? item.reason}-${item.score}`}>
                {item.rule?.code ?? 'RULE'}: {item.reason} (+{item.score})
              </p>
            ))}
          </div>
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <button className="inline-flex items-center gap-2 rounded-md bg-mint px-3 py-2 text-white" onClick={() => action('approve')}><Check className="h-4 w-4" /> Approve</button>
        <button className="inline-flex items-center gap-2 rounded-md bg-coral px-3 py-2 text-white" onClick={() => action('block')}><XCircle className="h-4 w-4" /> Block</button>
        <button className="inline-flex items-center gap-2 rounded-md bg-ink px-3 py-2 text-white" onClick={() => action('mark-fraud')}><ShieldAlert className="h-4 w-4" /> Mark Fraud</button>
        <button className="inline-flex items-center gap-2 rounded-md border bg-white px-3 py-2" onClick={() => action('mark-false-positive')}><ThumbsDown className="h-4 w-4" /> False Positive</button>
      </div>
    </section>
  );
}
