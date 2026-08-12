'use client';

import { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { EmptyState, PageHeader, StatusBadge } from '../ui';

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<Array<{ id: string; title: string; riskLevel: string; status: string }>>([]);
  useEffect(() => { api<typeof alerts>('/fraud-alerts').then(setAlerts).catch(() => {}); }, []);
  return (
    <section className="grid gap-5">
      <PageHeader title="Alerts" description="Danh sach canh bao fraud sinh ra tu rule engine va model scoring." />
      <div className="overflow-hidden rounded-lg border bg-white">
        {alerts.length === 0 ? <div className="p-4"><EmptyState title="No alerts" description="Chua co canh bao nao can xu ly." /></div> : (
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-600"><tr><th className="p-3">Alert</th><th className="p-3">Risk</th><th className="p-3">Status</th></tr></thead>
          <tbody>{alerts.map((alert) => <tr className="border-t hover:bg-slate-50" key={alert.id}><td className="p-3 font-medium">{alert.title}</td><td className="p-3"><StatusBadge tone="risk" value={alert.riskLevel} /></td><td className="p-3"><StatusBadge value={alert.status} /></td></tr>)}</tbody>
        </table>
        )}
      </div>
    </section>
  );
}
