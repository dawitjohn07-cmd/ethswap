'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { apiRequest } from '@/lib/api/client';
import { useAuth } from '@/lib/auth/auth-context';
import {
  Button,
  Card,
  EmptyState,
  LoadingState,
  PermissionDeniedState,
} from '@/components/ui/primitives';

interface NotificationRow {
  id: string;
  title: string;
  body: string;
  resourceType: string | null;
  resourceId: string | null;
  readAt: string | null;
  createdAt: string;
}

export default function NotificationsPage() {
  const { member, loading: authLoading } = useAuth();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!member) return;
    setLoading(true);
    try {
      const res = await apiRequest<{
        notifications: NotificationRow[];
        unreadCount: number;
      }>(`/notifications?unreadOnly=${unreadOnly}`);
      setNotifications(res.data.notifications);
      setUnreadCount(res.data.unreadCount);
    } finally {
      setLoading(false);
    }
  }, [member, unreadOnly]);

  useEffect(() => {
    void load();
  }, [load]);

  if (authLoading) return <LoadingState />;
  if (!member) return <PermissionDeniedState message="Sign in to view notifications." />;

  const resourceHref = (n: NotificationRow) => {
    if (!n.resourceId) return null;
    if (n.resourceType === 'PROPOSAL') return `/proposals/${n.resourceId}`;
    if (n.resourceType === 'EXCHANGE') return `/exchanges/${n.resourceId}`;
    if (n.resourceType === 'LISTING') return `/listings/${n.resourceId}`;
    return null;
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
          <p className="text-xs text-slate-500">{unreadCount} unread</p>
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant={unreadOnly ? 'primary' : 'outline'}
            onClick={() => setUnreadOnly((v) => !v)}
          >
            {unreadOnly ? 'Showing Unread' : 'Filter Unread'}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              void apiRequest('/notifications/read-all', { method: 'PATCH' }).then(load)
            }
          >
            Mark All Read
          </Button>
        </div>
      </div>

      {loading ? (
        <LoadingState />
      ) : notifications.length === 0 ? (
        <EmptyState
          title="You're all caught up"
          description="Exchange proposals, messages, and moderation updates will appear here."
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => {
            const href = resourceHref(n);
            return (
              <Card
                key={n.id}
                className={n.readAt ? 'bg-white' : 'border-emerald-200 bg-emerald-50/40'}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">{n.title}</h2>
                    <p className="mt-1 text-sm text-slate-700">{n.body}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {new Date(n.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {href ? (
                      <Link href={href}>
                        <Button size="sm" variant="outline">Open</Button>
                      </Link>
                    ) : null}
                    {!n.readAt ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          void apiRequest(`/notifications/${n.id}/read`, {
                            method: 'PATCH',
                          }).then(load)
                        }
                      >
                        Mark read
                      </Button>
                    ) : null}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
