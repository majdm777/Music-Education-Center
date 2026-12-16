import { EXCHANGE_RATE_FIELD_LIMITS } from '@mec/shared';
import { Type } from 'class-transformer';
import { IsDateString, IsNumber, Matches, Max, Min } from 'class-validator';

export class CreateExchangeRateDto {
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(EXCHANGE_RATE_FIELD_LIMITS.lbpPerUsdMin)
  @Max(EXCHANGE_RATE_FIELD_LIMITS.lbpPerUsdMax)
  lbpPerUsd!: number;

  // Date-only value (YYYY-MM-DD). IsDateString accepts ISO formats; the regex
  // pins it to a calendar date so we don't store a time-of-day by accident.
  @IsDateString({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  effectiveDate!: string;
}
