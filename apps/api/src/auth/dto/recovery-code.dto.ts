import { IsString, MaxLength, MinLength } from 'class-validator';

export class RecoveryCodeDto {
  @IsString()
  @MinLength(1)
  @MaxLength(4096)
  challengeToken!: string;

  // Normalized in the service, so spaces and dashes are accepted here.
  @IsString()
  @MinLength(8)
  @MaxLength(32)
  code!: string;
}
