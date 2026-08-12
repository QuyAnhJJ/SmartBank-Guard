export function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function moneyMinorToVnd(amountMinor: number): string {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0
  }).format(amountMinor);
}

export function createTransactionCode(date = new Date()): string {
  const stamp = date.toISOString().slice(0, 10).replace(/-/g, '');
  return `TXN-${stamp}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}
