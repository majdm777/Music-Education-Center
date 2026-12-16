import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import type { AppSettings } from '@mec/shared';
import { SessionGuard } from '../auth/session.guard';
import { UpdateSettingsDto } from './dto/update-settings.dto';
import { SettingsService } from './settings.service';

@Controller('settings')
@UseGuards(SessionGuard)
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}

  @Get()
  get(): Promise<AppSettings> {
    return this.settings.get();
  }

  @Patch()
  update(@Body() dto: UpdateSettingsDto): Promise<AppSettings> {
    if (dto.calendar) {
      return this.settings.updateCalendar(dto.calendar);
    }
    return this.settings.get();
  }
}
