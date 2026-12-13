import { IsString, MaxLength, MinLength } from 'class-validator';
import { Trim } from '../../common/trim.decorator';
import { TeacherFieldsDto } from './teacher-fields.dto';

export class CreateTeacherDto extends TeacherFieldsDto {
  @Trim()
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  fullName!: string;
}
