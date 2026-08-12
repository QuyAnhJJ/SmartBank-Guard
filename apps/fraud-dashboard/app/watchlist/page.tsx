'use client';

import { useEffect, useState } from 'react';
import { api } from '../../lib/api';

export default function WatchlistPage() {
  const [items, setItems] = useState<Array<{ id: string; value: string; reason: string }>>([]);
  useEffect(() => { api<typeof items>('/watchlist').then(setItems).catch(() => {}); }, []);
  return <section className="grid gap-5"><h1 className="text-2xl font-semibold">Watchlist</h1>{items.map((item) => <div className="rounded-lg border bg-white p-4" key={item.id}>{item.value} - {item.reason}</div>)}</section>;
}
