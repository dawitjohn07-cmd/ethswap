'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { parseEtbToMinor } from '@ethswap/domain-types';
import { apiRequest } from '@/lib/api/client';
import { useAuth } from '@/lib/auth/auth-context';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  PermissionDeniedState,
  Textarea,
} from '@/components/ui/primitives';

interface SimpleListing {
  id: string;
  title: string;
  condition: string;
  city: string;
  area: string;
  owner?: { displayName: string };
}

function CreateProposalContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedListingId = searchParams.get('requestedListingId') ?? '';
  const { member, loading: authLoading } = useAuth();

  const [requested, setRequested] = useState<SimpleListing | null>(null);
  const [myActiveListings, setMyActiveListings] = useState<SimpleListing[]>([]);
  const [offeredListingId, setOfferedListingId] = useState('');
  const [cashEtb, setCashEtb] = useState('0');
  const [cashPayer, setCashPayer] = useState<'NONE' | 'PROPOSER' | 'RECIPIENT'>('NONE');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!member || !requestedListingId) {
      setLoading(false);
      return;
    }
    Promise.all([
      apiRequest<SimpleListing>(`/listings/${requestedListingId}`),
      apiRequest<SimpleListing[]>('/listings/mine?status=ACTIVE'),
    ])
      .then(([reqRes, mineRes]) => {
        setRequested(reqRes.data);
        setMyActiveListings(mineRes.data);
        if (mineRes.data[0]) setOfferedListingId(mineRes.data[0].id);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to prepare proposal.'))
      .finally(() => setLoading(false));
  }, [member, requestedListingId]);

  if (authLoading || loading) return <LoadingState />;
  if (!member) return <PermissionDeniedState message="Sign in to create an exchange proposal." />;
  if (!requested) return <ErrorState message={error ?? 'Target listing not specified.'} />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const cashAmountMinor = cashEtb.trim() ? parseEtbToMinor(cashEtb) : 0;
      const effectivePayer = cashAmountMinor === 0 ? 'NONE' : cashPayer;
      const res = await apiRequest<{ id: string }>('/proposals', {
        method: 'POST',
        body: JSON.stringify({
          offeredListingId,
          requestedListingId: requested.id,
          cashAmountMinor,
          cashPayer: effectivePayer,
          message: message || undefined,
        }),
      });
      router.push(`/proposals/${res.data.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit proposal.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Propose an Exchange</h1>

      <Card className="bg-slate-50">
        <p className="text-xs font-semibold uppercase text-slate-500">Requested Item</p>
        <h2 className="mt-1 text-lg font-semibold text-slate-900">{requested.title}</h2>
        <p className="text-xs text-slate-600">
          Owner: {requested.owner?.displayName ?? 'Member'} · {requested.city}, {requested.area}
        </p>
      </Card>

      {myActiveListings.length === 0 ? (
        <EmptyState
          title="You have no active listings to offer"
          description="Publish at least one active listing before proposing an exchange."
          action={<Button onClick={() => router.push('/my-listings/new')}>Create Listing</Button>}
        />
      ) : (
        <Card>
          {error ? <div className="mb-4"><ErrorState message={error} /></div> : null}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="offeredListingId" className="block text-sm font-medium text-slate-700">
                Choose your active listing to offer *
              </label>
              <select
                id="offeredListingId"
                required
                value={offeredListingId}
                onChange={(e) => setOfferedListingId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {myActiveListings.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.title} ({l.city})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="cashEtb" className="block text-sm font-medium text-slate-700">
                  Optional Cash Difference (ETB)
                </label>
                <Input
                  id="cashEtb"
                  value={cashEtb}
                  onChange={(e) => {
                    setCashEtb(e.target.value);
                    if (e.target.value.trim() === '' || e.target.value.trim() === '0') {
                      setCashPayer('NONE');
                    } else if (cashPayer === 'NONE') {
                      setCashPayer('PROPOSER');
                    }
                  }}
                  placeholder="0"
                  className="mt-1"
                />
              </div>
              <div>
                <label htmlFor="cashPayer" className="block text-sm font-medium text-slate-700">
                  Who pays the cash difference?
                </label>
                <select
                  id="cashPayer"
                  value={cashPayer}
                  onChange={(e) =>
                    setCashPayer(e.target.value as 'NONE' | 'PROPOSER' | 'RECIPIENT')
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="NONE">No cash difference (Straight swap)</option>
                  <option value="PROPOSER">I will pay ETB difference</option>
                  <option value="RECIPIENT">Other member pays ETB difference</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="message" className="block text-sm font-medium text-slate-700">
                Message (condition notes, accessories, proposed handover area)
              </label>
              <Textarea
                id="message"
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share any relevant details to help the recipient review your offer..."
                className="mt-1"
              />
            </div>

            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? 'Submitting Proposal...' : 'Submit Exchange Proposal'}
            </Button>
          </form>
        </Card>
      )}
    </div>
  );
}

export default function CreateProposalPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <CreateProposalContent />
    </Suspense>
  );
}
