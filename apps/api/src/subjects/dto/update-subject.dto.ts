import { IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { SUBJECT_FIELD_LIMITS, SUBJECT_TYPES, type SubjectType } from '@mec/shared';
import { Trim } from '../../common/trim.decorator';
import { SubjectFieldsDto } from './subject-fields.dto';

/**
 * Every field is optional: the form sends the full record, but a partial patch
 * is valid too. The service merges the patch with the stored subject before
 * checking the cross-field rules.
 */
export class UpdateSubjectDto extends SubjectFieldsDto {
  @IsOptional()
  @Trim()
  @IsString()
  @MinLength(1)
  @MaxLength(SUBJECT_FIELD_LIMITS.name)
  name?: string;

  @IsOptional()
  @IsIn(SUBJECT_TYPES)
  type?: SubjectType;
}
