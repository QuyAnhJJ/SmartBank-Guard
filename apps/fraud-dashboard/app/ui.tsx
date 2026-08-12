import type { ReactNode } from 'react';

const riskStyles: Record<string, string> = {
  LOW: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  MEDIUM: 'border-amber-200 bg-amber-50 text-amber-700',
  HIGH: 'border-orange-200 bg-orange-50 text-orange-700',
  CRITICAL: 'border-rose-200 bg-rose-50 text-rose-700'
};

const statusStyles: Record<string, string> = {
  COMPLETED: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  APPROVE: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  PENDING: 'border-amber-200 bg-amber-50 text-amber-700',
  UNDER_REVIEW: 'border-amber-200 bg-amber-50 text-amber-700',
  REVIEW: 'border-amber-200 bg-amber-50 text-amber-700',
  BLOCKED: 'border-rose-200 bg-rose-50 text-rose-700',
  BLOCK: 'border-rose-200 bg-rose-50 text-rose-700',
  OPEN: 'border-sky-200 bg-sky-50 text-sky-700',
  INVESTIGATING: 'border-indigo-200 bg-indigo-50 text-indigo-700',
  RESOLVED: 'border-emerald-200 bg-emerald-50 text-emerald-700'
};

export function PageHeader({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="max-w-3xl">
        <p className="text-sm font-medium text-coral">Fraud Command</p>
        <h1 className="mt-1 text-2xl font-semibold text-ink">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
      </div>
      {action}
    </div>
  );
}

export function StatusBadge({ value, tone = 'status' }: { value: string; tone?: 'status' | 'risk' }) {
  const source = tone === 'risk' ? riskStyles : statusStyles;
  const className = source[value] ?? 'border-slate-200 bg-slate-50 text-slate-700';
  return <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium ${className}`}>{value.replaceAll('_', ' ')}</span>;
}

export function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-lg border border-dashed border-slate-300 bg-white p-6 text-center">
      <p className="font-medium text-ink">{title}</p>
      <p className="mt-1 text-sm text-slate-500">{description}</p>
    </div>
  );
}
