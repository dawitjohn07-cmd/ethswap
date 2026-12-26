'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiRequest } from '@/lib/api/client';
import { useAuth } from '@/lib/auth/auth-context';
import {
  Button,
  Card,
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
        <h1 className="text-2xl font-bold text-slate-900">Moderation Queue</h1>
        <div className="flex gap-2">
          {['OPEN', 'IN_REVIEW', 'ESCALATED', 'RESOLVED', 'DISMISSED', ''].map((s) => (
            <Button
              key={s || 'ALL'}
              size="sm"
              variant={status === s ? 'primary' : 'outline'}
              onClick={() => setStatus(s)}
            >
              {s || 'All'}
            </Button>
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
        <div className="space-y-3">
          {reports.map((r) => (
            <Card key={r.id} className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <StatusBadge status={r.status} />
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                    {r.priority}
                  </span>
                  <span className="text-xs text-slate-500">
                    {r.targetType} · {r.reason}
                  </span>
                </div>
                <p className="text-xs text-slate-600">
                  Reported by {r.reporter.displayName} on{' '}
                  {new Date(r.createdAt).toLocaleString()}
                </p>
              </div>
              <Link href={`/admin/moderation/${r.id}`}>
                <Button size="sm">Review Case</Button>
              </Link>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
