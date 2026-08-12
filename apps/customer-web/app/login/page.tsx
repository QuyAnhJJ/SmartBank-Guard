'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, LogIn, UserRound } from 'lucide-react';
import { API_URL } from '../../lib/api';

const demoAccounts = [
  { label: 'Nguyen An', email: 'customer1@smartbank.local', note: 'Tai khoan co lich su giao dich va han muc demo' },
  { label: 'Tran Binh', email: 'customer2@smartbank.local', note: 'Tai khoan nhan tien va doi soat demo' }
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('customer1@smartbank.local');
  const [password, setPassword] = useState('Password123!');
  const [error, setError] = useState('');

  async function submit() {
    setError('');
    const response = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email, password, deviceId: 'device-known-001' })
    });
    if (!response.ok) {
      setError('Login failed');
      return;
    }
    const data = await response.json();
    localStorage.setItem('smartbank.customer.token', data.accessToken);
    router.push('/dashboard');
  }

  return (
    <section className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[1fr_380px]">
      <div className="rounded-lg border bg-white p-6">
        <p className="text-sm font-medium text-mint">Customer banking</p>
        <h1 className="mt-2 text-3xl font-semibold text-ink">Dang nhap de test luong khach hang</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">
          Chon nhanh mot account demo, vao dashboard de xem so du, lich su giao dich, tao lenh chuyen tien va kiem tra OTP.
        </p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {demoAccounts.map((account) => (
            <button
              className={`rounded-lg border p-4 text-left hover:border-mint hover:bg-emerald-50 ${email === account.email ? 'border-mint bg-emerald-50' : 'bg-white'}`}
              key={account.email}
              onClick={() => {
                setEmail(account.email);
                setPassword('Password123!');
              }}
              type="button"
            >
              <div className="flex items-center gap-2 font-medium">
                <UserRound className="h-4 w-4 text-mint" />
                {account.label}
              </div>
              <p className="mt-2 text-sm text-slate-600">{account.email}</p>
              <p className="mt-1 text-xs text-slate-500">{account.note}</p>
            </button>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap gap-2 text-sm text-slate-600">
          <span className="inline-flex items-center gap-2 rounded-full border bg-slate-50 px-3 py-1"><CheckCircle2 className="h-4 w-4 text-mint" /> Password: Password123!</span>
          <span className="inline-flex items-center gap-2 rounded-full border bg-slate-50 px-3 py-1"><CheckCircle2 className="h-4 w-4 text-mint" /> OTP: 123456</span>
        </div>
      </div>
      <div className="grid content-start gap-3 rounded-lg border bg-white p-5">
        <h2 className="text-lg font-semibold">Login</h2>
        <label className="grid gap-1 text-sm font-medium text-slate-700">
          Email
          <input className="rounded-md border px-3 py-2 font-normal" value={email} onChange={(event) => setEmail(event.target.value)} />
        </label>
        <label className="grid gap-1 text-sm font-medium text-slate-700">
          Password
          <input className="rounded-md border px-3 py-2 font-normal" type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
        </label>
        <button className="inline-flex items-center justify-center gap-2 rounded-md bg-mint px-4 py-2 text-white" onClick={submit}>
          <LogIn className="h-4 w-4" /> Login
        </button>
        {error ? <p className="text-sm text-coral">{error}</p> : null}
      </div>
    </section>
  );
}
