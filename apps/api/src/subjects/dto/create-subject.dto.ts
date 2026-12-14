import { IsIn, IsString, MaxLength, MinLength } from 'class-validator';
import { SUBJECT_FIELD_LIMITS, SUBJECT_TYPES, type SubjectType } from '@mec/shared';
import { Trim } from '../../common/trim.decorator';
import { SubjectFieldsDto } from './subject-fields.dto';

/**
 * The prices are optional on the shared base so a patch can change one of
 * them; create requires both, which the service checks before writing.
 */
export class CreateSubjectDto extends SubjectFieldsDto {
  @Trim()
  @IsString()
  @MinLength(1)
  @MaxLength(SUBJECT_FIELD_LIMITS.name)
  name!: string;

  @IsIn(SUBJECT_TYPES)
  type!: SubjectType;
}
