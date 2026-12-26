import {
  CanActivate,
  ExecutionContext,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import * as jwt from 'jsonwebtoken';
import { Request } from 'express';
import { PrismaService } from '../../database/prisma.service';
import { AuthUser, IS_PUBLIC_KEY } from '../decorators/auth.decorators';
import { DomainException } from '../utils/domain.exception';
import { Role } from '@ethswap/domain-types';

export const ACCESS_COOKIE_NAME = 'ethswap_access';
export const REFRESH_COOKIE_NAME = 'ethswap_refresh';
export const CSRF_COOKIE_NAME = 'ethswap_csrf';

interface AccessTokenPayload {
  sub: string;
  sid: string;
  role: Role;
}

@Injectable()
export class SessionAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const request = context
      .switchToHttp()
      .getRequest<Request & { user?: AuthUser }>();
    const token = request.cookies?.[ACCESS_COOKIE_NAME] as string | undefined;

    if (!token) {
      if (isPublic) return true;
      throw new DomainException(
        'UNAUTHENTICATED',
        'Authentication is required to access this resource.',
        HttpStatus.UNAUTHORIZED,
      );
    }

    try {
      const secret = this.configService.get<string>('ACCESS_TOKEN_SECRET')!;
      const payload = jwt.verify(token, secret) as AccessTokenPayload;

      const member = await this.prisma.member.findUnique({
        where: { id: payload.sub },
        select: {
          id: true,
          email: true,
          role: true,
          status: true,
          emailVerifiedAt: true,
        },
      });

      if (!member) {
        if (isPublic) return true;
        throw new DomainException(
          'UNAUTHENTICATED',
          'Session is no longer valid.',
          HttpStatus.UNAUTHORIZED,
        );
      }

      if (member.status === 'DEACTIVATED') {
        if (isPublic) return true;
        throw new DomainException(
          'ACCOUNT_DEACTIVATED',
          'This account has been deactivated.',
          HttpStatus.FORBIDDEN,
        );
      }

      request.user = {
        id: member.id,
        email: member.email,
        role: member.role as Role,
        status: member.status,
        sessionId: payload.sid,
        emailVerified: Boolean(member.emailVerifiedAt),
      };

      return true;
    } catch (err) {
      if (err instanceof DomainException) throw err;
      if (isPublic) return true;
      throw new DomainException(
        'INVALID_SESSION',
        'Your session has expired or is invalid. Please sign in again.',
        HttpStatus.UNAUTHORIZED,
      );
    }
  }
}
