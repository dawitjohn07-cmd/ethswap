'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { formatEtbMinor, TRUST_AND_SAFETY_NOTICE } from '@ethswap/domain-types';
import { ExchangeTermsSnapshot } from '@ethswap/contracts';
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
  StatusBadge,
} from '@/components/ui/primitives';

interface ExchangeDetail {
  id: string;
  participantOneId: string;
  participantTwoId: string;
  status: string;
  termsSnapshot: ExchangeTermsSnapshot;
  cancellationReason: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  confirmations: Array<{ memberId: string; confirmedAt: string }>;
}

interface ExchangeMsg {
  id: string;
  senderId: string;
  body: string;
  createdAt: string;
  sender: { displayName: string };
}

export default function ExchangeWorkspacePage() {
  const params = useParams<{ id: string }>();
  const { member, loading: authLoading } = useAuth();
  const [exchange, setExchange] = useState<ExchangeDetail | null>(null);
  const [messages, setMessages] = useState<ExchangeMsg[]>([]);
  const [newMsg, setNewMsg] = useState('');
  const [cancelReason, setCancelReason] = useState('');
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!params?.id || !member) return;
    setLoading(true);
    try {
      const [exRes, msgRes] = await Promise.all([
        apiRequest<ExchangeDetail>(`/exchanges/${params.id}`),
        apiRequest<ExchangeMsg[]>(`/exchanges/${params.id}/messages`),
      ]);
      setExchange(exRes.data);
      setMessages(msgRes.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load exchange workspace.');
    } finally {
      setLoading(false);
    }
  }, [params?.id, member]);

  useEffect(() => {
    void load();
  }, [load]);

  if (authLoading || loading) return <LoadingState label="Loading exchange workspace..." />;
  if (!member) return <PermissionDeniedState message="Sign in to view this exchange." />;
  if (!exchange) return <ErrorState message={error ?? 'Exchange not found.'} />;

  const snap = exchange.termsSnapshot;
  const iConfirmed = exchange.confirmations.some((c) => c.memberId === member.id);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMsg.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await apiRequest(`/exchanges/${exchange.id}/messages`, {
        method: 'POST',
        body: JSON.stringify({ body: newMsg }),
      });
      setNewMsg('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send message.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmCompletion = async () => {
    setBusy(true);
    setError(null);
    try {
      await apiRequest(`/exchanges/${exchange.id}/confirm-completion`, { method: 'POST' });
      setShowConfirmModal(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Confirmation failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleCancel = async () => {
    if (cancelReason.trim().length < 5) {
      setError('Please provide a cancellation reason (at least 5 characters).');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await apiRequest(`/exchanges/${exchange.id}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ reason: cancelReason }),
      });
      setShowCancelModal(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cancellation failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/exchanges" className="btn btn-ghost btn-sm">
          ← Back to Exchanges
        </Link>
        <Link
          href={`/report?targetType=EXCHANGE&targetId=${exchange.id}`}
          className="btn btn-outline btn-sm"
        >
          Report Issue
        </Link>
      </div>

      {error ? <ErrorState message={error} /> : null}

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight">Exchange Workspace</h1>
            <p className="mt-0.5 text-xs" style={{ color: 'var(--ink-muted)' }}>
              Agreed {new Date(snap.acceptedAt).toLocaleString()}
            </p>
          </div>
          <StatusBadge status={exchange.status} />
        </div>

        {/* 4-Step Handover Stepper */}
        <div className="stepper">
          <div className="step-item done">1. Accepted</div>
          <div className="step-item done">2. Reserved</div>
          <div
            className={`step-item ${
              exchange.status === 'COMPLETED' ? 'done' : exchange.status === 'ACTIVE' ? 'current' : ''
            }`}
          >
            3. Handover ({exchange.confirmations.length}/2)
          </div>
          <div className={`step-item ${exchange.status === 'COMPLETED' ? 'done' : ''}`}>
            4. Completed
          </div>
        </div>

        <div className="eth-card-sunken mb-4 space-y-2 p-4 text-sm">
          <div>
            <strong>Immutable Agreement Snapshot:</strong>{' '}
            {snap.offeredListing.title} ({snap.proposer.displayName}) ⇄{' '}
            {snap.requestedListing.title} ({snap.recipient.displayName})
          </div>
          <div className="mono text-xs font-semibold" style={{ color: 'var(--accent)' }}>
            {snap.cashAmountMinor > 0
              ? `Cash balancing: ${formatEtbMinor(snap.cashAmountMinor)} (Paid directly in person by ${snap.cashPayer})`
              : 'Cash balancing: None (Straight item-for-item swap)'}
          </div>
        </div>

        {exchange.status === 'ACTIVE' ? (
          <div className="flex flex-wrap gap-2.5">
            <Button
              variant="teal"
              onClick={() => setShowConfirmModal(true)}
              disabled={busy || iConfirmed}
            >
              {iConfirmed ? '✓ Confirmed by you' : 'Confirm Completion'}
            </Button>
            <Button variant="danger" onClick={() => setShowCancelModal(true)} disabled={busy}>
              Cancel Exchange
            </Button>
          </div>
        ) : exchange.cancellationReason ? (
          <p className="text-xs font-medium" style={{ color: 'var(--status-crimson)' }}>
            Cancellation reason: {exchange.cancellationReason}
          </p>
        ) : null}
      </Card>

      {/* Private Participant Chat */}
      <Card className="space-y-3.5">
        <h2 className="text-base font-bold">Exchange Chat</h2>
        <div className="chat-box">
          {messages.length === 0 ? (
            <p className="py-6 text-center text-xs" style={{ color: 'var(--ink-muted)' }}>
              No messages yet. Coordinate a safe public meeting place and time here.
            </p>
          ) : (
            messages.map((m) => {
              const mine = m.senderId === member.id;
              return (
                <div key={m.id} className={`chat-msg ${mine ? 'mine' : 'theirs'}`}>
                  <div className="whitespace-pre-wrap">{m.body}</div>
                  <div className="chat-meta">
                    {m.sender.displayName} · {new Date(m.createdAt).toLocaleTimeString()}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="chip-row">
          {['Bole Medhanialem', 'Meskel Square', 'Kazanchis', 'Piassa'].map((loc) => (
            <button
              key={loc}
              type="button"
              className="chip"
              onClick={() =>
                setNewMsg(`Let us meet near ${loc} to inspect both items.`)
              }
            >
              {loc}
            </button>
          ))}
        </div>

        <form onSubmit={handleSendMessage} className="flex gap-2">
          <Input
            value={newMsg}
            onChange={(e) => setNewMsg(e.target.value)}
            placeholder="Coordinate handover time and safe public spot..."
            disabled={busy}
          />
          <Button type="submit" variant="primary" disabled={busy || !newMsg.trim()}>
            Send
          </Button>
        </form>
      </Card>

      <div
        className="rounded-2xl p-4 text-xs leading-relaxed"
        style={{
          background: 'var(--status-amber-bg)',
          color: 'var(--status-amber)',
        }}
      >
        {TRUST_AND_SAFETY_NOTICE}
      </div>

      <ConfirmDialog
        open={showConfirmModal}
        title="Confirm exchange completion?"
        description="Confirm only after you have inspected the item and completed handover in person. Confirmations are final; the exchange becomes Completed once both participants confirm."
        confirmLabel="Yes, Confirm Completion"
        danger={false}
        busy={busy}
        onCancel={() => setShowConfirmModal(false)}
        onConfirm={() => void handleConfirmCompletion()}
      />

      {showCancelModal ? (
        <div role="dialog" aria-modal="true" className="modal-backdrop">
          <div className="modal-card space-y-4">
            <h3 className="text-lg font-extrabold">Cancel Active Exchange</h3>
            <p className="text-sm" style={{ color: 'var(--ink-secondary)' }}>
              Cancelling releases both listings back to Active if they remain eligible. A reason is required.
            </p>
            <Input
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Reason for cancellation (min 5 characters)"
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowCancelModal(false)}>
                Keep Active
              </Button>
              <Button variant="danger" disabled={busy} onClick={() => void handleCancel()}>
                Confirm Cancellation
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
