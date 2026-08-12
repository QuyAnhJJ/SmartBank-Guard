'use client';

import { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { EmptyState, PageHeader, StatusBadge } from '../ui';

export default function CasesPage() {
  const [cases, setCases] = useState<Array<{ id: string; title: string; status: string }>>([]);
  useEffect(() => { api<typeof cases>('/fraud-cases').then(setCases).catch(() => {}); }, []);
  return (
    <section className="grid gap-5">
      <PageHeader title="Cases" description="Ho so dieu tra dang mo va cac case da xu ly de doi soat." />
      {cases.length === 0 ? <EmptyState title="No cases" description="Alert co risk cao se tao case dieu tra tai day." /> : cases.map((item) => (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-white p-4" key={item.id}>
          <p className="font-medium">{item.title}</p>
          <StatusBadge value={item.status} />
        </div>
      ))}
    </section>
  );
}
