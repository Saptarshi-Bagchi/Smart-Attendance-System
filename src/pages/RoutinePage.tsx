import { useMemo } from 'react';
import { CalendarDays, Clock3, MapPin, UserRound } from 'lucide-react';
import { getSubject } from '../services/dashboardService';
import { getRoutineForSection, getRoutineForTeacher, ROUTINE_DAYS, timeToMinutes, type RoutineDay, type RoutineSlot } from '../services/routineService';

function dayName(date: Date): RoutineDay {
  return (['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][date.getDay()]) as RoutineDay;
}

function currentAndNext(slots: RoutineSlot[], now: Date) {
  const today = dayName(now);
  const minute = now.getHours() * 60 + now.getMinutes();
  const todaysSlots = slots.filter((slot) => slot.day === today).sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start));
  const current = todaysSlots.filter((slot) => timeToMinutes(slot.start) <= minute && timeToMinutes(slot.end) > minute);
  const nextToday = todaysSlots.find((slot) => timeToMinutes(slot.start) > minute);
  const next = nextToday ?? ROUTINE_DAYS.slice(1).map((_, offset) => ROUTINE_DAYS[(ROUTINE_DAYS.indexOf(today) + offset + 1) % ROUTINE_DAYS.length])
    .map((day) => slots.filter((slot) => slot.day === day).sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start))[0])
    .find(Boolean);
  return { current, next };
}

function RoutineSlotCard({ slot, highlighted = false }: { slot: RoutineSlot; highlighted?: boolean }) {
  const subject = getSubject(slot.subjectCode);
  return <article className={`routine-slot${highlighted ? ' is-current' : ''}`}>
    <div className="routine-slot-top"><time>{slot.start}–{slot.end}</time>{slot.isSample && <span className="routine-sample">Sample</span>}</div>
    <strong className={`routine-subject routine-${slot.subjectCode.toLowerCase()}`}>{slot.subjectCode}</strong>
    <span className="routine-subject-name">{subject.name}</span>
    {slot.section !== '24E1Q1' && <span className="routine-section">Section {slot.section}</span>}
    <span className="routine-meta"><MapPin size={13}/>{slot.room}</span>
    <span className="routine-meta"><UserRound size={13}/>{slot.teacher}</span>
  </article>;
}

export function RoutinePage({ section, subjectCode }: { section?: string; subjectCode?: string }) {
  const now = new Date();
  const day = dayName(now);
  const isTeacher = Boolean(subjectCode);
  const slots = useMemo(() => (subjectCode ? getRoutineForTeacher(subjectCode) : getRoutineForSection(section || '24E1Q1')),
    [section, subjectCode]);
  const { current, next } = currentAndNext(slots, now);
  const title = isTeacher ? `${subjectCode} weekly teaching routine` : 'Your weekly routine';
  return <div className="content routine-page">
    <div className="page-intro"><div><p className="eyebrow">{isTeacher ? 'TEACHER SCHEDULE' : `STUDENT ROUTINE · SECTION ${section}`}</p><h2>{title}</h2><p className="muted">5th semester B.Tech · Odd Semester 2026 · Room E-408 · Lab sessions in CNC Comp Lab</p></div></div>
    <div className="routine-summary">
      <section className="routine-summary-card"><span className="eyebrow">{current.length ? 'HAPPENING NOW' : 'TODAY'}</span>
        {current.length ? current.map((slot) => <div className="routine-highlight" key={slot.id}><b>{slot.subjectCode} · Section {slot.section}</b><span>{slot.start}–{slot.end} · {slot.room}</span><small>{slot.teacher}</small></div>) : <strong>{day === 'Sun' ? 'Sunday is off' : `No class in progress · ${day}`}</strong>}
      </section>
      <section className="routine-summary-card"><span className="eyebrow">NEXT CLASS</span>
        {next ? <div className="routine-highlight"><b>{next.subjectCode}{isTeacher ? ` · Section ${next.section}` : ''}</b><span>{next.day} · {next.start}–{next.end} · {next.room}</span><small>{next.teacher}</small></div> : <strong>No upcoming classes</strong>}
      </section>
    </div>
    <div className="routine-week" aria-label="Weekly class schedule">
      {ROUTINE_DAYS.map((weekday) => {
        const daySlots = slots.filter((slot) => slot.day === weekday).sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start));
        return <section className={`routine-day${weekday === day ? ' is-today' : ''}`} key={weekday}>
          <div className="routine-day-header"><CalendarDays size={15}/><h3>{weekday}</h3>{weekday === day && <span>Today</span>}</div>
          <div className="routine-day-list">{daySlots.map((slot) => <RoutineSlotCard key={slot.id} slot={slot} highlighted={current.some((item) => item.id === slot.id)} />)}
            {!daySlots.length && <p className="routine-empty">{weekday === 'Sun' ? 'Sunday is off' : 'No scheduled classes'}</p>}
          </div>
        </section>;
      })}
    </div>
  </div>;
}
