import { IsString, MaxLength, MinLength } from 'class-validator';
import { Trim } from '../../common/trim.decorator';
import { StudentFieldsDto } from './student-fields.dto';

export class CreateStudentDto extends StudentFieldsDto {
  @Trim()
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  fullName!: string;
}
