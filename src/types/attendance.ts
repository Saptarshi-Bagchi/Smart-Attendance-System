export type Id = string;
export type UserRole = "admin" | "teacher" | "student";
export type AttendanceStatus = "present" | "absent" | "late" | "excused";
export type SessionStatus = "scheduled" | "in-progress" | "completed" | "cancelled";
export interface User { id: Id; name: string; email: string; role: UserRole; avatarUrl?: string; }
export interface Student extends User { role: "student"; studentId: string; department: string; year: number; section: string; rollNumber: string; phone?: string; }
export interface Teacher extends User { role: "teacher"; employeeId: string; department: string; }
export interface Course { id: Id; code: string; name: string; description?: string; instructorId: Id; department: string; semester: string; credits: number; color: string; }
export interface ClassSession { id: Id; courseId: Id; teacherId: Id; date: string; startTime: string; endTime: string; room: string; status: SessionStatus; topic?: string; }
export interface AttendanceRecord { id: Id; sessionId: Id; studentId: Id; status: AttendanceStatus; markedAt: string; markedBy: Id; note?: string; }
export interface AppData { version: 1; users: User[]; students: Student[]; teachers: Teacher[]; courses: Course[]; sessions: ClassSession[]; attendance: AttendanceRecord[]; updatedAt: string; }
export interface AttendanceFilters { studentId?: Id; courseId?: Id; sessionId?: Id; teacherId?: Id; dateFrom?: string; dateTo?: string; status?: AttendanceStatus; }
export interface StudentFilters { query?: string; department?: string; year?: number; section?: string; }
export interface SessionFilters { courseId?: Id; teacherId?: Id; date?: string; dateFrom?: string; dateTo?: string; status?: SessionStatus; }
export interface AttendanceCounts { present: number; absent: number; late: number; excused: number; total: number; unmarked: number; }
export interface StudentAttendanceSummary extends AttendanceCounts { studentId: Id; attendanceRate: number; }
export interface CourseAttendanceSummary extends AttendanceCounts { courseId: Id; attendanceRate: number; }
export interface AttendanceRow { student: Student; record?: AttendanceRecord; status: AttendanceStatus | "unmarked"; }
export interface DashboardMetrics { totalStudents: number; totalCourses: number; sessionsToday: number; attendanceRate: number; presentToday: number; absentToday: number; lateToday: number; upcomingSessions: ClassSession[]; recentSessions: ClassSession[]; }
export interface MarkAttendanceInput { sessionId: Id; studentId: Id; status: AttendanceStatus; markedBy: Id; note?: string; }
export interface BulkAttendanceInput { sessionId: Id; markedBy: Id; records: Array<Pick<MarkAttendanceInput, "studentId" | "status" | "note">>; }

