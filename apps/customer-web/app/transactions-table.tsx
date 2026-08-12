import Link from 'next/link';
import { vnd } from '../lib/api';
import { EmptyState, StatusBadge } from './ui';

export function TransactionTable({ transactions }: { transactions: Array<{ id: string; transactionCode: string; amount: string; status: string; riskResult?: { decision: string; finalRiskScore: number } }> }) {
  return (
    <div className="overflow-hidden rounded-lg border bg-white">
      <div className="border-b px-4 py-3">
        <p className="font-medium">Recent transactions</p>
        <p className="text-sm text-slate-500">Click ma giao dich de xem chi tiet risk scoring.</p>
      </div>
      {transactions.length === 0 ? <div className="p-4"><EmptyState title="No transactions yet" description="Tao mot lenh chuyen tien demo de xem giao dich xuat hien tai day." /></div> : (
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-slate-600">
          <tr><th className="p-3">Transaction</th><th className="p-3">Amount</th><th className="p-3">Status</th><th className="p-3">Risk</th></tr>
        </thead>
        <tbody>
          {transactions.map((tx) => (
            <tr className="border-t" key={tx.id}>
              <td className="p-3"><Link href={`/transactions/${tx.id}`}>{tx.transactionCode}</Link></td>
              <td className="p-3">{vnd(tx.amount)}</td>
              <td className="p-3"><StatusBadge value={tx.status} /></td>
              <td className="p-3">{process.env.NODE_ENV === 'development' && tx.riskResult ? `${tx.riskResult.decision} ${tx.riskResult.finalRiskScore}` : '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      )}
    </div>
  );
}
