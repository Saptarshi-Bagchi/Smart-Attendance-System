export type AttendanceStatus = 'Present' | 'Absent' | 'Late' | 'Excused'

export type TeacherAttendanceRecord = {
  id: string
  date: string
  studentId: string
  studentName: string
  section: string
  subject: string
  status: AttendanceStatus
  remarks: string
}

export type TeacherClass = {
  id: string
  name: string
  section: string
  subject: string
  studentCount: number
}

export type TeacherPageData = {
  teacherName: string
  teacherRole: string
  classes: TeacherClass[]
  records: TeacherAttendanceRecord[]
}

export type TeacherFilters = {
  date: string
  classId: string
  status: AttendanceStatus | 'All'
  search: string
}

