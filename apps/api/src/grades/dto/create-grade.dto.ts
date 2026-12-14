import { IsNumber, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';
import { GRADE_FIELD_LIMITS } from '@mec/shared';
import { Trim } from '../../common/trim.decorator';
import { GradeFieldsDto } from './grade-fields.dto';

export class CreateGradeDto extends GradeFieldsDto {
  @Trim()
  @IsString()
  @MinLength(1)
  @MaxLength(GRADE_FIELD_LIMITS.name)
  name!: string;

  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(GRADE_FIELD_LIMITS.rateMin)
  @Max(GRADE_FIELD_LIMITS.rateMax)
  rate!: number;
}
