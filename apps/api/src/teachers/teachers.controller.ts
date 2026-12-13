import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import type { TeacherDetailResponse, TeacherListResponse } from '@mec/shared';
import { SessionGuard } from '../auth/session.guard';
import { CreateTeacherDto } from './dto/create-teacher.dto';
import { ListTeachersQueryDto } from './dto/list-teachers-query.dto';
import { UpdateTeacherDto } from './dto/update-teacher.dto';
import { TeachersService } from './teachers.service';

@Controller('teachers')
@UseGuards(SessionGuard)
export class TeachersController {
  constructor(private readonly teachers: TeachersService) {}

  @Get()
  list(@Query() query: ListTeachersQueryDto): Promise<TeacherListResponse> {
    return this.teachers.list(query);
  }

  @Post()
  async create(@Body() dto: CreateTeacherDto): Promise<TeacherDetailResponse> {
    return { teacher: await this.teachers.create(dto) };
  }

  @Get(':id')
  async get(@Param('id') id: string): Promise<TeacherDetailResponse> {
    return { teacher: await this.teachers.get(id) };
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateTeacherDto,
  ): Promise<TeacherDetailResponse> {
    return { teacher: await this.teachers.update(id, dto) };
  }
}
