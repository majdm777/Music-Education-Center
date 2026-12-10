import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import type { Response } from 'express';
import { AuthService } from './auth.service';
import type { AdminRequest } from './auth.types';
import { SESSION_COOKIE, isSecureRequest, sessionCookieOptions } from './session';

/**
 * Protects admin routes. The token is verified on every request against the
 * account's `tokenVersion`, so a password change or an explicit revocation
 * invalidates existing cookies. A token close to expiry is reissued here, which
 * is what turns the 30-minute lifetime into a sliding idle timeout.
 */
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const http = context.switchToHttp();
    const request = http.getRequest<AdminRequest>();
    const response = http.getResponse<Response>();
    const cookies = request.cookies as Record<string, string | undefined> | undefined;
    const token = cookies?.[SESSION_COOKIE];

    if (!token) {
      throw new UnauthorizedException('Sign in required.');
    }

    const { user, renew } = await this.auth.authenticateToken(token);
    request.admin = user;

    if (renew) {
      const renewed = await this.auth.signSession(user);
      response.cookie(SESSION_COOKIE, renewed, sessionCookieOptions(isSecureRequest(request)));
    }

    return true;
  }
}
