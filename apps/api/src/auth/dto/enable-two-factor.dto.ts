import { Matches } from 'class-validator';

export class EnableTwoFactorDto {
  @Matches(/^\d{6}$/, { message: 'code must be the 6-digit authenticator code' })
  code!: string;
}
