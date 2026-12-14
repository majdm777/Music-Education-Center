import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import type { GradeDetailResponse, GradeListResponse } from '@mec/shared';
import { SessionGuard } from '../auth/session.guard';
import { CreateGradeDto } from './dto/create-grade.dto';
import { ListGradesQueryDto } from './dto/list-grades-query.dto';
import { UpdateGradeDto } from './dto/update-grade.dto';
import { GradesService } from './grades.service';

@Controller('grades')
@UseGuards(SessionGuard)
export class GradesController {
  constructor(private readonly grades: GradesService) {}

  @Get()
  list(@Query() query: ListGradesQueryDto): Promise<GradeListResponse> {
    return this.grades.list(query);
  }

  @Post()
  async create(@Body() dto: CreateGradeDto): Promise<GradeDetailResponse> {
    return { grade: await this.grades.create(dto) };
  }

  @Get(':id')
  async get(@Param('id') id: string): Promise<GradeDetailResponse> {
    return { grade: await this.grades.get(id) };
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() dto: UpdateGradeDto): Promise<GradeDetailResponse> {
    return { grade: await this.grades.update(id, dto) };
  }
}
