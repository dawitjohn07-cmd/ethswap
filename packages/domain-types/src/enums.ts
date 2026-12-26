export const ROLES = ['VISITOR', 'MEMBER', 'MODERATOR', 'SUPPORT', 'ADMIN'] as const;
export type Role = (typeof ROLES)[number];

export const MEMBER_STATUSES = [
  'PENDING_VERIFICATION',
  'ACTIVE',
  'SUSPENDED',
  'DEACTIVATED',
] as const;
export type MemberStatus = (typeof MEMBER_STATUSES)[number];

export const LISTING_CONDITIONS = [
  'NEW',
  'LIKE_NEW',
  'GOOD',
  'FAIR',
  'FOR_PARTS',
] as const;
export type ListingCondition = (typeof LISTING_CONDITIONS)[number];

export const LISTING_CONDITION_LABELS: Record<ListingCondition, string> = {
  NEW: 'New',
  LIKE_NEW: 'Like New',
  GOOD: 'Good',
  FAIR: 'Fair',
  FOR_PARTS: 'For Parts',
};

export const LISTING_STATUSES = [
  'DRAFT',
  'PENDING_REVIEW',
  'ACTIVE',
  'RESERVED',
  'EXCHANGED',
  'ARCHIVED',
  'HIDDEN',
  'EXPIRED',
  'REMOVED',
] as const;
export type ListingStatus = (typeof LISTING_STATUSES)[number];

export const LISTING_STATUS_META: Record<
  ListingStatus,
  { label: string; meaning: string }
> = {
  DRAFT: { label: 'Draft', meaning: 'Only the owner can see it.' },
  PENDING_REVIEW: {
    label: 'Pending Review',
    meaning: 'Waiting for moderation review before publication.',
  },
  ACTIVE: { label: 'Active', meaning: 'Available for exchange proposals.' },
  RESERVED: { label: 'Reserved', meaning: 'Included in an accepted exchange.' },
  EXCHANGED: {
    label: 'Exchanged',
    meaning: 'Both participants confirmed completion.',
  },
  ARCHIVED: { label: 'Archived', meaning: 'Owner has unpublished it.' },
  HIDDEN: {
    label: 'Hidden',
    meaning: 'Temporarily removed from public view by moderation.',
  },
  EXPIRED: { label: 'Expired', meaning: 'Publication period ended.' },
  REMOVED: { label: 'Removed', meaning: 'Soft-removed; history retained.' },
};

export const PROPOSAL_STATUSES = [
  'PENDING',
  'ACCEPTED',
  'DECLINED',
  'WITHDRAWN',
  'SUPERSEDED',
  'CANCELLED',
] as const;
export type ProposalStatus = (typeof PROPOSAL_STATUSES)[number];

export const PROPOSAL_STATUS_META: Record<
  ProposalStatus,
  { label: string; meaning: string }
> = {
  PENDING: { label: 'Pending', meaning: 'Waiting for the recipient.' },
  ACCEPTED: {
    label: 'Accepted',
    meaning: 'Accepted; exchange agreement created.',
  },
  DECLINED: { label: 'Declined', meaning: 'Recipient declined.' },
  WITHDRAWN: { label: 'Withdrawn', meaning: 'Proposer withdrew it.' },
  SUPERSEDED: {
    label: 'Superseded',
    meaning: 'Replaced by a counter-proposal.',
  },
  CANCELLED: { label: 'Cancelled', meaning: 'Closed by cancellation process.' },
};

export const CASH_PAYERS = ['NONE', 'PROPOSER', 'RECIPIENT'] as const;
export type CashPayer = (typeof CASH_PAYERS)[number];

export const EXCHANGE_STATUSES = ['ACTIVE', 'CANCELLED', 'COMPLETED'] as const;
export type ExchangeStatus = (typeof EXCHANGE_STATUSES)[number];

export const EXCHANGE_STATUS_META: Record<
  ExchangeStatus,
  { label: string; meaning: string }
> = {
  ACTIVE: { label: 'Active', meaning: 'Accepted; handover is pending.' },
  CANCELLED: { label: 'Cancelled', meaning: 'The participants did not proceed.' },
  COMPLETED: { label: 'Completed', meaning: 'Both participants confirmed.' },
};

export const REPORT_TARGET_TYPES = [
  'LISTING',
  'MEMBER',
  'MESSAGE',
  'PROPOSAL',
  'EXCHANGE',
] as const;
export type ReportTargetType = (typeof REPORT_TARGET_TYPES)[number];

export const REPORT_REASONS = [
  'PROHIBITED_ITEM',
  'SUSPECTED_SCAM',
  'MISREPRESENTATION',
  'SPAM_DUPLICATE',
  'HARASSMENT',
  'UNSAFE_CONDUCT',
  'OTHER',
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export const REPORT_REASON_LABELS: Record<ReportReason, string> = {
  PROHIBITED_ITEM: 'Prohibited item',
  SUSPECTED_SCAM: 'Suspected scam',
  MISREPRESENTATION: 'Misrepresentation',
  SPAM_DUPLICATE: 'Spam or duplicate',
  HARASSMENT: 'Harassment',
  UNSAFE_CONDUCT: 'Unsafe conduct',
  OTHER: 'Other',
};

export const REPORT_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const;
export type ReportPriority = (typeof REPORT_PRIORITIES)[number];

export const REPORT_STATUSES = [
  'OPEN',
  'IN_REVIEW',
  'RESOLVED',
  'DISMISSED',
  'ESCALATED',
] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export const MODERATION_ACTION_TYPES = [
  'DISMISS',
  'REQUEST_EDIT',
  'HIDE_LISTING',
  'RESTORE_LISTING',
  'REMOVE_LISTING',
  'WARN_MEMBER',
  'SUSPEND_MEMBER',
  'REACTIVATE_MEMBER',
  'ESCALATE',
  'DELETE_MESSAGE',
  'APPEAL_SUBMITTED',
  'APPEAL_RESOLVED',
] as const;
export type ModerationActionType = (typeof MODERATION_ACTION_TYPES)[number];

export const NOTIFICATION_TYPES = [
  'PROPOSAL_RECEIVED',
  'PROPOSAL_COUNTERED',
  'PROPOSAL_ACCEPTED',
  'PROPOSAL_DECLINED',
  'PROPOSAL_WITHDRAWN',
  'EXCHANGE_CANCELLED',
  'EXCHANGE_MESSAGE_RECEIVED',
  'EXCHANGE_COMPLETION_CONFIRMED',
  'EXCHANGE_COMPLETED',
  'LISTING_HIDDEN',
  'LISTING_RESTORED',
  'LISTING_EXPIRED',
  'ACCOUNT_WARNING',
  'MODERATION_UPDATE',
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export const EMAIL_OUTBOX_STATUSES = [
  'PENDING',
  'PROCESSING',
  'SENT',
  'FAILED',
] as const;
export type EmailOutboxStatus = (typeof EMAIL_OUTBOX_STATUSES)[number];

export const CAPABILITIES = [
  'listing:create',
  'listing:manage_own',
  'proposal:create',
  'proposal:respond',
  'exchange:participate',
  'report:create',
  'moderation:review',
  'moderation:hide_restore',
  'moderation:warn_suspend_limited',
  'support:view_metadata',
  'admin:manage_members',
  'admin:manage_roles',
  'admin:manage_categories',
  'admin:manage_settings',
  'admin:view_audit_logs',
  'admin:view_dashboard',
] as const;
export type Capability = (typeof CAPABILITIES)[number];

export const ROLE_CAPABILITIES: Record<Role, readonly Capability[]> = {
  VISITOR: [],
  MEMBER: [
    'listing:create',
    'listing:manage_own',
    'proposal:create',
    'proposal:respond',
    'exchange:participate',
    'report:create',
  ],
  SUPPORT: [
    'listing:create',
    'listing:manage_own',
    'proposal:create',
    'proposal:respond',
    'exchange:participate',
    'report:create',
    'support:view_metadata',
  ],
  MODERATOR: [
    'listing:create',
    'listing:manage_own',
    'proposal:create',
    'proposal:respond',
    'exchange:participate',
    'report:create',
    'support:view_metadata',
    'moderation:review',
    'moderation:hide_restore',
    'moderation:warn_suspend_limited',
    'admin:view_dashboard',
  ],
  ADMIN: [
    'listing:create',
    'listing:manage_own',
    'proposal:create',
    'proposal:respond',
    'exchange:participate',
    'report:create',
    'support:view_metadata',
    'moderation:review',
    'moderation:hide_restore',
    'moderation:warn_suspend_limited',
    'admin:manage_members',
    'admin:manage_roles',
    'admin:manage_categories',
    'admin:manage_settings',
    'admin:view_audit_logs',
    'admin:view_dashboard',
  ],
};

export function hasCapability(role: Role, capability: Capability): boolean {
  return ROLE_CAPABILITIES[role].includes(capability);
}
