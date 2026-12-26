'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { apiRequest } from '@/lib/api/client';
import { AuthVisualPanel } from '@/components/auth/auth-visual-panel';
import { Button, ErrorState, Input } from '@/components/ui/primitives';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await apiRequest('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-shell view-enter">
      <AuthVisualPanel
        headingPrefix="Account recovery with"
        headingAccent="single-use tokens."
        description="Resetting your password automatically revokes all prior active sessions for your protection."
        footerLabel="SECURITY · SINGLE-USE EXPIRING RESET LINKS"
      />

      <div className="auth-form-side">
        <div className="auth-card eth-card eth-card-pad">
          <h1 className="text-2xl font-extrabold tracking-tight">
            Reset your password
          </h1>
          {submitted ? (
            <div className="mt-5 space-y-4">
              <div
                className="rounded-xl p-4 text-sm"
                style={{
                  background: 'var(--status-teal-bg)',
                  color: 'var(--status-teal)',
                }}
              >
                If an account exists for <strong>{email}</strong>, a single-use password
                reset link has been queued for delivery.
              </div>
              <Link href="/login" className="btn btn-outline w-full">
                Back to Sign in
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {error ? <ErrorState message={error} /> : null}
              <div className="space-y-1.5">
                <label
                  htmlFor="email"
                  className="block text-xs font-semibold"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  Account email
                </label>
                <Input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <Button
                type="submit"
                variant="accent"
                size="lg"
                className="w-full"
                disabled={submitting}
              >
                {submitting ? 'Sending...' : 'Send Reset Link'}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
