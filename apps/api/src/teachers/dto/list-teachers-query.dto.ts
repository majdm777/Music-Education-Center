import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import {
  TEACHER_MAX_PAGE_SIZE,
  TEACHER_STATUS_FILTERS,
  type TeacherStatusFilter,
} from '@mec/shared';
import { Trim } from '../../common/trim.decorator';

export class ListTeachersQueryDto {
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(120)
  search?: string;

  @IsOptional()
  @IsIn(TEACHER_STATUS_FILTERS)
  status?: TeacherStatusFilter;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(TEACHER_MAX_PAGE_SIZE)
  pageSize?: number;
}
