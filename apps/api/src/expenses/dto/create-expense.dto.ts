import { CURRENCIES, EXPENSE_CATEGORIES, EXPENSE_FIELD_LIMITS } from '@mec/shared';
import type { Currency, ExpenseCategory } from '@mec/shared';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Trim } from '../../common/trim.decorator';

export class CreateExpenseDto {
  @IsIn(EXPENSE_CATEGORIES)
  category!: ExpenseCategory;

  @Trim()
  @IsString()
  @MaxLength(EXPENSE_FIELD_LIMITS.description)
  description!: string;

  @IsDateString({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  date!: string;

  @IsOptional()
  @IsString()
  teacherId?: string | null;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(EXPENSE_FIELD_LIMITS.notes)
  notes?: string | null;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(EXPENSE_FIELD_LIMITS.amountMin)
  @Max(EXPENSE_FIELD_LIMITS.amountMax)
  amount!: number;

  @IsIn(CURRENCIES)
  currency!: Currency;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(EXPENSE_FIELD_LIMITS.lbpPerUsdMin)
  @Max(EXPENSE_FIELD_LIMITS.lbpPerUsdMax)
  lbpPerUsd!: number;
}
