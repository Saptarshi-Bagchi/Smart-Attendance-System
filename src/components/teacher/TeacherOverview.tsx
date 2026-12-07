import { BarChart3, CheckCircle2, Clock3, Users } from 'lucide-react'
import type { TeacherAttendanceRecord, TeacherClass } from './teacherTypes'

type TeacherOverviewProps = {
  records: TeacherAttendanceRecord[]
  classes: TeacherClass[]
}

const statStyles = {
  blue: { icon: Users, iconClass: 'bg-blue-50 text-blue-600', valueClass: 'text-slate-950' },
  green: { icon: CheckCircle2, iconClass: 'bg-emerald-50 text-emerald-600', valueClass: 'text-emerald-700' },
  amber: { icon: Clock3, iconClass: 'bg-amber-50 text-amber-600', valueClass: 'text-amber-700' },
  violet: { icon: BarChart3, iconClass: 'bg-violet-50 text-violet-600', valueClass: 'text-violet-700' },
} as const

export function TeacherOverview({ records, classes }: TeacherOverviewProps) {
  const present = records.filter((record) => record.status === 'Present').length
  const late = records.filter((record) => record.status === 'Late').length
  const rate = records.length ? Math.round(((present + late) / records.length) * 100) : 0
  const absent = records.filter((record) => record.status === 'Absent').length
  const cards = [
    { label: 'Students in view', value: records.length, detail: `${classes.length} classes assigned`, tone: 'blue' as const },
    { label: 'Present today', value: present, detail: `${absent} absent`, tone: 'green' as const },
    { label: 'Late arrivals', value: late, detail: 'Needs follow-up', tone: 'amber' as const },
    { label: 'Attendance rate', value: `${rate}%`, detail: 'Present + late', tone: 'violet' as const },
  ]

  return (
    <section aria-label="Attendance overview" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const style = statStyles[card.tone]
        const Icon = style.icon
        return (
          <article key={card.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-slate-500">{card.label}</p>
                <p className={`mt-3 text-3xl font-semibold tracking-tight ${style.valueClass}`}>{card.value}</p>
                <p className="mt-2 text-xs text-slate-500">{card.detail}</p>
              </div>
              <span className={`rounded-xl p-2.5 ${style.iconClass}`}><Icon size={19} strokeWidth={2} /></span>
            </div>
          </article>
        )
      })}
    </section>
  )
}

