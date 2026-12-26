'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiRequest } from '@/lib/api/client';
import { useAuth } from '@/lib/auth/auth-context';
import {
  Card,
  LoadingState,
  PermissionDeniedState,
  StatusBadge,
} from '@/components/ui/primitives';

interface PendingProposalItem {
  id: string;
  proposer: { displayName: string };
  offeredListing: { title: string };
}

interface ActiveExchangeItem {
  id: string;
  confirmations: Array<{ memberId: string }>;
}

export default function MemberDashboardPage() {
  const { member, loading: authLoading } = useAuth();
  const [counts, setCounts] = useState({
    listings: 0,
    incomingProposals: 0,
    outgoingProposals: 0,
    activeExchanges: 0,
    unreadNotifications: 0,
  });
  const [incomingList, setIncomingList] = useState<PendingProposalItem[]>([]);
  const [activeExList, setActiveExList] = useState<ActiveExchangeItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!member) return;
    Promise.all([
      apiRequest<unknown[]>('/listings/mine'),
      apiRequest<PendingProposalItem[]>('/proposals/incoming?status=PENDING'),
      apiRequest<unknown[]>('/proposals/outgoing?status=PENDING'),
      apiRequest<ActiveExchangeItem[]>('/exchanges?status=ACTIVE'),
      apiRequest<{ unreadCount: number }>('/notifications?limit=1'),
    ])
      .then(([l, inc, out, ex, notif]) => {
        setCounts({
          listings: l.data.length,
          incomingProposals: inc.data.length,
          outgoingProposals: out.data.length,
          activeExchanges: ex.data.length,
          unreadNotifications: notif.data.unreadCount,
        });
        setIncomingList(inc.data.slice(0, 5));
        setActiveExList(ex.data.slice(0, 5));
      })
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, [member]);

  if (authLoading) return <LoadingState />;
  if (!member) return <PermissionDeniedState message="Sign in to access your workspace." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">
            Welcome back, {member.displayName.split(' ')[0]}
          </h1>
          <div
            className="mt-1 flex flex-wrap items-center gap-2 text-xs"
            style={{ color: 'var(--ink-muted)' }}
          >
            <span>
              {member.city
                ? `${member.area ? `${member.area}, ` : ''}${member.city}`
                : 'Complete your location in settings'}
            </span>
            <span>·</span>
            <StatusBadge status={member.status} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/my-listings/new" className="btn btn-accent btn-sm">
            + Create Listing
          </Link>
          <Link href="/settings" className="btn btn-outline btn-sm">
            Settings
          </Link>
        </div>
      </div>

      {loading ? (
        <LoadingState label="Loading your overview..." />
      ) : (
        <>
          <div className="kpi-grid">
            <Link href="/my-listings" className="kpi-card">
              <div className="kpi-val">{counts.listings}</div>
              <div className="kpi-lbl">My Listings</div>
            </Link>
            <Link href="/proposals" className="kpi-card">
              <div className="kpi-val" style={{ color: 'var(--accent)' }}>
                {counts.incomingProposals}
              </div>
              <div className="kpi-lbl">Incoming Pending</div>
            </Link>
            <Link href="/proposals" className="kpi-card">
              <div className="kpi-val">{counts.outgoingProposals}</div>
              <div className="kpi-lbl">Sent Pending</div>
            </Link>
            <Link href="/exchanges" className="kpi-card">
              <div className="kpi-val" style={{ color: 'var(--status-teal)' }}>
                {counts.activeExchanges}
              </div>
              <div className="kpi-lbl">Active Exchanges</div>
            </Link>
            <Link href="/notifications" className="kpi-card">
              <div className="kpi-val">{counts.unreadNotifications}</div>
              <div className="kpi-lbl">Unread Alerts</div>
            </Link>
          </div>

          <Card>
            <h2 className="mb-3.5 text-sm font-bold">Action Required</h2>
            {incomingList.length === 0 && activeExList.length === 0 ? (
              <p className="text-sm" style={{ color: 'var(--ink-muted)' }}>
                No urgent actions pending. Browse the marketplace to initiate a new swap.
              </p>
            ) : (
              <div>
                {incomingList.map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                    style={{ borderBottom: '1px solid var(--border-subtle)' }}
                  >
                    <div>
                      <strong className="text-sm">Incoming Proposal</strong>
                      <div className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                        {p.proposer.displayName} offered {p.offeredListing.title}
                      </div>
                    </div>
                    <Link href={`/proposals/${p.id}`} className="btn btn-primary btn-sm">
                      Review →
                    </Link>
                  </div>
                ))}
                {activeExList.map((x) => (
                  <div
                    key={x.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                    style={{ borderBottom: '1px solid var(--border-subtle)' }}
                  >
                    <div>
                      <strong className="text-sm">Active Exchange</strong>
                      <div className="mono text-xs" style={{ color: 'var(--ink-secondary)' }}>
                        {x.confirmations.length}/2 confirmations completed
                      </div>
                    </div>
                    <Link href={`/exchanges/${x.id}`} className="btn btn-teal btn-sm">
                      Open Workspace →
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
