import { useCallback, useEffect, useMemo, useState } from 'react';
import type { AdminData, Assignment, AttendanceRecord, Student } from './adminTypes';
import { defaultAdminData } from './adminTypes';

const STORAGE_KEY = 'aura-admin-data-v1';
const LEGACY_STORAGE_KEY = 'attendly-admin-data-v1';
const makeId = (prefix: string): string => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const loadData = (): AdminData => { if (typeof window === 'undefined') return clone(defaultAdminData); try { const current = window.localStorage.getItem(STORAGE_KEY); const legacy = current ? null : window.localStorage.getItem(LEGACY_STORAGE_KEY); if (legacy) window.localStorage.setItem(STORAGE_KEY, legacy); const parsed = JSON.parse(current ?? legacy ?? 'null') as Partial<AdminData> | null; return parsed ? { ...clone(defaultAdminData), ...parsed, students: parsed.students ?? defaultAdminData.students, attendance: parsed.attendance ?? defaultAdminData.attendance, assignments: parsed.assignments ?? defaultAdminData.assignments, profile: { ...defaultAdminData.profile, ...(parsed.profile ?? {}) } } : clone(defaultAdminData); } catch { return clone(defaultAdminData); } };

export const useAdminData = () => {
  const [data, setData] = useState<AdminData>(loadData);
  useEffect(() => { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }, [data]);
  const update = useCallback((change: (current: AdminData) => AdminData) => setData((current) => change(current)), []);
  const addStudent = useCallback((student: Omit<Student, 'id' | 'joinedAt'>) => update((current) => ({ ...current, students: [...current.students, { ...student, id: makeId('stu'), joinedAt: new Date().toISOString().slice(0, 10) }] })), [update]);
  const updateStudent = useCallback((student: Student) => update((current) => ({ ...current, students: current.students.map((item) => item.id === student.id ? student : item) })), [update]);
  const removeStudent = useCallback((studentId: string) => update((current) => ({ ...current, students: current.students.filter((student) => student.id !== studentId), attendance: current.attendance.filter((record) => record.studentId !== studentId) })), [update]);
  const saveAttendance = useCallback((records: AttendanceRecord[]) => update((current) => { const keys = new Set(records.map((record) => `${record.studentId}:${record.date}`)); return { ...current, attendance: [...current.attendance.filter((record) => !keys.has(`${record.studentId}:${record.date}`)), ...records] }; }), [update]);
  const addAssignment = useCallback((assignment: Omit<Assignment, 'id' | 'submissions'>) => update((current) => ({ ...current, assignments: [...current.assignments, { ...assignment, id: makeId('asg'), submissions: 0 }] })), [update]);
  const updateAssignment = useCallback((assignment: Assignment) => update((current) => ({ ...current, assignments: current.assignments.map((item) => item.id === assignment.id ? assignment : item) })), [update]);
  const removeAssignment = useCallback((assignmentId: string) => update((current) => ({ ...current, assignments: current.assignments.filter((assignment) => assignment.id !== assignmentId) })), [update]);
  const updateProfile = useCallback((profile: AdminData['profile']) => update((current) => ({ ...current, profile })), [update]);
  const metrics = useMemo(() => { const todays = data.attendance.filter((record) => record.date === new Date().toISOString().slice(0, 10)); const present = todays.filter((record) => record.status === 'present' || record.status === 'late').length; return { totalStudents: data.students.length, attendanceRate: todays.length ? Math.round((present / todays.length) * 100) : 0, activeAssignments: data.assignments.filter((assignment) => assignment.status === 'active').length, pendingSubmissions: data.assignments.reduce((sum, assignment) => sum + Math.max(assignment.totalStudents - assignment.submissions, 0), 0) }; }, [data]);
  return { data, metrics, addStudent, updateStudent, removeStudent, saveAttendance, addAssignment, updateAssignment, removeAssignment, updateProfile };
};
