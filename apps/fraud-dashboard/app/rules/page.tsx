'use client';

import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { api } from '../../lib/api';

export default function RulesPage() {
  const [rules, setRules] = useState<Array<{ id: string; code: string; name: string; score: number; enabled: boolean }>>([]);
  const [changed, setChanged] = useState('');
  useEffect(() => { api<typeof rules>('/fraud-rules').then(setRules).catch(() => {}); }, []);
  async function toggle(rule: { id: string; enabled: boolean }) {
    await api(`/fraud-rules/${rule.id}`, { method: 'PATCH', body: JSON.stringify({ enabled: !rule.enabled }) });
    setChanged(rule.id);
    setRules((items) => items.map((item) => item.id === rule.id ? { ...item, enabled: !item.enabled } : item));
  }
  return <section className="grid gap-5"><h1 className="text-2xl font-semibold">Rules</h1>{rules.map((rule) => <div className="flex items-center justify-between gap-3 rounded-lg border bg-white p-4" key={rule.id}><div><p className="font-medium">{rule.code}</p><p className="text-sm text-slate-600">{rule.name} - score {rule.score}</p></div><button className="inline-flex items-center gap-2 rounded-md border px-3 py-2" onClick={() => toggle(rule)}><Save className="h-4 w-4" /> {changed === rule.id ? 'Saved' : rule.enabled ? 'Enabled' : 'Disabled'}</button></div>)}</section>;
}
