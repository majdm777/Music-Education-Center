import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import {
  STUDENT_MAX_PAGE_SIZE,
  STUDENT_STATUS_FILTERS,
  type StudentStatusFilter,
} from '@mec/shared';
import { Trim } from '../../common/trim.decorator';

export class ListStudentsQueryDto {
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(120)
  search?: string;

  @IsOptional()
  @IsIn(STUDENT_STATUS_FILTERS)
  status?: StudentStatusFilter;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(STUDENT_MAX_PAGE_SIZE)
  pageSize?: number;
}
