'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { MODERATION_ACTION_TYPES } from '@ethswap/domain-types';
import { apiRequest } from '@/lib/api/client';
import { useAuth } from '@/lib/auth/auth-context';
import {
  Button,
  Card,
  ErrorState,
  Input,
  LoadingState,
  PermissionDeniedState,
  StatusBadge,
  Textarea,
} from '@/components/ui/primitives';

interface CaseDetail {
  report: {
    id: string;
    targetType: string;
    targetId: string;
    reason: string;
    details: string;
    priority: string;
    status: string;
    resolution: string | null;
    createdAt: string;
    reporter: { displayName: string; email: string };
  };
  history: Array<{
    id: string;
    action: string;
    reason: string;
    createdAt: string;
    moderator: { displayName: string };
  }>;
}

export default function ModerationCaseDetailPage() {
  const params = useParams<{ id: string }>();
  const { member, loading: authLoading } = useAuth();
  const [data, setData] = useState<CaseDetail | null>(null);
  const [action, setAction] = useState<string>('DISMISS');
  const [reason, setReason] = useState('');
  const [resolution, setResolution] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isStaff = member?.role === 'ADMIN' || member?.role === 'MODERATOR';

  const load = useCallback(async () => {
    if (!params?.id || !isStaff) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest<CaseDetail>(`/admin/reports/${params.id}`);
      setData(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load case.');
    } finally {
      setLoading(false);
    }
  }, [params?.id, isStaff]);

  useEffect(() => {
    void load();
  }, [load]);

  if (authLoading || loading) return <LoadingState />;
  if (!isStaff) return <PermissionDeniedState message="Moderator access required." />;
  if (!data) return <ErrorState message={error ?? 'Case not found.'} />;

  const handleResolve = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await apiRequest(`/admin/reports/${data.report.id}/resolve`, {
        method: 'POST',
        body: JSON.stringify({ action, reason, resolution }),
      });
      setReason('');
      setResolution('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to record moderation action.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Moderation Case</h1>
        <StatusBadge status={data.report.status} />
      </div>

      {error ? <ErrorState message={error} /> : null}

      <Card className="space-y-2 text-sm">
        <p><strong>Target:</strong> {data.report.targetType} ({data.report.targetId})</p>
        <p><strong>Reason:</strong> {data.report.reason} · <strong>Priority:</strong> {data.report.priority}</p>
        <p><strong>Reporter:</strong> {data.report.reporter.displayName} ({data.report.reporter.email})</p>
        <p className="rounded-lg bg-slate-50 p-3 text-slate-700">{data.report.details}</p>
        {data.report.resolution ? (
          <p className="text-emerald-800"><strong>Resolution:</strong> {data.report.resolution}</p>
        ) : null}
      </Card>

      <Card>
        <h2 className="text-base font-semibold text-slate-900">Record Audited Moderation Action</h2>
        <form onSubmit={handleResolve} className="mt-4 space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-700">Enforcement Action</label>
            <select
              value={action}
              onChange={(e) => setAction(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {MODERATION_ACTION_TYPES.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
          </div>
          <Input
            required
            minLength={5}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Audited reason (min 5 characters)"
          />
          <Textarea
            required
            minLength={5}
            rows={3}
            value={resolution}
            onChange={(e) => setResolution(e.target.value)}
            placeholder="Resolution note for audit log"
          />
          <Button type="submit" disabled={busy}>
            {busy ? 'Recording...' : 'Submit Moderation Decision'}
          </Button>
        </form>
      </Card>

      <Card>
        <h2 className="text-base font-semibold text-slate-900">Target Moderation History</h2>
        {data.history.length === 0 ? (
          <p className="mt-2 text-xs text-slate-500">No prior moderation actions.</p>
        ) : (
          <ul className="mt-3 space-y-2 text-xs">
            {data.history.map((h) => (
              <li key={h.id} className="border-b border-slate-100 pb-2 last:border-0">
                <strong>{h.action}</strong> by {h.moderator.displayName} — {h.reason} (
                {new Date(h.createdAt).toLocaleString()})
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
