import assert from "node:assert/strict";
import test from "node:test";
import { createSeedData } from "../src/data";
import { LocalAttendanceRepository } from "../src/services/attendanceRepository";
import { AttendanceService } from "../src/services/attendanceService";
import { createMemoryStorage } from "../src/services/localStorageService";
import { ATTENDANCE_STORAGE_KEY } from "../src/types";

test("seed data contains a usable roster and session history", () => {
  const data = createSeedData();

  assert.equal(data.version, 1);
  assert.equal(data.students.length, 6);
  assert.equal(data.courses.length, 3);
  assert.equal(data.sessions.length, 6);
  assert.equal(data.attendance.length, 24);
  assert.ok(data.attendance.every((record) => data.sessions.some((session) => session.id === record.sessionId)));
});

test("repository seeds empty storage and returns defensive snapshots", () => {
  const storage = createMemoryStorage();
  const repository = new LocalAttendanceRepository(storage, () => "2026-12-07T10:00:00.000Z");
  const first = repository.getSnapshot();

  first.students.pop();
  const second = repository.getSnapshot();

  assert.equal(second.students.length, 6);
  assert.ok(storage.getItem(ATTENDANCE_STORAGE_KEY));
});

test("repository falls back to seed data when stored JSON is invalid", () => {
  const storage = createMemoryStorage();
  storage.setItem(ATTENDANCE_STORAGE_KEY, "not-json");
  const repository = new LocalAttendanceRepository(storage);

  assert.equal(repository.getSnapshot().students.length, 6);
});

test("service filters students, calculates summaries, and upserts attendance", () => {
  const repository = new LocalAttendanceRepository(createMemoryStorage(), () => "2026-12-07T10:00:00.000Z");
  const service = new AttendanceService(repository, () => "2026-12-07T10:30:00.000Z");

  assert.equal(service.listStudents({ query: "aarav" }).length, 1);
  assert.equal(service.getSessionRows("session-005").filter((row) => row.status === "unmarked").length, 6);
  assert.equal(service.getStudentSummary("student-001").present, 3);

  service.markAttendance({
    sessionId: "session-005",
    studentId: "student-001",
    status: "present",
    markedBy: "teacher-001",
  });
  service.markAttendance({
    sessionId: "session-005",
    studentId: "student-001",
    status: "late",
    markedBy: "teacher-001",
  });

  const rows = service.getSessionRows("session-005");
  assert.equal(rows.filter((row) => row.record?.studentId === "student-001").length, 1);
  assert.equal(rows.find((row) => row.student.id === "student-001")?.status, "late");
});

