import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';
import { Trim } from '../../common/trim.decorator';

/**
 * The optional teacher fields shared by the create and update payloads.
 * `fullName` lives on each DTO because only create requires it.
 */
export abstract class TeacherFieldsDto {
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(30)
  phone?: string | null;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(2000)
  payNotes?: string | null;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
