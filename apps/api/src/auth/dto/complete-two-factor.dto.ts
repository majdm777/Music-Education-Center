import { IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class CompleteTwoFactorDto {
  @IsString()
  @MinLength(1)
  @MaxLength(4096)
  challengeToken!: string;

  @Matches(/^\d{6}$/, { message: 'code must be the 6-digit authenticator code' })
  code!: string;
}
