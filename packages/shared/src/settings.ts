export interface CalendarSettings {
  openDays: number[]; // 0=Sun
  openTime: string; // HH:mm
  closeTime: string; // HH:mm
}

export interface AppSettings {
  calendar: CalendarSettings;
}

export const DEFAULT_CALENDAR_SETTINGS: CalendarSettings = {
  openDays: [1, 2, 3, 4, 5, 6],
  openTime: '09:00',
  closeTime: '21:00',
};

export const DEFAULT_APP_SETTINGS: AppSettings = {
  calendar: DEFAULT_CALENDAR_SETTINGS,
};
