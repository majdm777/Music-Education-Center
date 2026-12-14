import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import {
  SUBJECT_FIELD_LIMITS,
  SUBJECT_MAX_PAGE_SIZE,
  SUBJECT_TYPE_FILTERS,
  type SubjectTypeFilter,
} from '@mec/shared';
import { Trim } from '../../common/trim.decorator';

export class ListSubjectsQueryDto {
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(SUBJECT_FIELD_LIMITS.name)
  search?: string;

  @IsOptional()
  @IsIn(SUBJECT_TYPE_FILTERS)
  type?: SubjectTypeFilter;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(SUBJECT_MAX_PAGE_SIZE)
  pageSize?: number;
}
