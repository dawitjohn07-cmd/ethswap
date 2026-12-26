'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { apiRequest } from '@/lib/api/client';
import { AuthVisualPanel } from '@/components/auth/auth-visual-panel';
import { Button, ErrorState, Input, LoadingState } from '@/components/ui/primitives';

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const [token, setToken] = useState(searchParams.get('token') ?? '');
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await apiRequest('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, newPassword }),
      });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Password reset failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-shell view-enter">
      <AuthVisualPanel
        headingPrefix="Set a fresh"
        headingAccent="strong password."
        description="Once updated, sign in again to start a new rotating session."
        footerLabel="ETHSWAP · SESSION SECURITY"
      />

      <div className="auth-form-side">
        <div className="auth-card eth-card eth-card-pad">
          <h1 className="text-2xl font-extrabold tracking-tight">
            Choose a new password
          </h1>
          {done ? (
            <div className="mt-5 space-y-4">
              <div
                className="rounded-xl p-4 text-sm"
                style={{
                  background: 'var(--status-teal-bg)',
                  color: 'var(--status-teal)',
                }}
              >
                Your password has been updated and all prior sessions have been revoked.
              </div>
              <Link href="/login" className="btn btn-accent btn-lg w-full">
                Sign in with new password
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {error ? <ErrorState message={error} /> : null}
              <div className="space-y-1.5">
                <label
                  htmlFor="token"
                  className="block text-xs font-semibold"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  Reset token
                </label>
                <Input
                  id="token"
                  required
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="newPassword"
                  className="block text-xs font-semibold"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  New password (min 8 characters)
                </label>
                <Input
                  id="newPassword"
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="confirm"
                  className="block text-xs font-semibold"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  Confirm new password
                </label>
                <Input
                  id="confirm"
                  type="password"
                  required
                  minLength={8}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                />
              </div>
              <Button
                type="submit"
                variant="accent"
                size="lg"
                className="w-full"
                disabled={submitting}
              >
                {submitting ? 'Updating...' : 'Reset Password'}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
