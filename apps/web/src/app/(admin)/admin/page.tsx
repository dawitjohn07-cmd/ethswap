'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiRequest } from '@/lib/api/client';
import { useAuth } from '@/lib/auth/auth-context';
import {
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
        <h1 className="text-2xl font-extrabold tracking-tight">
          Admin &amp; Trust Command Center
        </h1>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/moderation" className="btn btn-accent btn-sm">
            Moderation Queue
          </Link>
          {member?.role === 'ADMIN' ? (
            <>
              <Link href="/admin/members" className="btn btn-outline btn-sm">
                Members
              </Link>
              <Link href="/admin/categories" className="btn btn-outline btn-sm">
                Categories
              </Link>
              <Link href="/admin/audit-logs" className="btn btn-outline btn-sm">
                Audit Logs
              </Link>
              <Link href="/admin/settings" className="btn btn-outline btn-sm">
                Settings
              </Link>
            </>
          ) : null}
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-val">{data.metrics.activeMembers}</div>
          <div className="kpi-lbl">Active Members</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-val">{data.metrics.activeListings}</div>
          <div className="kpi-lbl">Active Listings</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-val" style={{ color: 'var(--status-crimson)' }}>
            {data.metrics.pendingReports}
          </div>
          <div className="kpi-lbl">Pending Reports</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-val">{data.metrics.pendingProposals}</div>
          <div className="kpi-lbl">Pending Proposals</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-val" style={{ color: 'var(--status-teal)' }}>
            {data.metrics.activeExchanges}
          </div>
          <div className="kpi-lbl">Active Exchanges</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-val">{data.metrics.completedExchanges}</div>
          <div className="kpi-lbl">Completed Exchanges</div>
        </div>
      </div>

      <Card>
        <h2 className="mb-3.5 text-sm font-bold">Operational Health</h2>
        <div className="grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-5">
          <div className="eth-card-sunken flex items-center gap-2 p-3">
            <span className="pulse-dot" />
            <span>
              <strong>Database:</strong> {data.health.database}
            </span>
          </div>
          <div className="eth-card-sunken flex items-center gap-2 p-3">
            <span className={`pulse-dot ${data.health.storageConfigured ? '' : 'amber'}`} />
            <span>
              <strong>Storage:</strong>{' '}
              {data.health.storageConfigured ? 'Configured' : 'Local stub'}
            </span>
          </div>
          <div className="eth-card-sunken flex items-center gap-2 p-3">
            <span className={`pulse-dot ${data.health.emailConfigured ? '' : 'amber'}`} />
            <span>
              <strong>Email:</strong>{' '}
              {data.health.emailConfigured ? 'Configured' : 'Simulated'}
            </span>
          </div>
          <div className="eth-card-sunken flex items-center gap-2 p-3">
            <span className={`pulse-dot ${data.health.redisConfigured ? '' : 'amber'}`} />
            <span>
              <strong>Redis:</strong>{' '}
              {data.health.redisConfigured ? 'Active' : 'Disabled'}
            </span>
          </div>
          <div className="eth-card-sunken flex items-center gap-2 p-3">
            <span className="pulse-dot amber" />
            <span>
              <strong>Outbox:</strong>{' '}
              <span className="mono">{data.health.pendingEmailOutbox}</span>
            </span>
          </div>
        </div>
      </Card>
    </div>
  );
}
