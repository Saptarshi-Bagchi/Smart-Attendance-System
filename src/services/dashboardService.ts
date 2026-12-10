import { ROUTINE_FACULTY, ROUTINE_SLOTS, timeToMinutes, type RoutineDay } from './routineService.ts';
import { isHolidayDate, localDateKey } from './holidayService.ts';

export const ATTENDANCE_THRESHOLD = 75;
export const SECTIONS = ['24E1Q1', '24E1P2'] as const;
export type Section = typeof SECTIONS[number];
export type AttendanceStatus = 'Present' | 'Absent';
export type AttendanceClassType = 'Lecture' | 'Lab';
export type Role = 'Teacher' | 'Student';
export type Subject = { code: string; name: string; teacherId: string; teacherName: string };
export type Student = { id: string; roll: string; name: string; section: Section; enrollments: string[] };
export type Account = { id: string; name: string; role: Role; subjectCode?: string; studentId?: string };
export type AttendanceRecord = { id: string; studentId: string; subjectCode: string; date: string; period: number; startTime?: string; status: AttendanceStatus; classType: AttendanceClassType };

export const SUBJECTS: Subject[] = [
  ['AITW', 'Applied Internet of Things Workshop', 'teacher-aitw', ROUTINE_FACULTY.AITW],
  ['SPIU', 'System Programming in UNIX', 'teacher-spiu', ROUTINE_FACULTY.SPIU],
  ['UOSD', 'UNIX Operating System Design', 'teacher-uosd', ROUTINE_FACULTY.UOSD],
  ['IPS', 'Intermediate Programming Skills', 'teacher-ips', ROUTINE_FACULTY.IPS],
  ['IES', 'Introduction to Environmental Studies', 'teacher-ies', ROUTINE_FACULTY.IES],
  ['RVC', 'Robotics, Vision & Control', 'teacher-rvc', ROUTINE_FACULTY.RVC],
  ['CNC', 'Computer Network: Concepts', 'teacher-cnc', ROUTINE_FACULTY.CNC],
].map(([code, name, teacherId, teacherName]) => ({ code, name, teacherId, teacherName }));

const studentNames = [
  'Saptarshi Bagchi', 'Mohammed Junaid Abedin', 'Sainandan Bose',
  'Shobhini Upadhay', 'Nippani Meghana', 'Tejaswini Baral',
  'Riya Sen', 'Arnav Mohanty', 'Ishaan Patra', 'Sneha Behera', 'Kunal Sahoo', 'Tanvi Pradhan',
];
export const STUDENTS: Student[] = studentNames.map((name, i) => ({
  id: `s${i + 1}`,
  roll: `${SECTIONS[Math.floor(i / 6)]}-${String((i % 6) + 1).padStart(2, '0')}`,
  name,
  section: SECTIONS[Math.floor(i / 6)],
  enrollments: SUBJECTS.map((subject) => subject.code),
}));
export const ACCOUNTS: Account[] = [
  ...SUBJECTS.map((subject) => ({ id: subject.teacherId, name: subject.teacherName, role: 'Teacher' as const, subjectCode: subject.code })),
  ...STUDENTS.slice(0, 3).map((student) => ({ id: `student-${student.id}`, name: student.name, role: 'Student' as const, studentId: student.id })),
];

export const ATTENDANCE_START_DATE = '2026-07-01';
export const ATTENDANCE_RANDOM_SEED = 240126;
export const MAIN_SECTION_CLASS_TOTALS = { AITW: 40, CNC: 38, UOSD: 36, SPIU: 34, RVC: 33, IPS: 32, IES: 30 } as const;
const storageKey = 'attendance-dashboard-routine-v4-overrides';
const obsoleteAttendanceStorageKey = 'attendance-dashboard-routine-v3-overrides';
const targetScheduleResetKey = 'attendance-dashboard-target-schedule-v1-reset';
const resetKey = 'attendance-dashboard-routine-v3-reset';
const legacyKey = 'attendance-dashboard-v4-records';
const dailyStatusResetKey = 'attendance-dashboard-daily-status-reset-v1';
const rosterResetKey = 'attendance-dashboard-two-section-roster-reset-v1';
const routineNamesResetKey = 'attendance-dashboard-routine-shifts-names-reset-v1';
const attendanceProfilesResetKey = 'attendance-dashboard-teacher-attendance-profiles-reset-v1';
const subjectCalendarResetKey = 'attendance-dashboard-subject-calendar-reset-v1';

function resetOutdatedTargetScheduleOnce() {
  try {
    if (localStorage.getItem(targetScheduleResetKey) !== 'done') {
      localStorage.removeItem(obsoleteAttendanceStorageKey);
      localStorage.removeItem(storageKey);
      localStorage.setItem(targetScheduleResetKey, 'done');
    }
  } catch { /* Storage may be unavailable in a restricted browser context. */ }
}
resetOutdatedTargetScheduleOnce();

function resetLegacyMockDataOnce() {
  try {
    if (localStorage.getItem(resetKey) !== 'done') {
      localStorage.removeItem?.(legacyKey);
      localStorage.removeItem?.('attendance-dashboard-v5-routine-records');
      localStorage.removeItem?.('attendance-dashboard-routine-v1-overrides');
      localStorage.removeItem?.('attendance-dashboard-routine-v2-overrides');
      localStorage.removeItem?.('attendance-dashboard-routine-v3-overrides');
      localStorage.removeItem?.('attendance-account');
      localStorage.setItem(resetKey, 'done');
    }
  } catch { /* Storage may be unavailable in a restricted browser context. */ }
}
resetLegacyMockDataOnce();

function resetOldAttendanceOverridesOnce() {
  try {
    if (localStorage.getItem(dailyStatusResetKey) !== 'done') {
      localStorage.removeItem(storageKey);
      localStorage.setItem(dailyStatusResetKey, 'done');
    }
  } catch { /* Storage may be unavailable in a restricted browser context. */ }
}
resetOldAttendanceOverridesOnce();

function resetOldRosterDataOnce() {
  try {
    if (localStorage.getItem(rosterResetKey) !== 'done') {
      localStorage.removeItem(storageKey);
      localStorage.setItem(rosterResetKey, 'done');
    }
  } catch { /* Storage may be unavailable in a restricted browser context. */ }
}
resetOldRosterDataOnce();

function resetOldShiftRoutineDataOnce() {
  try {
    if (localStorage.getItem(routineNamesResetKey) !== 'done') {
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        const parsed: unknown = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          const currentStudentIds = new Set(STUDENTS.map((student) => student.id));
          const currentStudentRecords = parsed.filter((record) => record && typeof record.studentId === 'string' && currentStudentIds.has(record.studentId));
          localStorage.setItem(storageKey, JSON.stringify(currentStudentRecords));
        } else localStorage.removeItem(storageKey);
      }
      localStorage.setItem(routineNamesResetKey, 'done');
    }
  } catch { /* Storage may be unavailable in a restricted browser context. */ }
}
resetOldShiftRoutineDataOnce();

function resetOldTeacherAttendanceProfilesOnce() {
  try {
    if (localStorage.getItem(attendanceProfilesResetKey) !== 'done') {
      localStorage.removeItem(storageKey);
      localStorage.setItem(attendanceProfilesResetKey, 'done');
    }
  } catch { /* Storage may be unavailable in a restricted browser context. */ }
}
resetOldTeacherAttendanceProfilesOnce();

function resetOldSubjectCalendarDataOnce() {
  try {
    if (localStorage.getItem(subjectCalendarResetKey) !== 'done') {
      localStorage.removeItem(storageKey);
      localStorage.setItem(subjectCalendarResetKey, 'done');
    }
  } catch { /* Storage may be unavailable in a restricted browser context. */ }
}
resetOldSubjectCalendarDataOnce();

const dateKey = localDateKey;
const weekday: Record<number, RoutineDay> = { 1: 'Mon', 2: 'Tue', 3: 'Wed', 4: 'Thu', 5: 'Fri', 6: 'Sat' };
export function isAttendanceEditableDate(date: string, now = new Date()) {
  const parsed = new Date(`${date}T12:00:00`);
  return !Number.isNaN(parsed.getTime()) && date <= dateKey(now) && !isHolidayDate(parsed);
}
const seededUnit = (seed: string) => {
  let hash = ATTENDANCE_RANDOM_SEED;
  for (const char of seed) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return (hash >>> 0) / 4294967296;
};

export function getSubjectTargetClassTotal(section: string, subjectCode: string) {
  if (section === '24E1Q1') return MAIN_SECTION_CLASS_TOTALS[subjectCode as keyof typeof MAIN_SECTION_CLASS_TOTALS] ?? 0;
  if (section === '24E1P2') return 30 + Math.floor(seededUnit(`section-count|${section}|${subjectCode}`) * 11);
  return 0;
}

export function getSubjectStartOccurrence(section: string, subjectCode: string, now = new Date()) {
  const targetCount = getSubjectTargetClassTotal(section, subjectCode);
  const occurrences: Array<{ date: string; period: number }> = [];
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  const [startYear, startMonth, startDay] = ATTENDANCE_START_DATE.split('-').map(Number);
  const firstDay = new Date(startYear, startMonth - 1, startDay, 12);

  for (const day = new Date(firstDay); day <= endOfToday; day.setDate(day.getDate() + 1)) {
    const dayName = weekday[day.getDay()];
    if (!dayName || isHolidayDate(day)) continue;
    const key = dateKey(day);
    const slots = ROUTINE_SLOTS.filter((slot) => slot.section === section && slot.subjectCode === subjectCode && slot.day === dayName);
    for (const slot of slots) {
      for (let classStart = timeToMinutes(slot.start); classStart + 60 <= timeToMinutes(slot.end); classStart += 60) {
        occurrences.push({ date: key, period: Math.floor(classStart / 60) });
      }
    }
  }

  const startIndex = Math.max(0, occurrences.length - targetCount);
  return { date: occurrences[startIndex]?.date ?? ATTENDANCE_START_DATE, period: occurrences[startIndex]?.period ?? 0, availableCount: occurrences.length, targetCount };
}

export function getSubjectFirstClassDate(section: string, subjectCode: string, now = new Date()) {
  return getSubjectStartOccurrence(section, subjectCode, now).date;
}

function attendanceTarget(studentIndex: number, subjectIndex: number, progress: number) {
  const variation = (((studentIndex * 3 + subjectIndex * 5) % 5) - 2) * 0.01;
  switch (studentIndex % 6) {
    case 0: return 0.94 + variation;
    case 1: return 0.84 + variation;
    case 2: return 0.73 + ((studentIndex + subjectIndex) % 5) * 0.01;
    case 3: return 0.57 + Math.abs(variation);
    case 4: return Math.min(0.97, 0.54 + progress * 0.43 + variation);
    default: return Math.max(0.55, 0.98 - progress * 0.42 + variation);
  }
}

function setDailyAttendanceTotal(attendanceRecords: AttendanceRecord[], studentId: string, subjectCode: string, targetCount: number, preferLatest = false) {
  const group = attendanceRecords.filter((record) => record.studentId === studentId && record.subjectCode === subjectCode);
  const dayGroups = [...group.reduce((byDate, record) => {
    const day = byDate.get(record.date) ?? [];
    day.push(record);
    byDate.set(record.date, day);
    return byDate;
  }, new Map<string, AttendanceRecord[]>()).entries()];
  dayGroups.sort(([left], [right]) => preferLatest ? right.localeCompare(left)
    : seededUnit(`${ATTENDANCE_RANDOM_SEED}|${studentId}|${subjectCode}|${left}`) - seededUnit(`${ATTENDANCE_RANDOM_SEED}|${studentId}|${subjectCode}|${right}`));
  const choices = new Map<number, { cost: number; presentDays: string[] }>([[0, { cost: 0, presentDays: [] }]]);
  for (const [index, [date, records]] of dayGroups.entries()) {
    const next = new Map<number, { cost: number; presentDays: string[] }>();
    for (const [count, choice] of choices) {
      const absent = { cost: choice.cost, presentDays: choice.presentDays };
      if (!next.has(count) || next.get(count)!.cost > absent.cost) next.set(count, absent);
      const presentCount = count + records.length;
      const present = { cost: choice.cost + index + 1, presentDays: [...choice.presentDays, date] };
      if (!next.has(presentCount) || next.get(presentCount)!.cost > present.cost) next.set(presentCount, present);
    }
    choices.clear();
    for (const [count, choice] of next) choices.set(count, choice);
  }
  const exact = choices.get(targetCount);
  const selected = exact ?? [...choices.entries()].sort(([a], [b]) => Math.abs(a - targetCount) - Math.abs(b - targetCount) || b - a)[0]?.[1];
  if (!selected) {
    console.warn(`Unable to assign attendance for ${studentId} ${subjectCode}; keeping the generated statuses.`);
    return;
  }
  const presentDates = new Set(selected.presentDays);
  for (const [date, records] of dayGroups) {
    const status: AttendanceStatus = presentDates.has(date) ? 'Present' : 'Absent';
    records.forEach((record) => { record.status = status; });
  }
}


function generateLegacyAttendanceRecords(now = new Date()): AttendanceRecord[] {
  const [startYear, startMonth, startDay] = ATTENDANCE_START_DATE.split('-').map(Number);
  const start = new Date(startYear, startMonth - 1, startDay, 0, 0, 0, 0);
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  const span = Math.max(1, endOfToday.getTime() - start.getTime());
  const scheduledHours = new Map<string, Array<{ date: string; period: number; startTime: string; classType: AttendanceClassType; progress: number }>>();
  for (const day = new Date(start); day <= endOfToday; day.setDate(day.getDate() + 1)) {
    const dayName = weekday[day.getDay()];
    if (!dayName) continue;
    const key = dateKey(day);
    const progress = Math.max(0, Math.min(1, (new Date(`${key}T12:00:00`).getTime() - start.getTime()) / span));
    const slots = ROUTINE_SLOTS.filter((slot) => slot.day === dayName);
    for (const slot of slots) {
      const from = timeToMinutes(slot.start);
      const to = timeToMinutes(slot.end);
      for (let classStart = from; classStart + 60 <= to; classStart += 60) {
        const classEnd = classStart + 60;
        const endsAt = new Date(day.getFullYear(), day.getMonth(), day.getDate(), Math.floor(classEnd / 60), classEnd % 60);
        if (endsAt > now) continue;
        const period = Math.floor(classStart / 60);
        const classType: AttendanceClassType = slot.isLab ? 'Lab' : 'Lecture';
        const groupKey = `${slot.section}|${slot.subjectCode}`;
        const hours = scheduledHours.get(groupKey) ?? [];
        hours.push({ date: key, period, startTime: `${String(Math.floor(classStart / 60)).padStart(2, '0')}:${String(classStart % 60).padStart(2, '0')}`, classType, progress });
        scheduledHours.set(groupKey, hours);
      }
    }
  }

  const result: AttendanceRecord[] = [];
  for (const section of SECTIONS) {
    for (const [subjectIndex, subject] of SUBJECTS.entries()) {
      const groupKey = `${section}|${subject.code}`;
      const available = scheduledHours.get(groupKey) ?? [];
      const targetCount = section === '24E1Q1'
        ? MAIN_SECTION_CLASS_TOTALS[subject.code as keyof typeof MAIN_SECTION_CLASS_TOTALS]
        : 30 + Math.floor(seededUnit(`section-count|${section}|${subject.code}`) * 11);
      if (available.length < targetCount) throw new Error(`Only ${available.length} valid classes are available for ${section} ${subject.code}; ${targetCount} requested.`);
      const selected = Array.from({ length: targetCount }, (_, index) => available[Math.floor(((index + 0.5) * available.length) / targetCount)]);
      for (const [studentIndexInSection, student] of STUDENTS.filter((item) => item.section === section).entries()) {
        if (!student.enrollments.includes(subject.code)) continue;
        const studentIndex = Number(student.id.slice(1)) - 1;
        for (const occurrence of selected) {
          const id = `${student.id}-${subject.code}-${occurrence.date}-${occurrence.period}`;
          const target = attendanceTarget(studentIndex, subjectIndex, occurrence.progress);
          result.push({
            id, studentId: student.id, subjectCode: subject.code, date: occurrence.date,
            period: occurrence.period, startTime: occurrence.startTime, classType: occurrence.classType,
            status: seededUnit(`${student.id}|${subject.code}|${occurrence.date}|${occurrence.startTime}|${studentIndexInSection}`) < target ? 'Present' : 'Absent',
          });
        }
      }
    }
  }

  const borderlineGroups = new Map<string, AttendanceRecord[]>();
  for (const record of result) {
    const studentIndex = Number(record.studentId.slice(1)) - 1;
    if (studentIndex % 6 !== 2) continue;
    const groupKey = `${record.studentId}|${record.subjectCode}`;
    const group = borderlineGroups.get(groupKey) ?? [];
    group.push(record);
    borderlineGroups.set(groupKey, group);
  }
  for (const [groupKey, group] of borderlineGroups) {
    const [studentId, subjectCode] = groupKey.split('|');
    const studentIndex = Number(studentId.slice(1)) - 1;
    const subjectIndex = SUBJECTS.findIndex((subject) => subject.code === subjectCode);
    const presentCount = Math.round(group.length * attendanceTarget(studentIndex, subjectIndex, 0.5));
    group.sort((a, b) => seededUnit(`${ATTENDANCE_RANDOM_SEED}|${a.id}`) - seededUnit(`${ATTENDANCE_RANDOM_SEED}|${b.id}`));
    group.forEach((record, index) => { record.status = index < presentCount ? 'Present' : 'Absent'; });
  }

  for (const [studentId, attendedCount] of [['s1', 25], ['s2', 24], ['s3', 26]] as const) {
    const uosdRecords = result.filter((record) => record.studentId === studentId && record.subjectCode === 'UOSD')
      .sort((a, b) => seededUnit(`UOSD-exact|${ATTENDANCE_RANDOM_SEED}|${a.id}`) - seededUnit(`UOSD-exact|${ATTENDANCE_RANDOM_SEED}|${b.id}`));
    if (uosdRecords.length !== 36) throw new Error(`Expected 36 UOSD classes for ${studentId}; found ${uosdRecords.length}.`);
    uosdRecords.forEach((record, index) => { record.status = index < attendedCount ? 'Present' : 'Absent'; });
  }
  for (const studentId of ['s4', 's5']) {
    for (const subject of SUBJECTS) {
      const held = result.filter((record) => record.studentId === studentId && record.subjectCode === subject.code).length;
      setDailyAttendanceTotal(result, studentId, subject.code, Math.ceil(held * 0.77), studentId === 's5');
    }
  }
  const junaidTargets: Record<string, number> = { UOSD: 24, SPIU: 24, CNC: 27 };
  for (const subject of SUBJECTS) {
    const held = result.filter((record) => record.studentId === 's2' && record.subjectCode === subject.code).length;
    const target = junaidTargets[subject.code] ?? Math.ceil(held * ATTENDANCE_THRESHOLD / 100);
    setDailyAttendanceTotal(result, 's2', subject.code, target);
  }
  normalizeDailyStatuses(result);
  return result;
}

export function generateAttendanceRecords(now = new Date()): AttendanceRecord[] {
  const todayKey = dateKey(now);
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  const starts = new Map<string, ReturnType<typeof getSubjectStartOccurrence>>();
  for (const section of SECTIONS) {
    for (const subject of SUBJECTS) {
      const key = `${section}|${subject.code}`;
      const start = getSubjectStartOccurrence(section, subject.code, now);
      starts.set(key, start);
      if (start.availableCount < start.targetCount) {
        console.warn(`Only ${start.availableCount} scheduled classes are available for ${section} ${subject.code}; target is ${start.targetCount}. Using all available classes.`);
      }
    }
  }
  const occurrences = new Map<string, Array<{ date: string; period: number; startTime: string; classType: AttendanceClassType; progress: number }>>();

  const [startYear, startMonth, startDay] = ATTENDANCE_START_DATE.split('-').map(Number);
  for (const day = new Date(startYear, startMonth - 1, startDay, 12); day <= endOfToday; day.setDate(day.getDate() + 1)) {
    const dayName = weekday[day.getDay()];
    if (!dayName || isHolidayDate(day)) continue;
    const key = dateKey(day);
    for (const slot of ROUTINE_SLOTS.filter((item) => item.day === dayName)) {
      const first = starts.get(`${slot.section}|${slot.subjectCode}`)!;
      if (key < first.date) continue;
      const firstClass = new Date(`${first.date}T12:00:00`);
      const progress = Math.max(0, Math.min(1, (new Date(`${key}T12:00:00`).getTime() - firstClass.getTime())
        / Math.max(1, endOfToday.getTime() - firstClass.getTime())));
      for (let classStart = timeToMinutes(slot.start); classStart + 60 <= timeToMinutes(slot.end); classStart += 60) {
        const period = Math.floor(classStart / 60);
        if (key === first.date && period < first.period) continue;
        const groupKey = `${slot.section}|${slot.subjectCode}`;
        const scheduled = occurrences.get(groupKey) ?? [];
        scheduled.push({
          date: key, period,
          startTime: `${String(Math.floor(classStart / 60)).padStart(2, '0')}:${String(classStart % 60).padStart(2, '0')}`,
          classType: slot.isLab ? 'Lab' : 'Lecture', progress,
        });
        occurrences.set(groupKey, scheduled);
      }
    }
  }

  const result: AttendanceRecord[] = [];
  for (const section of SECTIONS) {
    for (const [subjectIndex, subject] of SUBJECTS.entries()) {
      const scheduled = occurrences.get(`${section}|${subject.code}`) ?? [];
      const targetCount = getSubjectTargetClassTotal(section, subject.code);
      if (scheduled.length !== targetCount) {
        console.warn(`${section} ${subject.code} produced ${scheduled.length} scheduled classes; target is ${targetCount}. Using the closest available result.`);
      }
      for (const [studentIndexInSection, student] of STUDENTS.filter((item) => item.section === section).entries()) {
        if (!student.enrollments.includes(subject.code)) continue;
        const studentIndex = Number(student.id.slice(1)) - 1;
        for (const occurrence of scheduled) {
          const id = `${student.id}-${subject.code}-${occurrence.date}-${occurrence.period}`;
          const target = attendanceTarget(studentIndex, subjectIndex, occurrence.progress);
          result.push({
            id, studentId: student.id, subjectCode: subject.code, date: occurrence.date,
            period: occurrence.period, startTime: occurrence.startTime, classType: occurrence.classType,
            status: seededUnit(`${student.id}|${subject.code}|${occurrence.date}|${occurrence.startTime}|${studentIndexInSection}`) < target ? 'Present' : 'Absent',
          });
        }
      }
    }
  }

  const preservedCounts: Record<string, Record<string, number>> = {
    s1: { UOSD: 25, SPIU: 31, CNC: 34 },
    s2: { UOSD: 24, SPIU: 24, CNC: 27 },
    s3: { AITW: 30, UOSD: 26, SPIU: 26, CNC: 29 },
  };
  for (const [studentId, subjects] of Object.entries(preservedCounts)) {
    for (const [subjectCode, attended] of Object.entries(subjects)) setDailyAttendanceTotal(result, studentId, subjectCode, attended);
  }
  for (const studentId of ['s4', 's5']) {
    for (const subject of SUBJECTS) {
      const held = result.filter((record) => record.studentId === studentId && record.subjectCode === subject.code).length;
      setDailyAttendanceTotal(result, studentId, subject.code, Math.ceil(held * 0.77), studentId === 's5');
    }
  }
  for (const subject of SUBJECTS) {
    const held = result.filter((record) => record.studentId === 's2' && record.subjectCode === subject.code).length;
    const target = preservedCounts.s2[subject.code] ?? Math.ceil(held * ATTENDANCE_THRESHOLD / 100);
    setDailyAttendanceTotal(result, 's2', subject.code, target);
  }
  normalizeDailyStatuses(result);
  const validResult = result.filter((record) => record.date <= todayKey && !isHolidayDate(record.date));
  if (validResult.length !== result.length) console.warn('Invalid future or holiday attendance records were excluded from the generated data.');
  return validResult;
}

function normalizeDailyStatuses(attendance: AttendanceRecord[]) {
  const studentSubjects = new Map<string, AttendanceRecord[]>();
  for (const record of attendance) {
    const key = `${record.studentId}|${record.subjectCode}`;
    const group = studentSubjects.get(key) ?? [];
    group.push(record);
    studentSubjects.set(key, group);
  }

  for (const [key, records] of studentSubjects) {
    const originalPresent = records.filter((record) => record.status === 'Present').length;
    const dates = new Map<string, AttendanceRecord[]>();
    for (const record of records) {
      const day = dates.get(record.date) ?? [];
      day.push(record);
      dates.set(record.date, day);
    }

    // Keep each student's attended total while making every subject/date one status.
    let choices = new Map<number, { changes: number; days: boolean[] }>([[0, { changes: 0, days: [] }]]);
    const dayGroups = [...dates.entries()].sort(([a], [b]) => a.localeCompare(b));
    for (const [date, dayRecords] of dayGroups) {
      const originallyPresent = dayRecords.filter((record) => record.status === 'Present').length;
      const next = new Map<number, { changes: number; days: boolean[] }>();
      for (const [presentSoFar, choice] of choices) {
        for (const isPresent of [false, true]) {
          const count = presentSoFar + (isPresent ? dayRecords.length : 0);
          const changes = choice.changes + (isPresent ? dayRecords.length - originallyPresent : originallyPresent);
          const candidate = { changes, days: [...choice.days, isPresent] };
          const existing = next.get(count);
          if (!existing || candidate.changes < existing.changes
            || (candidate.changes === existing.changes && seededUnit(`${key}|${date}|${count}`) < 0.5)) next.set(count, candidate);
        }
      }
      choices = next;
    }

    const selectedEntry = choices.get(originalPresent) ? [originalPresent, choices.get(originalPresent)!] as const
      : [...choices.entries()].sort(([a], [b]) => Math.abs(a - originalPresent) - Math.abs(b - originalPresent) || a - b)[0];
    if (!selectedEntry) {
      console.warn(`Unable to normalize daily statuses for ${key}; leaving the current statuses in place.`);
      continue;
    }
    const [selectedCount, selected] = selectedEntry;
    dayGroups.forEach(([, dayRecords], index) => {
      const status: AttendanceStatus = selected.days[index] ? 'Present' : 'Absent';
      dayRecords.forEach((record) => { record.status = status; });
    });
    if (records.filter((record) => record.status === 'Present').length !== selectedCount) {
      console.warn(`Daily status normalization did not apply the selected total for ${key}.`);
    }
  }
}

function readOverrides(): AttendanceRecord[] {
  try {
    const stored = localStorage.getItem(storageKey);
    const parsed = stored ? JSON.parse(stored) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch { return []; }
}

const generatedRecords = generateAttendanceRecords();
let overrides = readOverrides();
const overrideIds = new Set(overrides.map((record) => record.id));
let records: AttendanceRecord[] = [
  ...generatedRecords.filter((record) => !overrideIds.has(record.id)),
  ...overrides,
];
const persist = () => { try { localStorage.setItem(storageKey, JSON.stringify(overrides)); } catch { /* Keep current edits in memory if storage is full or blocked. */ } };

export const getSubject = (code: string) => SUBJECTS.find((subject) => subject.code === code) ?? SUBJECTS[0];
export const getStudent = (id: string) => STUDENTS.find((student) => student.id === id) ?? STUDENTS[0];
export const getRecords = (subjectCode: string, studentIds?: string[]) => records.filter((record) => record.subjectCode === subjectCode && (!studentIds || studentIds.includes(record.studentId)));
export const getStats = (subjectCode: string, studentIds?: string[]) => {
  const scoped = getRecords(subjectCode, studentIds);
  const held = new Set(scoped.map((record) => `${record.date}-${record.period}`)).size;
  const attended = scoped.filter((record) => record.status === 'Present').length;
  const percentage = scoped.length ? Math.round((attended / scoped.length) * 100) : 0;
  return { attended, held, percentage };
};
function periodsForScheduledBlock(section: Section, subjectCode: string, date: string, period: number) {
  const first = getSubjectStartOccurrence(section, subjectCode);
  if (date < first.date || isHolidayDate(date)) return [];
  const dateAtNoon = new Date(`${date}T12:00:00`);
  const day = weekday[dateAtNoon.getDay()];
  if (!day) return [];
  const slot = ROUTINE_SLOTS.find((item) => item.section === section && item.subjectCode === subjectCode && item.day === day
    && Math.floor(timeToMinutes(item.start) / 60) <= period && Math.floor((timeToMinutes(item.end) - 1) / 60) >= period);
  if (!slot) return [];
  const periods: number[] = [];
  for (let start = timeToMinutes(slot.start); start + 60 <= timeToMinutes(slot.end); start += 60) {
    const currentPeriod = Math.floor(start / 60);
    if (date !== first.date || currentPeriod >= first.period) periods.push(currentPeriod);
  }
  return periods.length ? periods : [];
}

function setStudentBlock(studentId: string, section: Section, subjectCode: string, date: string, period: number, status: AttendanceStatus, classType: AttendanceClassType) {
  const selectedBlock = periodsForScheduledBlock(section, subjectCode, date, period);
  if (!selectedBlock.length) return;
  const dateAtNoon = new Date(`${date}T12:00:00`);
  const day = weekday[dateAtNoon.getDay()];
  const first = getSubjectStartOccurrence(section, subjectCode);
  const datePeriods = ROUTINE_SLOTS.filter((slot) => slot.section === section && slot.subjectCode === subjectCode && slot.day === day)
    .flatMap((slot) => {
      const periods: number[] = [];
      for (let start = timeToMinutes(slot.start); start + 60 <= timeToMinutes(slot.end); start += 60) {
        const currentPeriod = Math.floor(start / 60);
        if (date !== first.date || currentPeriod >= first.period) periods.push(currentPeriod);
      }
      return periods;
    });
  const existingDatePeriods = records.filter((record) => record.studentId === studentId && record.subjectCode === subjectCode && record.date === date).map((record) => record.period);
  for (const blockPeriod of new Set([...datePeriods, ...existingDatePeriods])) {
    const id = `${studentId}-${subjectCode}-${date}-${blockPeriod}`;
    const previous = records.find((record) => record.id === id);
    const next = { id, studentId, subjectCode, date, period: blockPeriod, startTime: previous?.startTime, status, classType: previous?.classType ?? classType };
    const index = records.findIndex((record) => record.id === id);
    if (index >= 0) records[index] = next;
    else records.push(next);
    overrides = [...overrides.filter((record) => record.id !== id), next];
  }
}

export const saveAttendance = (subjectCode: string, section: Section, date: string, period: number, status: AttendanceStatus) => {
  if (!isAttendanceEditableDate(date) || !periodsForScheduledBlock(section, subjectCode, date, period).length) return false;
  STUDENTS.filter((student) => student.section === section).forEach((student) => setStudentBlock(student.id, section, subjectCode, date, period, status, 'Lecture'));
  persist();
  return true;
};
export function saveAttendanceChanges(subjectCode: string, section: Section, date: string, period: number, changes: Array<{ studentId: string; status: AttendanceStatus }>) {
  if (!isAttendanceEditableDate(date) || !periodsForScheduledBlock(section, subjectCode, date, period).length) return false;
  for (const change of changes) setStudentBlock(change.studentId, section, subjectCode, date, period, change.status, 'Lecture');
  persist();
  return true;
}
export const setRecord = (studentId: string, subjectCode: string, date: string, period: number, status: AttendanceStatus, classType: AttendanceClassType = 'Lecture') => {
  if (!isAttendanceEditableDate(date)) return false;
  const section = getStudent(studentId).section;
  if (!periodsForScheduledBlock(section, subjectCode, date, period).length) return false;
  setStudentBlock(studentId, section, subjectCode, date, period, status, classType);
  persist();
  return true;
};
export const getAttendanceGuidance = (attended: number, held: number) => {
  if (held <= 0) return { kind: 'none' as const, value: 0 };
  if (attended / held >= ATTENDANCE_THRESHOLD / 100) return { kind: 'miss' as const, value: Math.max(0, Math.floor(attended / (ATTENDANCE_THRESHOLD / 100) - held)) };
  return { kind: 'attend' as const, value: Math.ceil((ATTENDANCE_THRESHOLD * held - 100 * attended) / (100 - ATTENDANCE_THRESHOLD)) };
};
export const subjectGuidance = (studentId: string, subjectCode: string) => {
  const stats = getStats(subjectCode, [studentId]);
  return getAttendanceGuidance(stats.attended, stats.held);
};
