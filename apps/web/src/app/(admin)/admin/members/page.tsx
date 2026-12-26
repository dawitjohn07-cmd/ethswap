'use client';

import React, { useCallback, useEffect, useState } from 'react';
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
} from '@/components/ui/primitives';

interface AdminMemberRow {
  id: string;
  email: string;
  displayName: string;
  role: string;
  status: string;
  _count: { listings: number };
}

export default function AdminMembersPage() {
  const { member, loading: authLoading } = useAuth();
  const [q, setQ] = useState('');
  const [members, setMembers] = useState<AdminMemberRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isAdmin = member?.role === 'ADMIN';

  const load = useCallback(async () => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest<AdminMemberRow[]>(
        `/admin/members${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`,
      );
      setMembers(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load members.');
    } finally {
      setLoading(false);
    }
  }, [isAdmin, q]);

  useEffect(() => {
    void load();
  }, [load]);

  if (authLoading) return <LoadingState />;
  if (!isAdmin) return <PermissionDeniedState message="Administrator access required." />;

  const toggleStatus = async (m: AdminMemberRow) => {
    const nextStatus = m.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED';
    const reason = window.prompt(`Reason to set ${m.displayName} to ${nextStatus}:`);
    if (!reason || reason.trim().length < 5) return;
    await apiRequest(`/admin/members/${m.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus, reason }),
    });
    await load();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Member Administration</h1>
      {error ? <ErrorState message={error} /> : null}

      <div className="flex gap-2">
        <Input
          placeholder="Search by name or email..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <Button onClick={() => void load()}>Search</Button>
      </div>

      {loading ? (
        <LoadingState />
      ) : (
        <div className="space-y-3">
          {members.map((m) => (
            <Card key={m.id} className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-900">{m.displayName}</span>
                  <StatusBadge status={m.status} />
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium">
                    {m.role}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  {m.email} · {m._count.listings} listing(s)
                </p>
              </div>
              {m.id !== member.id ? (
                <Button
                  size="sm"
                  variant={m.status === 'SUSPENDED' ? 'primary' : 'danger'}
                  onClick={() => void toggleStatus(m)}
                >
                  {m.status === 'SUSPENDED' ? 'Reactivate' : 'Suspend'}
                </Button>
              ) : null}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
