import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertTriangle, CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { ATTENDANCE_THRESHOLD, getRecords, getStats, getSubject, subjectGuidance, type AttendanceClassType } from '../services/dashboardService';
import { getRoutineForSection, ROUTINE_DAYS, timeToMinutes } from '../services/routineService';

type SubjectFilter = 'All' | AttendanceClassType;
type SortBy = 'name' | 'percentage' | 'faculty';
const subjectAccent: Record<string, string> = {
  AITW: 'var(--subject-aitw)', SPIU: 'var(--subject-spiu)', UOSD: 'var(--subject-uosd)',
  IPS: 'var(--subject-ips)', IES: 'var(--subject-ies)', RVC: 'var(--subject-rvc)', CNC: 'var(--subject-cnc)',
};
const localDateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const weekDay = (date: Date) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][date.getDay()];

function nextClassFor(slots: ReturnType<typeof getRoutineForSection>) {
  const now = new Date();
  const today = weekDay(now);
  const minute = now.getHours() * 60 + now.getMinutes();
  const todays = slots.filter((slot) => slot.day === today).sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start));
  const current = todays.find((slot) => timeToMinutes(slot.start) <= minute && timeToMinutes(slot.end) > minute);
  if (current) return { slot: current, current: true };
  const todayNext = todays.find((slot) => timeToMinutes(slot.start) > minute);
  if (todayNext) return { slot: todayNext, current: false };
  for (let offset = 1; offset <= 7; offset += 1) {
    const day = ROUTINE_DAYS[(ROUTINE_DAYS.indexOf(today as typeof ROUTINE_DAYS[number]) + offset) % ROUTINE_DAYS.length];
    const slot = slots.filter((item) => item.day === day).sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start))[0];
    if (slot) return { slot, current: false };
  }
  return null;
}

export function StudentSubjectPage({ studentId, enrollments, section }: { studentId: string; enrollments: string[]; section: string }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [belowThreshold, setBelowThreshold] = useState(false);
  const [sortBy, setSortBy] = useState<SortBy>('name');
  const [recordType, setRecordType] = useState<SubjectFilter>('All');
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const allSubjects = useMemo(() => enrollments.map((code) => ({ subject: getSubject(code), stats: getStats(code, [studentId]) })), [enrollments, studentId]);
  const requested = searchParams.get('subject');
  const lowest = [...allSubjects].sort((a, b) => a.stats.percentage - b.stats.percentage)[0];
  const selected = (requested && enrollments.includes(requested) ? requested : lowest?.subject.code) ?? enrollments[0];
  const list = allSubjects.filter(({ subject, stats }) => (!query || `${subject.code} ${subject.name} ${subject.teacherName}`.toLowerCase().includes(query.toLowerCase()))
    && (!belowThreshold || (stats.held > 0 && stats.percentage < ATTENDANCE_THRESHOLD)))
    .sort((a, b) => sortBy === 'percentage' ? a.stats.percentage - b.stats.percentage
      : sortBy === 'faculty' ? a.subject.teacherName.localeCompare(b.subject.teacherName)
        : a.subject.name.localeCompare(b.subject.name));

  const subject = getSubject(selected);
  const allSubjectRecords = useMemo(() => getRecords(selected, [studentId]), [selected, studentId]);
  const records = useMemo(() => allSubjectRecords.filter((record) => recordType === 'All' || record.classType === recordType)
    .sort((a, b) => b.date.localeCompare(a.date) || b.period - a.period), [allSubjectRecords, recordType]);
  const stats = getStats(selected, [studentId]);
  const guidance = subjectGuidance(studentId, selected);
  const subjectSlots = getRoutineForSection(section).filter((slot) => slot.subjectCode === selected);
  const upcoming = nextClassFor(subjectSlots);
  const monthCells = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    const offset = (first.getDay() + 6) % 7;
    return [...Array.from({ length: offset }, () => null), ...Array.from({ length: count }, (_, index) => new Date(month.getFullYear(), month.getMonth(), index + 1))];
  }, [month]);
  const calendarRecords = new Map<string, typeof records>();
  records.forEach((record) => {
    const dayRecords = calendarRecords.get(record.date) ?? [];
    dayRecords.push(record);
    calendarRecords.set(record.date, dayRecords);
  });
  const openSubject = (code: string) => setSearchParams({ subject: code });

  return <div className="content student-subject-page">
    <div className="page-intro subject-page-heading"><div><p className="eyebrow">STUDENT SUBJECTS · READ ONLY</p><h2>Subjects</h2><p className="muted">Select a subject to review attendance and class history.</p></div></div>
    <div className="student-subject-layout">
      <aside className="subject-list-pane" aria-label="Enrolled subjects">
        <div className="subject-list-toolbar">
          <label className="subject-search"><Search size={16}/><span className="sr-only">Search subjects</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search subjects" /></label>
          <label className="subject-below-filter"><input type="checkbox" checked={belowThreshold} onChange={(event) => setBelowThreshold(event.target.checked)} />Below 75%</label>
          <label className="subject-sort"><span className="sr-only">Sort subjects by</span><select value={sortBy} onChange={(event) => setSortBy(event.target.value as SortBy)}><option value="name">Name</option><option value="percentage">Attendance</option><option value="faculty">Faculty</option></select><ChevronDown size={14}/></label>
        </div>
        <select className="subject-mobile-select" aria-label="Choose subject" value={selected} onChange={(event) => openSubject(event.target.value)}>
          {list.map(({ subject: rowSubject, stats: rowStats }) => <option key={rowSubject.code} value={rowSubject.code}>{rowSubject.code} · {rowStats.held ? `${rowStats.percentage}%` : 'No classes yet'}</option>)}
        </select>
        <div className="subject-picker-list">{list.map(({ subject: rowSubject, stats: rowStats }) => {
          const warning = rowStats.held > 0 && rowStats.percentage < ATTENDANCE_THRESHOLD;
          return <button className={`subject-picker-row${selected === rowSubject.code ? ' selected' : ''}`} key={rowSubject.code} onClick={() => openSubject(rowSubject.code)} aria-current={selected === rowSubject.code ? 'true' : undefined}>
            <span className={`subject-picker-code code-${rowSubject.code.toLowerCase()}`}>{rowSubject.code}</span><span className="subject-picker-name">{rowSubject.name}</span><strong>{rowStats.held ? `${rowStats.percentage}%` : '—'}</strong>{warning && <AlertTriangle size={15} aria-label="Below 75%"/>}
          </button>;
        })}{!list.length && <p className="empty-state">No subjects match these filters.</p>}</div>
      </aside>

      <main className="subject-detail-pane" id="subject-details">
        <div className="subject-detail-topline"><div><p className="eyebrow">{subject.code} · {subject.teacherName}</p><h2>{subject.name}</h2><p className="muted">Section {section} · {subject.teacherName}</p></div><div className="subject-detail-next"><span className="eyebrow">{upcoming?.current ? 'CURRENT CLASS' : 'NEXT CLASS'}</span>{upcoming ? <><strong>{upcoming.slot.day} · {upcoming.slot.start}–{upcoming.slot.end}</strong><small>{upcoming.slot.room} · {upcoming.slot.teacher}</small></> : <strong>No scheduled classes</strong>}</div></div>
        <div className="subject-summary-line"><span><b>{stats.attended}</b> attended / <b>{stats.held}</b> held</span><strong>{stats.held ? `${stats.percentage}%` : 'No classes yet'}</strong><span>{guidance.kind === 'attend' ? `Attend ${guidance.value} consecutive classes to recover.` : guidance.kind === 'miss' ? `You may miss ${guidance.value} and remain at or above 75%.` : 'No classes have been held yet.'}</span></div>
        <div className="subject-full-strip" role="progressbar" aria-label={`${subject.code} attendance`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={stats.held ? stats.percentage : 0}><span style={{ width: `${stats.held ? stats.percentage : 0}%`, background: subjectAccent[selected] }}/><i aria-hidden="true"/></div>

        <section className="subject-weekly-slots"><div className="section-heading-inline"><div><h3>Weekly slots</h3><p className="muted">5th semester B.Tech · Odd Semester 2026</p></div></div><div className="subject-weekly-grid">{ROUTINE_DAYS.map((day) => {
          const daySlots = subjectSlots.filter((slot) => slot.day === day).sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start));
          return <div className="subject-weekly-day" key={day}><b>{day}</b>{daySlots.map((slot) => <span key={slot.id}>{slot.start}–{slot.end}<small>{slot.room}</small>{slot.isSample && <em>Sample</em>}</span>)}{!daySlots.length && <span className="muted">—</span>}</div>;
        })}</div></section>

        <div className="subject-history-controls"><div><h3>Attendance calendar</h3><p className="muted">Filter records by Lecture or Lab.</p></div><div className="segmented" aria-label="Filter attendance record type">{(['All', 'Lecture', 'Lab'] as const).map((filter) => <button className={recordType === filter ? 'selected' : ''} key={filter} onClick={() => setRecordType(filter)}>{filter}</button>)}</div></div>
        <div className="subject-history-grid">
          <section className="card calendar-card"><div className="card-head"><div><h3>{month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h3><p className="muted">Each scheduled class is shown separately.</p></div><div className="month-controls"><button className="icon-control" aria-label="Previous month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}><ChevronLeft size={17}/></button><button className="icon-control" aria-label="Next month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}><ChevronRight size={17}/></button></div></div>
            <div className="calendar-grid"><div className="weekday-row">{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((name) => <span key={name}>{name}</span>)}</div><div className="month-days">{monthCells.map((date, index) => { if (!date) return <span className="calendar-blank" key={`blank-${index}`}/>; const key = localDateKey(date); const dayRecords = calendarRecords.get(key) ?? []; const status = dayRecords.some((record) => record.status === 'Absent') ? 'absent' : dayRecords.length ? 'present' : ''; const today = localDateKey(new Date()) === key; const spokenStatuses = dayRecords.map((record) => `${record.startTime || `period ${record.period}`}: ${record.status}`).join('; '); return <span key={key} aria-label={`${key}: ${spokenStatuses || 'No class'}${today ? ', today' : ''}`} className={`month-day ${status || 'no-class'} ${today ? 'today' : ''}`}><b>{date.getDate()}</b>{dayRecords.length ? <span className="calendar-day-records">{dayRecords.map((record) => <small className={`calendar-class-status ${record.status.toLowerCase()}`} key={record.id}><time>{record.startTime || `P${record.period}`}</time><span>{record.status}</span></small>)}</span> : <small className="calendar-no-class">No class</small>}{today && <i>Today</i>}</span>; })}</div></div>
            <div className="calendar-legend"><span><i className="present-dot"/>Present</span><span><i className="absent-dot"/>Absent</span><span><i className="neutral-dot"/>No class</span></div>
          </section>
        </div>
        <section className="card history-card subject-history-full"><div className="card-head"><div><h3>Attendance history</h3><p className="muted">Newest first · {recordType}</p></div></div><div className="history-list">{records.slice(0, 80).map((record) => { const date = new Date(`${record.date}T12:00:00`); return <div className="history-row" key={record.id}><CalendarDays size={16}/><div className="history-date"><b>{date.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}</b><small>{record.startTime || `${String(record.period).padStart(2, '0')}:00`} · {record.classType}</small></div><span className={`badge ${record.status === 'Present' ? 'success' : 'danger'}`}>{record.status}</span></div>; })}{!records.length && <p className="empty-state">No {recordType.toLowerCase()} attendance records yet.</p>}</div></section>
      </main>
    </div>
  </div>;
}
