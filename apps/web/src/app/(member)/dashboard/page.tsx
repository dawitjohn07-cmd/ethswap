'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeftRight, Bell, Package, Plus, Repeat, Settings } from 'lucide-react';
import { apiRequest } from '@/lib/api/client';
import { useAuth } from '@/lib/auth/auth-context';
import {
  Button,
  Card,
  LoadingState,
  PermissionDeniedState,
  StatusBadge,
} from '@/components/ui/primitives';

export default function MemberDashboardPage() {
  const { member, loading: authLoading } = useAuth();
  const [counts, setCounts] = useState({
    listings: 0,
    incomingProposals: 0,
    outgoingProposals: 0,
    activeExchanges: 0,
    unreadNotifications: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!member) return;
    Promise.all([
      apiRequest<unknown[]>('/listings/mine'),
      apiRequest<unknown[]>('/proposals/incoming?status=PENDING'),
      apiRequest<unknown[]>('/proposals/outgoing?status=PENDING'),
      apiRequest<unknown[]>('/exchanges?status=ACTIVE'),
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
      })
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, [member]);

  if (authLoading) return <LoadingState />;
  if (!member) return <PermissionDeniedState message="Sign in to access your dashboard." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome back, {member.displayName}
          </h1>
          <div className="mt-1 flex items-center gap-2 text-sm text-slate-600">
            <StatusBadge status={member.status} />
            <span>{member.city ? `${member.city}${member.area ? `, ${member.area}` : ''}` : 'Complete your location in settings'}</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/my-listings/new">
            <Button>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create Listing
            </Button>
          </Link>
          <Link href="/settings">
            <Button variant="outline">
              <Settings className="h-4 w-4" aria-hidden="true" />
              Account Settings
            </Button>
          </Link>
        </div>
      </div>

      {loading ? (
        <LoadingState label="Loading your overview..." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { label: 'My Listings', value: counts.listings, href: '/my-listings', icon: Package },
            { label: 'Incoming Proposals', value: counts.incomingProposals, href: '/proposals', icon: ArrowLeftRight },
            { label: 'Sent Proposals', value: counts.outgoingProposals, href: '/proposals', icon: ArrowLeftRight },
            { label: 'Active Exchanges', value: counts.activeExchanges, href: '/exchanges', icon: Repeat },
            { label: 'Unread Notifications', value: counts.unreadNotifications, href: '/notifications', icon: Bell },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <Link key={stat.label} href={stat.href}>
                <Card className="transition hover:border-emerald-300">
                  <div className="flex items-center justify-between text-slate-500">
                    <span className="text-xs font-medium">{stat.label}</span>
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <p className="mt-2 text-2xl font-bold text-slate-900">{stat.value}</p>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
