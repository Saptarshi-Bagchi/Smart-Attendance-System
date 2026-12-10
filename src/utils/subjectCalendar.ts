import { getHolidayName, localDateKey } from '../services/holidayService.ts';
import { getSubjectFirstClassDate, type AttendanceRecord, type AttendanceStatus } from '../services/dashboardService.ts';
import { getRoutineForSection, routineDayForDate } from '../services/routineService.ts';

export type SubjectCalendarState = 'present' | 'absent' | 'holiday' | 'no-class' | 'upcoming' | 'not-started' | 'missing-record';

export function getSubjectCalendarState(date: Date, subjectCode: string, section: string, records: AttendanceRecord[], now = new Date()) {
  const key = localDateKey(date);
  const holiday = getHolidayName(date);
  if (holiday) return { state: 'holiday' as const, label: 'Holiday', detail: holiday, status: undefined, records: [] as AttendanceRecord[] };
  if (key > localDateKey(now)) return { state: 'upcoming' as const, label: 'Upcoming', detail: '', status: undefined, records: [] as AttendanceRecord[] };
  if (key < getSubjectFirstClassDate(section, subjectCode, now)) return { state: 'not-started' as const, label: 'Not started', detail: '', status: undefined, records: [] as AttendanceRecord[] };

  const day = routineDayForDate(date);
  const scheduled = getRoutineForSection(section).some((slot) => slot.subjectCode === subjectCode && slot.day === day);
  if (!scheduled) return { state: 'no-class' as const, label: 'No class', detail: '', status: undefined, records: [] as AttendanceRecord[] };

  const dayRecords = records.filter((record) => record.date === key);
  if (!dayRecords.length) return { state: 'missing-record' as const, label: 'Missing record', detail: '', status: undefined, records: dayRecords };
  const status: AttendanceStatus = dayRecords[0].status;
  return { state: status === 'Present' ? 'present' as const : 'absent' as const, label: status, detail: '', status, records: dayRecords };
}

export function getSubjectMonthTotals(year: number, month: number, subjectCode: string, section: string, records: AttendanceRecord[], now = new Date()) {
  let present = 0;
  let absent = 0;
  let holidays = 0;
  const days = new Date(year, month + 1, 0).getDate();
  for (let day = 1; day <= days; day += 1) {
    const date = new Date(year, month, day, 12);
    const classification = getSubjectCalendarState(date, subjectCode, section, records, now);
    if (classification.state === 'present') present += classification.records.length;
    if (classification.state === 'absent') absent += classification.records.length;
    if (classification.state === 'holiday') holidays += 1;
  }
  return { present, absent, holidays };
}
