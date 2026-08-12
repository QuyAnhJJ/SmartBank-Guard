'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Plus } from 'lucide-react';
import { api } from '../../../lib/api';

type CaseDetail = {
  id: string;
  title: string;
  summary: string;
  status: string;
  notes: Array<{ id: string; body: string; createdAt: string }>;
  customer?: { user?: { displayName: string; email: string } };
};

export default function CaseDetailPage() {
  const params = useParams<{ id: string }>();
  const [item, setItem] = useState<CaseDetail | null>(null);
  const [body, setBody] = useState('');
  const load = () => api<CaseDetail>(`/fraud-cases/${params.id}`).then(setItem).catch(() => {});

  useEffect(() => { load(); }, [params.id]);

  async function addNote() {
    if (!body.trim()) return;
    await api(`/fraud-cases/${params.id}/notes`, { method: 'POST', body: JSON.stringify({ body }) });
    setBody('');
    await load();
  }

  if (!item) return <p>Loading...</p>;

  return (
    <section className="grid gap-5">
      <h1 className="text-2xl font-semibold">{item.title}</h1>
      <div className="rounded-lg border bg-white p-4">
        <p>{item.summary}</p>
        <p className="mt-2 text-sm text-slate-600">Status: {item.status}</p>
        <p className="text-sm text-slate-600">Customer: {item.customer?.user?.displayName ?? '-'} ({item.customer?.user?.email ?? '-'})</p>
      </div>
      <div className="rounded-lg border bg-white p-4">
        <h2 className="font-semibold">Case Notes</h2>
        <div className="mt-3 flex gap-2">
          <input className="min-w-0 flex-1 rounded-md border px-3 py-2" value={body} onChange={(event) => setBody(event.target.value)} />
          <button className="inline-flex items-center gap-2 rounded-md bg-ink px-3 py-2 text-white" onClick={addNote}><Plus className="h-4 w-4" /> Add</button>
        </div>
        <div className="mt-4 grid gap-2">{item.notes.map((note) => <div className="rounded-md bg-slate-50 p-3 text-sm" key={note.id}>{note.body}</div>)}</div>
      </div>
    </section>
  );
}
