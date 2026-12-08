import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ATTENDANCE_THRESHOLD, getRecords, getStats, getSubject, subjectGuidance, type AttendanceClassType, type AttendanceRecord } from '../services/dashboardService';
import { getRoutineForSection, ROUTINE_DAYS, timeToMinutes } from '../services/routineService';

type SubjectFilter = 'All' | AttendanceClassType;

const subjectAccent: Record<string, string> = {
  AITW: 'var(--subject-aitw)', SPIU: 'var(--subject-spiu)', UOSD: 'var(--subject-uosd)',
  IPS: 'var(--subject-ips)', IES: 'var(--subject-ies)', RVC: 'var(--subject-rvc)', CNC: 'var(--subject-cnc)',
};
const localDateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const weekDay = (date: Date) => (['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][date.getDay()]);

function guidanceText(studentId: string, code: string) {
  const guidance = subjectGuidance(studentId, code);
  return guidance.kind === 'attend' ? `Attend the next ${guidance.value} classes to reach 75%.`
    : guidance.kind === 'miss' ? `You may miss ${guidance.value} classes and remain at 75% or above.`
      : 'No classes have been held yet.';
}

function dateTrend(records: AttendanceRecord[]) {
  const today = new Date();
  const currentMonday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  currentMonday.setDate(currentMonday.getDate() - ((currentMonday.getDay() + 6) % 7));
  return Array.from({ length: 8 }, (_, index) => {
    const start = new Date(currentMonday);
    start.setDate(start.getDate() - (7 * (7 - index)));
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    const rows = records.filter((record) => {
      const date = new Date(`${record.date}T12:00:00`);
      return date >= start && date < end;
    });
    const attended = rows.filter((record) => record.status === 'Present').length;
    return { week: start.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }), percentage: rows.length ? Math.round(attended / rows.length * 100) : null };
  });
}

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
  const requested = searchParams.get('subject');
  const selected = requested && enrollments.includes(requested) ? requested : null;
  const [query, setQuery] = useState('');
  const [belowThreshold, setBelowThreshold] = useState(false);
  const [sortBy, setSortBy] = useState<'name' | 'percentage' | 'faculty'>('name');
  const [recordType, setRecordType] = useState<SubjectFilter>('All');
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));

  const overview = useMemo(() => enrollments.map((code) => {
    const subject = getSubject(code);
    return { subject, stats: getStats(code, [studentId]), guidance: guidanceText(studentId, code) };
  }).filter(({ subject, stats }) => (!query || `${subject.code} ${subject.name} ${subject.teacherName}`.toLowerCase().includes(query.toLowerCase()))
    && (!belowThreshold || (stats.held > 0 && stats.percentage < ATTENDANCE_THRESHOLD)))
    .sort((a, b) => sortBy === 'percentage' ? a.stats.percentage - b.stats.percentage
      : sortBy === 'faculty' ? a.subject.teacherName.localeCompare(b.subject.teacherName)
        : a.subject.name.localeCompare(b.subject.name)), [enrollments, studentId, query, belowThreshold, sortBy]);

  const subject = selected ? getSubject(selected) : null;
  const records = useMemo(() => selected ? getRecords(selected, [studentId])
    .filter((record) => recordType === 'All' || record.classType === recordType)
    .sort((a, b) => b.date.localeCompare(a.date) || b.period - a.period) : [], [selected, studentId, recordType]);
  const allSubjectRecords = useMemo(() => selected ? getRecords(selected, [studentId]) : [], [selected, studentId]);
  const stats = selected ? getStats(selected, [studentId]) : null;
  const subjectSlots = selected ? getRoutineForSection(section).filter((slot) => slot.subjectCode === selected) : [];
  const upcoming = selected ? nextClassFor(subjectSlots) : null;
  const monthCells = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    const offset = (first.getDay() + 6) % 7;
    return [...Array.from({ length: offset }, () => null), ...Array.from({ length: count }, (_, index) => new Date(month.getFullYear(), month.getMonth(), index + 1))];
  }, [month]);
  const calendarStatus = new Map<string, 'Present' | 'Absent'>();
  records.forEach((record) => {
    const previous = calendarStatus.get(record.date);
    calendarStatus.set(record.date, previous === 'Absent' || record.status === 'Absent' ? 'Absent' : 'Present');
  });

  useEffect(() => {
    if (selected) document.getElementById('subject-details')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }, [selected]);

  const pickSubject = (code: string) => { setRecordType('All'); setSearchParams({ subject: code }); };
  const clearSubject = () => { setSearchParams({}); setRecordType('All'); };
  const trend = dateTrend(allSubjectRecords);

  return <div className="content student-subject-page">
    <div className="page-intro subject-page-heading"><div><p className="eyebrow">STUDENT SUBJECTS · READ ONLY</p><h2>Subjects</h2><p className="muted">Your attendance, progress, and class history for all enrolled subjects.</p></div></div>
    <div className="subject-overview-toolbar">
      <label className="subject-search"><Search size={16}/><span className="sr-only">Search subjects</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search subject, code, or faculty" /></label>
      <label className="subject-below-filter"><input type="checkbox" checked={belowThreshold} onChange={(event) => setBelowThreshold(event.target.checked)} />Below 75%</label>
      <label className="subject-sort">Sort by<select value={sortBy} onChange={(event) => setSortBy(event.target.value as typeof sortBy)}><option value="name">Subject name</option><option value="percentage">Attendance %</option><option value="faculty">Faculty</option></select><ChevronDown size={14}/></label>
    </div>
    <div className="table-wrap student-subject-overview-table"><table><thead><tr><th>Subject</th><th>Faculty</th><th>Attendance</th><th>Guidance</th></tr></thead><tbody>
      {overview.map(({ subject: rowSubject, stats: rowStats, guidance }) => <tr key={rowSubject.code} className={selected === rowSubject.code ? 'selected-subject-row' : ''}>
        <td><button className="subject-open-button" onClick={() => pickSubject(rowSubject.code)}><span className={`subject-table-code code-${rowSubject.code.toLowerCase()}`}>{rowSubject.code}</span><span>{rowSubject.name}</span><ChevronRight size={15}/></button></td>
        <td>{rowSubject.teacherName}</td>
        <td><div className="subject-table-progress"><span>{rowStats.held ? `${rowStats.percentage}%` : 'No classes yet'}</span><i style={{ '--subject-accent': subjectAccent[rowSubject.code], '--percent': `${rowStats.percentage}%` } as React.CSSProperties}><b/></i></div></td>
        <td>{guidance}</td>
      </tr>)}
      {!overview.length && <tr><td colSpan={4}><p className="empty-state">No subjects match your search and filters.</p></td></tr>}
    </tbody></table></div>

    {subject && stats && <section className="subject-detail-section" id="subject-details" aria-labelledby="subject-detail-title">
      <div className="page-intro subject-detail-heading"><div><p className="eyebrow">{subject.code} · {subject.teacherName}</p><h2 id="subject-detail-title">{subject.name}</h2><p className="muted">Section {section} · {subject.teacherName}</p></div><button className="secondary" onClick={clearSubject}><ChevronLeft size={16}/>All subjects</button></div>
      <div className="subject-detail-stats">
        <section className="subject-detail-stat attendance-stat"><span className="eyebrow">ATTENDANCE</span><div className="detail-ring-wrap"><div className="progress-ring" role="img" aria-label={stats.held ? `${stats.percentage}% attendance` : 'No classes yet'} style={{ '--progress': `${stats.percentage}%` } as React.CSSProperties}><span>{stats.held ? `${stats.percentage}%` : '—'}</span></div><small>{stats.held ? (stats.percentage >= ATTENDANCE_THRESHOLD ? 'Meeting the 75% requirement' : 'Below the 75% requirement') : 'No classes yet'}</small></div></section>
        <section className="subject-detail-stat"><span className="eyebrow">ATTENDED / HELD</span><strong>{stats.attended}<small> / {stats.held}</small></strong><p>Each scheduled hour counts as one class</p></section>
        <section className="subject-detail-stat"><span className="eyebrow">GUIDANCE</span><strong className="plain-guidance">{guidanceText(studentId, subject.code)}</strong></section>
        <section className="subject-detail-stat next-class-stat"><span className="eyebrow">{upcoming?.current ? 'CURRENT CLASS' : 'NEXT CLASS'}</span>{upcoming ? <><strong>{upcoming.slot.day} · {upcoming.slot.start}–{upcoming.slot.end}</strong><p>{upcoming.slot.room} · {upcoming.slot.teacher}</p></> : <strong>No scheduled classes</strong>}</section>
      </div>

      <section className="card subject-weekly-slots"><div className="card-head"><div><h3>Weekly class slots</h3><p className="muted">Section {section} · 5th semester B.Tech · Odd Semester 2026</p></div></div><div className="subject-weekly-grid">{ROUTINE_DAYS.map((day) => <div className="subject-weekly-day" key={day}><b>{day}</b>{subjectSlots.filter((slot) => slot.day === day).sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start)).map((slot) => <span key={slot.id}>{slot.start}–{slot.end} · {slot.room} {slot.isSample && <em>Sample</em>}</span>)}{!subjectSlots.some((slot) => slot.day === day) && <span className="muted">—</span>}</div>)}</div></section>

      <section className="card subject-trend-card"><div className="card-head"><div><h3>Attendance trend</h3><p className="muted">Weekly attendance across scheduled hours</p></div></div><ResponsiveContainer width="100%" height={210}><LineChart data={trend}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="week" axisLine={false} tickLine={false}/><YAxis domain={[0, 100]} unit="%" axisLine={false} tickLine={false}/><Tooltip formatter={(value) => [`${value}%`, 'Attendance']}/><Line connectNulls type="monotone" dataKey="percentage" stroke="var(--mauve)" strokeWidth={2.5} dot={{ r: 3 }}/></LineChart></ResponsiveContainer></section>

      <div className="subject-history-controls"><div><h3>Attendance calendar & history</h3><p className="muted">Filter records by Lecture or Lab.</p></div><div className="segmented" aria-label="Filter attendance record type">{(['All', 'Lecture', 'Lab'] as const).map((filter) => <button className={recordType === filter ? 'selected' : ''} key={filter} onClick={() => setRecordType(filter)}>{filter}</button>)}</div></div>
      <div className="grid-two subject-history-grid">
        <section className="card calendar-card"><div className="card-head"><div><h3>Attendance calendar</h3><p className="muted">{month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</p></div><div className="month-controls"><button className="icon-control" aria-label="Previous month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}><ChevronLeft size={17}/></button><button className="icon-control" aria-label="Next month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}><ChevronRight size={17}/></button></div></div>
          <div className="calendar-grid"><div className="weekday-row">{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((name) => <span key={name}>{name}</span>)}</div><div className="month-days">{monthCells.map((date, index) => { if (!date) return <span className="calendar-blank" key={`blank-${index}`}/>; const key = localDateKey(date); const status = calendarStatus.get(key); const today = localDateKey(new Date()) === key; return <span key={key} aria-label={`${key}: ${status || 'No class'}${today ? ', today' : ''}`} className={`month-day ${status ? status.toLowerCase() : 'no-class'} ${today ? 'today' : ''}`}><b>{date.getDate()}</b>{status && <small>{status}</small>}{today && <i>Today</i>}</span>; })}</div></div>
          <div className="calendar-legend"><span><i className="present-dot"/>Present</span><span><i className="absent-dot"/>Absent</span><span><i className="neutral-dot"/>No class</span></div>
        </section>
        <section className="card history-card"><div className="card-head"><div><h3>Attendance history</h3><p className="muted">Newest first · {recordType}</p></div></div><div className="history-list">{records.slice(0, 80).map((record) => { const date = new Date(`${record.date}T12:00:00`); const hour = String(record.period).padStart(2, '0'); return <div className="history-row" key={record.id}><CalendarDays size={16}/><div className="history-date"><b>{date.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}</b><small>{record.startTime || `${hour}:00`} · {record.classType}</small></div><span className={`badge ${record.status === 'Present' ? 'success' : 'danger'}`}>{record.status}</span></div>; })}{!records.length && <p className="empty-state">No {recordType.toLowerCase()} attendance records yet.</p>}</div></section>
      </div>
    </section>}
  </div>;
}
