import {
  createParamDecorator,
  ExecutionContext,
  SetMetadata,
} from '@nestjs/common';
import { Capability, Role } from '@ethswap/domain-types';

export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

export const REQUIRED_ROLES_KEY = 'requiredRoles';
export const Roles = (...roles: Role[]) => SetMetadata(REQUIRED_ROLES_KEY, roles);

export const REQUIRED_CAPABILITIES_KEY = 'requiredCapabilities';
export const RequireCapabilities = (...capabilities: Capability[]) =>
  SetMetadata(REQUIRED_CAPABILITIES_KEY, capabilities);

export interface AuthUser {
  id: string;
  email: string;
  role: Role;
  status: string;
  sessionId: string;
  emailVerified: boolean;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUser | undefined => {
    const request = ctx.switchToHttp().getRequest<{ user?: AuthUser }>();
    return request.user;
  },
);

export const RequestId = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string => {
    const request = ctx.switchToHttp().getRequest<{ requestId?: string }>();
    return request.requestId ?? 'unknown';
  },
);
