import { HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as argon2 from 'argon2';
import * as jwt from 'jsonwebtoken';
import { createHash, randomBytes } from 'crypto';
import { Response } from 'express';
import { PrismaService } from '../../database/prisma.service';
import { DomainException } from '../../common/utils/domain.exception';
import {
  ACCESS_COOKIE_NAME,
  CSRF_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
} from '../../common/guards/session-auth.guard';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import { toOwnMemberDto } from '../members/mappers/members.mapper';

function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly auditService: AuditService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async register(
    input: {
      displayName: string;
      email: string;
      password: string;
      city?: string;
      area?: string;
    },
    meta: { userAgent?: string; ip?: string; requestId?: string },
    res: Response,
  ) {
    const email = normalizeEmail(input.email);
    const existing = await this.prisma.member.findUnique({ where: { email } });
    if (existing) {
      throw new DomainException(
        'EMAIL_ALREADY_REGISTERED',
        'An account with this email address already exists.',
        HttpStatus.CONFLICT,
      );
    }

    const passwordHash = await argon2.hash(input.password, {
      type: argon2.argon2id,
    });

    const requireVerification =
      this.configService.get<boolean>('REQUIRE_EMAIL_VERIFICATION') ?? false;
    const rawVerifyToken = randomBytes(32).toString('hex');
    const verifyTokenHash = sha256(rawVerifyToken);

    const member = await this.prisma.$transaction(async (tx) => {
      const created = await tx.member.create({
        data: {
          email,
          passwordHash,
          displayName: input.displayName.trim(),
          city: input.city?.trim() ?? null,
          area: input.area?.trim() ?? null,
          status: requireVerification ? 'PENDING_VERIFICATION' : 'ACTIVE',
          emailVerifiedAt: requireVerification ? null : new Date(),
        },
      });

      await tx.authToken.create({
        data: {
          memberId: created.id,
          type: 'EMAIL_VERIFICATION',
          tokenHash: verifyTokenHash,
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        },
      });

      await this.notificationsService.enqueueEmail(
        {
          eventType: 'EMAIL_VERIFICATION',
          recipient: created.email,
          payload: {
            displayName: created.displayName,
            verificationUrl: `${this.configService.get<string>('APP_BASE_URL')}/verify-email?token=${rawVerifyToken}`,
          },
        },
        tx,
      );

      await this.auditService.record(
        {
          actorId: created.id,
          action: 'MEMBER_REGISTERED',
          targetType: 'MEMBER',
          targetId: created.id,
          requestId: meta.requestId,
        },
        tx,
      );

      return created;
    });

    await this.issueSessionCookies(member.id, member.role, meta, res);

    return {
      member: toOwnMemberDto(member),
      requiresEmailVerification: requireVerification,
    };
  }

  async login(
    input: { email: string; password: string },
    meta: { userAgent?: string; ip?: string; requestId?: string },
    res: Response,
  ) {
    const email = normalizeEmail(input.email);
    const member = await this.prisma.member.findUnique({ where: { email } });

    if (!member) {
      throw new DomainException(
        'INVALID_CREDENTIALS',
        'Invalid email or password.',
        HttpStatus.UNAUTHORIZED,
      );
    }

    const validPassword = await argon2.verify(member.passwordHash, input.password);
    if (!validPassword) {
      throw new DomainException(
        'INVALID_CREDENTIALS',
        'Invalid email or password.',
        HttpStatus.UNAUTHORIZED,
      );
    }

    if (member.status === 'DEACTIVATED') {
      throw new DomainException(
        'ACCOUNT_DEACTIVATED',
        'This account has been deactivated.',
        HttpStatus.FORBIDDEN,
      );
    }

    await this.issueSessionCookies(member.id, member.role, meta, res);

    await this.auditService.record({
      actorId: member.id,
      action: 'MEMBER_LOGGED_IN',
      targetType: 'MEMBER',
      targetId: member.id,
      requestId: meta.requestId,
    });

    return { member: toOwnMemberDto(member) };
  }

  async refresh(
    rawRefreshToken: string | undefined,
    meta: { userAgent?: string; ip?: string; requestId?: string },
    res: Response,
  ) {
    if (!rawRefreshToken) {
      throw new DomainException(
        'REFRESH_TOKEN_MISSING',
        'Refresh session is missing.',
        HttpStatus.UNAUTHORIZED,
      );
    }

    const tokenHash = sha256(rawRefreshToken);
    const existingSession = await this.prisma.session.findUnique({
      where: { refreshTokenHash: tokenHash },
      include: { member: true },
    });

    if (
      !existingSession ||
      existingSession.revokedAt ||
      existingSession.expiresAt < new Date() ||
      existingSession.member.status === 'DEACTIVATED'
    ) {
      this.clearSessionCookies(res);
      throw new DomainException(
        'INVALID_REFRESH_SESSION',
        'Session has expired or been revoked. Please sign in again.',
        HttpStatus.UNAUTHORIZED,
      );
    }

    // Rotate refresh token: revoke old session and issue a fresh one atomically
    await this.prisma.session.update({
      where: { id: existingSession.id },
      data: { revokedAt: new Date() },
    });

    await this.issueSessionCookies(
      existingSession.member.id,
      existingSession.member.role,
      meta,
      res,
    );

    return { member: toOwnMemberDto(existingSession.member) };
  }

  async logout(
    sessionId: string | undefined,
    rawRefreshToken: string | undefined,
    actorId: string | undefined,
    requestId: string | undefined,
    res: Response,
  ) {
    if (sessionId) {
      await this.prisma.session.updateMany({
        where: { id: sessionId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    } else if (rawRefreshToken) {
      await this.prisma.session.updateMany({
        where: { refreshTokenHash: sha256(rawRefreshToken), revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }

    this.clearSessionCookies(res);

    if (actorId) {
      await this.auditService.record({
        actorId,
        action: 'MEMBER_LOGGED_OUT',
        targetType: 'MEMBER',
        targetId: actorId,
        requestId,
      });
    }

    return { loggedOut: true };
  }

  async listSessions(memberId: string, currentSessionId: string) {
    const sessions = await this.prisma.session.findMany({
      where: {
        memberId,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        userAgent: true,
        ipMetadata: true,
        expiresAt: true,
        createdAt: true,
      },
    });

    return sessions.map((s) => ({
      ...s,
      isCurrent: s.id === currentSessionId,
    }));
  }

  async revokeSession(memberId: string, targetSessionId: string, requestId?: string) {
    const updated = await this.prisma.session.updateMany({
      where: { id: targetSessionId, memberId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (updated.count === 0) {
      throw new DomainException(
        'SESSION_NOT_FOUND',
        'Active session not found.',
        HttpStatus.NOT_FOUND,
      );
    }

    await this.auditService.record({
      actorId: memberId,
      action: 'SESSION_REVOKED',
      targetType: 'SESSION',
      targetId: targetSessionId,
      requestId,
    });

    return { revoked: true };
  }

  async verifyEmail(token: string, requestId?: string) {
    const tokenHash = sha256(token);
    const record = await this.prisma.authToken.findUnique({
      where: { tokenHash },
      include: { member: true },
    });

    if (
      !record ||
      record.type !== 'EMAIL_VERIFICATION' ||
      record.usedAt ||
      record.expiresAt < new Date()
    ) {
      throw new DomainException(
        'INVALID_VERIFICATION_TOKEN',
        'Verification link is invalid or has expired.',
        HttpStatus.BAD_REQUEST,
      );
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.authToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      });
      await tx.member.update({
        where: { id: record.memberId },
        data: {
          emailVerifiedAt: new Date(),
          status:
            record.member.status === 'PENDING_VERIFICATION'
              ? 'ACTIVE'
              : record.member.status,
        },
      });
      await this.auditService.record(
        {
          actorId: record.memberId,
          action: 'EMAIL_VERIFIED',
          targetType: 'MEMBER',
          targetId: record.memberId,
          requestId,
        },
        tx,
      );
    });

    return { verified: true };
  }

  async forgotPassword(emailInput: string) {
    const email = normalizeEmail(emailInput);
    const member = await this.prisma.member.findUnique({ where: { email } });

    // Never reveal whether an account exists
    if (!member || member.status === 'DEACTIVATED') {
      return {
        message:
          'If an account exists for that email, a password reset link has been sent.',
      };
    }

    const rawToken = randomBytes(32).toString('hex');
    const tokenHash = sha256(rawToken);

    await this.prisma.$transaction(async (tx) => {
      await tx.authToken.create({
        data: {
          memberId: member.id,
          type: 'PASSWORD_RESET',
          tokenHash,
          expiresAt: new Date(Date.now() + 60 * 60 * 1000), // 1 hour
        },
      });

      await this.notificationsService.enqueueEmail(
        {
          eventType: 'PASSWORD_RESET',
          recipient: member.email,
          payload: {
            displayName: member.displayName,
            resetUrl: `${this.configService.get<string>('APP_BASE_URL')}/reset-password?token=${rawToken}`,
          },
        },
        tx,
      );
    });

    return {
      message:
        'If an account exists for that email, a password reset link has been sent.',
    };
  }

  async resetPassword(token: string, newPassword: string, requestId?: string) {
    const tokenHash = sha256(token);
    const record = await this.prisma.authToken.findUnique({
      where: { tokenHash },
    });

    if (
      !record ||
      record.type !== 'PASSWORD_RESET' ||
      record.usedAt ||
      record.expiresAt < new Date()
    ) {
      throw new DomainException(
        'INVALID_RESET_TOKEN',
        'Password reset link is invalid or has expired.',
        HttpStatus.BAD_REQUEST,
      );
    }

    const passwordHash = await argon2.hash(newPassword, {
      type: argon2.argon2id,
    });

    await this.prisma.$transaction(async (tx) => {
      await tx.authToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      });
      await tx.member.update({
        where: { id: record.memberId },
        data: { passwordHash },
      });
      // Revoke all active sessions on password reset
      await tx.session.updateMany({
        where: { memberId: record.memberId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      await this.auditService.record(
        {
          actorId: record.memberId,
          action: 'PASSWORD_RESET_COMPLETED',
          targetType: 'MEMBER',
          targetId: record.memberId,
          requestId,
        },
        tx,
      );
    });

    return { reset: true };
  }

  async changePassword(
    memberId: string,
    currentPassword: string,
    newPassword: string,
    currentSessionId: string,
    requestId?: string,
  ) {
    const member = await this.prisma.member.findUnique({ where: { id: memberId } });
    if (!member) {
      throw new DomainException('MEMBER_NOT_FOUND', 'Account not found.', HttpStatus.NOT_FOUND);
    }

    const valid = await argon2.verify(member.passwordHash, currentPassword);
    if (!valid) {
      throw new DomainException(
        'INVALID_CURRENT_PASSWORD',
        'Current password is incorrect.',
        HttpStatus.UNAUTHORIZED,
      );
    }

    const passwordHash = await argon2.hash(newPassword, {
      type: argon2.argon2id,
    });

    await this.prisma.$transaction(async (tx) => {
      await tx.member.update({
        where: { id: memberId },
        data: { passwordHash },
      });
      await tx.session.updateMany({
        where: {
          memberId,
          id: { not: currentSessionId },
          revokedAt: null,
        },
        data: { revokedAt: new Date() },
      });
      await this.auditService.record(
        {
          actorId: memberId,
          action: 'PASSWORD_CHANGED',
          targetType: 'MEMBER',
          targetId: memberId,
          requestId,
        },
        tx,
      );
    });

    return { changed: true };
  }

  private async issueSessionCookies(
    memberId: string,
    role: string,
    meta: { userAgent?: string; ip?: string },
    res: Response,
  ) {
    const rawRefreshToken = randomBytes(48).toString('hex');
    const refreshTtlDays =
      this.configService.get<number>('REFRESH_TOKEN_TTL_DAYS') ?? 14;
    const accessTtlSeconds =
      this.configService.get<number>('ACCESS_TOKEN_TTL_SECONDS') ?? 900;

    const session = await this.prisma.session.create({
      data: {
        memberId,
        refreshTokenHash: sha256(rawRefreshToken),
        userAgent: meta.userAgent?.slice(0, 250) ?? null,
        ipMetadata: meta.ip?.slice(0, 64) ?? null,
        expiresAt: new Date(Date.now() + refreshTtlDays * 24 * 60 * 60 * 1000),
      },
    });

    const secret = this.configService.get<string>('ACCESS_TOKEN_SECRET')!;
    const accessToken = jwt.sign(
      { sub: memberId, sid: session.id, role },
      secret,
      { expiresIn: accessTtlSeconds },
    );

    const csrfToken = randomBytes(24).toString('hex');
    const isSecure =
      this.configService.get<boolean>('COOKIE_SECURE') ||
      this.configService.get<string>('NODE_ENV') === 'production';
    const domain = this.configService.get<string>('COOKIE_DOMAIN') || undefined;

    res.cookie(ACCESS_COOKIE_NAME, accessToken, {
      httpOnly: true,
      secure: isSecure,
      sameSite: 'lax',
      path: '/',
      domain,
      maxAge: accessTtlSeconds * 1000,
    });

    res.cookie(REFRESH_COOKIE_NAME, rawRefreshToken, {
      httpOnly: true,
      secure: isSecure,
      sameSite: 'lax',
      path: '/api/v1/auth',
      domain,
      maxAge: refreshTtlDays * 24 * 60 * 60 * 1000,
    });

    // Readable by frontend JS to echo in x-csrf-token header (double-submit CSRF)
    res.cookie(CSRF_COOKIE_NAME, csrfToken, {
      httpOnly: false,
      secure: isSecure,
      sameSite: 'lax',
      path: '/',
      domain,
      maxAge: refreshTtlDays * 24 * 60 * 60 * 1000,
    });
  }

  private clearSessionCookies(res: Response) {
    const domain = this.configService.get<string>('COOKIE_DOMAIN') || undefined;
    res.clearCookie(ACCESS_COOKIE_NAME, { path: '/', domain });
    res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/v1/auth', domain });
    res.clearCookie(CSRF_COOKIE_NAME, { path: '/', domain });
  }
}
