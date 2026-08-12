import './globals.css';
import type { ReactNode } from 'react';
import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import { AlertTriangle, Ban, BarChart3, ClipboardList, FileClock, Gauge, ListChecks, Radar, ScrollText, Settings, ShieldAlert, Table2 } from 'lucide-react';
import { LogoutButton } from './logout-button';

const nav: Array<[string, string, LucideIcon]> = [
  ['Dashboard', '/dashboard', Gauge],
  ['Transactions', '/transactions', Table2],
  ['Alerts', '/alerts', AlertTriangle],
  ['Cases', '/cases', ClipboardList],
  ['Rules', '/rules', ListChecks],
  ['Watchlist', '/watchlist', ShieldAlert],
  ['Blacklist', '/blacklist', Ban],
  ['Models', '/models', BarChart3],
  ['Reports', '/reports', ScrollText],
  ['Audit logs', '/audit-logs', FileClock],
  ['Settings', '/settings', Settings]
];

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="min-h-screen lg:grid lg:grid-cols-[248px_1fr]">
          <aside className="border-r bg-white p-4">
            <Link href="/dashboard" className="mb-6 flex items-center gap-2 font-semibold">
              <Radar className="h-6 w-6 text-coral" />
              <span>
                Fraud Command
                <span className="block text-xs font-normal text-slate-500">Analyst workspace</span>
              </span>
            </Link>
            <nav className="grid gap-1 text-sm">
              {nav.map(([label, href, Icon]) => (
                <Link className="inline-flex items-center gap-2 rounded-md px-3 py-2 hover:bg-slate-100" key={href as string} href={href as string}>
                  <Icon className="h-4 w-4 text-slate-500" />
                  {label}
                </Link>
              ))}
            </nav>
            <LogoutButton />
          </aside>
          <main className="p-4 sm:p-6 lg:p-8">{children}</main>
        </div>
      </body>
    </html>
  );
}
