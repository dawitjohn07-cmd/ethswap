'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { CheckCircle2, Flag, Send, ShieldCheck } from 'lucide-react';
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Exchange Workspace</h1>
          <div className="mt-1 flex items-center gap-2">
            <StatusBadge status={exchange.status} />
            <span className="text-xs text-slate-500">
              Agreed {new Date(snap.acceptedAt).toLocaleString()}
            </span>
          </div>
        </div>
        <Link href={`/report?targetType=EXCHANGE&targetId=${exchange.id}`}>
          <Button variant="outline" size="sm">
            <Flag className="h-4 w-4" aria-hidden="true" />
            Report Issue
          </Button>
        </Link>
      </div>

      {error ? <ErrorState message={error} /> : null}

      {/* Immutable Agreement Snapshot */}
      <Card className="space-y-4 border-emerald-200 bg-emerald-50/40">
        <h2 className="text-base font-semibold text-emerald-950">
          Immutable Agreement Snapshot
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-lg bg-white p-3">
            <p className="text-xs text-slate-500">Offered by {snap.proposer.displayName}</p>
            <p className="font-semibold text-slate-900">{snap.offeredListing.title}</p>
            <p className="text-xs text-slate-600">
              {snap.offeredListing.categoryName} · {snap.offeredListing.city}, {snap.offeredListing.area}
            </p>
          </div>
          <div className="rounded-lg bg-white p-3">
            <p className="text-xs text-slate-500">Requested from {snap.recipient.displayName}</p>
            <p className="font-semibold text-slate-900">{snap.requestedListing.title}</p>
            <p className="text-xs text-slate-600">
              {snap.requestedListing.categoryName} · {snap.requestedListing.city}, {snap.requestedListing.area}
            </p>
          </div>
        </div>
        <p className="text-sm text-slate-800">
          <strong>Cash balancing: </strong>
          {snap.cashAmountMinor > 0
            ? `${formatEtbMinor(snap.cashAmountMinor)} (Paid directly in person by ${snap.cashPayer})`
            : 'None (Straight swap)'}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-emerald-200/70 pt-3">
          <div className="text-xs text-slate-700">
            <strong>Completion confirmations: </strong>
            {exchange.confirmations.length} / 2 recorded
          </div>
          {exchange.status === 'ACTIVE' ? (
            <div className="flex flex-wrap gap-2">
              <Button
                onClick={() => setShowConfirmModal(true)}
                disabled={busy || iConfirmed}
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                {iConfirmed ? 'You Confirmed Completion' : 'Confirm Completion'}
              </Button>
              <Button variant="danger" onClick={() => setShowCancelModal(true)} disabled={busy}>
                Cancel Exchange
              </Button>
            </div>
          ) : exchange.cancellationReason ? (
            <p className="text-xs text-red-800">
              Cancellation reason: {exchange.cancellationReason}
            </p>
          ) : null}
        </div>
      </Card>

      {/* Private Participant Messages */}
      <Card className="space-y-4">
        <h2 className="text-base font-semibold text-slate-900">
          Private Exchange Messages
        </h2>
        <div className="max-h-96 space-y-3 overflow-y-auto rounded-lg bg-slate-50 p-4">
          {messages.length === 0 ? (
            <p className="text-center text-xs text-slate-500">
              No messages yet. Coordinate a safe public meeting place and time here.
            </p>
          ) : (
            messages.map((m) => {
              const mine = m.senderId === member.id;
              return (
                <div
                  key={m.id}
                  className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                >
                  <span className="text-[11px] text-slate-500">
                    {m.sender.displayName} · {new Date(m.createdAt).toLocaleTimeString()}
                  </span>
                  <div
                    className={`mt-1 max-w-md whitespace-pre-wrap rounded-xl px-3.5 py-2 text-sm ${
                      mine
                        ? 'bg-emerald-700 text-white'
                        : 'border border-slate-200 bg-white text-slate-900'
                    }`}
                  >
                    {m.body}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <form onSubmit={handleSendMessage} className="flex gap-2">
          <Input
            value={newMsg}
            onChange={(e) => setNewMsg(e.target.value)}
            placeholder="Write a plain-text message to coordinate handover..."
            disabled={busy}
          />
          <Button type="submit" disabled={busy || !newMsg.trim()}>
            <Send className="h-4 w-4" aria-hidden="true" />
            Send
          </Button>
        </form>
      </Card>

      {/* Safety Reminder */}
      <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
        <p>{TRUST_AND_SAFETY_NOTICE}</p>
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
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-md space-y-4 rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-slate-900">Cancel Active Exchange</h3>
            <p className="text-sm text-slate-600">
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
