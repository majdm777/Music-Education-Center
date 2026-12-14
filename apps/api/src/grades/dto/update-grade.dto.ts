import { IsNumber, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';
import { GRADE_FIELD_LIMITS } from '@mec/shared';
import { IsOptionalField } from '../../common/optional-field.decorator';
import { Trim } from '../../common/trim.decorator';
import { GradeFieldsDto } from './grade-fields.dto';

/**
 * Every field is optional: the form sends the full record, but a partial patch
 * is valid too. `null` is rejected for the name, rate, order and active flag.
 */
export class UpdateGradeDto extends GradeFieldsDto {
  @IsOptionalField()
  @Trim()
  @IsString()
  @MinLength(1)
  @MaxLength(GRADE_FIELD_LIMITS.name)
  name?: string;

  @IsOptionalField()
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(GRADE_FIELD_LIMITS.rateMin)
  @Max(GRADE_FIELD_LIMITS.rateMax)
  rate?: number;
}
