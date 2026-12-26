'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { apiRequest } from '@/lib/api/client';
import { useAuth } from '@/lib/auth/auth-context';
import { AuthVisualPanel } from '@/components/auth/auth-visual-panel';
import { Button, ErrorState, Input } from '@/components/ui/primitives';

export default function LoginPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      await refreshUser();
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-shell view-enter">
      <AuthVisualPanel
        headingPrefix="Structured exchange for"
        headingAccent="modern Ethiopia."
        description="Zero platform fees. Optional ETB cash balancing. Dual-confirmed in-person handovers backed by an immutable agreement ledger."
        footerLabel="ETHSWAP · HTTPONLY SESSION AUTHENTICATION"
      />

      <div className="auth-form-side">
        <div className="auth-card eth-card eth-card-pad">
          <h1 className="text-2xl font-extrabold tracking-tight">
            Sign in to EthSwap
          </h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--ink-muted)' }}>
            Access your workspace, proposals, and active exchanges.
          </p>

          {error ? (
            <div className="mt-4">
              <ErrorState message={error} />
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="email"
                className="block text-xs font-semibold"
                style={{ color: 'var(--ink-secondary)' }}
              >
                Email address
              </label>
              <Input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="block text-xs font-semibold"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-semibold"
                  style={{ color: 'var(--accent)' }}
                >
                  Forgot password?
                </Link>
              </div>
              <Input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <Button
              type="submit"
              variant="accent"
              size="lg"
              className="w-full"
              disabled={submitting}
            >
              {submitting ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>

          <p className="mt-5 text-center text-sm" style={{ color: 'var(--ink-muted)' }}>
            New to EthSwap?{' '}
            <Link
              href="/register"
              className="font-semibold hover:underline"
              style={{ color: 'var(--accent)' }}
            >
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
