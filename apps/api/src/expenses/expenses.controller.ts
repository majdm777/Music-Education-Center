import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import type { ExpenseDetailResponse, ExpenseListResponse } from '@mec/shared';
import { SessionGuard } from '../auth/session.guard';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { ListExpensesQueryDto } from './dto/list-expenses-query.dto';
import { UpdateExpenseDto } from './dto/update-expense.dto';
import { ExpensesService } from './expenses.service';

@Controller('expenses')
@UseGuards(SessionGuard)
export class ExpensesController {
  constructor(private readonly expenses: ExpensesService) {}

  @Get()
  list(@Query() query: ListExpensesQueryDto): Promise<ExpenseListResponse> {
    return this.expenses.list(query);
  }

  @Post()
  async create(@Body() dto: CreateExpenseDto): Promise<ExpenseDetailResponse> {
    return { expense: await this.expenses.create(dto) };
  }

  @Get(':id')
  async get(@Param('id') id: string): Promise<ExpenseDetailResponse> {
    return { expense: await this.expenses.get(id) };
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateExpenseDto,
  ): Promise<ExpenseDetailResponse> {
    return { expense: await this.expenses.update(id, dto) };
  }

  @Post(':id/void')
  async void(@Param('id') id: string): Promise<ExpenseDetailResponse> {
    return { expense: await this.expenses.void(id) };
  }
}
