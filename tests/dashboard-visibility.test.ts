import assert from 'node:assert/strict';
import test from 'node:test';

const memory = new Map<string, string>();
memory.set('attendance-account', JSON.stringify({ id: 'student-old', role: 'Student' }));
memory.set('attendance-dashboard-routine-v2-overrides', '["old mock records"]');
memory.set('attendance-dashboard-routine-v3-overrides', '["stale records"]');
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (key: string) => memory.get(key) ?? null, setItem: (key: string, value: string) => memory.set(key, value), removeItem: (key: string) => memory.delete(key) } });
const { ATTENDANCE_THRESHOLD, ACCOUNTS, SUBJECTS, STUDENTS, MAIN_SECTION_CLASS_TOTALS, getRecords, getStats, getAttendanceGuidance, generateAttendanceRecords, setRecord } = await import('../src/services/dashboardService.ts');
const { ROUTINE_SLOTS, ROUTINE_DAYS, getWeeklyHours, getRoutineClashes } = await import('../src/services/routineService.ts');

test('seed data and role visibility remain correctly scoped', () => {
  assert.equal(ATTENDANCE_THRESHOLD, 75);
  assert.equal(SUBJECTS.length, 7);
  assert.equal(STUDENTS.length, 120);
  assert.deepEqual(new Set(STUDENTS.map((student) => student.section)), new Set(['24E1Q1', 'B', 'C', 'D']));
  assert.deepEqual(STUDENTS.slice(0, 30).map((student) => student.id), Array.from({ length: 30 }, (_, index) => `s${index + 1}`));
  assert.equal(STUDENTS.every((student) => student.enrollments.length === 7), true);
  assert.deepEqual(STUDENTS.slice(0, 3).map(({ roll, name }) => ({ roll, name })), [
    { roll: '24E1Q1-01', name: 'Saptarshi Bagchi' },
    { roll: '24E1Q1-02', name: 'Mohammed Junaid Abedin' },
    { roll: '24E1Q1-03', name: 'Sainandan Bose' },
  ]);
  assert.equal(ACCOUNTS.filter((account) => account.role === 'Teacher').length, 7);
  const studentAccounts = ACCOUNTS.filter((account) => account.role === 'Student');
  assert.deepEqual(studentAccounts.map((account) => account.name), ['Saptarshi Bagchi', 'Mohammed Junaid Abedin', 'Sainandan Bose']);
  assert.equal(new Set(STUDENTS.map((student) => student.name)).size, STUDENTS.length);
  assert.equal(new Set(STUDENTS.map((student) => student.roll)).size, STUDENTS.length);
  assert.equal(memory.has('attendance-account'), false);
  assert.equal(memory.has('attendance-dashboard-routine-v2-overrides'), false);
  assert.equal(memory.has('attendance-dashboard-routine-v3-overrides'), false);
  assert.equal(memory.get('attendance-dashboard-routine-v3-reset'), 'done');
  assert.equal(memory.get('attendance-dashboard-daily-status-reset-v1'), 'done');
  assert.ok(getStats(SUBJECTS[0].code, [STUDENTS[0].id]).held > 30);
});

test('each demo student account resolves to its own UOSD attendance', () => {
  const expected = [
    ['Saptarshi Bagchi', 's1', 25],
    ['Mohammed Junaid Abedin', 's2', 24],
    ['Sainandan Bose', 's3', 26],
  ] as const;
  for (const [name, studentId, attended] of expected) {
    const account = ACCOUNTS.find((entry) => entry.role === 'Student' && entry.name === name);
    assert.equal(account?.studentId, studentId);
    assert.equal(STUDENTS.find((student) => student.id === account?.studentId)?.name, name);
    assert.deepEqual(getStats('UOSD', [account!.studentId!]), { attended, held: 36, percentage: Math.round(attended / 36 * 100) });
  }
});

test('official routine has the requested subject hours and all routines are clash-free', () => {
  const expected = { UOSD: 4, SPIU: 4, AITW: 8, CNC: 5, RVC: 4, IPS: 3, IES: 2 };
  assert.deepEqual(getWeeklyHours(), expected);
  assert.equal(getRoutineClashes().length, 0);
  assert.equal(ROUTINE_SLOTS.some((slot) => slot.day === 'Sun'), false);
  for (const section of ['B', 'C', 'D']) {
    assert.deepEqual(getWeeklyHours(section), expected);
    assert.ok(ROUTINE_SLOTS.filter((slot) => slot.section === section).every((slot) => slot.isSample));
  }
});

test('generated attendance includes only completed scheduled hours through the supplied time', () => {
  const now = new Date(2026, 11, 8, 10, 30, 0);
  const generated = generateAttendanceRecords(now);
  assert.ok(generated.length > 1000);
  assert.ok(generated.every((record) => record.date >= '2026-07-01'));
  assert.ok(generated.every((record) => {
    const endHour = Number(record.startTime!.slice(0, 2));
    const endMinute = Number(record.startTime!.slice(3)) + 60;
    const classEnd = new Date(`${record.date}T${String(endHour + Math.floor(endMinute / 60)).padStart(2, '0')}:${String(endMinute % 60).padStart(2, '0')}:00`);
    return classEnd <= now && new Date(`${record.date}T12:00:00`).getDay() !== 0;
  }));
  assert.ok(generated.every((record) => {
    const date = new Date(`${record.date}T12:00:00`);
    const day = ROUTINE_DAYS[(date.getDay() + 6) % 7];
    const start = Number(record.startTime!.slice(0, 2)) * 60 + Number(record.startTime!.slice(3));
    const student = STUDENTS.find((item) => item.id === record.studentId)!;
    const slot = ROUTINE_SLOTS.find((item) => item.section === student.section && item.day === day && item.subjectCode === record.subjectCode
      && Number(item.start.slice(0, 2)) * 60 + Number(item.start.slice(3)) <= start
      && Number(item.end.slice(0, 2)) * 60 + Number(item.end.slice(3)) >= start + 60);
    return Boolean(slot && record.period === Math.floor(start / 60));
  }));
  assert.equal(new Set(generated.map(({ studentId, subjectCode, date, period }) => `${studentId}|${subjectCode}|${date}|${period}`)).size, generated.length);
});

test('class totals match the seeded schedule and exact UOSD attendance', () => {
  const generated = generateAttendanceRecords(new Date(2026, 11, 8, 23, 59, 0));
  const heldFor = (studentId: string, subjectCode: string) => new Set(generated
    .filter((record) => record.studentId === studentId && record.subjectCode === subjectCode)
    .map((record) => `${record.date}|${record.period}`)).size;
  for (const [subjectCode, expected] of Object.entries(MAIN_SECTION_CLASS_TOTALS)) {
    assert.equal(heldFor('s1', subjectCode), expected, `24E1Q1 ${subjectCode}`);
    assert.equal(getStats(subjectCode, STUDENTS.filter((student) => student.section === '24E1Q1').map((student) => student.id)).held, expected);
  }
  for (const section of ['B', 'C', 'D']) {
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

test('no student has two attendance statuses for the same subject and date', () => {
  const generated = generateAttendanceRecords(new Date(2026, 11, 8, 23, 59, 0));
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
  const rows = generateAttendanceRecords(new Date(2026, 11, 8, 23, 59, 0)).filter((record) => record.subjectCode === 'AITW');
  const ratio = (studentId: string, selected: typeof rows) => {
    const studentRows = selected.filter((record) => record.studentId === studentId);
    return studentRows.filter((record) => record.status === 'Present').length / studentRows.length;
  };
  assert.ok(ratio('s1', rows) >= 0.9);
  assert.ok(ratio('s8', rows) >= 0.75 && ratio('s8', rows) < 0.9);
  assert.ok(ratio('s3', rows) >= 0.73 && ratio('s3', rows) <= 0.77);
  assert.ok(ratio('s4', rows) < 0.65);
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
