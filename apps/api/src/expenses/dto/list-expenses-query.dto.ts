import {
  EXPENSE_CATEGORIES,
  EXPENSE_DEFAULT_PAGE_SIZE,
  EXPENSE_MAX_PAGE_SIZE,
  EXPENSE_STATUS_FILTERS,
} from '@mec/shared';
import type { ExpenseCategory, ExpenseStatusFilter } from '@mec/shared';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';

export class ListExpensesQueryDto {
  @IsOptional()
  @IsIn(EXPENSE_STATUS_FILTERS)
  status?: ExpenseStatusFilter = 'active';

  @IsOptional()
  @IsIn(EXPENSE_CATEGORIES)
  category?: ExpenseCategory;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(EXPENSE_MAX_PAGE_SIZE)
  pageSize?: number = EXPENSE_DEFAULT_PAGE_SIZE;
}
