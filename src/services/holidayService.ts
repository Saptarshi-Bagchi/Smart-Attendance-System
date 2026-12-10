import { ACTIVE_MOCK_CONFIG } from '../config/mockConfig.ts';

export type Holiday = { date: string; name: string };

export const HOLIDAYS: readonly Holiday[] = ACTIVE_MOCK_CONFIG.app.holidays;

export function localDateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function getHolidayName(date: Date | string): string | undefined {
  const parsed = typeof date === 'string' ? new Date(`${date}T12:00:00`) : date;
  if (Number.isNaN(parsed.getTime())) return undefined;
  if (parsed.getDay() === 0) return 'Sunday';
  return HOLIDAYS.find((holiday) => holiday.date === localDateKey(parsed))?.name;
}

export function isHolidayDate(date: Date | string) {
  return getHolidayName(date) !== undefined;
}
