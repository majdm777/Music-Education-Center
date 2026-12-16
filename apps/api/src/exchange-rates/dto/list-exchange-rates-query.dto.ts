import { EXCHANGE_RATE_DEFAULT_PAGE_SIZE, EXCHANGE_RATE_MAX_PAGE_SIZE } from '@mec/shared';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

export class ListExchangeRatesQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(EXCHANGE_RATE_MAX_PAGE_SIZE)
  pageSize?: number = EXCHANGE_RATE_DEFAULT_PAGE_SIZE;
}
