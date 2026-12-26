'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api/client';
import { useAuth } from '@/lib/auth/auth-context';
import {
  Button,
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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-extrabold tracking-tight">Members Directory</h1>
        <div className="flex gap-2">
          <Input
            placeholder="Search by name or email..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="w-64"
          />
          <Button variant="primary" onClick={() => void load()}>
            Search
          </Button>
        </div>
      </div>

      {error ? <ErrorState message={error} /> : null}

      {loading ? (
        <LoadingState />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Listings</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.id}>
                  <td className="font-semibold">{m.displayName}</td>
                  <td className="mono text-xs">{m.email}</td>
                  <td>
                    <span className="badge badge-slate">{m.role}</span>
                  </td>
                  <td>
                    <StatusBadge status={m.status} />
                  </td>
                  <td className="mono">{m._count.listings}</td>
                  <td>
                    {m.id !== member.id ? (
                      <Button
                        size="sm"
                        variant={m.status === 'SUSPENDED' ? 'teal' : 'danger'}
                        onClick={() => void toggleStatus(m)}
                      >
                        {m.status === 'SUSPENDED' ? 'Reactivate' : 'Suspend'}
                      </Button>
                    ) : (
                      <span className="text-xs" style={{ color: 'var(--ink-muted)' }}>
                        Current
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
