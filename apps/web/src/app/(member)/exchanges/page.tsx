'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ExchangeTermsSnapshot } from '@ethswap/contracts';
import { apiRequest } from '@/lib/api/client';
import { useAuth } from '@/lib/auth/auth-context';
import {
  EmptyState,
  LoadingState,
  PermissionDeniedState,
  StatusBadge,
} from '@/components/ui/primitives';

interface ExchangeRow {
  id: string;
  status: string;
  createdAt: string;
  termsSnapshot: ExchangeTermsSnapshot;
  confirmations: Array<{ memberId: string }>;
}

export default function ExchangeHistoryPage() {
  const { member, loading: authLoading } = useAuth();
  const [status, setStatus] = useState('');
  const [exchanges, setExchanges] = useState<ExchangeRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!member) return;
    setLoading(true);
    const qs = status ? `?status=${status}` : '';
    apiRequest<ExchangeRow[]>(`/exchanges${qs}`)
      .then((res) => setExchanges(res.data))
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, [member, status]);

  if (authLoading) return <LoadingState />;
  if (!member) return <PermissionDeniedState message="Sign in to view your exchanges." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-extrabold tracking-tight">Exchanges</h1>
        <div className="tabs">
          {['', 'ACTIVE', 'COMPLETED', 'CANCELLED'].map((s) => (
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
      ) : exchanges.length === 0 ? (
        <EmptyState
          title="No exchanges found"
          description="Accepted proposals create an active exchange workspace where you coordinate handover."
        />
      ) : (
        <div className="flex flex-col gap-3">
          {exchanges.map((ex) => (
            <Link
              key={ex.id}
              href={`/exchanges/${ex.id}`}
              className="eth-card eth-card-pad flex flex-wrap items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <StatusBadge status={ex.status} />
                  <span className="mono text-xs" style={{ color: 'var(--ink-muted)' }}>
                    {ex.confirmations.length}/2 confirmed ·{' '}
                    {new Date(ex.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <div className="text-sm font-bold">
                  {ex.termsSnapshot.offeredListing.title} ⇄{' '}
                  {ex.termsSnapshot.requestedListing.title}
                </div>
              </div>
              <span className="btn btn-primary btn-sm">Open Workspace →</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
