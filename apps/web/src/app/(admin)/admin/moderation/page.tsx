'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiRequest } from '@/lib/api/client';
import { useAuth } from '@/lib/auth/auth-context';
import {
  EmptyState,
  LoadingState,
  PermissionDeniedState,
  StatusBadge,
} from '@/components/ui/primitives';

interface ReportRow {
  id: string;
  targetType: string;
  targetId: string;
  reason: string;
  priority: string;
  status: string;
  createdAt: string;
  reporter: { displayName: string };
}

export default function ModerationQueuePage() {
  const { member, loading: authLoading } = useAuth();
  const [status, setStatus] = useState('OPEN');
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [loading, setLoading] = useState(true);
  const isStaff = member?.role === 'ADMIN' || member?.role === 'MODERATOR';

  useEffect(() => {
    if (!isStaff) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const qs = status ? `?status=${status}` : '';
    apiRequest<ReportRow[]>(`/admin/reports${qs}`)
      .then((res) => setReports(res.data))
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, [isStaff, status]);

  if (authLoading) return <LoadingState />;
  if (!isStaff) return <PermissionDeniedState message="Moderator access required." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight">Moderation Queue</h1>
        <div className="tabs">
          {['OPEN', 'IN_REVIEW', 'ESCALATED', 'RESOLVED', 'DISMISSED', ''].map((s) => (
            <button
              key={s || 'ALL'}
              type="button"
              className={`tab-btn ${status === s ? 'active' : ''}`}
              onClick={() => setStatus(s)}
            >
              {s || 'All'}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingState />
      ) : reports.length === 0 ? (
        <EmptyState
          title="No reports in this queue"
          description="All reports for this status filter have been addressed."
        />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Target</th>
                <th>Reason</th>
                <th>Reporter</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {reports.map((r) => (
                <tr key={r.id}>
                  <td>
                    <span className="font-semibold">{r.targetType}</span>
                    <div className="mono text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                      {r.targetId.slice(0, 8)}…
                    </div>
                  </td>
                  <td>{r.reason}</td>
                  <td>{r.reporter.displayName}</td>
                  <td>
                    <StatusBadge status={r.priority} />
                  </td>
                  <td>
                    <StatusBadge status={r.status} />
                  </td>
                  <td>
                    <Link
                      href={`/admin/moderation/${r.id}`}
                      className="btn btn-outline btn-sm"
                    >
                      Review →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
