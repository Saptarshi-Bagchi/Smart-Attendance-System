import { ClipboardCheck, FileText } from 'lucide-react'
import type { AttendanceStatus, TeacherAttendanceRecord } from './teacherTypes'

type TeacherAttendanceTableProps = {
  records: TeacherAttendanceRecord[]
  onChange: (id: string, changes: Partial<TeacherAttendanceRecord>) => void
}

const statuses: AttendanceStatus[] = ['Present', 'Absent', 'Late', 'Excused']

const statusClassName: Record<AttendanceStatus, string> = {
  Present: 'bg-emerald-50 text-emerald-700 ring-emerald-600/10',
  Absent: 'bg-rose-50 text-rose-700 ring-rose-600/10',
  Late: 'bg-amber-50 text-amber-700 ring-amber-600/10',
  Excused: 'bg-slate-100 text-slate-700 ring-slate-500/10',
}

const formatDate = (date: string): string => new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(`${date}T00:00:00`))

export function TeacherAttendanceTable({ records, onChange }: TeacherAttendanceTableProps) {
  if (!records.length) {
    return (
      <div className="flex min-h-72 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 text-center shadow-sm">
        <span className="rounded-full bg-slate-100 p-3 text-slate-500"><ClipboardCheck size={22} /></span>
        <h3 className="mt-4 text-sm font-semibold text-slate-900">No attendance found</h3>
        <p className="mt-1 max-w-sm text-sm text-slate-500">Try a different date or clear your filters to see more attendance entries.</p>
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Attendance register</h2>
          <p className="mt-0.5 text-xs text-slate-500">Click a status or note to update the register.</p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700"><FileText size={14} /> {records.length} records</span>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-[900px] w-full text-left text-sm">
          <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
            <tr>
              <th scope="col" className="px-5 py-3 font-semibold">Student</th>
              <th scope="col" className="px-4 py-3 font-semibold">Class</th>
              <th scope="col" className="px-4 py-3 font-semibold">Date</th>
              <th scope="col" className="px-4 py-3 font-semibold">Status</th>
              <th scope="col" className="px-4 py-3 font-semibold">Remarks</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {records.map((record) => (
              <tr key={record.id} className="align-middle transition hover:bg-slate-50/70">
                <td className="px-5 py-4">
                  <p className="font-semibold text-slate-900">{record.studentName}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{record.studentId}</p>
                </td>
                <td className="px-4 py-4">
                  <p className="font-medium text-slate-700">{record.section}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{record.subject}</p>
                </td>
                <td className="whitespace-nowrap px-4 py-4 text-sm text-slate-600">{formatDate(record.date)}</td>
                <td className="px-4 py-4">
                  <select aria-label={`Status for ${record.studentName}`} value={record.status} onChange={(event) => onChange(record.id, { status: event.target.value as AttendanceStatus })} className={`rounded-lg px-3 py-2 text-xs font-semibold outline-none ring-1 ring-inset focus:ring-2 focus:ring-blue-500 ${statusClassName[record.status]}`}>
                    {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
                  </select>
                </td>
                <td className="px-4 py-4">
                  <input aria-label={`Remarks for ${record.studentName}`} value={record.remarks} onChange={(event) => onChange(record.id, { remarks: event.target.value })} placeholder="Add a note" className="h-9 w-56 rounded-lg border border-transparent bg-slate-50 px-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 hover:border-slate-200 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-50" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

