'use client';

import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { AppSettings, TeacherSummary } from '@mec/shared';
import { Button, FormField, Select } from '@/components/ui';
import { cn } from '@/lib/utils';

interface Labels {
  today: string;
  day: string;
  week: string;
  previous: string;
  next: string;
  teacher: string;
  allTeachers: string;
  openHours: string;
  noSlots: string;
  closed: string;
}

interface Props {
  settings: AppSettings;
  teachers: TeacherSummary[];
  locale: string;
  labels: Labels;
}

type ViewMode = 'day' | 'week';

function startOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = (day + 6) % 7; // Monday start
  d.setDate(d.getDate() - diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function sameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function hoursBetween(openTime: string, closeTime: string): string[] {
  const [openHour] = openTime.split(':').map(Number);
  const [closeHour] = closeTime.split(':').map(Number);
  const hours: string[] = [];
  for (let h = openHour ?? 9; h < (closeHour ?? 21); h += 1) {
    hours.push(`${String(h).padStart(2, '0')}:00`);
  }
  return hours;
}

function formatDay(date: Date, locale: string): string {
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-LB' : 'en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

function formatTitle(date: Date, locale: string, mode: ViewMode): string {
  if (mode === 'day') {
    return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-LB' : 'en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(date);
  }
  const start = startOfWeek(date);
  const end = addDays(start, 6);
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-LB' : 'en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).formatRange(start, end);
}

export function CalendarView({ settings, teachers, locale, labels }: Props) {
  const [mode, setMode] = useState<ViewMode>('day'); // mobile-first default
  const [current, setCurrent] = useState(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    return now;
  });
  const [teacherId, setTeacherId] = useState('');
  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);
  const openDays = settings.calendar.openDays;
  const hours = hoursBetween(settings.calendar.openTime, settings.calendar.closeTime);
  const days = useMemo(() => {
    if (mode === 'day') return [current];
    const start = startOfWeek(current);
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [mode, current]);

  function move(delta: number) {
    setCurrent((d) => addDays(d, mode === 'day' ? delta : delta * 7));
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => move(-1)}
            aria-label={labels.previous}
          >
            <ChevronLeft aria-hidden="true" className="size-4 rtl:rotate-180" />
          </Button>
          <Button type="button" variant="outline" onClick={() => setCurrent(today)}>
            {labels.today}
          </Button>
          <Button type="button" variant="outline" onClick={() => move(1)} aria-label={labels.next}>
            <ChevronRight aria-hidden="true" className="size-4 rtl:rotate-180" />
          </Button>
          <h2 className="text-base font-semibold text-ink">{formatTitle(current, locale, mode)}</h2>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex rounded-md border border-line bg-white p-1">
            <button
              type="button"
              onClick={() => setMode('day')}
              className={cn(
                'rounded px-3 py-1.5 text-sm font-medium',
                mode === 'day' ? 'bg-brand-soft text-brand-ink' : 'text-ink-muted hover:text-ink',
              )}
            >
              {labels.day}
            </button>
            <button
              type="button"
              onClick={() => setMode('week')}
              className={cn(
                'rounded px-3 py-1.5 text-sm font-medium',
                mode === 'week' ? 'bg-brand-soft text-brand-ink' : 'text-ink-muted hover:text-ink',
              )}
            >
              {labels.week}
            </button>
          </div>
          <div className="w-full sm:w-auto sm:min-w-48">
            <FormField label={labels.teacher} id="calendar-teacher">
              <Select value={teacherId} onChange={(e) => setTeacherId(e.target.value)}>
                <option value="">{labels.allTeachers}</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.fullName}
                  </option>
                ))}
              </Select>
            </FormField>
          </div>
        </div>
      </div>
      <p className="text-sm text-ink-muted">
        {labels.openHours}: {settings.calendar.openTime}–{settings.calendar.closeTime}
      </p>
      <div className="overflow-x-auto rounded-card border border-line bg-white">
        <div className={cn('min-w-[640px]', mode === 'day' && 'min-w-[280px]')}>
          <div
            className={cn(
              'grid border-b border-line bg-surface-muted',
              mode === 'week'
                ? 'grid-cols-[72px_repeat(7,minmax(0,1fr))]'
                : 'grid-cols-[72px_minmax(0,1fr)]',
            )}
          >
            <div className="px-2 py-3" />
            {days.map((day) => {
              const isOpen = openDays.includes(day.getDay());
              const isToday = sameDay(day, today);
              return (
                <div
                  key={day.toISOString()}
                  className={cn(
                    'border-s border-line px-2 py-3 text-center text-sm',
                    isToday && 'bg-brand-soft/40',
                  )}
                >
                  <div className={cn('font-semibold', isToday ? 'text-brand-ink' : 'text-ink')}>
                    {formatDay(day, locale)}
                  </div>
                  {!isOpen ? <div className="text-xs text-ink-muted">{labels.closed}</div> : null}
                </div>
              );
            })}
          </div>
          {hours.map((hour) => (
            <div
              key={hour}
              className={cn(
                'grid border-b border-line last:border-b-0',
                mode === 'week'
                  ? 'grid-cols-[72px_repeat(7,minmax(0,1fr))]'
                  : 'grid-cols-[72px_minmax(0,1fr)]',
              )}
            >
              <div className="px-2 py-3 text-xs text-ink-muted">{hour}</div>
              {days.map((day) => {
                const isOpen = openDays.includes(day.getDay());
                return (
                  <div
                    key={`${day.toISOString()}-${hour}`}
                    className={cn(
                      'min-h-14 border-s border-line px-1 py-1',
                      !isOpen && 'bg-surface-muted/60',
                    )}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <p className="text-sm text-ink-muted">{labels.noSlots}</p>
    </div>
  );
}
