import { CalendarDays, RotateCcw, Search, SlidersHorizontal } from 'lucide-react'
import type { TeacherClass, TeacherFilters as TeacherFilterValues, AttendanceStatus } from './teacherTypes'

type TeacherFiltersProps = {
  filters: TeacherFilterValues
  classes: TeacherClass[]
  resultCount: number
  totalCount: number
  onChange: (changes: Partial<TeacherFilterValues>) => void
  onReset: () => void
}

const statuses: Array<AttendanceStatus | 'All'> = ['All', 'Present', 'Absent', 'Late', 'Excused']

const inputClassName = 'mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-50'

export function TeacherFilters({ filters, classes, resultCount, totalCount, onChange, onReset }: TeacherFiltersProps) {
  const hasFilters = Boolean(filters.search || filters.classId || filters.status !== 'All')

  return (
    <section aria-label="Filter attendance" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="rounded-lg bg-blue-50 p-2 text-blue-600"><SlidersHorizontal size={17} /></span>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Find attendance</h2>
            <p className="text-xs text-slate-500">Narrow the register before making edits</p>
          </div>
        </div>
        {hasFilters && (
          <button type="button" onClick={onReset} className="inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-semibold text-slate-500 transition hover:bg-slate-50 hover:text-slate-900">
            <RotateCcw size={14} /> Reset filters
          </button>
        )}
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-[1.5fr_1fr_1fr_1.4fr]">
        <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
          Search student
          <span className="relative block">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={filters.search} onChange={(event) => onChange({ search: event.target.value })} placeholder="Name or student ID" className={`${inputClassName} pl-9`} />
          </span>
        </label>
        <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
          Date
          <span className="relative block">
            <CalendarDays size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input type="date" value={filters.date} onChange={(event) => onChange({ date: event.target.value })} className={`${inputClassName} pl-9`} />
          </span>
        </label>
        <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
          Class
          <select value={filters.classId} onChange={(event) => onChange({ classId: event.target.value })} className={inputClassName}>
            <option value="">All classes</option>
            {classes.map((item) => <option key={item.id} value={item.id}>{item.section} · {item.subject}</option>)}
          </select>
        </label>
        <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
          Status
          <select value={filters.status} onChange={(event) => onChange({ status: event.target.value as TeacherFilterValues['status'] })} className={inputClassName}>
            {statuses.map((status) => <option key={status} value={status}>{status === 'All' ? 'All statuses' : status}</option>)}
          </select>
        </label>
      </div>
      <p className="mt-4 text-xs text-slate-500">Showing <span className="font-semibold text-slate-700">{resultCount}</span> of {totalCount} attendance entries</p>
    </section>
  )
}

