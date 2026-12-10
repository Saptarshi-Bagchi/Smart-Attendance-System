import { ACTIVE_MOCK_CONFIG } from '../config/mockConfig.ts';

export const ROUTINE_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
export const ROUTINE_DISPLAY_DAYS = ROUTINE_DAYS.filter((day): day is Exclude<(typeof ROUTINE_DAYS)[number], 'Sun'> => day !== 'Sun');
export const ROUTINE_TIME_COLUMNS = [
  { start: '08:00', end: '09:00' }, { start: '09:00', end: '10:00' },
  { start: '10:00', end: '11:00' }, { start: '11:00', end: '12:00' },
  { start: '12:00', end: '13:00' }, { start: '13:50', end: '14:50' },
  { start: '14:50', end: '15:50' }, { start: '15:50', end: '16:50' },
  { start: '16:50', end: '17:50' }, { start: '17:50', end: '18:50' },
] as const;

export type RoutineDay = typeof ROUTINE_DAYS[number];
export const routineDayForDate = (date: Date): RoutineDay => ROUTINE_DAYS[(date.getDay() + 6) % 7];
export type RoutineSlot = {
  id: string;
  section: string;
  day: RoutineDay;
  subjectCode: string;
  start: string;
  end: string;
  teacher: string;
  room: string;
  isLab: boolean;
  isSample: boolean;
};

export const ROUTINE_FACULTY: Record<string, string> = Object.fromEntries(ACTIVE_MOCK_CONFIG.teacherAssignments.map(({ section, subject, teacher }) => [`${section}|${subject}`, teacher]));
export const getRoutineTeacher = (section: string, subjectCode: string) => ROUTINE_FACULTY[`${section}|${subjectCode}`] ?? '';

const minutes = (time: string) => {
  const [hour, minute] = time.split(':').map(Number);
  return hour * 60 + minute;
};
const overlaps = (a: RoutineSlot, b: RoutineSlot) => minutes(a.start) < minutes(b.end) && minutes(b.start) < minutes(a.end);

export const ROUTINE_SLOTS: RoutineSlot[] = ACTIVE_MOCK_CONFIG.sections.flatMap(({ code: section, routine }) =>
  routine.map(({ day, start, end, subjectCode, room, lab: isLab }, index) => ({
    id: `routine-${section.toLowerCase()}-${index + 1}`,
    section, day, start, end, subjectCode,
    teacher: getRoutineTeacher(section, subjectCode),
    room,
    isLab,
    isSample: false,
  })),
).sort((a, b) => ROUTINE_DAYS.indexOf(a.day) - ROUTINE_DAYS.indexOf(b.day) || minutes(a.start) - minutes(b.start) || a.section.localeCompare(b.section));

export function getRoutineForSection(section: string) {
  return ROUTINE_SLOTS.filter((slot) => slot.section === section);
}

export function getRoutineForTeacher(assignments: Array<{ section: string; subjectCode: string }>) {
  const allowed = new Set(assignments.map(({ section, subjectCode }) => `${section}|${subjectCode}`));
  return ROUTINE_SLOTS.filter((slot) => allowed.has(`${slot.section}|${slot.subjectCode}`));
}

export function getWeeklyHours(section = ACTIVE_MOCK_CONFIG.sections[0].code) {
  return getRoutineForSection(section).reduce<Record<string, number>>((hours, slot) => {
    hours[slot.subjectCode] = (hours[slot.subjectCode] || 0) + (minutes(slot.end) - minutes(slot.start)) / 60;
    return hours;
  }, {});
}

export function getRoutineClashes(slots: RoutineSlot[] = ROUTINE_SLOTS) {
  const clashes: Array<{ first: RoutineSlot; second: RoutineSlot; reason: string }> = [];
  slots.forEach((first, index) => slots.slice(index + 1).forEach((second) => {
    if (first.day !== second.day || !overlaps(first, second)) return;
    if (first.section === second.section) clashes.push({ first, second, reason: 'section' });
    else if (first.teacher === second.teacher) clashes.push({ first, second, reason: 'teacher' });
    else if (first.isLab && second.isLab && first.room === second.room) clashes.push({ first, second, reason: 'lab' });
  }));
  return clashes;
}

export { minutes as timeToMinutes };
