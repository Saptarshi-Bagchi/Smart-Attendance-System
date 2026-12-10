export type AccessAccount = {
  role: 'Teacher' | 'Student';
  subjectCode?: string;
  studentId?: string;
  enrollments?: string[];
  assignments?: Array<{ section: string; subjectCode: string }>;
};

export function clearSignedInSession(storage: Pick<Storage, 'removeItem'>) {
  storage.removeItem('attendance-account');
}

export function shouldConfirmUnsavedAttendance(role: AccessAccount['role'], dirty: boolean) {
  return role === 'Teacher' && dirty;
}

export function roleHomePath(account: AccessAccount) {
  return account.role === 'Teacher' ? '/teacher' : '/student';
}

export function redirectForRoute(account: AccessAccount | null, pathname: string): string | null {
  if (!account) return pathname === '/login' ? null : '/login';
  if (pathname === '/login' || pathname === '/') return roleHomePath(account);
  if (pathname.startsWith('/teacher') && account.role !== 'Teacher') return roleHomePath(account);
  if (pathname.startsWith('/student') && account.role !== 'Student') return roleHomePath(account);
  return null;
}

export function canEditAttendance(account: AccessAccount, subjectCode: string, section?: string) {
  return account.role === 'Teacher' && Boolean(section && account.assignments?.some((assignment) => assignment.subjectCode === subjectCode && assignment.section === section));
}

export function canViewStudentSubject(account: AccessAccount, studentId: string, subjectCode: string, section?: string) {
  if (account.role === 'Teacher') return canEditAttendance(account, subjectCode, section);
  return account.studentId === studentId && (!account.enrollments || account.enrollments.includes(subjectCode));
}

export const TEACHER_NAVIGATION = [
  { label: 'Dashboard', path: '/teacher' },
  { label: 'Mark attendance', path: '/teacher/mark' },
  { label: 'Routine', path: '/teacher/routine' },
] as const;
