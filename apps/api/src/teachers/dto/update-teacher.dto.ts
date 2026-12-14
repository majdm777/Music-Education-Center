import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { Trim } from '../../common/trim.decorator';
import { TeacherFieldsDto } from './teacher-fields.dto';

/**
 * Every field is optional: the form sends the full record, but a partial patch
 * is valid too. `null` clears an optional value; an omitted field stays as is.
 */
export class UpdateTeacherDto extends TeacherFieldsDto {
  @IsOptional()
  @Trim()
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  fullName?: string;
}
