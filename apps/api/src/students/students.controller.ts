import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import type { StudentDetailResponse, StudentListResponse } from '@mec/shared';
import { SessionGuard } from '../auth/session.guard';
import { CreateStudentDto } from './dto/create-student.dto';
import { ListStudentsQueryDto } from './dto/list-students-query.dto';
import { UpdateStudentDto } from './dto/update-student.dto';
import { StudentsService } from './students.service';

@Controller('students')
@UseGuards(SessionGuard)
export class StudentsController {
  constructor(private readonly students: StudentsService) {}

  @Get()
  list(@Query() query: ListStudentsQueryDto): Promise<StudentListResponse> {
    return this.students.list(query);
  }

  @Post()
  async create(@Body() dto: CreateStudentDto): Promise<StudentDetailResponse> {
    return { student: await this.students.create(dto) };
  }

  @Get(':id')
  async get(@Param('id') id: string): Promise<StudentDetailResponse> {
    return { student: await this.students.get(id) };
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateStudentDto,
  ): Promise<StudentDetailResponse> {
    return { student: await this.students.update(id, dto) };
  }

  @Post(':id/archive')
  @HttpCode(HttpStatus.OK)
  async archive(@Param('id') id: string): Promise<StudentDetailResponse> {
    return { student: await this.students.setArchived(id, true) };
  }

  @Post(':id/restore')
  @HttpCode(HttpStatus.OK)
  async restore(@Param('id') id: string): Promise<StudentDetailResponse> {
    return { student: await this.students.setArchived(id, false) };
  }
}
