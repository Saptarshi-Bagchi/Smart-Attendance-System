import type { TeacherAttendanceRecord } from './teacherTypes'

const escapeCsvValue = (value: string): string => `"${value.replace(/"/g, '""')}"`

export const buildAttendanceCsv = (records: TeacherAttendanceRecord[]): string => {
  const headers = ['Date', 'Student ID', 'Student name', 'Section', 'Subject', 'Status', 'Remarks']
  const rows = records.map((record) => [
    record.date,
    record.studentId,
    record.studentName,
    record.section,
    record.subject,
    record.status,
    record.remarks,
  ])

  return [headers, ...rows].map((row) => row.map(escapeCsvValue).join(',')).join('\r\n')
}

export const downloadAttendanceCsv = (records: TeacherAttendanceRecord[], filename = 'aura-attendance-export.csv'): void => {
  if (typeof document === 'undefined') return

  const blob = new Blob([buildAttendanceCsv(records)], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

