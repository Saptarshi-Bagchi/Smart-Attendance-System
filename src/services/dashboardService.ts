export const ATTENDANCE_THRESHOLD = 75;
export const SECTIONS = ['A', 'B', 'C', 'D'] as const;
export type Section = typeof SECTIONS[number];
export type AttendanceStatus = 'Present' | 'Absent';
export type Role = 'Teacher' | 'Student';
export type Subject = { code: string; name: string; teacherId: string; teacherName: string };
export type Student = { id: string; roll: string; name: string; section: Section; enrollments: string[] };
export type Account = { id: string; name: string; role: Role; subjectCode?: string; studentId?: string };
export type AttendanceRecord = { id: string; studentId: string; subjectCode: string; date: string; period: number; status: AttendanceStatus };

export const SUBJECTS: Subject[] = [
  ['AITW', 'Applied Internet of Things Workshop', 't1', 'Aisha Rao'], ['SPIU', 'System Programming in UNIX', 't2', 'Rohan Mehta'], ['UOSD', 'UNIX Operating System Design', 't3', 'Neha Kapoor'], ['IPS', 'Intermediate Programming Skills', 't4', 'Vikram Shah'], ['IES', 'Introduction to Environmental Studies', 't5', 'Sara Khan'], ['RVC', 'Robotics, Vision & Control', 't6', 'Arjun Nair'], ['CNC', 'Computer Network: Concepts', 't7', 'Maya Iyer'],
].map(([code, name, teacherId, teacherName]) => ({ code, name, teacherId, teacherName }));
const firstNames = ['Aarav','Diya','Kabir','Ananya','Vivaan','Myra','Arjun','Sara','Rohan','Ishita','Advik','Meera','Neel','Kiara','Reyansh','Tara','Ved','Aanya','Kian','Nisha'];
const lastNames = ['Sharma','Patel','Singh','Iyer','Mehta','Gupta','Nair','Khan','Das','Rao','Jain','Joshi'];
export const STUDENTS: Student[] = Array.from({ length: 120 }, (_, i) => ({ id: `s${i + 1}`, roll: `${SECTIONS[Math.floor(i / 30)]}-${String((i % 30) + 1).padStart(2, '0')}`, name: `${firstNames[i % firstNames.length]} ${lastNames[(i * 3) % lastNames.length]}`, section: SECTIONS[Math.floor(i / 30)], enrollments: SUBJECTS.map((subject) => subject.code) }));
export const ACCOUNTS: Account[] = [...SUBJECTS.map((subject) => ({ id: subject.teacherId, name: subject.teacherName, role: 'Teacher' as const, subjectCode: subject.code })), ...STUDENTS.slice(0, 4).map((student) => ({ id: `student-${student.id}`, name: student.name, role: 'Student' as const, studentId: student.id }))];
const dateForOffset = (offset: number) => { const date = new Date(); date.setHours(12, 0, 0, 0); date.setDate(date.getDate() - offset); return date.toISOString().slice(0, 10); };
const storageKey = 'attendance-dashboard-v4-records';
const classDates = Array.from({ length: 45 }, (_, day) => dateForOffset(day)).filter((date) => new Date(`${date}T12:00:00`).getDay() !== 0).slice(0, 30);
const createSeedRecords = (): AttendanceRecord[] => STUDENTS.flatMap((student, studentIndex) => student.enrollments.flatMap((subjectCode, subjectIndex) => classDates.map((date, day) => ({ id: `${student.id}-${subjectCode}-${date}-1`, studentId: student.id, subjectCode, date, period: 1, status: ((studentIndex * 5 + subjectIndex * 7 + day * 3) % 17 < 3 ? 'Absent' : 'Present') as AttendanceStatus }))));
let records: AttendanceRecord[] = (() => { try { const stored = localStorage.getItem(storageKey); return stored ? JSON.parse(stored) : createSeedRecords(); } catch { return createSeedRecords(); } })();
const persist = () => localStorage.setItem(storageKey, JSON.stringify(records));
export const getSubject = (code: string) => SUBJECTS.find((subject) => subject.code === code) ?? SUBJECTS[0];
export const getStudent = (id: string) => STUDENTS.find((student) => student.id === id) ?? STUDENTS[0];
export const getRecords = (subjectCode: string, studentIds?: string[]) => records.filter((record) => record.subjectCode === subjectCode && (!studentIds || studentIds.includes(record.studentId)));
export const getStats = (subjectCode: string, studentIds?: string[]) => { const scoped = getRecords(subjectCode, studentIds); const held = new Set(scoped.map((record) => `${record.date}-${record.period}`)).size; const attended = scoped.filter((record) => record.status === 'Present').length; return { attended, held, percentage: held ? Math.round((attended / held) * 100) : 0 }; };
export const saveAttendance = (subjectCode: string, section: Section, date: string, period: number, status: AttendanceStatus) => { STUDENTS.filter((student) => student.section === section).forEach((student) => setRecord(student.id, subjectCode, date, period, status)); persist(); };
export const setRecord = (studentId: string, subjectCode: string, date: string, period: number, status: AttendanceStatus) => { const id = `${studentId}-${subjectCode}-${date}-${period}`; const index = records.findIndex((record) => record.id === id); const next = { id, studentId, subjectCode, date, period, status }; if (index >= 0) records[index] = next; else records.push(next); persist(); };
export const getAttendanceGuidance = (attended: number, held: number) => {
  if (held <= 0) return { kind: 'none' as const, value: 0 };
  if (attended / held >= ATTENDANCE_THRESHOLD / 100) return { kind: 'miss' as const, value: Math.max(0, Math.floor(attended / (ATTENDANCE_THRESHOLD / 100) - held)) };
  return { kind: 'attend' as const, value: Math.ceil((ATTENDANCE_THRESHOLD * held - 100 * attended) / (100 - ATTENDANCE_THRESHOLD)) };
};
export const subjectGuidance = (studentId: string, subjectCode: string) => { const stats = getStats(subjectCode, [studentId]); return getAttendanceGuidance(stats.attended, stats.held); };
