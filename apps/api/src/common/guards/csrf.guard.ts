import {
  CanActivate,
  ExecutionContext,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import {
  ACCESS_COOKIE_NAME,
  CSRF_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
} from './session-auth.guard';
import { DomainException } from '../utils/domain.exception';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

@Injectable()
export class CsrfGuard implements CanActivate {
  constructor(private readonly configService: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    if (SAFE_METHODS.has(request.method.toUpperCase())) {
      return true;
    }

    const hasSessionCookie = Boolean(
      request.cookies?.[ACCESS_COOKIE_NAME] ||
        request.cookies?.[REFRESH_COOKIE_NAME],
    );
    if (!hasSessionCookie) {
      return true;
    }

    const allowedOrigin = this.configService.get<string>('WEB_ORIGIN') ?? 'http://localhost:3000';
    const origin = request.headers.origin;
    const referer = request.headers.referer;

    if (origin && origin !== allowedOrigin) {
      throw new DomainException(
        'CSRF_ORIGIN_MISMATCH',
        'Cross-site request origin is not permitted.',
        HttpStatus.FORBIDDEN,
      );
    }

    if (!origin && referer && !referer.startsWith(allowedOrigin)) {
      throw new DomainException(
        'CSRF_REFERER_MISMATCH',
        'Cross-site request referer is not permitted.',
        HttpStatus.FORBIDDEN,
      );
    }

    const csrfCookie = request.cookies?.[CSRF_COOKIE_NAME] as string | undefined;
    const csrfHeader = request.headers['x-csrf-token'] as string | undefined;

    if (csrfCookie && (!csrfHeader || csrfHeader !== csrfCookie)) {
      throw new DomainException(
        'CSRF_TOKEN_INVALID',
        'Invalid or missing CSRF token.',
        HttpStatus.FORBIDDEN,
      );
    }

    return true;
  }
}
