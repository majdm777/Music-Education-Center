import { IsString, MaxLength, MinLength } from 'class-validator';

export class DisableTwoFactorDto {
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  password!: string;
}
