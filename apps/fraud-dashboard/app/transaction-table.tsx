import { vnd } from '../lib/api';
import { EmptyState, StatusBadge } from './ui';

export type Tx = { id: string; transactionCode: string; amount: string; status: string; riskResult?: { finalRiskScore: number; riskLevel: string; decision: string } };

export function TransactionTable({ transactions }: { transactions: Tx[] }) {
  return (
    <div className="overflow-hidden rounded-lg border bg-white">
      <div className="border-b px-4 py-3">
        <p className="font-medium">Transaction queue</p>
        <p className="text-sm text-slate-500">Uu tien giao dich BLOCKED, UNDER REVIEW hoac risk score cao.</p>
      </div>
      {transactions.length === 0 ? <div className="p-4"><EmptyState title="No transactions loaded" description="Seed data hoac tao giao dich tu customer app de theo doi tai day." /></div> : (
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-slate-600">
          <tr><th className="p-3">ID</th><th className="p-3">Amount</th><th className="p-3">Status</th><th className="p-3">Risk</th></tr>
        </thead>
        <tbody>
          {transactions.map((tx) => (
            <tr className="border-t hover:bg-slate-50" key={tx.id}>
              <td className="p-3 font-medium">{tx.transactionCode}</td>
              <td className="p-3">{vnd(tx.amount)}</td>
              <td className="p-3"><StatusBadge value={tx.status} /></td>
              <td className="p-3">
                {tx.riskResult ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge tone="risk" value={tx.riskResult.riskLevel} />
                    <span className="text-xs text-slate-500">Score {tx.riskResult.finalRiskScore}</span>
                    <StatusBadge value={tx.riskResult.decision} />
                  </div>
                ) : '-'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      )}
    </div>
  );
}
