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
import { ListingImageOrArt } from '@/components/listings/studio-artwork';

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
  offeredListing: {
    id: string;
    title: string;
    condition: string;
    city: string;
    category?: { slug: string };
    coverImage?: { url: string } | null;
  };
  requestedListing: {
    id: string;
    title: string;
    condition: string;
    city: string;
    category?: { slug: string };
    coverImage?: { url: string } | null;
  };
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
    <div className="space-y-5">
      <Link href="/proposals" className="btn btn-ghost btn-sm">
        ← Back to Proposals
      </Link>

      {error ? <ErrorState message={error} /> : null}

      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight">
              Exchange Proposal{' '}
              <span className="mono text-sm font-medium" style={{ color: 'var(--ink-muted)' }}>
                (v{proposal.timeline.length})
              </span>
            </h1>
            <p className="mt-0.5 text-xs" style={{ color: 'var(--ink-muted)' }}>
              Submitted {new Date(proposal.createdAt).toLocaleString()}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={proposal.status} />
            {proposal.exchange?.id ? (
              <Link href={`/exchanges/${proposal.exchange.id}`} className="btn btn-teal btn-sm">
                Open Exchange Workspace →
              </Link>
            ) : null}
          </div>
        </div>

        <div className="swap-pair">
          <Link href={`/listings/${proposal.offeredListing.id}`} className="swap-mini-card">
            <div className="aspect-[4/3] overflow-hidden">
              <ListingImageOrArt
                url={proposal.offeredListing.coverImage?.url}
                alt={proposal.offeredListing.title}
                categorySlug={proposal.offeredListing.category?.slug}
              />
            </div>
            <div className="swap-mini-meta">
              <div className="text-[11px] font-semibold" style={{ color: 'var(--ink-muted)' }}>
                Offered by {proposal.proposer.displayName}
              </div>
              <div className="swap-mini-title">{proposal.offeredListing.title}</div>
            </div>
          </Link>

          <div className="swap-node" aria-hidden="true">⇄</div>

          <Link href={`/listings/${proposal.requestedListing.id}`} className="swap-mini-card">
            <div className="aspect-[4/3] overflow-hidden">
              <ListingImageOrArt
                url={proposal.requestedListing.coverImage?.url}
                alt={proposal.requestedListing.title}
                categorySlug={proposal.requestedListing.category?.slug}
              />
            </div>
            <div className="swap-mini-meta">
              <div className="text-[11px] font-semibold" style={{ color: 'var(--ink-muted)' }}>
                Requested from {proposal.recipient.displayName}
              </div>
              <div className="swap-mini-title">{proposal.requestedListing.title}</div>
            </div>
          </Link>
        </div>

        <div className="eth-card-sunken mb-4 p-4">
          <div className="mono mb-1.5 text-xs font-bold" style={{ color: 'var(--accent)' }}>
            {proposal.cashAmountMinor > 0
              ? `${formatEtbMinor(proposal.cashAmountMinor)} (Paid by ${proposal.cashPayer})`
              : 'Straight Item-for-Item Swap'}
          </div>
          {proposal.message ? (
            <p className="text-sm" style={{ color: 'var(--ink-secondary)' }}>
              &ldquo;{proposal.message}&rdquo;
            </p>
          ) : null}
        </div>

        {proposal.status === 'PENDING' ? (
          <div className="flex flex-wrap gap-2.5">
            {isRecipient ? (
              <>
                <Button variant="teal" onClick={() => void act('accept')} disabled={busy}>
                  Accept &amp; Reserve Both Listings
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
          <h2 className="text-base font-bold">Send Counter-Proposal</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold" style={{ color: 'var(--ink-secondary)' }}>
                Cash Difference (ETB)
              </label>
              <Input
                className="mono"
                value={counterCashEtb}
                onChange={(e) => {
                  setCounterCashEtb(e.target.value);
                  if (e.target.value.trim() === '' || e.target.value.trim() === '0') {
                    setCounterPayer('NONE');
                  } else if (counterPayer === 'NONE') {
                    setCounterPayer('RECIPIENT');
                  }
                }}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold" style={{ color: 'var(--ink-secondary)' }}>
                Cash Payer
              </label>
              <select
                value={counterPayer}
                onChange={(e) =>
                  setCounterPayer(e.target.value as 'NONE' | 'PROPOSER' | 'RECIPIENT')
                }
                className="eth-select"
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
            variant="accent"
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
            Submit Counter-Proposal →
          </Button>
        </Card>
      ) : null}

      <Card>
        <h2 className="mb-3 text-sm font-bold">Negotiation Timeline</h2>
        <ol className="space-y-2 text-xs">
          {proposal.timeline.map((step, idx) => (
            <li
              key={step.id}
              className="flex flex-wrap items-center justify-between gap-2 pb-2"
              style={{ borderBottom: '1px solid var(--border-subtle)' }}
            >
              <span>
                <span className="mono font-bold">v{idx + 1}</span> ·{' '}
                {step.cashAmountMinor > 0
                  ? `${formatEtbMinor(step.cashAmountMinor)} (${step.cashPayer})`
                  : 'Straight swap'}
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
