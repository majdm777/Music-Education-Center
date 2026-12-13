import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import type { SubjectDetailResponse, SubjectListResponse } from '@mec/shared';
import { SessionGuard } from '../auth/session.guard';
import { CreateSubjectDto } from './dto/create-subject.dto';
import { ListSubjectsQueryDto } from './dto/list-subjects-query.dto';
import { UpdateSubjectDto } from './dto/update-subject.dto';
import { SubjectsService } from './subjects.service';

@Controller('subjects')
@UseGuards(SessionGuard)
export class SubjectsController {
  constructor(private readonly subjects: SubjectsService) {}

  @Get()
  list(@Query() query: ListSubjectsQueryDto): Promise<SubjectListResponse> {
    return this.subjects.list(query);
  }

  @Post()
  async create(@Body() dto: CreateSubjectDto): Promise<SubjectDetailResponse> {
    return { subject: await this.subjects.create(dto) };
  }

  @Get(':id')
  async get(@Param('id') id: string): Promise<SubjectDetailResponse> {
    return { subject: await this.subjects.get(id) };
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateSubjectDto,
  ): Promise<SubjectDetailResponse> {
    return { subject: await this.subjects.update(id, dto) };
  }
}
