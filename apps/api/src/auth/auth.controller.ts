import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { AdminUser } from '@prisma/client';
import type { Response } from 'express';
import { AuthService, type TwoFactorSetupResult } from './auth.service';
import { toPublicAdmin, type AdminRequest, type PublicAdmin } from './auth.types';
import { CurrentAdmin } from './current-admin.decorator';
import { CompleteTwoFactorDto } from './dto/complete-two-factor.dto';
import { DisableTwoFactorDto } from './dto/disable-two-factor.dto';
import { EnableTwoFactorDto } from './dto/enable-two-factor.dto';
import { LoginDto } from './dto/login.dto';
import { RecoveryCodeDto } from './dto/recovery-code.dto';
import {
  SESSION_COOKIE,
  clearedSessionCookieOptions,
  isSecureRequest,
  sessionCookieOptions,
} from './session';
import { SessionGuard } from './session.guard';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  /**
   * Login is throttled harder than the global default so password guessing is
   * expensive before the per-account lockout kicks in.
   */
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async login(
    @Body() dto: LoginDto,
    @Req() request: AdminRequest,
    @Res({ passthrough: true }) response: Response,
  ): Promise<
    | { admin: ReturnType<typeof toPublicAdmin> }
    | { twoFactorRequired: true; challengeToken: string }
  > {
    const result = await this.auth.login(dto.email, dto.password);

    if (result.status === 'two_factor_required') {
      return { twoFactorRequired: true, challengeToken: result.challengeToken };
    }

    this.setSessionCookie(request, response, result.token);
    return { admin: result.admin };
  }

  /** Used by the web app on every admin page render to protect the route. */
  @Get('session')
  @UseGuards(SessionGuard)
  session(@CurrentAdmin() admin: AdminUser): { admin: ReturnType<typeof toPublicAdmin> } {
    return { admin: toPublicAdmin(admin) };
  }

  /**
   * Clears this browser's cookie. It does not bump `tokenVersion`, because
   * signing out on one device must not sign out the others.
   */
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  logout(@Req() request: AdminRequest, @Res({ passthrough: true }) response: Response): void {
    response.clearCookie(SESSION_COOKIE, clearedSessionCookieOptions(isSecureRequest(request)));
  }

  /** Starts enrolment: stores an encrypted pending secret and returns its URI. */
  @Post('2fa/setup')
  @UseGuards(SessionGuard)
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  startTwoFactorSetup(@CurrentAdmin() admin: AdminUser): Promise<TwoFactorSetupResult> {
    return this.auth.startTwoFactorSetup(admin);
  }

  /** Confirms the pending secret and returns the recovery codes exactly once. */
  @Post('2fa/enable')
  @UseGuards(SessionGuard)
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  enableTwoFactor(
    @CurrentAdmin() admin: AdminUser,
    @Body() dto: EnableTwoFactorDto,
  ): ReturnType<AuthService['enableTwoFactor']> {
    return this.auth.enableTwoFactor(admin, dto.code);
  }

  /** Removes the second factor after re-checking the account password. */
  @Post('2fa/disable')
  @UseGuards(SessionGuard)
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async disableTwoFactor(
    @CurrentAdmin() admin: AdminUser,
    @Body() dto: DisableTwoFactorDto,
  ): Promise<{ admin: PublicAdmin }> {
    return { admin: await this.auth.disableTwoFactor(admin.id, dto.password) };
  }

  /** Second login step: a live TOTP code exchanges the challenge for a session. */
  @Post('2fa/verify')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async verifyTwoFactor(
    @Body() dto: CompleteTwoFactorDto,
    @Req() request: AdminRequest,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ admin: PublicAdmin }> {
    const result = await this.auth.completeTwoFactor(dto.challengeToken, dto.code);
    this.setSessionCookie(request, response, result.token);
    return { admin: result.admin };
  }

  /** Second login step: a single-use recovery code exchanges the challenge. */
  @Post('recovery')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async recover(
    @Body() dto: RecoveryCodeDto,
    @Req() request: AdminRequest,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ admin: PublicAdmin; remainingRecoveryCodes: number | undefined }> {
    const result = await this.auth.completeRecovery(dto.challengeToken, dto.code);
    this.setSessionCookie(request, response, result.token);
    return { admin: result.admin, remainingRecoveryCodes: result.remainingRecoveryCodes };
  }

  private setSessionCookie(request: AdminRequest, response: Response, token: string): void {
    response.cookie(SESSION_COOKIE, token, sessionCookieOptions(isSecureRequest(request)));
  }
}
