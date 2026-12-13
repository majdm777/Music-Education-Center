import { IsBoolean, IsInt, IsNumber, IsOptional, Max, Min } from 'class-validator';
import { SUBJECT_FIELD_LIMITS } from '@mec/shared';
import { IsOptionalField } from '../../common/optional-field.decorator';

/**
 * The optional subject fields shared by the create and update payloads.
 * `name` and `type` live on each DTO because only create requires them.
 *
 * The prices and the active flag cannot be null, so they are only skipped when
 * absent. The session and lesson-minute fields accept `null` to clear them; an
 * omitted field stays as is.
 */
export abstract class SubjectFieldsDto {
  @IsOptionalField()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(SUBJECT_FIELD_LIMITS.price)
  groupPrice?: number;

  @IsOptionalField()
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

  @IsOptionalField()
  @IsBoolean()
  isActive?: boolean;
}
