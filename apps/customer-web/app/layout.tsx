import './globals.css';
import type { ReactNode } from 'react';
import { Bell, CreditCard, LayoutDashboard, Send, ShieldCheck, Smartphone, UserRound } from 'lucide-react';
import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import { LogoutButton } from './logout-button';

const nav: Array<[string, string, LucideIcon]> = [
  ['Dashboard', '/dashboard', LayoutDashboard],
  ['Accounts', '/accounts', CreditCard],
  ['Transfer', '/transfer', Send],
  ['Transactions', '/transactions', CreditCard],
  ['Security Alerts', '/security-alerts', Bell],
  ['Devices', '/devices', Smartphone],
  ['Profile', '/profile', UserRound]
];

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="min-h-screen lg:grid lg:grid-cols-[240px_1fr]">
          <aside className="border-r border-slate-200 bg-white p-4">
            <Link href="/dashboard" className="mb-6 flex items-center gap-2 font-semibold">
              <ShieldCheck className="h-6 w-6 text-mint" />
              <span>
                SmartBank Guard
                <span className="block text-xs font-normal text-slate-500">Customer banking</span>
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
