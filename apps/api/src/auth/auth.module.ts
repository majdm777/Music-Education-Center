import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { loadApiEnv } from '@mec/shared';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JWT_AUDIENCE, JWT_ISSUER, SESSION_TTL_SECONDS } from './session';
import { SessionGuard } from './session.guard';
import { TOTP_ENCRYPTION_KEY } from './two-factor';

@Module({
  imports: [
    JwtModule.registerAsync({
      // The environment is validated at bootstrap; reading it here keeps the
      // secret in one place and fails loudly if a test imports the module
      // without it.
      useFactory: () => ({
        secret: loadApiEnv().JWT_SECRET,
        signOptions: {
          expiresIn: SESSION_TTL_SECONDS,
          algorithm: 'HS256',
          issuer: JWT_ISSUER,
          audience: JWT_AUDIENCE,
        },
        verifyOptions: {
          algorithms: ['HS256'],
          issuer: JWT_ISSUER,
          audience: JWT_AUDIENCE,
        },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    SessionGuard,
    {
      provide: TOTP_ENCRYPTION_KEY,
      // Decoded once at startup; the environment schema already checked that it
      // is exactly 32 bytes of base64.
      useFactory: () => Buffer.from(loadApiEnv().TOTP_ENCRYPTION_KEY, 'base64'),
    },
  ],
  exports: [AuthService, SessionGuard],
})
export class AuthModule {}
