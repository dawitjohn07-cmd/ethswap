'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { formatEtbMinor } from '@ethswap/domain-types';
import { apiRequest } from '@/lib/api/client';
import { useAuth } from '@/lib/auth/auth-context';
import {
  EmptyState,
  LoadingState,
  PermissionDeniedState,
  StatusBadge,
} from '@/components/ui/primitives';

interface ProposalRow {
  id: string;
  status: string;
  cashAmountMinor: number;
  cashPayer: string;
  createdAt: string;
  proposer: { displayName: string };
  recipient: { displayName: string };
  offeredListing: { title: string };
  requestedListing: { title: string };
  exchange?: { id: string } | null;
}

export default function ProposalInboxPage() {
  const { member, loading: authLoading } = useAuth();
  const [tab, setTab] = useState<'incoming' | 'outgoing'>('incoming');
  const [proposals, setProposals] = useState<ProposalRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!member) return;
    setLoading(true);
    apiRequest<ProposalRow[]>(`/proposals/${tab}`)
      .then((res) => setProposals(res.data))
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, [member, tab]);

  if (authLoading) return <LoadingState />;
  if (!member) return <PermissionDeniedState message="Sign in to view your proposals." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-extrabold tracking-tight">Proposals Inbox</h1>
        <div className="tabs">
          <button
            type="button"
            className={`tab-btn ${tab === 'incoming' ? 'active' : ''}`}
            onClick={() => setTab('incoming')}
          >
            Incoming
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'outgoing' ? 'active' : ''}`}
            onClick={() => setTab('outgoing')}
          >
            Sent
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingState />
      ) : proposals.length === 0 ? (
        <EmptyState
          title={`No ${tab} proposals`}
          description={
            tab === 'incoming'
              ? 'When other members propose an exchange for your active listings, they will appear here.'
              : 'Browse the marketplace to submit your first exchange proposal.'
          }
        />
      ) : (
        <div className="flex flex-col gap-3">
          {proposals.map((p) => (
            <div
              key={p.id}
              className="eth-card eth-card-pad flex flex-wrap items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={p.status} />
                  <span className="mono text-xs" style={{ color: 'var(--ink-muted)' }}>
                    {tab === 'incoming' ? 'INCOMING' : 'SENT'} ·{' '}
                    {new Date(p.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <div className="text-sm font-bold">
                  {p.offeredListing.title} ⇄ {p.requestedListing.title}
                </div>
                <div className="mono text-xs" style={{ color: 'var(--accent)' }}>
                  {p.cashAmountMinor > 0
                    ? `${formatEtbMinor(p.cashAmountMinor)} (Paid by ${p.cashPayer})`
                    : 'Straight Item-for-Item Swap'}{' '}
                  <span style={{ color: 'var(--ink-muted)' }}>
                    · {tab === 'incoming' ? `From ${p.proposer.displayName}` : `To ${p.recipient.displayName}`}
                  </span>
                </div>
              </div>
              <div className="flex gap-2">
                <Link href={`/proposals/${p.id}`} className="btn btn-outline btn-sm">
                  Inspect →
                </Link>
                {p.exchange?.id ? (
                  <Link href={`/exchanges/${p.exchange.id}`} className="btn btn-teal btn-sm">
                    Open Exchange
                  </Link>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
