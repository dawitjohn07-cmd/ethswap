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
  variant?: 'primary' | 'accent' | 'secondary' | 'outline' | 'danger' | 'ghost' | 'teal';
  size?: 'sm' | 'md' | 'lg' | 'icon';
}) {
  const variantClasses: Record<string, string> = {
    primary: 'btn-primary',
    accent: 'btn-accent',
    secondary: 'btn-primary',
    outline: 'btn-outline',
    danger: 'btn-danger',
    ghost: 'btn-ghost',
    teal: 'btn-teal',
  };
  const sizeClasses: Record<string, string> = {
    sm: 'btn-sm',
    md: '',
    lg: 'btn-lg',
    icon: 'btn-icon',
  };
  return (
    <button
      className={cn('btn', variantClasses[variant], sizeClasses[size], className)}
      {...props}
    />
  );
}

export function Input({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn('eth-input', className)} {...props} />;
}

export function Textarea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn('eth-textarea', className)} {...props} />;
}

export function Card({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={cn('eth-card eth-card-pad', className)}>{children}</div>;
}

/**
 * Accessible StatusBadge (Section 8.1 & NFR-09):
 * Always renders text label + icon; colour is supplementary only.
 */
export function StatusBadge({
  status,
  glass = false,
}: {
  status: string;
  glass?: boolean;
}) {
  const normalized = status.toUpperCase();
  const config: Record<
    string,
    { label: string; icon: React.ReactNode; badgeClass: string }
  > = {
    ACTIVE: {
      label: 'Active',
      icon: <CheckCircle2 className="h-3 w-3" aria-hidden="true" />,
      badgeClass: 'badge-teal',
    },
    COMPLETED: {
      label: 'Completed',
      icon: <CheckCircle2 className="h-3 w-3" aria-hidden="true" />,
      badgeClass: 'badge-teal',
    },
    EXCHANGED: {
      label: 'Exchanged',
      icon: <CheckCircle2 className="h-3 w-3" aria-hidden="true" />,
      badgeClass: 'badge-teal',
    },
    ACCEPTED: {
      label: 'Accepted',
      icon: <CheckCircle2 className="h-3 w-3" aria-hidden="true" />,
      badgeClass: 'badge-teal',
    },
    RESOLVED: {
      label: 'Resolved',
      icon: <CheckCircle2 className="h-3 w-3" aria-hidden="true" />,
      badgeClass: 'badge-teal',
    },
    RESERVED: {
      label: 'Reserved',
      icon: <Lock className="h-3 w-3" aria-hidden="true" />,
      badgeClass: 'badge-amber',
    },
    PENDING: {
      label: 'Pending',
      icon: <Clock className="h-3 w-3" aria-hidden="true" />,
      badgeClass: 'badge-amber',
    },
    OPEN: {
      label: 'Open',
      icon: <Clock className="h-3 w-3" aria-hidden="true" />,
      badgeClass: 'badge-amber',
    },
    IN_REVIEW: {
      label: 'In Review',
      icon: <Clock className="h-3 w-3" aria-hidden="true" />,
      badgeClass: 'badge-amber',
    },
    HIGH: {
      label: 'High',
      icon: <AlertCircle className="h-3 w-3" aria-hidden="true" />,
      badgeClass: 'badge-amber',
    },
    MEDIUM: {
      label: 'Medium',
      icon: <AlertCircle className="h-3 w-3" aria-hidden="true" />,
      badgeClass: 'badge-amber',
    },
    URGENT: {
      label: 'Urgent',
      icon: <ShieldAlert className="h-3 w-3" aria-hidden="true" />,
      badgeClass: 'badge-crimson',
    },
    ESCALATED: {
      label: 'Escalated',
      icon: <ShieldAlert className="h-3 w-3" aria-hidden="true" />,
      badgeClass: 'badge-crimson',
    },
    DRAFT: {
      label: 'Draft',
      icon: <FileEdit className="h-3 w-3" aria-hidden="true" />,
      badgeClass: 'badge-slate',
    },
    ARCHIVED: {
      label: 'Archived',
      icon: <Archive className="h-3 w-3" aria-hidden="true" />,
      badgeClass: 'badge-slate',
    },
    HIDDEN: {
      label: 'Hidden',
      icon: <EyeOff className="h-3 w-3" aria-hidden="true" />,
      badgeClass: 'badge-crimson',
    },
    SUSPENDED: {
      label: 'Suspended',
      icon: <ShieldAlert className="h-3 w-3" aria-hidden="true" />,
      badgeClass: 'badge-crimson',
    },
    CANCELLED: {
      label: 'Cancelled',
      icon: <XCircle className="h-3 w-3" aria-hidden="true" />,
      badgeClass: 'badge-slate',
    },
    DECLINED: {
      label: 'Declined',
      icon: <XCircle className="h-3 w-3" aria-hidden="true" />,
      badgeClass: 'badge-slate',
    },
    WITHDRAWN: {
      label: 'Withdrawn',
      icon: <XCircle className="h-3 w-3" aria-hidden="true" />,
      badgeClass: 'badge-slate',
    },
    SUPERSEDED: {
      label: 'Superseded',
      icon: <Clock className="h-3 w-3" aria-hidden="true" />,
      badgeClass: 'badge-slate',
    },
  };

  const entry = config[normalized] ?? {
    label: status,
    icon: <AlertCircle className="h-3 w-3" aria-hidden="true" />,
    badgeClass: 'badge-slate',
  };

  return (
    <span className={cn('badge', glass && normalized === 'ACTIVE' ? 'badge-glass' : entry.badgeClass)}>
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
      className="eth-card eth-card-pad flex flex-col items-center justify-center gap-3 py-12"
    >
      <div className="skeleton h-4 w-48" />
      <div className="skeleton h-3 w-32" />
      <p className="text-xs font-medium" style={{ color: 'var(--ink-muted)' }}>
        {label}
      </p>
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
    <div className="empty-state">
      <h3 className="text-base font-bold" style={{ color: 'var(--ink)' }}>
        {title}
      </h3>
      <p
        className="mx-auto mt-1.5 max-w-md text-sm"
        style={{ color: 'var(--ink-secondary)' }}
      >
        {description}
      </p>
      {action ? <div className="mt-5">{action}</div> : null}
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
      className="rounded-2xl p-5"
      style={{
        background: 'var(--status-crimson-bg)',
        color: 'var(--status-crimson)',
        border: '1px solid rgba(180,35,24,0.22)',
      }}
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div className="flex-1">
          <h3 className="text-sm font-bold">{title}</h3>
          <p className="mt-1 text-sm opacity-90">{message}</p>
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
    <div className="empty-state">
      <ShieldAlert
        className="mx-auto mb-3 h-8 w-8"
        style={{ color: 'var(--accent)' }}
        aria-hidden="true"
      />
      <h2 className="text-lg font-extrabold" style={{ color: 'var(--ink)' }}>
        Access Restricted
      </h2>
      <p className="mt-1 text-sm" style={{ color: 'var(--ink-secondary)' }}>
        {message}
      </p>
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
      className="modal-backdrop"
    >
      <div className="modal-card">
        <h3
          id="confirm-dialog-title"
          className="text-lg font-extrabold"
          style={{ color: 'var(--ink)' }}
        >
          {title}
        </h3>
        <p className="mt-2 text-sm" style={{ color: 'var(--ink-secondary)' }}>
          {description}
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="outline" onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
          <Button
            variant={danger ? 'danger' : 'teal'}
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
