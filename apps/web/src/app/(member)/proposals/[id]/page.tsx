'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { formatEtbMinor, parseEtbToMinor } from '@ethswap/domain-types';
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
  Textarea,
} from '@/components/ui/primitives';

interface ProposalDetail {
  id: string;
  proposerId: string;
  recipientId: string;
  status: string;
  cashAmountMinor: number;
  cashPayer: string;
  message: string | null;
  createdAt: string;
  proposer: { id: string; displayName: string };
  recipient: { id: string; displayName: string };
  offeredListing: { id: string; title: string; condition: string; city: string };
  requestedListing: { id: string; title: string; condition: string; city: string };
  exchange?: { id: string; status: string } | null;
  timeline: Array<{
    id: string;
    status: string;
    cashAmountMinor: number;
    cashPayer: string;
    message: string | null;
    createdAt: string;
  }>;
}

export default function ProposalDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { member, loading: authLoading } = useAuth();
  const [proposal, setProposal] = useState<ProposalDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [showCounter, setShowCounter] = useState(false);
  const [counterCashEtb, setCounterCashEtb] = useState('0');
  const [counterPayer, setCounterPayer] = useState<'NONE' | 'PROPOSER' | 'RECIPIENT'>('NONE');
  const [counterMessage, setCounterMessage] = useState('');

  const load = useCallback(async () => {
    if (!params?.id || !member) return;
    setLoading(true);
    try {
      const res = await apiRequest<ProposalDetail>(`/proposals/${params.id}`);
      setProposal(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Proposal not found.');
    } finally {
      setLoading(false);
    }
  }, [params?.id, member]);

  useEffect(() => {
    void load();
  }, [load]);

  if (authLoading || loading) return <LoadingState />;
  if (!member) return <PermissionDeniedState message="Sign in to view this proposal." />;
  if (!proposal) return <ErrorState message={error ?? 'Proposal not found.'} />;

  const isRecipient = member.id === proposal.recipientId;
  const isProposer = member.id === proposal.proposerId;

  const act = async (endpoint: string, body?: object) => {
    setBusy(true);
    setError(null);
    try {
      const res = await apiRequest<{ id?: string }>(`/proposals/${proposal.id}/${endpoint}`, {
        method: 'POST',
        body: body ? JSON.stringify(body) : undefined,
      });
      if (endpoint === 'accept' && res.data?.id) {
        router.push(`/exchanges/${res.data.id}`);
        return;
      }
      if (endpoint === 'counter' && res.data?.id) {
        router.push(`/proposals/${res.data.id}`);
        return;
      }
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Exchange Proposal</h1>
          <div className="mt-1 flex items-center gap-2">
            <StatusBadge status={proposal.status} />
            <span className="text-xs text-slate-500">
              Submitted {new Date(proposal.createdAt).toLocaleString()}
            </span>
          </div>
        </div>
        {proposal.exchange?.id ? (
          <Link href={`/exchanges/${proposal.exchange.id}`}>
            <Button>Open Exchange Workspace</Button>
          </Link>
        ) : null}
      </div>

      {error ? <ErrorState message={error} /> : null}

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <p className="text-xs font-semibold uppercase text-slate-500">
            Offered by {proposal.proposer.displayName}
          </p>
          <Link
            href={`/listings/${proposal.offeredListing.id}`}
            className="mt-1 block text-base font-semibold text-emerald-800 hover:underline"
          >
            {proposal.offeredListing.title}
          </Link>
          <p className="text-xs text-slate-600">{proposal.offeredListing.city}</p>
        </Card>
        <Card>
          <p className="text-xs font-semibold uppercase text-slate-500">
            Requested from {proposal.recipient.displayName}
          </p>
          <Link
            href={`/listings/${proposal.requestedListing.id}`}
            className="mt-1 block text-base font-semibold text-emerald-800 hover:underline"
          >
            {proposal.requestedListing.title}
          </Link>
          <p className="text-xs text-slate-600">{proposal.requestedListing.city}</p>
        </Card>
      </div>

      <Card className="space-y-2">
        <h2 className="text-sm font-semibold text-slate-900">Proposed Terms</h2>
        <p className="text-sm text-slate-700">
          <strong>Cash balancing: </strong>
          {proposal.cashAmountMinor > 0
            ? `${formatEtbMinor(proposal.cashAmountMinor)} (Paid by ${proposal.cashPayer})`
            : 'None (Straight item-for-item exchange)'}
        </p>
        {proposal.message ? (
          <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
            {proposal.message}
          </p>
        ) : null}

        {proposal.status === 'PENDING' ? (
          <div className="flex flex-wrap gap-2 pt-3">
            {isRecipient ? (
              <>
                <Button onClick={() => void act('accept')} disabled={busy}>
                  Accept & Reserve Both Listings
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setShowCounter((v) => !v)}
                  disabled={busy}
                >
                  Counter-Propose
                </Button>
                <Button variant="danger" onClick={() => void act('decline')} disabled={busy}>
                  Decline
                </Button>
              </>
            ) : null}
            {isProposer ? (
              <Button variant="outline" onClick={() => void act('withdraw')} disabled={busy}>
                Withdraw Proposal
              </Button>
            ) : null}
          </div>
        ) : null}
      </Card>

      {showCounter ? (
        <Card className="space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Send Counter-Proposal</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Cash Difference (ETB)</label>
              <Input
                value={counterCashEtb}
                onChange={(e) => {
                  setCounterCashEtb(e.target.value);
                  if (e.target.value.trim() === '' || e.target.value.trim() === '0') {
                    setCounterPayer('NONE');
                  } else if (counterPayer === 'NONE') {
                    setCounterPayer('RECIPIENT');
                  }
                }}
                className="mt-1"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Cash Payer</label>
              <select
                value={counterPayer}
                onChange={(e) =>
                  setCounterPayer(e.target.value as 'NONE' | 'PROPOSER' | 'RECIPIENT')
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="NONE">No cash difference</option>
                <option value="PROPOSER">I pay difference</option>
                <option value="RECIPIENT">Other member pays difference</option>
              </select>
            </div>
          </div>
          <Textarea
            rows={3}
            value={counterMessage}
            onChange={(e) => setCounterMessage(e.target.value)}
            placeholder="Explain your counter-offer terms..."
          />
          <Button
            disabled={busy}
            onClick={() => {
              const cashAmountMinor = counterCashEtb.trim()
                ? parseEtbToMinor(counterCashEtb)
                : 0;
              void act('counter', {
                cashAmountMinor,
                cashPayer: cashAmountMinor === 0 ? 'NONE' : counterPayer,
                message: counterMessage || undefined,
              });
            }}
          >
            Submit Counter-Proposal
          </Button>
        </Card>
      ) : null}

      <Card>
        <h2 className="text-sm font-semibold text-slate-900">Negotiation Timeline</h2>
        <ol className="mt-3 space-y-2 text-xs text-slate-600">
          {proposal.timeline.map((step, idx) => (
            <li key={step.id} className="flex items-center justify-between border-b border-slate-100 pb-2 last:border-0">
              <span>
                v{idx + 1} · {step.cashAmountMinor > 0 ? `${formatEtbMinor(step.cashAmountMinor)} (${step.cashPayer})` : 'Straight swap'}
                {step.message ? ` — "${step.message}"` : ''}
              </span>
              <StatusBadge status={step.status} />
            </li>
          ))}
        </ol>
      </Card>
    </div>
  );
}
