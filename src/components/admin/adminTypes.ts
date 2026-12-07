export type AttendanceStatus = 'present' | 'late' | 'absent' | 'excused';
export type Student = { id: string; name: string; email: string; program: string; year: number; rollNumber: string; phone: string; joinedAt: string };
export type AttendanceRecord = { id: string; studentId: string; date: string; status: AttendanceStatus; note?: string };
export type Assignment = { id: string; title: string; subject: string; dueDate: string; submissions: number; totalStudents: number; status: 'active' | 'closed' | 'draft' };
export type AdminProfile = { name: string; email: string; role: string; department: string; phone: string; timezone: string };
export type AdminData = { students: Student[]; attendance: AttendanceRecord[]; assignments: Assignment[]; profile: AdminProfile };
export type AdminView = 'dashboard' | 'students' | 'attendance' | 'assignments' | 'profile';

const students: Student[] = [
  { id: 'stu-001', name: 'Aarav Sharma', email: 'aarav.sharma@example.edu', program: 'Computer Science', year: 3, rollNumber: 'CS-2024-014', phone: '+91 98765 43210', joinedAt: '2024-07-15' },
  { id: 'stu-002', name: 'Ishita Patel', email: 'ishita.patel@example.edu', program: 'Information Systems', year: 2, rollNumber: 'IS-2025-009', phone: '+91 98765 43211', joinedAt: '2025-07-16' },
  { id: 'stu-003', name: 'Rohan Mehta', email: 'rohan.mehta@example.edu', program: 'Computer Science', year: 4, rollNumber: 'CS-2023-031', phone: '+91 98765 43212', joinedAt: '2023-07-12' },
  { id: 'stu-004', name: 'Diya Nair', email: 'diya.nair@example.edu', program: 'Data Science', year: 1, rollNumber: 'DS-2026-004', phone: '+91 98765 43213', joinedAt: '2026-07-20' },
  { id: 'stu-005', name: 'Kabir Singh', email: 'kabir.singh@example.edu', program: 'Cyber Security', year: 3, rollNumber: 'CY-2024-018', phone: '+91 98765 43214', joinedAt: '2024-07-15' },
  { id: 'stu-006', name: 'Meera Iyer', email: 'meera.iyer@example.edu', program: 'Information Systems', year: 2, rollNumber: 'IS-2025-022', phone: '+91 98765 43215', joinedAt: '2025-07-16' },
];
const today = new Date().toISOString().slice(0, 10);
export const defaultAdminData: AdminData = { students, attendance: students.map((student, index) => ({ id: `att-${student.id}`, studentId: student.id, date: today, status: (['present', 'present', 'late', 'present', 'absent', 'present'] as AttendanceStatus[])[index] })), assignments: [{ id: 'asg-001', title: 'Responsive dashboard prototype', subject: 'Human Computer Interaction', dueDate: '2026-12-12', submissions: 23, totalStudents: 28, status: 'active' }, { id: 'asg-002', title: 'Database normalization worksheet', subject: 'Database Systems', dueDate: '2026-12-08', submissions: 25, totalStudents: 28, status: 'active' }, { id: 'asg-003', title: 'Python data exploration', subject: 'Data Analytics', dueDate: '2026-11-28', submissions: 28, totalStudents: 28, status: 'closed' }], profile: { name: 'Dr. Maya Chen', email: 'maya.chen@example.edu', role: 'Administrator', department: 'Academic Operations', phone: '+91 98765 43000', timezone: 'Asia/Kolkata (GMT+5:30)' } };
