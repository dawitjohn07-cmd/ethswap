'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { formatEtbMinor } from '@ethswap/domain-types';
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
        <h1 className="text-2xl font-bold text-slate-900">Proposal Inbox</h1>
        <div className="flex gap-2">
          <Button
            variant={tab === 'incoming' ? 'primary' : 'outline'}
            onClick={() => setTab('incoming')}
          >
            Incoming
          </Button>
          <Button
            variant={tab === 'outgoing' ? 'primary' : 'outline'}
            onClick={() => setTab('outgoing')}
          >
            Sent
          </Button>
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
              : 'Browse listings to submit your first exchange proposal.'
          }
        />
      ) : (
        <div className="space-y-3">
          {proposals.map((p) => (
            <Card key={p.id} className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <StatusBadge status={p.status} />
                  <span className="text-xs text-slate-500">
                    {new Date(p.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-sm font-semibold text-slate-900">
                  {p.offeredListing.title} ⇄ {p.requestedListing.title}
                </p>
                <p className="text-xs text-slate-600">
                  {tab === 'incoming' ? `From ${p.proposer.displayName}` : `To ${p.recipient.displayName}`}
                  {p.cashAmountMinor > 0
                    ? ` · Cash difference: ${formatEtbMinor(p.cashAmountMinor)} (Paid by ${p.cashPayer})`
                    : ' · Straight item swap'}
                </p>
              </div>
              <div className="flex gap-2">
                <Link href={`/proposals/${p.id}`}>
                  <Button size="sm" variant="outline">
                    View Details
                  </Button>
                </Link>
                {p.exchange?.id ? (
                  <Link href={`/exchanges/${p.exchange.id}`}>
                    <Button size="sm">Open Exchange</Button>
                  </Link>
                ) : null}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
