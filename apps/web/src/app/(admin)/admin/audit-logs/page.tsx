'use client';

import React, { useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api/client';
import { useAuth } from '@/lib/auth/auth-context';
import {
  EmptyState,
  Input,
  LoadingState,
  PermissionDeniedState,
} from '@/components/ui/primitives';

interface AuditRow {
  id: string;
  action: string;
  targetType: string;
  targetId: string;
  requestId: string | null;
  createdAt: string;
  actor: { displayName: string; role: string } | null;
}

export default function AdminAuditLogsPage() {
  const { member, loading: authLoading } = useAuth();
  const [actionFilter, setActionFilter] = useState('');
  const [logs, setLogs] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(true);
  const isAdmin = member?.role === 'ADMIN';

  useEffect(() => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const qs = actionFilter.trim()
      ? `?action=${encodeURIComponent(actionFilter.trim())}`
      : '';
    apiRequest<AuditRow[]>(`/admin/audit-logs${qs}`)
      .then((res) => setLogs(res.data))
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, [isAdmin, actionFilter]);

  if (authLoading) return <LoadingState />;
  if (!isAdmin) return <PermissionDeniedState message="Administrator access required." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight">Immutable Audit Logs</h1>
        <Input
          placeholder="Filter by action (e.g. PROPOSAL_ACCEPTED)"
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="max-w-xs"
        />
      </div>

      {loading ? (
        <LoadingState />
      ) : logs.length === 0 ? (
        <EmptyState title="No audit events" description="Audit entries will appear as actions occur." />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Action</th>
                <th>Actor</th>
                <th>Target</th>
                <th>Request ID</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody className="mono text-xs">
              {logs.map((log) => (
                <tr key={log.id}>
                  <td className="font-semibold">{log.action}</td>
                  <td>
                    {log.actor
                      ? `${log.actor.displayName} (${log.actor.role})`
                      : 'SYSTEM'}
                  </td>
                  <td>
                    {log.targetType}:{log.targetId.slice(0, 8)}
                  </td>
                  <td>{log.requestId || '—'}</td>
                  <td>{new Date(log.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
