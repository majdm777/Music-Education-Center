import { BadRequestException, Injectable } from '@nestjs/common';
import { DEFAULT_APP_SETTINGS, type AppSettings, type CalendarSettings } from '@mec/shared';
import { PrismaService } from '../prisma/prisma.service';

const CALENDAR_KEYS = {
  openDays: 'calendar.openDays',
  openTime: 'calendar.openTime',
  closeTime: 'calendar.closeTime',
} as const;

@Injectable()
export class SettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async get(): Promise<AppSettings> {
    const rows = await this.prisma.setting.findMany({
      where: { key: { in: Object.values(CALENDAR_KEYS) } },
    });
    const map = new Map(rows.map((r) => [r.key, r.value]));

    const openDaysRaw = map.get(CALENDAR_KEYS.openDays);
    const openTimeRaw = map.get(CALENDAR_KEYS.openTime);
    const closeTimeRaw = map.get(CALENDAR_KEYS.closeTime);

    const openDays = Array.isArray(openDaysRaw)
      ? openDaysRaw.filter(
          (v): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 6,
        )
      : DEFAULT_APP_SETTINGS.calendar.openDays;
    const openTime =
      typeof openTimeRaw === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(openTimeRaw)
        ? openTimeRaw
        : DEFAULT_APP_SETTINGS.calendar.openTime;
    const closeTime =
      typeof closeTimeRaw === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(closeTimeRaw)
        ? closeTimeRaw
        : DEFAULT_APP_SETTINGS.calendar.closeTime;

    const calendar: CalendarSettings = {
      openDays:
        openDays.length > 0
          ? [...new Set(openDays)].sort((a, b) => a - b)
          : DEFAULT_APP_SETTINGS.calendar.openDays,
      openTime,
      closeTime,
    };
    if (calendar.openTime >= calendar.closeTime) {
      calendar.openTime = DEFAULT_APP_SETTINGS.calendar.openTime;
      calendar.closeTime = DEFAULT_APP_SETTINGS.calendar.closeTime;
    }

    return { calendar };
  }

  async updateCalendar(input: Partial<CalendarSettings>): Promise<AppSettings> {
    const current = await this.get();
    const next: CalendarSettings = {
      openDays: input.openDays ?? current.calendar.openDays,
      openTime: input.openTime ?? current.calendar.openTime,
      closeTime: input.closeTime ?? current.calendar.closeTime,
    };
    next.openDays = [...new Set(next.openDays)].sort((a, b) => a - b);
    if (next.openDays.length === 0) {
      throw new BadRequestException('At least one open day is required.');
    }
    if (next.openTime >= next.closeTime) {
      throw new BadRequestException('Open time must be before close time.');
    }

    await this.prisma.$transaction([
      this.prisma.setting.upsert({
        where: { key: CALENDAR_KEYS.openDays },
        update: { value: next.openDays },
        create: { key: CALENDAR_KEYS.openDays, value: next.openDays },
      }),
      this.prisma.setting.upsert({
        where: { key: CALENDAR_KEYS.openTime },
        update: { value: next.openTime },
        create: { key: CALENDAR_KEYS.openTime, value: next.openTime },
      }),
      this.prisma.setting.upsert({
        where: { key: CALENDAR_KEYS.closeTime },
        update: { value: next.closeTime },
        create: { key: CALENDAR_KEYS.closeTime, value: next.closeTime },
      }),
    ]);

    return this.get();
  }
}
