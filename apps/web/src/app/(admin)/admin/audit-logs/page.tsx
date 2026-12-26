'use client';

import React, { useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api/client';
import { useAuth } from '@/lib/auth/auth-context';
import {
  Card,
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
        <h1 className="text-2xl font-bold text-slate-900">Immutable Audit Logs</h1>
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
        <div className="space-y-2">
          {logs.map((log) => (
            <Card key={log.id} className="text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-slate-900">{log.action}</span>
                <span className="text-slate-500">
                  {new Date(log.createdAt).toLocaleString()}
                </span>
              </div>
              <p className="mt-1 text-slate-600">
                Actor: {log.actor ? `${log.actor.displayName} (${log.actor.role})` : 'System'} ·
                Target: {log.targetType} ({log.targetId})
                {log.requestId ? ` · Req: ${log.requestId}` : ''}
              </p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
