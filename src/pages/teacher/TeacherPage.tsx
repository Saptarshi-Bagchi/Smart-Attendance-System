import { Download, Save, ShieldCheck } from 'lucide-react'
import { useMemo, useState } from 'react'
import { TeacherAttendanceTable } from '../../components/teacher/TeacherAttendanceTable'
import { TeacherFilters } from '../../components/teacher/TeacherFilters'
import { TeacherOverview } from '../../components/teacher/TeacherOverview'
import { demoTeacherPageData, getTodayIso } from '../../components/teacher/teacherAdapter'
import { downloadAttendanceCsv } from '../../components/teacher/teacherExport'
import type { TeacherAttendanceRecord, TeacherFilters as TeacherFilterValues, TeacherPageData } from '../../components/teacher/teacherTypes'

export type TeacherPageProps = {
  data?: TeacherPageData
  onSave?: (records: TeacherAttendanceRecord[]) => void
}

const initialFilters = (): TeacherFilterValues => ({ date: getTodayIso(), classId: '', status: 'All', search: '' })

export function TeacherPage({ data = demoTeacherPageData, onSave }: TeacherPageProps) {
  const [records, setRecords] = useState<TeacherAttendanceRecord[]>(data.records)
  const [filters, setFilters] = useState<TeacherFilterValues>(initialFilters)
  const [hasChanges, setHasChanges] = useState(false)
  const [savedMessage, setSavedMessage] = useState('')

  const classSection = useMemo(() => data.classes.find((item) => item.id === filters.classId)?.section, [data.classes, filters.classId])
  const overviewRecords = useMemo(() => records.filter((record) => {
    const search = filters.search.trim().toLowerCase()
    const matchesSearch = !search || `${record.studentName} ${record.studentId}`.toLowerCase().includes(search)
    return record.date === filters.date && (!classSection || record.section === classSection) && matchesSearch
  }), [classSection, filters.date, filters.search, records])
  const visibleRecords = useMemo(() => overviewRecords.filter((record) => filters.status === 'All' || record.status === filters.status), [filters.status, overviewRecords])

  const updateFilters = (changes: Partial<TeacherFilterValues>) => {
    setFilters((current) => ({ ...current, ...changes }))
    setSavedMessage('')
  }

  const updateRecord = (id: string, changes: Partial<TeacherAttendanceRecord>) => {
    setRecords((current) => current.map((record) => record.id === id ? { ...record, ...changes } : record))
    setHasChanges(true)
    setSavedMessage('')
  }

  const saveChanges = () => {
    onSave?.(records)
    setHasChanges(false)
    setSavedMessage('Attendance changes saved')
  }

  const exportRecords = () => {
    const dateLabel = filters.date || 'attendance'
    downloadAttendanceCsv(visibleRecords, `aura-attendance-${dateLabel}.csv`)
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-7 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700"><ShieldCheck size={14} /> Teacher workspace</div>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">Good morning, {data.teacherName.split(' ')[0]}</h1>
            <p className="mt-2 text-sm text-slate-500">{data.teacherRole}. Keep today&apos;s register accurate and up to date.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={exportRecords} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50"><Download size={17} /> Export CSV</button>
            <button type="button" onClick={saveChanges} disabled={!hasChanges} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"><Save size={17} /> Save changes</button>
          </div>
        </header>

        <div className="space-y-5">
          <TeacherOverview records={overviewRecords} classes={data.classes} />
          <TeacherFilters filters={filters} classes={data.classes} resultCount={visibleRecords.length} totalCount={overviewRecords.length} onChange={updateFilters} onReset={() => setFilters(initialFilters())} />
          <TeacherAttendanceTable records={visibleRecords} onChange={updateRecord} />
          <div className="flex min-h-6 items-center justify-between gap-4 px-1 text-xs text-slate-500" aria-live="polite">
            <span>{savedMessage}</span>
            {hasChanges && <span className="font-medium text-amber-700">You have unsaved edits</span>}
          </div>
        </div>
      </div>
    </main>
  )
}

export default TeacherPage

