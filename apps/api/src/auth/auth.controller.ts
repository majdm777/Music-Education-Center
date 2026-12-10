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
import { AuthService } from './auth.service';
import { toPublicAdmin, type AdminRequest } from './auth.types';
import { CurrentAdmin } from './current-admin.decorator';
import { LoginDto } from './dto/login.dto';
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

    response.cookie(SESSION_COOKIE, result.token, sessionCookieOptions(isSecureRequest(request)));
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
}
