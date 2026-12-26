'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiRequest } from '@/lib/api/client';
import { useAuth } from '@/lib/auth/auth-context';
import {
  Button,
  Card,
  ConfirmDialog,
  ErrorState,
  Input,
  LoadingState,
  PermissionDeniedState,
} from '@/components/ui/primitives';

interface ActiveSession {
  id: string;
  userAgent: string | null;
  ipMetadata: string | null;
  createdAt: string;
  isCurrent: boolean;
}

export default function AccountSettingsPage() {
  const router = useRouter();
  const { member, loading: authLoading, logout } = useAuth();
  const [sessions, setSessions] = useState<ActiveSession[]>([]);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadSessions = useCallback(async () => {
    if (!member) return;
    const res = await apiRequest<ActiveSession[]>('/auth/sessions');
    setSessions(res.data);
  }, [member]);

  useEffect(() => {
    void loadSessions().catch(() => undefined);
  }, [loadSessions]);

  if (authLoading) return <LoadingState />;
  if (!member) return <PermissionDeniedState message="Sign in to manage account settings." />;

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await apiRequest('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      setNotice('Password changed and other sessions revoked.');
      await loadSessions();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to change password.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeactivate = async () => {
    setBusy(true);
    setError(null);
    try {
      await apiRequest('/members/me/deactivate', { method: 'POST' });
      await logout();
      router.push('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Deactivation failed.');
      setConfirmDeactivate(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Account Settings</h1>
      {error ? <ErrorState message={error} /> : null}
      {notice ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
          {notice}
        </div>
      ) : null}

      <Card className="space-y-4">
        <h2 className="text-base font-semibold text-slate-900">Change Password</h2>
        <form onSubmit={handleChangePassword} className="space-y-3">
          <Input
            type="password"
            required
            placeholder="Current password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
          />
          <Input
            type="password"
            required
            minLength={8}
            placeholder="New password (min 8 characters)"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
          <Button type="submit" disabled={busy}>
            Update Password
          </Button>
        </form>
      </Card>

      <Card className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900">Active Sessions</h2>
        {sessions.map((s) => (
          <div
            key={s.id}
            className="flex items-center justify-between border-b border-slate-100 pb-2 text-xs last:border-0"
          >
            <div>
              <p className="font-medium text-slate-900">
                {s.userAgent?.slice(0, 80) || 'Browser session'}
                {s.isCurrent ? ' (Current)' : ''}
              </p>
              <p className="text-slate-500">
                Started {new Date(s.createdAt).toLocaleString()}
              </p>
            </div>
            {!s.isCurrent ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  void apiRequest(`/auth/sessions/${s.id}`, { method: 'DELETE' }).then(
                    loadSessions,
                  )
                }
              >
                Revoke
              </Button>
            ) : null}
          </div>
        ))}
      </Card>

      <Card className="border-red-200">
        <h2 className="text-base font-semibold text-red-900">Deactivate Account</h2>
        <p className="mt-1 text-xs text-slate-600">
          Deactivating hides your profile and archives active listings. Required exchange and audit records are retained per policy.
        </p>
        <Button
          variant="danger"
          size="sm"
          className="mt-3"
          onClick={() => setConfirmDeactivate(true)}
        >
          Request Account Deactivation
        </Button>
      </Card>

      <ConfirmDialog
        open={confirmDeactivate}
        title="Deactivate your EthSwap account?"
        description="Your sessions will be revoked and your active listings will be archived. You must not have active exchanges."
        confirmLabel="Deactivate Account"
        danger
        busy={busy}
        onCancel={() => setConfirmDeactivate(false)}
        onConfirm={() => void handleDeactivate()}
      />
    </div>
  );
}
