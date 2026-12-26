'use client';

import React, { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { REPORT_REASON_LABELS, REPORT_REASONS } from '@ethswap/domain-types';
import { apiRequest } from '@/lib/api/client';
import { useAuth } from '@/lib/auth/auth-context';
import {
  Button,
  Card,
  ErrorState,
  Input,
  LoadingState,
  PermissionDeniedState,
  Textarea,
} from '@/components/ui/primitives';

function ReportFormContent() {
  const searchParams = useSearchParams();
  const { member, loading } = useAuth();
  const [targetType, setTargetType] = useState(
    searchParams.get('targetType') ?? 'LISTING',
  );
  const [targetId, setTargetId] = useState(searchParams.get('targetId') ?? '');
  const [reason, setReason] = useState<string>('MISREPRESENTATION');
  const [details, setDetails] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (loading) return <LoadingState />;
  if (!member) return <PermissionDeniedState message="Sign in to submit a report." />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await apiRequest('/reports', {
        method: 'POST',
        body: JSON.stringify({ targetType, targetId, reason, details }),
      });
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl py-4">
      <Card>
        <h1 className="text-2xl font-bold text-slate-900">Report a Safety or Policy Issue</h1>
        <p className="mt-1 text-xs text-slate-600">
          Reports are private to you and authorized Trust &amp; Safety staff. Your identity is never shown publicly.
        </p>

        {submitted ? (
          <div className="mt-6 rounded-lg bg-emerald-50 p-4 text-sm text-emerald-900">
            Thank you. Your report has been recorded in the moderation queue for review.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {error ? <ErrorState message={error} /> : null}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-slate-700">Target Type</label>
                <select
                  value={targetType}
                  onChange={(e) => setTargetType(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="LISTING">Listing</option>
                  <option value="MEMBER">Member Profile</option>
                  <option value="MESSAGE">Exchange Message</option>
                  <option value="PROPOSAL">Proposal</option>
                  <option value="EXCHANGE">Exchange</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">Reason</label>
                <select
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {REPORT_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {REPORT_REASON_LABELS[r]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Target Reference ID</label>
              <Input
                required
                value={targetId}
                onChange={(e) => setTargetId(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Details &amp; Evidence (min 10 characters)
              </label>
              <Textarea
                required
                minLength={10}
                rows={4}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                className="mt-1"
              />
            </div>
            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? 'Submitting...' : 'Submit Private Report'}
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}

export default function ReportPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <ReportFormContent />
    </Suspense>
  );
}
