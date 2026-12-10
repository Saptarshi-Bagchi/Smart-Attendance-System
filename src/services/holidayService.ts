export type Holiday = { date: string; name: string };

// 2026 Indian observances used by the mock academic calendar. Valmiki Jayanti
// is included as a regional/restricted closure for this sample institution.
export const HOLIDAYS: readonly Holiday[] = [
  { date: '2026-08-15', name: 'Independence Day' },
  { date: '2026-10-02', name: 'Gandhi Jayanti' },
  { date: '2026-10-20', name: 'Dussehra' },
  { date: '2026-10-26', name: 'Maharishi Valmiki Jayanti' },
  { date: '2026-11-08', name: 'Diwali' },
  { date: '2026-12-25', name: 'Christmas' },
];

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
