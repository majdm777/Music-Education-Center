import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import {
  GRADE_FIELD_LIMITS,
  GRADE_MAX_PAGE_SIZE,
  GRADE_STATUS_FILTERS,
  type GradeStatusFilter,
} from '@mec/shared';
import { Trim } from '../../common/trim.decorator';

export class ListGradesQueryDto {
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(GRADE_FIELD_LIMITS.name)
  search?: string;

  @IsOptional()
  @IsIn(GRADE_STATUS_FILTERS)
  status?: GradeStatusFilter;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(GRADE_MAX_PAGE_SIZE)
  pageSize?: number;
}
