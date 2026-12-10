import { Transform } from 'class-transformer';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  // Trim before validation so a pasted address with a stray leading or
  // trailing space still signs in instead of failing `@IsEmail`.
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsEmail()
  @MaxLength(254)
  email!: string;

  // The seed enforces 12 characters, but login must accept any stored password
  // so an older account is never locked out by a newer policy.
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  password!: string;
}
