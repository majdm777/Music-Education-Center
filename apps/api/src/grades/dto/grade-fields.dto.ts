import { IsBoolean, IsInt, Max, Min } from 'class-validator';
import { GRADE_FIELD_LIMITS } from '@mec/shared';
import { IsOptionalField } from '../../common/optional-field.decorator';

/**
 * The optional grade fields shared by the create and update payloads.
 * `name` and `rate` live on each DTO because only create requires them.
 *
 * The sort order and active flag cannot be null, so they are only skipped when
 * absent; an explicit `null` fails validation instead of reaching Prisma.
 */
export abstract class GradeFieldsDto {
  @IsOptionalField()
  @IsInt()
  @Min(GRADE_FIELD_LIMITS.sortOrderMin)
  @Max(GRADE_FIELD_LIMITS.sortOrderMax)
  sortOrder?: number;

  @IsOptionalField()
  @IsBoolean()
  isActive?: boolean;
}
