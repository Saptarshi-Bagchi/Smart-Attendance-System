export const ROUTINE_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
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

export const ROUTINE_FACULTY: Record<string, string> = {
  UOSD: 'Siddhant Jain',
  CNC: 'Dibyaranjan Das Adhikari',
  SPIU: 'Rohit Kumar',
  IES: 'Abhipsa Kar',
  AITW: 'Bhanja Kishore Swain',
  RVC: 'Shaktijeet Mohapatra',
  IPS: 'Biswajit Jena',
};

const officialEntries: Array<[RoutineDay, string, string, string, boolean]> = [
  ['Mon', '13:50', '14:50', 'UOSD', true], ['Mon', '14:50', '16:50', 'SPIU', true], ['Mon', '16:50', '18:50', 'AITW', true],
  ['Tue', '13:50', '15:50', 'AITW', true], ['Tue', '15:50', '16:50', 'UOSD', true], ['Tue', '16:50', '18:50', 'CNC', true],
  ['Wed', '13:50', '14:50', 'SPIU', false], ['Wed', '14:50', '15:50', 'CNC', false], ['Wed', '15:50', '16:50', 'RVC', false], ['Wed', '16:50', '18:50', 'IPS', false],
  ['Thu', '08:00', '10:00', 'RVC', true], ['Thu', '10:00', '11:00', 'IES', false], ['Thu', '11:00', '12:00', 'CNC', false], ['Thu', '12:00', '13:00', 'UOSD', false],
  ['Fri', '08:00', '09:00', 'RVC', false], ['Fri', '09:00', '10:00', 'CNC', false], ['Fri', '10:00', '11:00', 'UOSD', false], ['Fri', '11:00', '13:00', 'AITW', true],
  ['Sat', '08:00', '10:00', 'AITW', true], ['Sat', '10:00', '11:00', 'IPS', false], ['Sat', '11:00', '12:00', 'IES', false], ['Sat', '12:00', '13:00', 'SPIU', false],
];

const minutes = (time: string) => {
  const [hour, minute] = time.split(':').map(Number);
  return hour * 60 + minute;
};
const toTime = (minute: number) => `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;
const overlaps = (a: RoutineSlot, b: RoutineSlot) => minutes(a.start) < minutes(b.end) && minutes(b.start) < minutes(a.end);
const hash = (value: string) => { let result = 2166136261; for (const char of value) result = Math.imul(result ^ char.charCodeAt(0), 16777619); return result >>> 0; };

const official: RoutineSlot[] = officialEntries.map(([day, start, end, subjectCode, isLab], index) => ({
  id: `routine-24e1q1-${index + 1}`,
  section: '24E1Q1', day, start, end, subjectCode,
  teacher: ROUTINE_FACULTY[subjectCode],
  room: isLab ? 'CNC Comp Lab' : 'E-408',
  isLab, isSample: false,
}));

const weeklyHours = { AITW: 8, CNC: 5, UOSD: 4, SPIU: 4, RVC: 4, IPS: 3, IES: 2 } as const;

function createSampleRoutines(): RoutineSlot[] {
  const sections = ['24E1P2'];
  const shiftStarts = ['08:00', '09:00', '10:00', '11:00', '12:00', '13:50', '14:50', '15:50', '16:50', '17:50'];
  const events = sections.flatMap((section) => Object.entries(weeklyHours).flatMap(([subjectCode, hours]) => Array.from({ length: hours }, (_, unit) => ({ section, subjectCode, unit }))));
  events.sort((a, b) => weeklyHours[b.subjectCode as keyof typeof weeklyHours] - weeklyHours[a.subjectCode as keyof typeof weeklyHours]
    || sections.indexOf(a.section) - sections.indexOf(b.section)
    || a.subjectCode.localeCompare(b.subjectCode)
    || a.unit - b.unit);
  const scheduled = [...official];
  const samples: RoutineSlot[] = [];

  events.forEach((event, index) => {
    const candidates: RoutineSlot[] = ROUTINE_DAYS.slice(0, 6).flatMap((day) => shiftStarts.map((start) => {
      const endMinute = minutes(start) + 60;
      return {
        id: `sample-${event.section}-${event.subjectCode}-${event.unit + 1}`,
        section: event.section, day, start, end: toTime(endMinute),
        subjectCode: event.subjectCode, teacher: ROUTINE_FACULTY[event.subjectCode], room: 'E-408', isLab: false, isSample: true,
      } satisfies RoutineSlot;
    }));
    const available = candidates.filter((candidate) => !scheduled.some((slot) =>
      (slot.section === candidate.section || slot.subjectCode === candidate.subjectCode) && slot.day === candidate.day && overlaps(slot, candidate)));
    available.sort((a, b) => {
      const dayLoad = (slot: RoutineSlot) => scheduled.filter((item) => item.day === slot.day && (item.section === slot.section || item.subjectCode === slot.subjectCode)).length;
      return dayLoad(a) - dayLoad(b) || hash(`AURA-2026-${index}-${a.day}-${a.start}`) - hash(`AURA-2026-${index}-${b.day}-${b.start}`);
    });
    const chosen = available[0];
    if (!chosen) throw new Error(`Unable to assign a clash-free sample slot for ${event.section} ${event.subjectCode}.`);
    scheduled.push(chosen);
    samples.push(chosen);
  });
  return samples;
}

export const ROUTINE_SLOTS: RoutineSlot[] = [...official, ...createSampleRoutines()].sort((a, b) =>
  ROUTINE_DAYS.indexOf(a.day) - ROUTINE_DAYS.indexOf(b.day) || minutes(a.start) - minutes(b.start) || a.section.localeCompare(b.section));

export function getRoutineForSection(section: string) {
  return ROUTINE_SLOTS.filter((slot) => slot.section === section);
}

export function getRoutineForTeacher(subjectCode: string) {
  return ROUTINE_SLOTS.filter((slot) => slot.subjectCode === subjectCode);
}

export function getWeeklyHours(section = '24E1Q1') {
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
    else if (first.subjectCode === second.subjectCode) clashes.push({ first, second, reason: 'teacher' });
    else if (first.isLab && second.isLab && first.room === second.room) clashes.push({ first, second, reason: 'lab' });
  }));
  return clashes;
}

export { minutes as timeToMinutes };
