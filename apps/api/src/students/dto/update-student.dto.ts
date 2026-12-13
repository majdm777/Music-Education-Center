import { Transform } from 'class-transformer';
import { IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { Trim } from '../../common/trim.decorator';

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Every field is optional: the form sends the full record, but a partial patch
 * is valid too. `null` clears an optional value; an omitted field stays as is.
 */
export class UpdateStudentDto {
  @IsOptional()
  @Trim()
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  fullName?: string;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (value === '' ? null : value))
  @IsString()
  @Matches(DATE_ONLY, { message: 'birthDate must use YYYY-MM-DD' })
  birthDate?: string | null;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(30)
  phone?: string | null;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(120)
  parentName?: string | null;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(30)
  parentPhone?: string | null;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(120)
  school?: string | null;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(2000)
  notes?: string | null;
}
