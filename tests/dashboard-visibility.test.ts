import assert from 'node:assert/strict';
import test from 'node:test';

const memory = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (key: string) => memory.get(key) ?? null, setItem: (key: string, value: string) => memory.set(key, value) } });
const { ATTENDANCE_THRESHOLD, ACCOUNTS, SUBJECTS, STUDENTS, getStats, getAttendanceGuidance } = await import('../src/services/dashboardService.ts');

test('seed data and role visibility remain correctly scoped', () => {
  assert.equal(ATTENDANCE_THRESHOLD, 75);
  assert.equal(SUBJECTS.length, 7);
  assert.equal(STUDENTS.length, 120);
  assert.deepEqual(new Set(STUDENTS.map((student) => student.section)), new Set(['A', 'B', 'C', 'D']));
  assert.equal(STUDENTS.every((student) => student.enrollments.length === 7), true);
  assert.equal(ACCOUNTS.filter((account) => account.role === 'Teacher').length, 7);
  assert.equal(ACCOUNTS.filter((account) => account.role === 'Student').length, 4);
  assert.equal(getStats(SUBJECTS[0].code, [STUDENTS[0].id]).held, 30);
});

test('attendance guidance respects the 75% floor', () => {
  assert.deepEqual(getAttendanceGuidance(24, 30), { kind: 'miss', value: 2 });
  assert.deepEqual(getAttendanceGuidance(22, 30), { kind: 'attend', value: 2 });
  assert.deepEqual(getAttendanceGuidance(23, 30), { kind: 'miss', value: 0 });
  assert.deepEqual(getAttendanceGuidance(0, 0), { kind: 'none', value: 0 });
});
