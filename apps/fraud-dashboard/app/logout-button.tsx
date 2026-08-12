'use client';

import { LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

const TOKEN_KEY = 'smartbank.dashboard.token';

export function LogoutButton() {
  const router = useRouter();
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    setIsLoggedIn(Boolean(window.localStorage.getItem(TOKEN_KEY)));
  }, []);

  function logout() {
    window.localStorage.removeItem(TOKEN_KEY);
    setIsLoggedIn(false);
    router.replace('/login');
    router.refresh();
  }

  if (!isLoggedIn) return null;

  return (
    <button
      className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
      onClick={logout}
      type="button"
    >
      <LogOut className="h-4 w-4" />
      Logout
    </button>
  );
}
