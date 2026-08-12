'use client';

import { useEffect, useState } from 'react';
import { api } from '../../lib/api';

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<Array<{ id: string; action: string; entityType: string; entityId: string; createdAt: string }>>([]);
  useEffect(() => { api<typeof logs>('/audit-logs').then(setLogs).catch(() => {}); }, []);
  return <section className="grid gap-5"><h1 className="text-2xl font-semibold">Audit Logs</h1><div className="overflow-hidden rounded-lg border bg-white"><table className="w-full text-left text-sm"><tbody>{logs.map((log) => <tr className="border-t" key={log.id}><td className="p-3">{log.action}</td><td className="p-3">{log.entityType}</td><td className="p-3">{log.createdAt}</td></tr>)}</tbody></table></div></section>;
}
