import { Member } from '@prisma/client';

export function toOwnMemberDto(member: Member) {
  return {
    id: member.id,
    email: member.email,
    displayName: member.displayName,
    avatarKey: member.avatarKey,
    city: member.city,
    area: member.area,
    bio: member.bio,
    preferredContact: member.preferredContact,
    role: member.role,
    status: member.status,
    emailVerifiedAt: member.emailVerifiedAt,
    notificationPreferences: member.notificationPreferences,
    deactivationRequestedAt: member.deactivationRequestedAt,
    createdAt: member.createdAt,
  };
}

/**
 * Public member profile projection (Section 14.1 Privacy):
 * NEVER exposes email, phone, IP, passwordHash, or private notes.
 */
export function toPublicMemberDto(member: {
  id: string;
  displayName: string;
  avatarKey: string | null;
  city: string | null;
  area: string | null;
  bio: string | null;
  createdAt: Date;
}) {
  return {
    id: member.id,
    displayName: member.displayName,
    avatarKey: member.avatarKey,
    city: member.city,
    area: member.area,
    bio: member.bio,
    memberSince: member.createdAt,
  };
}
