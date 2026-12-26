'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ExchangeTermsSnapshot } from '@ethswap/contracts';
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
        <h1 className="text-2xl font-bold text-slate-900">My Exchanges</h1>
        <div className="flex gap-2">
          {['', 'ACTIVE', 'COMPLETED', 'CANCELLED'].map((s) => (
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
      ) : exchanges.length === 0 ? (
        <EmptyState
          title="No exchanges found"
          description="Accepted proposals create an active exchange workspace where you coordinate handover."
        />
      ) : (
        <div className="space-y-3">
          {exchanges.map((ex) => (
            <Card key={ex.id} className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <StatusBadge status={ex.status} />
                  <span className="text-xs text-slate-500">
                    {ex.confirmations.length}/2 confirmations ·{' '}
                    {new Date(ex.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-sm font-semibold text-slate-900">
                  {ex.termsSnapshot.offeredListing.title} ⇄{' '}
                  {ex.termsSnapshot.requestedListing.title}
                </p>
              </div>
              <Link href={`/exchanges/${ex.id}`}>
                <Button size="sm">Open Workspace</Button>
              </Link>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
