'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiRequest } from '@/lib/api/client';
import { useAuth } from '@/lib/auth/auth-context';
import {
  Button,
  Card,
  ErrorState,
  LoadingState,
  PermissionDeniedState,
} from '@/components/ui/primitives';

interface DashboardData {
  metrics: {
    activeMembers: number;
    activeListings: number;
    pendingReports: number;
    pendingProposals: number;
    activeExchanges: number;
    completedExchanges: number;
  };
  health: {
    database: string;
    storageConfigured: boolean;
    emailConfigured: boolean;
    redisConfigured: boolean;
    pendingEmailOutbox: number;
  };
}

export default function AdminDashboardPage() {
  const { member, loading: authLoading } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isStaff = member?.role === 'ADMIN' || member?.role === 'MODERATOR';

  useEffect(() => {
    if (!isStaff) {
      setLoading(false);
      return;
    }
    apiRequest<DashboardData>('/admin/dashboard')
      .then((res) => setData(res.data))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load dashboard.'))
      .finally(() => setLoading(false));
  }, [isStaff]);

  if (authLoading || loading) return <LoadingState />;
  if (!isStaff) return <PermissionDeniedState message="Moderator or Administrator access required." />;
  if (error || !data) return <ErrorState message={error ?? 'Unavailable.'} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-slate-900">Admin &amp; Operations Dashboard</h1>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/moderation"><Button size="sm">Moderation Queue</Button></Link>
          {member?.role === 'ADMIN' ? (
            <>
              <Link href="/admin/members"><Button size="sm" variant="outline">Members</Button></Link>
              <Link href="/admin/categories"><Button size="sm" variant="outline">Categories</Button></Link>
              <Link href="/admin/audit-logs"><Button size="sm" variant="outline">Audit Logs</Button></Link>
              <Link href="/admin/settings"><Button size="sm" variant="outline">Settings</Button></Link>
            </>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[
          { label: 'Active Members', value: data.metrics.activeMembers },
          { label: 'Active Listings', value: data.metrics.activeListings },
          { label: 'Pending Reports', value: data.metrics.pendingReports },
          { label: 'Pending Proposals', value: data.metrics.pendingProposals },
          { label: 'Active Exchanges', value: data.metrics.activeExchanges },
          { label: 'Completed Exchanges', value: data.metrics.completedExchanges },
        ].map((m) => (
          <Card key={m.label}>
            <p className="text-xs font-medium text-slate-500">{m.label}</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">{m.value}</p>
          </Card>
        ))}
      </div>

      <Card>
        <h2 className="text-base font-semibold text-slate-900">Operational Health</h2>
        <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-5">
          <div><dt className="text-xs text-slate-500">Database</dt><dd className="font-semibold text-emerald-700">{data.health.database}</dd></div>
          <div><dt className="text-xs text-slate-500">Object Storage</dt><dd className="font-semibold">{data.health.storageConfigured ? 'Configured' : 'Local stub'}</dd></div>
          <div><dt className="text-xs text-slate-500">Email Provider</dt><dd className="font-semibold">{data.health.emailConfigured ? 'Configured' : 'Simulated'}</dd></div>
          <div><dt className="text-xs text-slate-500">Redis / BullMQ</dt><dd className="font-semibold">{data.health.redisConfigured ? 'Configured' : 'Disabled'}</dd></div>
          <div><dt className="text-xs text-slate-500">Pending Outbox</dt><dd className="font-semibold">{data.health.pendingEmailOutbox}</dd></div>
        </dl>
      </Card>
    </div>
  );
}
