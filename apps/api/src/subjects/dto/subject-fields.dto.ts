import { IsBoolean, IsInt, IsNumber, IsOptional, Max, Min } from 'class-validator';
import { SUBJECT_FIELD_LIMITS } from '@mec/shared';

/**
 * The optional subject fields shared by the create and update payloads.
 * `name`, `type` and the two prices live on each DTO because only create
 * requires them.
 *
 * `null` clears an optional number; an omitted field stays as is.
 */
export abstract class SubjectFieldsDto {
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(SUBJECT_FIELD_LIMITS.price)
  groupPrice?: number;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(SUBJECT_FIELD_LIMITS.price)
  oneOnOnePrice?: number;

  // The service forces this to null for education subjects, matching the
  // database constraint that only music subjects carry a session allowance.
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(SUBJECT_FIELD_LIMITS.monthlySessions)
  monthlySessions?: number | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(SUBJECT_FIELD_LIMITS.lessonMinutes)
  groupMinutes?: number | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(SUBJECT_FIELD_LIMITS.lessonMinutes)
  oneOnOneMinutes?: number | null;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
