import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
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
import {
  RECOVERY_CODE_COUNT,
  TOTP_ENCRYPTION_KEY,
  buildTotpUri,
  createTotpSecret,
  decryptTotpSecret,
  encryptTotpSecret,
  findRecoveryCodeIndex,
  generateRecoveryCode,
  hashRecoveryCode,
  verifyTotp,
} from './two-factor';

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

export interface TwoFactorSetupResult {
  secret: string;
  otpauthUrl: string;
}

export interface TwoFactorEnabledResult {
  admin: PublicAdmin;
  recoveryCodes: string[];
}

export interface CompletedTwoFactorLogin {
  admin: PublicAdmin;
  token: string;
  /** Present for recovery-code sign-ins so the UI can warn when codes run low. */
  remainingRecoveryCodes?: number;
}

type VerifiedSession = SessionPayload & { exp?: number };
type VerifiedChallenge = TwoFactorChallengePayload & { exp?: number };

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    @Inject(TOTP_ENCRYPTION_KEY) private readonly encryptionKey: Buffer,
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

    // A correct password is not enough when 2FA is enabled: the browser gets a
    // five-minute challenge token and must complete the second step. Failures
    // are only cleared once that step succeeds, so a bad code still counts
    // toward the lockout.
    if (user.twoFactorEnabled) {
      return {
        status: 'two_factor_required',
        challengeToken: await this.signChallenge(user),
      };
    }

    const updated = await this.finishLogin(user.id, now);

    return {
      status: 'authenticated',
      admin: toPublicAdmin(updated),
      token: await this.signSession(updated),
    };
  }

  /** Creates a pending TOTP secret and returns the enrolment URI. */
  async startTwoFactorSetup(user: AdminUser): Promise<TwoFactorSetupResult> {
    if (user.twoFactorEnabled) {
      throw new ConflictException('Two-factor authentication is already enabled.');
    }

    const secret = createTotpSecret();
    await this.prisma.adminUser.update({
      where: { id: user.id },
      data: { totpSecretEncrypted: encryptTotpSecret(secret, this.encryptionKey) },
    });

    return { secret, otpauthUrl: buildTotpUri(secret, user.email) };
  }

  /**
   * Confirms the pending secret with a live code, then turns 2FA on and returns
   * the recovery codes. They are shown once; only their hashes are stored.
   */
  async enableTwoFactor(user: AdminUser, code: string): Promise<TwoFactorEnabledResult> {
    if (user.twoFactorEnabled) {
      throw new ConflictException('Two-factor authentication is already enabled.');
    }

    const secret = this.readSecret(user);
    if (!secret) {
      throw new BadRequestException('Two-factor setup expired. Start again.');
    }
    if (!verifyTotp(code, secret)) {
      throw new UnauthorizedException('Invalid authentication code.');
    }

    const recoveryCodes = Array.from({ length: RECOVERY_CODE_COUNT }, () => generateRecoveryCode());
    const recoveryCodeHashes = await Promise.all(recoveryCodes.map(hashRecoveryCode));
    const updated = await this.prisma.adminUser.update({
      where: { id: user.id },
      data: { twoFactorEnabled: true, recoveryCodeHashes },
    });

    return { admin: toPublicAdmin(updated), recoveryCodes };
  }

  /** Re-authenticates with the password before removing the second factor. */
  async disableTwoFactor(userId: string, password: string): Promise<PublicAdmin> {
    const user = await this.prisma.adminUser.findUnique({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }
    if (!(await this.verifyPassword(user.passwordHash, password))) {
      throw new UnauthorizedException('Invalid password.');
    }

    const updated = await this.prisma.adminUser.update({
      where: { id: user.id },
      data: {
        twoFactorEnabled: false,
        totpSecretEncrypted: null,
        recoveryCodeHashes: [],
      },
    });

    return toPublicAdmin(updated);
  }

  /** Completes a login with a TOTP code and issues the session cookie token. */
  async completeTwoFactor(challengeToken: string, code: string): Promise<CompletedTwoFactorLogin> {
    const user = await this.challengeUser(challengeToken);
    const now = new Date();
    this.assertNotLocked(user, now);

    if (!user.twoFactorEnabled) {
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }

    const secret = this.readSecret(user);
    if (!secret || !verifyTotp(code, secret)) {
      throw await this.failedSecondFactor(user, now);
    }

    const updated = await this.finishLogin(user.id, now);
    return { admin: toPublicAdmin(updated), token: await this.signSession(updated) };
  }

  /** Completes a login with a single-use recovery code. */
  async completeRecovery(challengeToken: string, code: string): Promise<CompletedTwoFactorLogin> {
    const user = await this.challengeUser(challengeToken);
    const now = new Date();
    this.assertNotLocked(user, now);

    if (!user.twoFactorEnabled || user.recoveryCodeHashes.length === 0) {
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }

    const index = await findRecoveryCodeIndex(code, user.recoveryCodeHashes);
    if (index === -1) {
      throw await this.failedSecondFactor(user, now);
    }

    // Recovery codes are single-use: drop the matched hash in the same update
    // that records the successful login.
    const remaining = user.recoveryCodeHashes.filter((_, position) => position !== index);
    const updated = await this.prisma.adminUser.update({
      where: { id: user.id },
      data: {
        recoveryCodeHashes: remaining,
        failedLoginAttempts: 0,
        lockedUntil: null,
        lastLoginAt: now,
      },
    });

    return {
      admin: toPublicAdmin(updated),
      token: await this.signSession(updated),
      remainingRecoveryCodes: remaining.length,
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

  private async verifyChallengeToken(token: string): Promise<VerifiedChallenge> {
    let payload: VerifiedChallenge;
    try {
      payload = await this.jwt.verifyAsync<VerifiedChallenge>(token);
    } catch {
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }

    if (
      payload.purpose !== TWO_FACTOR_PURPOSE ||
      typeof payload.sub !== 'string' ||
      typeof payload.tv !== 'number'
    ) {
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }

    return payload;
  }

  /** Resolves a challenge token to its account, including revocation checks. */
  private async challengeUser(challengeToken: string): Promise<AdminUser> {
    const payload = await this.verifyChallengeToken(challengeToken);
    const user = await this.prisma.adminUser.findUnique({ where: { id: payload.sub } });

    if (!user || user.tokenVersion !== payload.tv) {
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }

    return user;
  }

  /** Decrypts the stored secret, or returns null when it is missing or invalid. */
  private readSecret(user: AdminUser): string | null {
    if (!user.totpSecretEncrypted) {
      return null;
    }

    try {
      return decryptTotpSecret(user.totpSecretEncrypted, this.encryptionKey);
    } catch {
      // A wrong key or a tampered value fails closed.
      return null;
    }
  }

  private assertNotLocked(user: AdminUser, now: Date): void {
    if (user.lockedUntil !== null && user.lockedUntil.getTime() > now.getTime()) {
      throw new HttpException(TOO_MANY_ATTEMPTS, HttpStatus.TOO_MANY_REQUESTS);
    }
  }

  /** Counts a bad second factor against the same lockout as a bad password. */
  private async failedSecondFactor(user: AdminUser, now: Date): Promise<HttpException> {
    const locked = await this.recordFailedAttempt(user, now);
    return locked
      ? new HttpException(TOO_MANY_ATTEMPTS, HttpStatus.TOO_MANY_REQUESTS)
      : new UnauthorizedException(INVALID_CREDENTIALS);
  }

  private async finishLogin(userId: string, now: Date): Promise<AdminUser> {
    return this.prisma.adminUser.update({
      where: { id: userId },
      data: { failedLoginAttempts: 0, lockedUntil: null, lastLoginAt: now },
    });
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
