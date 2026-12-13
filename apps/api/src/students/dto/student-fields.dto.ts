import { Transform } from 'class-transformer';
import { IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { Trim } from '../../common/trim.decorator';

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * The optional student fields shared by the create and update payloads.
 * `fullName` lives on each DTO because only create requires it.
 */
export abstract class StudentFieldsDto {
  // A calendar date with no time. The service checks that the day exists and
  // is not in the future.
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
