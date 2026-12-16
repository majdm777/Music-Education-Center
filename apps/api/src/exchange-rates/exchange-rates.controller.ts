import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import type { ExchangeRateDetailResponse, ExchangeRateListResponse } from '@mec/shared';
import { SessionGuard } from '../auth/session.guard';
import { CreateExchangeRateDto } from './dto/create-exchange-rate.dto';
import { ListExchangeRatesQueryDto } from './dto/list-exchange-rates-query.dto';
import { UpdateExchangeRateDto } from './dto/update-exchange-rate.dto';
import { ExchangeRatesService } from './exchange-rates.service';

@Controller('exchange-rates')
@UseGuards(SessionGuard)
export class ExchangeRatesController {
  constructor(private readonly exchangeRates: ExchangeRatesService) {}

  @Get()
  list(@Query() query: ListExchangeRatesQueryDto): Promise<ExchangeRateListResponse> {
    return this.exchangeRates.list(query);
  }

  @Post()
  async create(@Body() dto: CreateExchangeRateDto): Promise<ExchangeRateDetailResponse> {
    return { rate: await this.exchangeRates.create(dto) };
  }

  @Get(':id')
  async get(@Param('id') id: string): Promise<ExchangeRateDetailResponse> {
    return { rate: await this.exchangeRates.get(id) };
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateExchangeRateDto,
  ): Promise<ExchangeRateDetailResponse> {
    return { rate: await this.exchangeRates.update(id, dto) };
  }
}
