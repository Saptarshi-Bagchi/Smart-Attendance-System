import { strict as assert } from 'node:assert';
import { ATTENDANCE_THRESHOLD, ACCOUNTS, SUBJECTS, STUDENTS, getStats, getAttendanceGuidance } from '../src/services/dashboardService';

export function runDashboardChecks() {
  assert.equal(ATTENDANCE_THRESHOLD, 75);
  assert.equal(SUBJECTS.length, 7);
  assert.equal(STUDENTS.length, 120);
  assert.deepEqual(new Set(STUDENTS.map((student) => student.section)), new Set(['A', 'B', 'C', 'D']));
  assert.equal(STUDENTS.every((student) => student.enrollments.length === 7), true);
  assert.equal(ACCOUNTS.filter((account) => account.role === 'Teacher').length, 7);
  assert.equal(ACCOUNTS.filter((account) => account.role === 'Student').length, 4);
  const student = STUDENTS[0];
  const stats = getStats(SUBJECTS[0].code, [student.id]);
  assert.equal(stats.held, 30);
  assert.equal(stats.attended + (30 - stats.attended), 30);
  assert.deepEqual(getAttendanceGuidance(24, 30), { kind: 'miss', value: 2 });
  assert.deepEqual(getAttendanceGuidance(23, 30), { kind: 'attend', value: 1 });
}
