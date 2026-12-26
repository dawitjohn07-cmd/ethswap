import { z } from 'zod';
import {
  CASH_PAYERS,
  LISTING_CONDITIONS,
  MODERATION_ACTION_TYPES,
  REPORT_PRIORITIES,
  REPORT_REASONS,
  REPORT_TARGET_TYPES,
  ROLES,
  MEMBER_STATUSES,
} from '@ethswap/domain-types';

// --- Section 13.2 Standard Error & Pagination Contracts ---

export interface ApiErrorDetail {
  field?: string;
  message: string;
}

export interface ApiErrorEnvelope {
  success: false;
  error: {
    code: string;
    message: string;
    requestId: string;
    details: ApiErrorDetail[];
  };
}

export interface ApiSuccessEnvelope<T> {
  success: true;
  data: T;
  meta?: PaginationMeta;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
}

// --- Auth Schemas ---

export const registerSchema = z.object({
  displayName: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(128),
  city: z.string().trim().min(2).max(80).optional(),
  area: z.string().trim().min(2).max(80).optional(),
  acceptedTerms: z.literal(true, {
    errorMap: () => ({ message: 'You must accept the Terms of Service and Privacy Notice.' }),
  }),
});

export const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(128),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email().max(254),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(16).max(256),
  newPassword: z.string().min(8).max(128),
});

export const verifyEmailSchema = z.object({
  token: z.string().min(16).max(256),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: z.string().min(8).max(128),
});

// --- Member Profile Schemas ---

export const updateProfileSchema = z.object({
  displayName: z.string().trim().min(2).max(80).optional(),
  avatarKey: z.string().trim().max(500).nullable().optional(),
  city: z.string().trim().min(2).max(80).optional(),
  area: z.string().trim().min(2).max(80).optional(),
  bio: z.string().trim().max(500).nullable().optional(),
  preferredContact: z.string().trim().max(120).nullable().optional(),
  notificationPreferences: z
    .object({
      emailProposals: z.boolean().optional(),
      emailExchanges: z.boolean().optional(),
      emailMessages: z.boolean().optional(),
    })
    .optional(),
});

// --- Listing Schemas ---

export const createListingSchema = z.object({
  categoryId: z.string().uuid(),
  title: z.string().trim().min(4).max(140),
  description: z.string().trim().min(15).max(4000),
  condition: z.enum(LISTING_CONDITIONS),
  city: z.string().trim().min(2).max(80),
  area: z.string().trim().min(2).max(80),
  lookingFor: z.string().trim().min(3).max(500),
  brand: z.string().trim().max(80).nullable().optional(),
  model: z.string().trim().max(80).nullable().optional(),
  approximateAge: z.string().trim().max(80).nullable().optional(),
  accessories: z.string().trim().max(500).nullable().optional(),
  defects: z.string().trim().max(500).nullable().optional(),
  estimatedValueMinor: z.number().int().min(0).max(500_000_000_00).nullable().optional(),
  exchangePreferences: z.string().trim().max(500).nullable().optional(),
});

export const updateListingSchema = createListingSchema.partial();

// --- Proposal Schemas ---

export const createProposalSchema = z
  .object({
    offeredListingId: z.string().uuid(),
    requestedListingId: z.string().uuid(),
    cashAmountMinor: z.number().int().min(0).max(500_000_000_00).default(0),
    cashPayer: z.enum(CASH_PAYERS).default('NONE'),
    message: z.string().trim().max(1500).optional(),
  })
  .refine((d) => d.offeredListingId !== d.requestedListingId, {
    message: 'Offered and requested listings must be different.',
    path: ['requestedListingId'],
  })
  .refine((d) => (d.cashAmountMinor === 0 ? d.cashPayer === 'NONE' : d.cashPayer !== 'NONE'), {
    message: 'Specify cash payer direction whenever cash amount is greater than 0 ETB.',
    path: ['cashPayer'],
  });

export const counterProposalSchema = z
  .object({
    offeredListingId: z.string().uuid().optional(),
    requestedListingId: z.string().uuid().optional(),
    cashAmountMinor: z.number().int().min(0).max(500_000_000_00).default(0),
    cashPayer: z.enum(CASH_PAYERS).default('NONE'),
    message: z.string().trim().max(1500).optional(),
  })
  .refine((d) => (d.cashAmountMinor === 0 ? d.cashPayer === 'NONE' : d.cashPayer !== 'NONE'), {
    message: 'Specify cash payer direction whenever cash amount is greater than 0 ETB.',
    path: ['cashPayer'],
  });

// --- Exchange Schemas ---

export const cancelExchangeSchema = z.object({
  reason: z.string().trim().min(5).max(500),
});

export const createExchangeMessageSchema = z.object({
  body: z.string().trim().min(1).max(2000),
});

// --- Report & Moderation Schemas ---

export const createReportSchema = z.object({
  targetType: z.enum(REPORT_TARGET_TYPES),
  targetId: z.string().uuid(),
  reason: z.enum(REPORT_REASONS),
  details: z.string().trim().min(10).max(2000),
});

export const resolveReportSchema = z.object({
  action: z.enum(MODERATION_ACTION_TYPES),
  reason: z.string().trim().min(5).max(500),
  resolution: z.string().trim().min(5).max(1000),
  priority: z.enum(REPORT_PRIORITIES).optional(),
});

// --- Admin Schemas ---

export const adminUpdateMemberSchema = z.object({
  role: z.enum(ROLES).optional(),
  status: z.enum(MEMBER_STATUSES).optional(),
  reason: z.string().trim().min(5).max(500),
});

export const createCategorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/),
  description: z.string().trim().max(500).optional(),
  parentId: z.string().uuid().nullable().optional(),
  isActive: z.boolean().optional(),
  isProhibited: z.boolean().optional(),
  sortOrder: z.number().int().min(0).max(9999).optional(),
});

export const updateCategorySchema = createCategorySchema.partial();

// --- Immutable Exchange Terms Snapshot ---

export interface ExchangeTermsSnapshot {
  proposalId: string;
  acceptedAt: string;
  currency: 'ETB';
  cashAmountMinor: number;
  cashPayer: (typeof CASH_PAYERS)[number];
  proposer: {
    id: string;
    displayName: string;
  };
  recipient: {
    id: string;
    displayName: string;
  };
  offeredListing: {
    id: string;
    title: string;
    condition: string;
    categoryName: string;
    city: string;
    area: string;
    coverImageKey: string | null;
  };
  requestedListing: {
    id: string;
    title: string;
    condition: string;
    categoryName: string;
    city: string;
    area: string;
    coverImageKey: string | null;
  };
  message: string | null;
}

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreateListingInput = z.infer<typeof createListingSchema>;
export type UpdateListingInput = z.infer<typeof updateListingSchema>;
export type CreateProposalInput = z.infer<typeof createProposalSchema>;
export type CounterProposalInput = z.infer<typeof counterProposalSchema>;
export type CancelExchangeInput = z.infer<typeof cancelExchangeSchema>;
export type CreateExchangeMessageInput = z.infer<typeof createExchangeMessageSchema>;
export type CreateReportInput = z.infer<typeof createReportSchema>;
export type ResolveReportInput = z.infer<typeof resolveReportSchema>;
export type AdminUpdateMemberInput = z.infer<typeof adminUpdateMemberSchema>;
export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
