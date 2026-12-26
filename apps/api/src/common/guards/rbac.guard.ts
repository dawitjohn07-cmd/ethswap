import {
  CanActivate,
  ExecutionContext,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Capability, hasCapability, Role } from '@ethswap/domain-types';
import {
  AuthUser,
  IS_PUBLIC_KEY,
  REQUIRED_CAPABILITIES_KEY,
  REQUIRED_ROLES_KEY,
} from '../decorators/auth.decorators';
import { DomainException } from '../utils/domain.exception';

@Injectable()
export class RbacGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const requiredRoles = this.reflector.getAllAndOverride<Role[]>(
      REQUIRED_ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    const requiredCapabilities = this.reflector.getAllAndOverride<Capability[]>(
      REQUIRED_CAPABILITIES_KEY,
      [context.getHandler(), context.getClass()],
    );

    const request = context
      .switchToHttp()
      .getRequest<{ user?: AuthUser }>();
    const user = request.user;

    if (!user) {
      throw new DomainException(
        'UNAUTHENTICATED',
        'Authentication required.',
        HttpStatus.UNAUTHORIZED,
      );
    }

    if (requiredRoles && requiredRoles.length > 0) {
      if (!requiredRoles.includes(user.role)) {
        throw new DomainException(
          'FORBIDDEN',
          'You do not have permission to perform this action.',
          HttpStatus.FORBIDDEN,
        );
      }
    }

    if (requiredCapabilities && requiredCapabilities.length > 0) {
      const allowed = requiredCapabilities.every((cap) =>
        hasCapability(user.role, cap),
      );
      if (!allowed) {
        throw new DomainException(
          'FORBIDDEN',
          'Insufficient permissions for this operation.',
          HttpStatus.FORBIDDEN,
        );
      }
    }

    return true;
  }
}
