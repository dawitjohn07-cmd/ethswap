'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { apiRequest } from '@/lib/api/client';
import { useAuth } from '@/lib/auth/auth-context';
import { AuthVisualPanel } from '@/components/auth/auth-visual-panel';
import { Button, ErrorState, Input } from '@/components/ui/primitives';

export default function RegisterPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [city, setCity] = useState('Addis Ababa');
  const [area, setArea] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!acceptedTerms) {
      setError('You must accept the Terms of Service and Privacy Notice.');
      return;
    }
    setSubmitting(true);
    try {
      await apiRequest('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          displayName,
          email,
          password,
          city: city || undefined,
          area: area || undefined,
          acceptedTerms: true,
        }),
      });
      await refreshUser();
      router.push('/onboarding');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-shell view-enter">
      <AuthVisualPanel
        headingPrefix="List what you own, trade for"
        headingAccent="what comes next."
        description="Create your member account to publish listings, save items, and negotiate structured exchanges with optional ETB balancing."
        footerLabel="ARGON2ID · DIRECT IN-PERSON HANDOVER · ETB"
      />

      <div className="auth-form-side">
        <div className="auth-card eth-card eth-card-pad">
          <h1 className="text-2xl font-extrabold tracking-tight">
            Create your account
          </h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--ink-muted)' }}>
            Join EthSwap to publish items and propose exchanges.
          </p>

          {error ? (
            <div className="mt-4">
              <ErrorState message={error} />
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="displayName"
                className="block text-xs font-semibold"
                style={{ color: 'var(--ink-secondary)' }}
              >
                Full name / Display name *
              </label>
              <Input
                id="displayName"
                required
                minLength={2}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="email"
                className="block text-xs font-semibold"
                style={{ color: 'var(--ink-secondary)' }}
              >
                Email address *
              </label>
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="city"
                  className="block text-xs font-semibold"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  City
                </label>
                <Input
                  id="city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="area"
                  className="block text-xs font-semibold"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  Sub-city / Area
                </label>
                <Input
                  id="area"
                  placeholder="e.g. Bole"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="password"
                className="block text-xs font-semibold"
                style={{ color: 'var(--ink-secondary)' }}
              >
                Password (minimum 8 characters) *
              </label>
              <Input
                id="password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="confirmPassword"
                className="block text-xs font-semibold"
                style={{ color: 'var(--ink-secondary)' }}
              >
                Confirm password *
              </label>
              <Input
                id="confirmPassword"
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>

            <label
              className="flex items-start gap-2 text-xs"
              style={{ color: 'var(--ink-secondary)' }}
            >
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                I accept the{' '}
                <Link
                  href="/terms"
                  className="font-semibold underline"
                  style={{ color: 'var(--accent)' }}
                >
                  Terms of Service
                </Link>{' '}
                and{' '}
                <Link
                  href="/privacy"
                  className="font-semibold underline"
                  style={{ color: 'var(--accent)' }}
                >
                  Privacy Notice
                </Link>
                .
              </span>
            </label>

            <Button
              type="submit"
              variant="accent"
              size="lg"
              className="w-full"
              disabled={submitting}
            >
              {submitting ? 'Creating account...' : 'Create Account'}
            </Button>
          </form>

          <p className="mt-5 text-center text-sm" style={{ color: 'var(--ink-muted)' }}>
            Already have an account?{' '}
            <Link
              href="/login"
              className="font-semibold hover:underline"
              style={{ color: 'var(--accent)' }}
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
