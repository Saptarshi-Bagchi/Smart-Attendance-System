import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { ACTIVE_MOCK_CONFIG, MOCK_CONFIG_HASH, hashMockConfig, validateMockConfig, type MockConfig } from '../src/config/mockConfig.ts';

const memory = new Map<string, string>();
memory.set('attendance-account', JSON.stringify({ id: 'student-old', role: 'Student' }));
memory.set('attendance-dashboard-routine-v2-overrides', '["old mock records"]');
memory.set('attendance-dashboard-routine-v3-overrides', '["stale records"]');
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (key: string) => memory.get(key) ?? null, setItem: (key: string, value: string) => memory.set(key, value), removeItem: (key: string) => memory.delete(key) } });
const { ATTENDANCE_THRESHOLD, ACCOUNTS, SUBJECTS, STUDENTS, MAIN_SECTION_CLASS_TOTALS, TEACHER_ASSIGNMENTS, getSubject, getSubjectTargetClassTotal, getSubjectStartOccurrence, getSubjectFirstClassDate, getRecords, getStats, getAttendanceGuidance, generateAttendanceRecords, isAttendanceEditableDate, saveAttendance, saveAttendanceChanges, setRecord } = await import('../src/services/dashboardService.ts');
const { ROUTINE_SLOTS, ROUTINE_DAYS, ROUTINE_DISPLAY_DAYS, ROUTINE_TIME_COLUMNS, routineDayForDate, getWeeklyHours, getRoutineForSection, getRoutineForTeacher, getRoutineClashes, getRoutineTeacher } = await import('../src/services/routineService.ts');
const { HOLIDAYS, getHolidayName, isHolidayDate, localDateKey } = await import('../src/services/holidayService.ts');
const { getSubjectCalendarState, getSubjectMonthTotals } = await import('../src/utils/subjectCalendar.ts');
const { canEditAttendance, canViewStudentSubject, clearSignedInSession, redirectForRoute, shouldConfirmUnsavedAttendance, TEACHER_NAVIGATION } = await import('../src/utils/access.ts');

test('seed data and role visibility remain correctly scoped', () => {
  assert.equal(ATTENDANCE_THRESHOLD, ACTIVE_MOCK_CONFIG.app.attendanceThreshold);
  assert.equal(SUBJECTS.length, ACTIVE_MOCK_CONFIG.subjects.length);
  assert.equal(STUDENTS.length, ACTIVE_MOCK_CONFIG.students.length);
  assert.deepEqual(TEACHER_NAVIGATION.map(({ label }) => label), ['Dashboard', 'Mark attendance', 'Routine']);
  assert.deepEqual(TEACHER_NAVIGATION.map(({ path }) => path), ['/teacher', '/teacher/mark', '/teacher/routine']);
  assert.deepEqual(STUDENTS.map(({ id, roll, name, section, enrollments }) => ({ id, roll, name, section, enrollments })), ACTIVE_MOCK_CONFIG.students.map(({ id, rollNumber, name, section, enrollments }) => ({ id, roll: rollNumber, name, section, enrollments })));
  assert.equal(STUDENTS.every((student) => student.enrollments.length === SUBJECTS.length), true);
  assert.equal(ACCOUNTS.filter((account) => account.role === 'Teacher').length, ACTIVE_MOCK_CONFIG.teachers.length);
  const studentAccounts = ACCOUNTS.filter((account) => account.role === 'Student');
  assert.deepEqual(studentAccounts.map((account) => account.studentId), ACTIVE_MOCK_CONFIG.studentLoginIds);
  assert.equal(new Set(STUDENTS.map((student) => student.name)).size, STUDENTS.length);
  assert.equal(new Set(STUDENTS.map((student) => student.roll)).size, STUDENTS.length);
  assert.equal(memory.has('attendance-account'), true);
  assert.equal(memory.has('attendance-dashboard-routine-v2-overrides'), false);
  assert.equal(memory.has('attendance-dashboard-routine-v3-overrides'), false);
  assert.equal(memory.get('aura.mock-config-hash'), MOCK_CONFIG_HASH);
  assert.equal(memory.has('attendance-dashboard-routine-v3-overrides'), false);
  assert.ok(getStats(SUBJECTS[0].code, [STUDENTS[0].id]).held > 30);
});

test('mock configuration validates and has a stable content hash', () => {
  assert.deepEqual(validateMockConfig(ACTIVE_MOCK_CONFIG), { valid: true, issues: [] });
  assert.match(MOCK_CONFIG_HASH, /^[a-f0-9]{8}$/);
  const changed = { ...ACTIVE_MOCK_CONFIG, app: { ...ACTIVE_MOCK_CONFIG.app, tagline: `${ACTIVE_MOCK_CONFIG.app.tagline} changed` } };
  assert.notEqual(hashMockConfig(changed), MOCK_CONFIG_HASH);
  const invalid = { ...ACTIVE_MOCK_CONFIG, students: ACTIVE_MOCK_CONFIG.students.slice(1) } as MockConfig;
  assert.doesNotThrow(() => validateMockConfig(invalid));
  assert.equal(validateMockConfig(invalid).valid, false);
});

test('teacher permissions match only configured section and subject pairs', () => {
  assert.equal(ACCOUNTS.filter((account) => account.role === 'Teacher').length, ACTIVE_MOCK_CONFIG.teachers.length);
  for (const teacher of ACTIVE_MOCK_CONFIG.teachers) {
    const account = ACCOUNTS.find((candidate) => candidate.id === teacher.loginId)!;
    const assignments = ACTIVE_MOCK_CONFIG.teacherAssignments.filter((assignment) => assignment.teacherId === teacher.id);
    for (const section of ACTIVE_MOCK_CONFIG.sections) for (const subject of ACTIVE_MOCK_CONFIG.subjects) {
      const allowed = assignments.some((assignment) => assignment.section === section.code && assignment.subject === subject.code);
      assert.equal(canEditAttendance(account, subject.code, section.code), allowed, `${teacher.name}: ${section.code} ${subject.code}`);
    }
  }
});

test('renamed 24E1Q1 students retain their IDs, rolls, and subject records', () => {
  const generated = generateAttendanceRecords(new Date());
  for (const student of STUDENTS.filter((entry) => entry.section === ACTIVE_MOCK_CONFIG.sections[0].code)) {
    for (const [subjectCode, expectedHeld] of Object.entries(ACTIVE_MOCK_CONFIG.subjects.reduce<Record<string, number>>((result, subject) => { result[subject.code] = subject.targetClassesHeld[student.section]; return result; }, {}))) {
      const rows = generated.filter((record) => record.studentId === student.id && record.subjectCode === subjectCode);
      assert.equal(rows.length, expectedHeld, `${student.name} ${subjectCode}`);
      assert.ok(rows.every((record) => record.studentId === student.id));
    }
  }
});

test('specified 24E1Q1 mock attendance profiles retain the fixed class totals', () => {
  const junaid = ACTIVE_MOCK_CONFIG.students.find(({ name }) => name === 'Mohammed Junaid Abedin')!;
  for (const [subjectCode, override] of Object.entries(junaid.attendanceOverrides)) {
    if (override.attended === undefined || override.held === undefined) continue;
    assert.deepEqual(getStats(subjectCode, [junaid.id]), { attended: override.attended, held: override.held, percentage: Math.round(override.attended / override.held * 100) });
  }
  for (const [subjectCode, override] of Object.entries(junaid.attendanceOverrides).filter(([, setting]) => setting.minimumPercent !== undefined)) {
    assert.ok(getStats(subjectCode, [junaid.id]).percentage >= override.minimumPercent!, `Junaid ${subjectCode}`);
  }
  for (const student of ACTIVE_MOCK_CONFIG.students.filter(({ name }) => ['Shobhini Upadhay', 'Nippani Meghana'].includes(name))) {
    for (const [subjectCode, override] of Object.entries(student.attendanceOverrides)) {
      assert.ok(getStats(subjectCode, [student.id]).percentage >= override.minimumPercent!, `${student.id} ${subjectCode}`);
    }
  }
  for (const student of ACTIVE_MOCK_CONFIG.students) {
    const override = student.attendanceOverrides.UOSD;
    if (override?.attended !== undefined && override.held !== undefined) {
      assert.deepEqual(getStats('UOSD', [student.id]), { attended: override.attended, held: override.held, percentage: Math.round(override.attended / override.held * 100) });
    }
  }
});

test('attendance marking uses the Current status label and accessible name', async () => {
  const app = await readFile(new URL('../src/App.tsx', import.meta.url), 'utf8');
  assert.match(app, /<th>Current status<\/th>/);
  assert.match(app, /aria-label=\{`Current status:/);
});

test('each demo student account resolves to its own UOSD attendance', () => {
  for (const studentId of ACTIVE_MOCK_CONFIG.studentLoginIds) {
    const studentConfig = ACTIVE_MOCK_CONFIG.students.find((student) => student.id === studentId)!;
    const account = ACCOUNTS.find((entry) => entry.role === 'Student' && entry.studentId === studentId);
    const override = studentConfig.attendanceOverrides.UOSD!;
    assert.equal(account?.name, studentConfig.name);
    assert.equal(STUDENTS.find((student) => student.id === account?.studentId)?.name, studentConfig.name);
    assert.deepEqual(getStats('UOSD', [studentId]), { attended: override.attended, held: override.held, percentage: Math.round(override.attended! / override.held! * 100) });
  }
});

test('signed-out and wrong-role routes redirect to the correct role choice or home', () => {
  const teacher = ACCOUNTS.find((account) => account.role === 'Teacher')!;
  const student = ACCOUNTS.find((account) => account.role === 'Student')!;
  assert.equal(redirectForRoute(null, '/teacher/mark'), '/login');
  assert.equal(redirectForRoute(null, '/student/subjects'), '/login');
  assert.equal(redirectForRoute(null, '/login'), null);
  assert.equal(redirectForRoute(teacher, '/login'), '/teacher');
  assert.equal(redirectForRoute(student, '/teacher/routine'), '/student');
});

test('logging out clears the saved session and returns protected routes to role choice', () => {
  memory.set('attendance-account', JSON.stringify({ id: 'teacher-uosd', role: 'Teacher' }));
  clearSignedInSession({ removeItem: (key) => memory.delete(key) });
  assert.equal(memory.has('attendance-account'), false);
  assert.equal(redirectForRoute(null, '/teacher/mark'), '/login');
  assert.equal(redirectForRoute(null, '/login'), null);
});

test('only teachers with unsaved attendance are asked before leaving', () => {
  assert.equal(shouldConfirmUnsavedAttendance('Teacher', true), true);
  assert.equal(shouldConfirmUnsavedAttendance('Teacher', false), false);
  assert.equal(shouldConfirmUnsavedAttendance('Student', true), false);
});

test('teacher edit updates attendance percentages and persists the new status', () => {
  const before = getStats('UOSD', ['s1']);
  const present = getRecords('UOSD', ['s1']).find((record) => record.status === 'Present')!;
  const sameDay = getRecords('UOSD', ['s1']).filter((record) => record.date === present.date);
  assert.equal(setRecord('s1', 'UOSD', present.date, present.period, 'Absent'), true);
  const after = getStats('UOSD', ['s1']);
  assert.equal(after.held, before.held);
  assert.equal(after.attended, before.attended - sameDay.length);
  assert.equal(memory.get('attendance-dashboard-routine-v4-overrides')?.includes('Absent'), true);
  setRecord('s1', 'UOSD', present.date, present.period, 'Present');
});

test('teacher marking save persists draft statuses and recalculates the section student', () => {
  const before = getStats('UOSD', ['s2']);
  const present = getRecords('UOSD', ['s2']).find((record) => record.status === 'Present')!;
  const dayRecords = getRecords('UOSD', ['s2']).filter((record) => record.date === present.date);
  assert.equal(saveAttendanceChanges('UOSD', '24E1Q1', present.date, present.period, [{ studentId: 's2', status: 'Absent' }]), true);
  const after = getStats('UOSD', ['s2']);
  assert.equal(after.held, before.held);
  assert.equal(after.attended, before.attended - dayRecords.length);
  assert.ok(memory.get('attendance-dashboard-routine-v4-overrides')?.includes('s2-UOSD'));
  saveAttendanceChanges('UOSD', '24E1Q1', present.date, present.period, [{ studentId: 's2', status: 'Present' }]);
});

test('attendance edits reject Sundays and future dates', () => {
  assert.equal(setRecord('s2', 'UOSD', '2026-12-13', 12, 'Absent'), false);
  assert.equal(setRecord('s2', 'UOSD', '2099-01-01', 12, 'Absent'), false);
});

test('student access stays limited to own enrolled records and is read-only', () => {
  const student = ACCOUNTS.find((account) => account.role === 'Student')!;
  const scopedStudent = { ...student, enrollments: STUDENTS.find((entry) => entry.id === student.studentId)!.enrollments };
  const studentSection = STUDENTS.find((entry) => entry.id === student.studentId)!.section;
  const teacher = ACCOUNTS.find((account) => account.role === 'Teacher' && account.assignments?.some((assignment) => assignment.subjectCode === 'UOSD'))!;
  const allowedSection = teacher.assignments!.find((assignment) => assignment.subjectCode === 'UOSD')!.section;
  assert.equal(canViewStudentSubject(scopedStudent, student.studentId!, 'UOSD', studentSection), true);
  assert.equal(canViewStudentSubject(scopedStudent, 's4', 'UOSD', studentSection), false);
  assert.equal(canViewStudentSubject(scopedStudent, student.studentId!, 'NOPE', studentSection), false);
  assert.equal(canEditAttendance(student, 'UOSD', studentSection), false);
  assert.equal(canEditAttendance(teacher, 'UOSD', allowedSection), true);
  assert.equal(canEditAttendance(teacher, 'AITW', allowedSection), false);
  assert.equal(canEditAttendance(teacher, 'UOSD', 'not-assigned'), false);
});

test('both exact section routines have the requested weekly subject hours and no clashes', () => {
  const expected = Object.fromEntries(ACTIVE_MOCK_CONFIG.subjects.map(({ code, weeklyHours }) => [code, weeklyHours]));
  assert.deepEqual(getWeeklyHours(ACTIVE_MOCK_CONFIG.sections[0].code), expected);
  assert.equal(getRoutineClashes().length, 0);
  assert.equal(ROUTINE_SLOTS.some((slot) => slot.day === 'Sun'), false);
  for (const section of ACTIVE_MOCK_CONFIG.sections) assert.deepEqual(getWeeklyHours(section.code), expected);
  assert.ok(ROUTINE_SLOTS.every((slot) => !slot.isSample));
  assert.equal(new Set(ROUTINE_SLOTS.map((slot) => slot.section)).size, ACTIVE_MOCK_CONFIG.sections.length);
  for (const subject of SUBJECTS) {
    assert.deepEqual(new Set(ROUTINE_SLOTS.filter((slot) => slot.subjectCode === subject.code).map((slot) => slot.section)), new Set(ACTIVE_MOCK_CONFIG.sections.map(({ code }) => code)));
  }
});

test('Teacher Routine slots exactly match every teacher assignment', () => {
  for (const teacher of ACTIVE_MOCK_CONFIG.teachers) {
    const assignments = TEACHER_ASSIGNMENTS.filter((assignment) => assignment.teacherId === teacher.id);
    const teacherSlots = getRoutineForTeacher(assignments);
    const expectedSlots = ROUTINE_SLOTS.filter((slot) => assignments.some((assignment) => assignment.section === slot.section && assignment.subjectCode === slot.subjectCode));
    assert.deepEqual(teacherSlots.map(({ id }) => id).sort(), expectedSlots.map(({ id }) => id).sort(), teacher.name);
  }
  for (const slot of ROUTINE_SLOTS) {
    assert.equal(slot.teacher, getRoutineTeacher(slot.section, slot.subjectCode));
    assert.equal(ACTIVE_MOCK_CONFIG.teacherAssignments.some((assignment) => assignment.section === slot.section && assignment.subject === slot.subjectCode && assignment.teacher === slot.teacher), true);
    assert.equal(getSubject(slot.subjectCode, slot.section).teacherName, slot.teacher);
  }
});

test('Subjects calendar leaves non-attendance dates plain and shows only three status legend items', async () => {
  const [component, css] = await Promise.all([
    readFile(new URL('../src/components/StudentSubjectPage.tsx', import.meta.url), 'utf8'),
    readFile(new URL('../src/index.css', import.meta.url), 'utf8'),
  ]);
  assert.doesNotMatch(component, /legend-(?:empty|not-started|upcoming)|classification\.label\}\s*<\/span>/);
  assert.doesNotMatch(css, /day-(?:no-class|not-started|upcoming|missing-record)|legend-(?:empty|not-started|upcoming)/);
  assert.match(css, /\.subject-calendar \.month-day\.calendar-date-button\{[^}]*border:1px solid #CDBBAE/);
});

test('no assigned teacher has simultaneous classes across sections', () => {
  const overlaps = (first: typeof ROUTINE_SLOTS[number], second: typeof ROUTINE_SLOTS[number]) => first.day === second.day
    && Number(first.start.slice(0, 2)) * 60 + Number(first.start.slice(3)) < Number(second.end.slice(0, 2)) * 60 + Number(second.end.slice(3))
    && Number(second.start.slice(0, 2)) * 60 + Number(second.start.slice(3)) < Number(first.end.slice(0, 2)) * 60 + Number(first.end.slice(3));
  ROUTINE_SLOTS.forEach((first, index) => ROUTINE_SLOTS.slice(index + 1).forEach((second) => {
    if (first.teacher === second.teacher) assert.equal(overlaps(first, second), false, `${first.teacher}: ${first.day} ${first.start}-${first.end} / ${second.day} ${second.start}-${second.end}`);
  }));
});

test('Teacher and Student routines display Monday through Saturday only', () => {
  assert.deepEqual(ROUTINE_DISPLAY_DAYS, ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
  assert.equal(getRoutineForSection(ACTIVE_MOCK_CONFIG.sections[0].code).some((slot) => slot.day === 'Sun'), false);
});

test('routine table keeps a fixed grid, matching frame, and container-only narrow scrolling', async () => {
  const css = await readFile(new URL('../src/index.css', import.meta.url), 'utf8');
  const routinePage = await readFile(new URL('../src/pages/RoutinePage.tsx', import.meta.url), 'utf8');
  assert.match(css, /\.routine-timetable\{width:100%;min-width:0;table-layout:fixed;border-collapse:collapse/);
  assert.match(css, /\.routine-timetable-wrap\{max-width:100%;overflow:hidden;border:1px solid rgba\(74,44,42,\.3\);border-radius:10px/);
  assert.match(css, /@media\(max-width:760px\)[\s\S]*?\.routine-timetable-wrap\{overflow-x:auto/);
  assert.match(css, /\.routine-timetable tbody th\{position:sticky;left:0/);
  assert.match(routinePage, /className=\{day === currentDay \? 'routine-today-row'/);
  assert.match(routinePage, /routine-time-range/);
  assert.match(routinePage, /routine-time-meridiem/);
});

test('routine table has the requested ten slots and no class crosses the lunch break', () => {
  assert.deepEqual(ROUTINE_TIME_COLUMNS.map(({ start, end }) => `${start}-${end}`), [
    '08:00-09:00', '09:00-10:00', '10:00-11:00', '11:00-12:00', '12:00-13:00',
    '13:50-14:50', '14:50-15:50', '15:50-16:50', '16:50-17:50', '17:50-18:50',
  ]);
  assert.equal(ROUTINE_DAYS.filter((day) => day !== 'Sun').length, 6);
  assert.equal(routineDayForDate(new Date(2026, 11, 7)), 'Mon');
  assert.equal(routineDayForDate(new Date(2026, 11, 13)), 'Sun');
  for (const slot of ROUTINE_SLOTS) {
    assert.notEqual(slot.day, 'Sun');
    const start = Number(slot.start.slice(0, 2)) * 60 + Number(slot.start.slice(3));
    const end = Number(slot.end.slice(0, 2)) * 60 + Number(slot.end.slice(3));
    assert.ok(start >= 8 * 60 && end <= 13 * 60 || start >= 13 * 60 + 50 && end <= 18 * 60 + 50, `${slot.section} ${slot.day} ${slot.start}-${slot.end}`);
  }
  assert.deepEqual(getRoutineClashes().filter((clash) => clash.reason === 'teacher'), []);
  for (const subject of SUBJECTS) {
    const first = ROUTINE_SLOTS.filter((slot) => slot.section === '24E1Q1' && slot.subjectCode === subject.code);
    const second = ROUTINE_SLOTS.filter((slot) => slot.section === '24E1P2' && slot.subjectCode === subject.code);
    for (const a of first) for (const b of second) {
      if (a.day !== b.day) continue;
      const aStart = Number(a.start.slice(0, 2)) * 60 + Number(a.start.slice(3));
      const aEnd = Number(a.end.slice(0, 2)) * 60 + Number(a.end.slice(3));
      const bStart = Number(b.start.slice(0, 2)) * 60 + Number(b.start.slice(3));
      const bEnd = Number(b.end.slice(0, 2)) * 60 + Number(b.end.slice(3));
      assert.ok(aEnd <= bStart || bEnd <= aStart, `${subject.code} overlap ${a.day} ${a.start}/${b.start}`);
    }
  }
});

test('generated attendance includes every scheduled class through the supplied day', () => {
  const now = new Date(2026, 11, 9, 23, 59, 0);
  const generated = generateAttendanceRecords(now);
  assert.ok(generated.length > 1000);
  assert.ok(generated.every((record) => record.date >= '2026-07-01'));
  assert.ok(generated.every((record) => record.date <= localDateKey(now)));
  assert.equal(new Set(generated.map(({ studentId, subjectCode, date, period }) => `${studentId}|${subjectCode}|${date}|${period}`)).size, generated.length);
});

test('generated class totals stay on target for Thursday, Sunday, and holiday dates', () => {
  const todayDates = [
    new Date(2026, 11, 10, 23, 59, 0),
    new Date(2026, 11, 13, 23, 59, 0),
    new Date(2026, 11, 25, 23, 59, 0),
  ];
  for (const now of todayDates) {
    const generated = generateAttendanceRecords(now);
    for (const { code: section } of ACTIVE_MOCK_CONFIG.sections) {
      const studentId = STUDENTS.find((student) => student.section === section)!.id;
      for (const subject of SUBJECTS) {
        const rows = generated.filter((record) => record.studentId === studentId && record.subjectCode === subject.code);
        assert.equal(rows.length, getSubjectTargetClassTotal(section, subject.code), `${localDateKey(now)} ${section} ${subject.code}`);
        const start = getSubjectStartOccurrence(section, subject.code, now);
        assert.equal(rows[0]?.date, start.date);
        const statusesByDate = new Map<string, Set<string>>();
        for (const row of rows) {
          const statuses = statusesByDate.get(row.date) ?? new Set<string>();
          statuses.add(row.status);
          statusesByDate.set(row.date, statuses);
        }
        assert.ok([...statusesByDate.values()].every((statuses) => statuses.size === 1));
      }
    }
    for (const studentId of ACTIVE_MOCK_CONFIG.studentLoginIds) {
      const target = ACTIVE_MOCK_CONFIG.students.find((student) => student.id === studentId)!.attendanceOverrides.UOSD!;
      const rows = generated.filter((record) => record.studentId === studentId && record.subjectCode === 'UOSD');
      assert.equal(rows.length, target.held);
      assert.equal(rows.filter((record) => record.status === 'Present').length, target.attended);
    }
    const junaid = ACTIVE_MOCK_CONFIG.students.find(({ name }) => name === 'Mohammed Junaid Abedin')!;
    for (const [subjectCode, override] of Object.entries(junaid.attendanceOverrides).filter(([, item]) => item.attended !== undefined)) {
      assert.equal(generated.filter((record) => record.studentId === junaid.id && record.subjectCode === subjectCode && record.status === 'Present').length, override.attended);
    }
  }
});

test('class totals match the seeded schedule and exact UOSD attendance', () => {
  const generated = generateAttendanceRecords(new Date(2026, 11, 9, 23, 59, 0));
  const heldFor = (studentId: string, subjectCode: string) => new Set(generated
    .filter((record) => record.studentId === studentId && record.subjectCode === subjectCode)
    .map((record) => `${record.date}|${record.period}`)).size;
  for (const [subjectCode, expected] of Object.entries(MAIN_SECTION_CLASS_TOTALS)) {
    assert.equal(heldFor('s1', subjectCode), expected, `24E1Q1 ${subjectCode}`);
    assert.equal(getStats(subjectCode, STUDENTS.filter((student) => student.section === '24E1Q1').map((student) => student.id)).held, expected);
  }
  for (const section of ['24E1P2']) {
    for (const subject of SUBJECTS) {
      const studentId = STUDENTS.find((student) => student.section === section)!.id;
      assert.ok(heldFor(studentId, subject.code) >= 30 && heldFor(studentId, subject.code) <= 40, `${section} ${subject.code}`);
    }
  }
  for (const [studentId, expectedAttended] of [['s1', 25], ['s2', 24], ['s3', 26]] as const) {
    const rows = generated.filter((record) => record.studentId === studentId && record.subjectCode === 'UOSD');
    const direct = { held: rows.length, attended: rows.filter((record) => record.status === 'Present').length };
    const sharedServiceView = getStats('UOSD', [studentId]);
    assert.deepEqual(direct, { held: 36, attended: expectedAttended });
    assert.equal(sharedServiceView.held, direct.held);
    assert.equal(sharedServiceView.attended, direct.attended);
    assert.equal(sharedServiceView.percentage, Math.round(expectedAttended / 36 * 100));
  }
});

test('every past scheduled date has its complete record set and no record falls on a holiday or unscheduled day', () => {
  const now = new Date(2026, 11, 9, 23, 59, 0);
  const generated = generateAttendanceRecords(now);
  const ids = new Set(generated.map((record) => `${record.studentId}|${record.subjectCode}|${record.date}|${record.period}`));
  for (const record of generated) {
    const date = new Date(`${record.date}T12:00:00`);
    const student = STUDENTS.find((item) => item.id === record.studentId)!;
    const day = routineDayForDate(date);
    const minute = Number(record.startTime!.slice(0, 2)) * 60 + Number(record.startTime!.slice(3));
    const slot = ROUTINE_SLOTS.find((item) => item.section === student.section && item.subjectCode === record.subjectCode && item.day === day
      && Number(item.start.slice(0, 2)) * 60 + Number(item.start.slice(3)) <= minute
      && Number(item.end.slice(0, 2)) * 60 + Number(item.end.slice(3)) >= minute + 60);
    assert.ok(slot, `record must match its timetable: ${record.studentId} ${record.subjectCode} ${record.date} ${record.startTime}`);
    assert.equal(record.date <= localDateKey(now), true);
    assert.equal(isHolidayDate(date), false);
  }

  for (const student of STUDENTS) {
    for (const subjectCode of student.enrollments) {
      const first = getSubjectStartOccurrence(student.section, subjectCode, now);
      const start = new Date(`${getSubjectFirstClassDate(student.section, subjectCode, now)}T12:00:00`);
      for (const date = new Date(start); date <= now; date.setDate(date.getDate() + 1)) {
        if (isHolidayDate(date)) continue;
        const key = localDateKey(date);
        const day = routineDayForDate(date);
        const expected = ROUTINE_SLOTS.filter((slot) => slot.section === student.section && slot.subjectCode === subjectCode && slot.day === day)
          .flatMap((slot) => {
            const periods: number[] = [];
            const end = Number(slot.end.slice(0, 2)) * 60 + Number(slot.end.slice(3));
            for (let minute = Number(slot.start.slice(0, 2)) * 60 + Number(slot.start.slice(3)); minute + 60 <= end; minute += 60) periods.push(Math.floor(minute / 60));
          return key === first.date ? periods.filter((period) => period >= first.period) : periods;
          });
        for (const period of expected) assert.equal(ids.has(`${student.id}|${subjectCode}|${key}|${period}`), true, `missing ${student.id} ${subjectCode} ${key} period ${period}`);
      }
    }
  }
});

test('all calendar month totals equal each Student Dashboard subject total', () => {
  const now = new Date(2026, 11, 9, 23, 59, 0);
  const generated = generateAttendanceRecords(now);
  for (const student of STUDENTS) {
    for (const subjectCode of student.enrollments) {
      const scoped = generated.filter((record) => record.studentId === student.id && record.subjectCode === subjectCode);
      const totals = Array.from({ length: 12 }, (_, month) => getSubjectMonthTotals(2026, month, subjectCode, student.section, scoped, now))
        .reduce((sum, item) => ({ present: sum.present + item.present, absent: sum.absent + item.absent }), { present: 0, absent: 0 });
      const attended = scoped.filter((record) => record.status === 'Present').length;
      const held = new Set(scoped.map((record) => `${record.date}-${record.period}`)).size;
      assert.equal(totals.present, attended, `${student.id} ${subjectCode} present`);
      assert.equal(totals.absent, held - attended, `${student.id} ${subjectCode} absent`);
    }
  }
});

test('calendar exposes only holiday, present, or absent states; other dates are plain', () => {
  const now = new Date(2026, 11, 9, 23, 59, 0);
  const records = generateAttendanceRecords(now).filter((record) => record.studentId === 's1' && record.subjectCode === 'UOSD');
  const state = (key: string) => getSubjectCalendarState(new Date(`${key}T12:00:00`), 'UOSD', ACTIVE_MOCK_CONFIG.sections[0].code, records, now);
  assert.deepEqual(HOLIDAYS, ACTIVE_MOCK_CONFIG.app.holidays);
  const namedHoliday = ACTIVE_MOCK_CONFIG.app.holidays.find(({ name }) => name === 'Maharishi Valmiki Jayanti')!;
  assert.equal(state(namedHoliday.date).state, 'holiday');
  assert.equal(getHolidayName(namedHoliday.date), namedHoliday.name);
  assert.equal(state('2026-10-25').state, 'holiday');
  assert.equal(state('2026-11-04').state, 'none');
  assert.equal(state('2026-11-04').label, '');
  assert.ok(['present', 'absent'].includes(state(records[0].date).state));
  assert.equal(state('2026-12-10').state, 'none');
  assert.equal(state('2026-09-30').state, 'none');
  assert.ok(HOLIDAYS.some((holiday) => holiday.date === '2026-10-02'));
  assert.equal(getSubjectMonthTotals(2026, 9, 'UOSD', '24E1Q1', records, now).holidays, 7);
  assert.equal(getSubjectMonthTotals(2026, 10, 'UOSD', '24E1Q1', records, now).holidays, 5);
  assert.equal(getSubjectMonthTotals(2026, 11, 'UOSD', '24E1Q1', records, now).holidays, 5);
});

test('teachers cannot edit holidays, Sundays, or unscheduled subject dates', () => {
  assert.equal(isAttendanceEditableDate('2026-10-26'), false);
  assert.equal(isAttendanceEditableDate('2026-10-20'), false);
  assert.equal(isAttendanceEditableDate('2026-10-25'), false);
  assert.equal(saveAttendance('UOSD', '24E1Q1', '2026-10-26', 13, 'Absent'), false);
  assert.equal(saveAttendance('UOSD', '24E1Q1', '2026-10-25', 13, 'Absent'), false);
  assert.equal(setRecord('s1', 'UOSD', '2026-11-04', 13, 'Absent'), false);
});

test('no student has two attendance statuses for the same subject and date', () => {
  const generated = generateAttendanceRecords(new Date(2026, 11, 9, 23, 59, 0));
  const daily = new Map<string, Set<string>>();
  for (const record of generated) {
    const key = `${record.studentId}|${record.subjectCode}|${record.date}`;
    const statuses = daily.get(key) ?? new Set<string>();
    statuses.add(record.status);
    daily.set(key, statuses);
  }
  assert.ok([...daily].every(([, statuses]) => statuses.size === 1));
});

test('teacher marking applies one status to every hour in a scheduled block', () => {
  setRecord('s1', 'AITW', '2026-12-07', 16, 'Absent');
  const block = getRecords('AITW', ['s1']).filter((record) => record.date === '2026-12-07' && [16, 17].includes(record.period));
  assert.equal(block.length, 2);
  assert.deepEqual(new Set(block.map((record) => record.status)), new Set(['Absent']));
});

test('fixed-seed attendance represents varied, improving, and declining profiles', () => {
  const rows = generateAttendanceRecords(new Date(2026, 11, 9, 23, 59, 0)).filter((record) => record.subjectCode === 'AITW');
  const ratio = (studentId: string, selected: typeof rows) => {
    const studentRows = selected.filter((record) => record.studentId === studentId);
    return studentRows.filter((record) => record.status === 'Present').length / studentRows.length;
  };
  assert.ok(ratio('s1', rows) >= 0.9);
  assert.ok(ratio('s8', rows) >= 0.75 && ratio('s8', rows) < 0.9);
  assert.ok(ratio('s3', rows) >= 0.73 && ratio('s3', rows) <= 0.77);
  assert.ok(ratio('s10', rows) < 0.65);
  const improving = rows.filter((record) => record.studentId === 's5');
  const declining = rows.filter((record) => record.studentId === 's6');
  const half = Math.floor(improving.length / 2);
  assert.ok(ratio('s5', improving.slice(half)) > ratio('s5', improving.slice(0, half)));
  assert.ok(ratio('s6', declining.slice(half)) < ratio('s6', declining.slice(0, half)));
});

test('attendance guidance respects the 75% floor', () => {
  assert.deepEqual(getAttendanceGuidance(24, 30), { kind: 'miss', value: 2 });
  assert.deepEqual(getAttendanceGuidance(22, 30), { kind: 'attend', value: 2 });
  assert.deepEqual(getAttendanceGuidance(23, 30), { kind: 'miss', value: 0 });
  assert.deepEqual(getAttendanceGuidance(0, 0), { kind: 'none', value: 0 });
});
