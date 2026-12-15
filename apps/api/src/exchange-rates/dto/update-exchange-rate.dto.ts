import { EXCHANGE_RATE_FIELD_LIMITS } from '@mec/shared';
import { Type } from 'class-transformer';
import { IsDateString, IsNumber, IsOptional, Matches, Max, Min } from 'class-validator';

export class UpdateExchangeRateDto {
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(EXCHANGE_RATE_FIELD_LIMITS.lbpPerUsdMin)
  @Max(EXCHANGE_RATE_FIELD_LIMITS.lbpPerUsdMax)
  lbpPerUsd?: number;

  @IsOptional()
  @IsDateString({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  effectiveDate?: string;
}
