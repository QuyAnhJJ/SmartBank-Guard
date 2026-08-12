'use client';

import { useEffect, useState } from 'react';
import { Send, ShieldCheck } from 'lucide-react';
import { api, vnd } from '../../lib/api';
import { PageHeader, StatusBadge } from '../ui';

export default function TransferPage() {
  const [accounts, setAccounts] = useState<Array<{ id: string; accountNumber: string; balance: string }>>([]);
  const [senderAccountId, setSenderAccountId] = useState('');
  const [receiverAccountNumber, setReceiver] = useState('1000000201');
  const [amountMinor, setAmount] = useState(2000000);
  const [description, setDescription] = useState('Chuyen tien demo');
  const [result, setResult] = useState<{ id: string; status: string } | null>(null);
  const [otp, setOtp] = useState('123456');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api<typeof accounts>('/accounts').then((items) => {
      setAccounts(items);
      setSenderAccountId(items[0]?.id ?? '');
    });
  }, []);

  async function submit() {
    setError('');
    setSubmitting(true);
    try {
      const tx = await api<{ id: string; status: string }>('/transactions', {
        method: 'POST',
        body: JSON.stringify({ senderAccountId, receiverAccountNumber, amountMinor, description, idempotencyKey: crypto.randomUUID(), deviceId: amountMinor > 10000000 ? 'device-new-001' : 'device-known-001', location: { country: 'VN', city: amountMinor > 70000000 ? 'Da Nang' : 'Ho Chi Minh City' } })
      });
      setResult(tx);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Transfer failed');
    } finally {
      setSubmitting(false);
    }
  }

  async function verify() {
    if (!result) return;
    const tx = await api<{ id: string; status: string }>(`/transactions/${result.id}/verify-otp`, { method: 'POST', body: JSON.stringify({ otp }) });
    setResult(tx);
  }

  return (
    <section className="grid max-w-3xl gap-5">
      <PageHeader title="Transfer money" description="Nhap thong tin chuyen tien. Giao dich gia tri cao hoac den watchlist/blacklist se kich hoat fraud review." />
      <div className="grid gap-4 rounded-lg border bg-white p-5">
        <label className="grid gap-1 text-sm font-medium text-slate-700">
          From account
          <select className="rounded-md border px-3 py-2 font-normal" value={senderAccountId} onChange={(event) => setSenderAccountId(event.target.value)}>
          {accounts.map((account) => <option key={account.id} value={account.id}>{account.accountNumber} - {vnd(account.balance)}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-medium text-slate-700">
          Receiver account
          <input className="rounded-md border px-3 py-2 font-normal" value={receiverAccountNumber} onChange={(event) => setReceiver(event.target.value)} placeholder="Receiver account" />
        </label>
        <div className="grid gap-2 rounded-md bg-slate-50 p-3 text-sm text-slate-600 sm:grid-cols-3">
          <button className="rounded border bg-white px-3 py-2 text-left hover:border-mint" onClick={() => setReceiver('1000000201')} type="button">Normal<br /><span className="text-xs">1000000201</span></button>
          <button className="rounded border bg-white px-3 py-2 text-left hover:border-gold" onClick={() => setReceiver('1000000998')} type="button">Watchlist<br /><span className="text-xs">1000000998</span></button>
          <button className="rounded border bg-white px-3 py-2 text-left hover:border-coral" onClick={() => setReceiver('1000000999')} type="button">Blacklist<br /><span className="text-xs">1000000999</span></button>
        </div>
        <label className="grid gap-1 text-sm font-medium text-slate-700">
          Amount
          <input className="rounded-md border px-3 py-2 font-normal" type="number" value={amountMinor} onChange={(event) => setAmount(Number(event.target.value))} />
          <span className="text-xs font-normal text-slate-500">{vnd(amountMinor)}</span>
        </label>
        <label className="grid gap-1 text-sm font-medium text-slate-700">
          Description
          <textarea className="rounded-md border px-3 py-2 font-normal" value={description} onChange={(event) => setDescription(event.target.value)} />
        </label>
        <button className="inline-flex items-center justify-center gap-2 rounded-md bg-mint px-4 py-2 text-white disabled:cursor-not-allowed disabled:opacity-60" disabled={submitting || !senderAccountId} onClick={submit}>
          <Send className="h-4 w-4" /> {submitting ? 'Checking risk...' : 'Confirm Transfer'}
        </button>
        {error ? <p className="rounded-md bg-rose-50 p-3 text-sm text-rose-700">{error}</p> : null}
      </div>
      {result ? (
        <div className="rounded-lg border bg-white p-4">
          <p className="font-medium">Transaction status</p>
          <div className="mt-2"><StatusBadge value={result.status} /></div>
          {result.status === 'REQUIRE_OTP' ? (
            <div className="mt-3 flex gap-2">
              <input className="rounded-md border px-3 py-2" value={otp} onChange={(event) => setOtp(event.target.value)} />
              <button className="inline-flex items-center gap-2 rounded-md bg-ink px-4 py-2 text-white" onClick={verify}><ShieldCheck className="h-4 w-4" /> Verify OTP</button>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
