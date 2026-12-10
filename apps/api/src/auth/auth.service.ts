import { HttpException, HttpStatus, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { verify } from '@node-rs/argon2';
import type { AdminUser } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { toPublicAdmin, type PublicAdmin } from './auth.types';
import {
  SESSION_PURPOSE,
  TWO_FACTOR_CHALLENGE_TTL_SECONDS,
  TWO_FACTOR_PURPOSE,
  shouldRenewSession,
  type SessionPayload,
  type TwoFactorChallengePayload,
} from './session';

/** Five bad passwords lock the account for fifteen minutes. */
export const MAX_FAILED_LOGIN_ATTEMPTS = 5;
export const LOCKOUT_DURATION_MS = 15 * 60 * 1000;

// A fixed, public Argon2id hash of a random value. Verifying against it when the
// email is unknown keeps the response time close to a wrong-password attempt, so
// the endpoint does not reveal which accounts exist. It is not a credential.
const UNKNOWN_EMAIL_HASH =
  '$argon2id$v=19$m=19456,t=2,p=1$sE1Hhj1I3EXCEgjPiXg3nA$hyd9Ds36LOoPWovsty8MNKVDPnY9YuzNbxRL4iiqTBc';

const INVALID_CREDENTIALS = 'Invalid email or password.';
const TOO_MANY_ATTEMPTS = 'Too many failed attempts. Try again later.';

export interface AuthenticatedLogin {
  status: 'authenticated';
  admin: PublicAdmin;
  token: string;
}

export interface TwoFactorRequiredLogin {
  status: 'two_factor_required';
  challengeToken: string;
}

export type LoginResult = AuthenticatedLogin | TwoFactorRequiredLogin;

type VerifiedSession = SessionPayload & { exp?: number };

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async login(email: string, password: string): Promise<LoginResult> {
    const normalizedEmail = email.trim().toLowerCase();
    const now = new Date();
    const user = await this.prisma.adminUser.findUnique({ where: { email: normalizedEmail } });

    if (!user) {
      await this.verifyAgainstDummy(password);
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }

    if (user.lockedUntil !== null && user.lockedUntil.getTime() > now.getTime()) {
      throw new HttpException(TOO_MANY_ATTEMPTS, HttpStatus.TOO_MANY_REQUESTS);
    }

    if (!(await this.verifyPassword(user.passwordHash, password))) {
      const locked = await this.recordFailedAttempt(user, now);
      throw locked
        ? new HttpException(TOO_MANY_ATTEMPTS, HttpStatus.TOO_MANY_REQUESTS)
        : new UnauthorizedException(INVALID_CREDENTIALS);
    }

    // 2FA verification is added with the TOTP work. Until then an account that
    // somehow has 2FA enabled still never receives a session straight from a
    // password: it gets a short-lived challenge token instead.
    if (user.twoFactorEnabled) {
      await this.resetFailedAttempts(user.id);
      return {
        status: 'two_factor_required',
        challengeToken: await this.signChallenge(user),
      };
    }

    const updated = await this.prisma.adminUser.update({
      where: { id: user.id },
      data: { failedLoginAttempts: 0, lockedUntil: null, lastLoginAt: now },
    });

    return {
      status: 'authenticated',
      admin: toPublicAdmin(updated),
      token: await this.signSession(updated),
    };
  }

  /**
   * Resolves a session cookie to its account. Returns whether the token is old
   * enough to reissue, which is how activity extends the 30-minute idle window.
   */
  async authenticateToken(
    token: string,
    nowMs = Date.now(),
  ): Promise<{ user: AdminUser; renew: boolean }> {
    const payload = await this.verifySessionToken(token);
    const user = await this.prisma.adminUser.findUnique({ where: { id: payload.sub } });

    if (!user || user.tokenVersion !== payload.tv) {
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }

    return {
      user,
      renew: payload.exp !== undefined ? shouldRenewSession(payload.exp, nowMs) : true,
    };
  }

  signSession(user: AdminUser): Promise<string> {
    const payload: SessionPayload = {
      sub: user.id,
      tv: user.tokenVersion,
      purpose: SESSION_PURPOSE,
    };
    return this.jwt.signAsync(payload);
  }

  signChallenge(user: AdminUser): Promise<string> {
    const payload: TwoFactorChallengePayload = {
      sub: user.id,
      tv: user.tokenVersion,
      purpose: TWO_FACTOR_PURPOSE,
    };
    return this.jwt.signAsync(payload, { expiresIn: TWO_FACTOR_CHALLENGE_TTL_SECONDS });
  }

  private async verifySessionToken(token: string): Promise<VerifiedSession> {
    let payload: VerifiedSession;
    try {
      payload = await this.jwt.verifyAsync<VerifiedSession>(token);
    } catch {
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }

    if (
      payload.purpose !== SESSION_PURPOSE ||
      typeof payload.sub !== 'string' ||
      typeof payload.tv !== 'number'
    ) {
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }

    return payload;
  }

  private async recordFailedAttempt(user: AdminUser, now: Date): Promise<boolean> {
    const lockExpired = user.lockedUntil !== null && user.lockedUntil.getTime() <= now.getTime();
    const attempts = (lockExpired ? 0 : user.failedLoginAttempts) + 1;
    const locked = attempts >= MAX_FAILED_LOGIN_ATTEMPTS;

    await this.prisma.adminUser.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: attempts,
        lockedUntil: locked ? new Date(now.getTime() + LOCKOUT_DURATION_MS) : null,
      },
    });

    return locked;
  }

  private async resetFailedAttempts(userId: string): Promise<void> {
    await this.prisma.adminUser.update({
      where: { id: userId },
      data: { failedLoginAttempts: 0, lockedUntil: null },
    });
  }

  private async verifyPassword(hash: string, password: string): Promise<boolean> {
    try {
      return await verify(hash, password);
    } catch {
      // A malformed or truncated hash must fail closed, not crash the request.
      return false;
    }
  }

  private verifyAgainstDummy(password: string): Promise<boolean> {
    return this.verifyPassword(UNKNOWN_EMAIL_HASH, password);
  }
}
