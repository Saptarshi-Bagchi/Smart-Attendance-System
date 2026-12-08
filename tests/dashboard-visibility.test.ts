import assert from 'node:assert/strict';
import test from 'node:test';

const memory = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (key: string) => memory.get(key) ?? null, setItem: (key: string, value: string) => memory.set(key, value) } });
const { ATTENDANCE_THRESHOLD, ACCOUNTS, SUBJECTS, STUDENTS, getStats, getAttendanceGuidance, generateAttendanceRecords } = await import('../src/services/dashboardService.ts');
const { ROUTINE_SLOTS, getWeeklyHours, getRoutineClashes } = await import('../src/services/routineService.ts');

test('seed data and role visibility remain correctly scoped', () => {
  assert.equal(ATTENDANCE_THRESHOLD, 75);
  assert.equal(SUBJECTS.length, 7);
  assert.equal(STUDENTS.length, 120);
  assert.deepEqual(new Set(STUDENTS.map((student) => student.section)), new Set(['24E1Q1', 'B', 'C', 'D']));
  assert.deepEqual(STUDENTS.slice(0, 30).map((student) => student.id), Array.from({ length: 30 }, (_, index) => `s${index + 1}`));
  assert.equal(STUDENTS.every((student) => student.enrollments.length === 7), true);
  assert.equal(ACCOUNTS.filter((account) => account.role === 'Teacher').length, 7);
  assert.equal(ACCOUNTS.filter((account) => account.role === 'Student').length, 4);
  assert.ok(getStats(SUBJECTS[0].code, [STUDENTS[0].id]).held > 30);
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
});

test('fixed-seed attendance represents varied, improving, and declining profiles', () => {
  const rows = generateAttendanceRecords(new Date(2026, 11, 8, 23, 59, 0)).filter((record) => record.subjectCode === 'AITW');
  const ratio = (studentId: string, selected: typeof rows) => {
    const studentRows = selected.filter((record) => record.studentId === studentId);
    return studentRows.filter((record) => record.status === 'Present').length / studentRows.length;
  };
  assert.ok(ratio('s1', rows) >= 0.9);
  assert.ok(ratio('s2', rows) >= 0.75 && ratio('s2', rows) < 0.9);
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
