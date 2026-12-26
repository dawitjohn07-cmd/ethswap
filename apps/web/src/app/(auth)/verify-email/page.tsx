'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { apiRequest } from '@/lib/api/client';
import { Button, Card, ErrorState, LoadingState } from '@/components/ui/primitives';

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setError('Missing verification token.');
      return;
    }
    apiRequest('/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ token }),
    })
      .then(() => setStatus('success'))
      .catch((err) => {
        setStatus('error');
        setError(err instanceof Error ? err.message : 'Verification failed.');
      });
  }, [token]);

  if (status === 'loading') return <LoadingState label="Verifying your email..." />;

  return (
    <div className="mx-auto max-w-md py-6">
      <Card className="space-y-4">
        <h1 className="text-xl font-bold text-slate-900">Email Verification</h1>
        {status === 'success' ? (
          <>
            <p className="text-sm text-emerald-800">
              Your email has been verified. You can now publish listings and propose exchanges.
            </p>
            <Link href="/dashboard" className="block">
              <Button className="w-full">Go to Dashboard</Button>
            </Link>
          </>
        ) : (
          <ErrorState message={error ?? 'Verification link is invalid or expired.'} />
        )}
      </Card>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <VerifyEmailContent />
    </Suspense>
  );
}
