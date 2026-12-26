'use client';

import React from 'react';
import {
  AlertCircle,
  Archive,
  CheckCircle2,
  Clock,
  EyeOff,
  FileEdit,
  Lock,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils/cn';

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
}) {
  const styles = {
    primary:
      'bg-emerald-700 text-white hover:bg-emerald-800 focus-visible:ring-emerald-600',
    secondary:
      'bg-slate-800 text-white hover:bg-slate-900 focus-visible:ring-slate-700',
    outline:
      'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 focus-visible:ring-slate-500',
    danger:
      'bg-red-700 text-white hover:bg-red-800 focus-visible:ring-red-600',
    ghost: 'text-slate-700 hover:bg-slate-100 focus-visible:ring-slate-400',
  };
  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-sm',
    lg: 'px-5 py-2.5 text-base',
  };
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
        styles[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
}

export function Input({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 disabled:bg-slate-100',
        className,
      )}
      {...props}
    />
  );
}

export function Textarea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 disabled:bg-slate-100',
        className,
      )}
      {...props}
    />
  );
}

export function Card({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        'rounded-xl border border-slate-200 bg-white p-5 shadow-sm',
        className,
      )}
    >
      {children}
    </div>
  );
}

/**
 * Accessible StatusBadge (Section 8.1 & NFR-09):
 * Always renders text label + neutral icon; colour is supplementary only.
 */
export function StatusBadge({ status }: { status: string }) {
  const normalized = status.toUpperCase();
  const config: Record<
    string,
    { label: string; icon: React.ReactNode; classes: string }
  > = {
    ACTIVE: {
      label: 'Active',
      icon: <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />,
      classes: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    },
    COMPLETED: {
      label: 'Completed',
      icon: <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />,
      classes: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    },
    EXCHANGED: {
      label: 'Exchanged',
      icon: <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />,
      classes: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    },
    ACCEPTED: {
      label: 'Accepted',
      icon: <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />,
      classes: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    },
    RESERVED: {
      label: 'Reserved',
      icon: <Lock className="h-3.5 w-3.5" aria-hidden="true" />,
      classes: 'bg-amber-50 text-amber-900 border-amber-200',
    },
    PENDING: {
      label: 'Pending',
      icon: <Clock className="h-3.5 w-3.5" aria-hidden="true" />,
      classes: 'bg-amber-50 text-amber-900 border-amber-200',
    },
    OPEN: {
      label: 'Open',
      icon: <Clock className="h-3.5 w-3.5" aria-hidden="true" />,
      classes: 'bg-amber-50 text-amber-900 border-amber-200',
    },
    DRAFT: {
      label: 'Draft',
      icon: <FileEdit className="h-3.5 w-3.5" aria-hidden="true" />,
      classes: 'bg-slate-100 text-slate-700 border-slate-200',
    },
    ARCHIVED: {
      label: 'Archived',
      icon: <Archive className="h-3.5 w-3.5" aria-hidden="true" />,
      classes: 'bg-slate-100 text-slate-700 border-slate-200',
    },
    HIDDEN: {
      label: 'Hidden',
      icon: <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />,
      classes: 'bg-red-50 text-red-800 border-red-200',
    },
    SUSPENDED: {
      label: 'Suspended',
      icon: <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />,
      classes: 'bg-red-50 text-red-800 border-red-200',
    },
    CANCELLED: {
      label: 'Cancelled',
      icon: <XCircle className="h-3.5 w-3.5" aria-hidden="true" />,
      classes: 'bg-slate-100 text-slate-700 border-slate-200',
    },
    DECLINED: {
      label: 'Declined',
      icon: <XCircle className="h-3.5 w-3.5" aria-hidden="true" />,
      classes: 'bg-slate-100 text-slate-700 border-slate-200',
    },
    WITHDRAWN: {
      label: 'Withdrawn',
      icon: <XCircle className="h-3.5 w-3.5" aria-hidden="true" />,
      classes: 'bg-slate-100 text-slate-700 border-slate-200',
    },
    SUPERSEDED: {
      label: 'Superseded',
      icon: <Clock className="h-3.5 w-3.5" aria-hidden="true" />,
      classes: 'bg-slate-100 text-slate-700 border-slate-200',
    },
  };

  const entry = config[normalized] ?? {
    label: status,
    icon: <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />,
    classes: 'bg-slate-100 text-slate-700 border-slate-200',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        entry.classes,
      )}
    >
      {entry.icon}
      <span>{entry.label}</span>
    </span>
  );
}

export function LoadingState({ label = 'Loading...' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-10 text-slate-500"
    >
      <div className="mb-3 h-7 w-7 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
      <p className="text-sm">{label}</p>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-slate-600">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  title = 'Something went wrong',
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-900"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" aria-hidden="true" />
        <div className="flex-1">
          <h3 className="text-sm font-semibold">{title}</h3>
          <p className="mt-1 text-sm text-red-800">{message}</p>
          {onRetry ? (
            <Button variant="outline" size="sm" className="mt-3" onClick={onRetry}>
              Try again
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function PermissionDeniedState({
  message = 'You do not have permission to view this page.',
}: {
  message?: string;
}) {
  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 p-8 text-center text-amber-950">
      <ShieldAlert className="mx-auto mb-3 h-8 w-8 text-amber-700" aria-hidden="true" />
      <h2 className="text-lg font-semibold">Access Restricted</h2>
      <p className="mt-1 text-sm text-amber-900">{message}</p>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  danger = true,
  busy = false,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
    >
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
        <h3 id="confirm-dialog-title" className="text-lg font-semibold text-slate-900">
          {title}
        </h3>
        <p className="mt-2 text-sm text-slate-600">{description}</p>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="outline" onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
          <Button
            variant={danger ? 'danger' : 'primary'}
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? 'Processing...' : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
