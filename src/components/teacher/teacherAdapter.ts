import type { TeacherPageData } from './teacherTypes'

const currentDemoDate = '2026-12-07'
const previousDemoDate = '2026-12-06'

export const demoTeacherPageData: TeacherPageData = {
  teacherName: 'Ananya Sharma',
  teacherRole: 'Senior faculty · Computer Science',
  classes: [
    {
      id: 'class-cse-a',
      name: 'Computer Science',
      section: 'CSE - A',
      subject: 'Data Structures',
      studentCount: 32,
    },
    {
      id: 'class-cse-b',
      name: 'Computer Science',
      section: 'CSE - B',
      subject: 'Data Structures',
      studentCount: 30,
    },
    {
      id: 'class-it-a',
      name: 'Information Technology',
      section: 'IT - A',
      subject: 'Web Engineering',
      studentCount: 28,
    },
  ],
  records: [
    { id: 'att-001', date: currentDemoDate, studentId: 'CS24001', studentName: 'Aarav Mehta', section: 'CSE - A', subject: 'Data Structures', status: 'Present', remarks: '' },
    { id: 'att-002', date: currentDemoDate, studentId: 'CS24002', studentName: 'Diya Nair', section: 'CSE - A', subject: 'Data Structures', status: 'Late', remarks: 'Arrived at 9:12 AM' },
    { id: 'att-003', date: currentDemoDate, studentId: 'CS24003', studentName: 'Kabir Singh', section: 'CSE - A', subject: 'Data Structures', status: 'Present', remarks: '' },
    { id: 'att-004', date: currentDemoDate, studentId: 'CS24004', studentName: 'Mira Iyer', section: 'CSE - A', subject: 'Data Structures', status: 'Absent', remarks: '' },
    { id: 'att-005', date: currentDemoDate, studentId: 'CS24005', studentName: 'Rohan Das', section: 'CSE - B', subject: 'Data Structures', status: 'Present', remarks: '' },
    { id: 'att-006', date: currentDemoDate, studentId: 'CS24006', studentName: 'Sara Khan', section: 'CSE - B', subject: 'Data Structures', status: 'Excused', remarks: 'Medical appointment' },
    { id: 'att-007', date: currentDemoDate, studentId: 'IT24001', studentName: 'Neil Joseph', section: 'IT - A', subject: 'Web Engineering', status: 'Present', remarks: '' },
    { id: 'att-008', date: currentDemoDate, studentId: 'IT24002', studentName: 'Tara Menon', section: 'IT - A', subject: 'Web Engineering', status: 'Present', remarks: '' },
    { id: 'att-009', date: currentDemoDate, studentId: 'IT24003', studentName: 'Vivaan Roy', section: 'IT - A', subject: 'Web Engineering', status: 'Late', remarks: '' },
    { id: 'att-010', date: previousDemoDate, studentId: 'CS24001', studentName: 'Aarav Mehta', section: 'CSE - A', subject: 'Data Structures', status: 'Present', remarks: '' },
    { id: 'att-011', date: previousDemoDate, studentId: 'CS24002', studentName: 'Diya Nair', section: 'CSE - A', subject: 'Data Structures', status: 'Present', remarks: '' },
    { id: 'att-012', date: previousDemoDate, studentId: 'CS24003', studentName: 'Kabir Singh', section: 'CSE - A', subject: 'Data Structures', status: 'Present', remarks: '' },
  ],
}

export const getTodayIso = (): string => currentDemoDate

