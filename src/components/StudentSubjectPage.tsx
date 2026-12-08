import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { ATTENDANCE_THRESHOLD, getRecords, getStats, getSubject, subjectGuidance } from '../services/dashboardService';
import { buildMonthGrid } from '../utils/monthGrid';

const localDateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export function StudentSubjectPage({ studentId, enrollments }: { studentId: string; enrollments: string[]; section: string }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [belowThreshold, setBelowThreshold] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const allSubjects = useMemo(() => enrollments.map((code) => ({ subject: getSubject(code), stats: getStats(code, [studentId]) })), [enrollments, studentId]);
  const requested = searchParams.get('subject');
  const lowest = [...allSubjects].sort((a, b) => a.stats.percentage - b.stats.percentage)[0];
  const selected = (requested && enrollments.includes(requested) ? requested : lowest?.subject.code) ?? enrollments[0];
  const list = allSubjects.filter(({ subject, stats }) => (!query || `${subject.code} ${subject.name} ${subject.teacherName}`.toLowerCase().includes(query.toLowerCase()))
    && (!belowThreshold || (stats.held > 0 && stats.percentage < ATTENDANCE_THRESHOLD)));

  const subject = getSubject(selected);
  const allSubjectRecords = useMemo(() => getRecords(selected, [studentId]), [selected, studentId]);
  const records = useMemo(() => [...allSubjectRecords]
    .sort((a, b) => a.date.localeCompare(b.date) || a.period - b.period), [allSubjectRecords]);
  const stats = getStats(selected, [studentId]);
  const guidance = subjectGuidance(studentId, selected);
  const monthCells = useMemo(() => buildMonthGrid(month.getFullYear(), month.getMonth()), [month]);
  const calendarRecords = new Map<string, typeof records>();
  records.forEach((record) => {
    const dayRecords = calendarRecords.get(record.date) ?? [];
    dayRecords.push(record);
    calendarRecords.set(record.date, dayRecords);
  });
  const selectedDayRecords = selectedDate ? calendarRecords.get(selectedDate) ?? [] : [];
  const selectedDateLabel = selectedDate
    ? new Date(`${selectedDate}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
    : '';
  const openSubject = (code: string) => { setSelectedDate(null); setSearchParams({ subject: code }); };
  const summaryGuidance = guidance.kind === 'attend' ? `Attend ${guidance.value} consecutive classes to reach 75%.`
    : guidance.kind === 'miss' ? `You may miss ${guidance.value} classes and stay at or above 75%.` : 'No classes yet.';
  const monthPrefix = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`;
  const monthRecords = records.filter((record) => record.date.startsWith(monthPrefix));
  const monthPresent = monthRecords.filter((record) => record.status === 'Present').length;
  const monthAbsent = monthRecords.filter((record) => record.status === 'Absent').length;

  return <div className="content student-subject-page">
    <div className="student-subject-layout">
      <aside className="subject-list-pane" aria-label="Enrolled subjects">
        <div className="subject-list-toolbar">
          <label className="subject-search"><Search size={16}/><span className="sr-only">Search subjects</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search subjects" /></label>
          <label className="subject-below-filter"><input type="checkbox" checked={belowThreshold} onChange={(event) => setBelowThreshold(event.target.checked)} />Below 75%</label>
        </div>
        <select className="subject-mobile-select" aria-label="Choose subject" value={selected} onChange={(event) => openSubject(event.target.value)}>
          {list.map(({ subject: rowSubject, stats: rowStats }) => <option key={rowSubject.code} value={rowSubject.code}>{rowSubject.code} · {rowStats.held ? `${rowStats.percentage}%` : 'No classes yet'}</option>)}
        </select>
        <div className="subject-picker-list">{list.map(({ subject: rowSubject, stats: rowStats }) => {
          const warning = rowStats.held > 0 && rowStats.percentage < ATTENDANCE_THRESHOLD;
          return <button className={`subject-picker-row${selected === rowSubject.code ? ' selected' : ''}`} key={rowSubject.code} onClick={() => openSubject(rowSubject.code)} aria-current={selected === rowSubject.code ? 'true' : undefined}>
            <span className="subject-picker-code">{rowSubject.code}</span><span className="subject-picker-name">{rowSubject.name}</span><strong className={warning ? 'student-low-attendance' : ''}>{rowStats.held ? `${rowStats.percentage}%` : '—'}</strong><small>{rowStats.attended} / {rowStats.held} attended</small>
          </button>;
        })}{!list.length && <p className="empty-state">No subjects match these filters.</p>}</div>
      </aside>

      <main className="subject-detail-pane" id="subject-details">
        <h2 className="subject-editorial-title">{subject.name}</h2>
        <div className="subject-summary-line"><strong>{subject.code}</strong><span>{stats.held ? `${stats.percentage}%` : 'No classes yet'}</span><span>{stats.attended} attended / {stats.held} held</span><span>{summaryGuidance}</span></div>
        <section className="card calendar-card subject-calendar" aria-label="Attendance calendar">
          <div className="calendar-card-header"><button className="icon-control" aria-label="Previous month" onClick={() => { setSelectedDate(null); setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1)); }}><ChevronLeft size={17}/></button><h3>{month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h3><button className="icon-control" aria-label="Next month" onClick={() => { setSelectedDate(null); setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1)); }}><ChevronRight size={17}/></button></div>
          <div className="calendar-grid"><div className="weekday-row">{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((name) => <span key={name}>{name}</span>)}</div><div className="month-days">{monthCells.map((date, index) => {
            if (!date) return <span className="calendar-blank" key={`blank-${index}`}/>;
            const key = localDateKey(date);
            const dayRecords = calendarRecords.get(key) ?? [];
            const onlyPresent = dayRecords[0]?.status === 'Present';
            const onlyAbsent = dayRecords[0]?.status === 'Absent';
            const today = localDateKey(new Date()) === key;
            const dateText = date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
            const ariaText = dayRecords.length ? dayRecords.map((record) => `${record.startTime || `period ${record.period}`}: ${record.status}`).join('; ') : 'No classes';
            return <button type="button" key={key} aria-label={`${dateText}. ${ariaText}. Click to view classes.`} aria-pressed={selectedDate === key} className={`month-day calendar-date-button${onlyPresent ? ' day-present' : ''}${onlyAbsent ? ' day-absent' : ''}${today ? ' today' : ''}${selectedDate === key ? ' selected-date' : ''}`} onClick={() => setSelectedDate(key)}>
              <span className="calendar-date-number">{date.getDate()}</span>
              {onlyPresent && <span className="calendar-status-label"><span className="calendar-label-full">Present</span><span className="calendar-label-short" aria-hidden="true">P</span></span>}
              {onlyAbsent && <span className="calendar-status-label"><span className="calendar-label-full">Absent</span><span className="calendar-label-short" aria-hidden="true">A</span></span>}
            </button>;
          })}</div></div>
          <div className="calendar-legend"><span><i className="legend-present"/>Present</span><span><i className="legend-absent"/>Absent</span><span><i className="legend-empty">–</i>No class</span></div>
          <p className="calendar-month-total">{monthPresent} present · {monthAbsent} absent</p>
        </section>
        {selectedDate && <section className="selected-day-panel" aria-live="polite"><h3>{selectedDateLabel}</h3>{selectedDayRecords.length ? <div className="selected-day-classes">{selectedDayRecords.map((record) => <div className="selected-day-class" key={record.id}><time>{record.startTime || `Period ${record.period}`}</time><span>{record.classType}</span><strong className={record.status === 'Absent' ? 'student-low-attendance' : ''}>{record.status}</strong></div>)}</div> : <p>No classes recorded on this date.</p>}</section>}
      </main>
    </div>
  </div>;
}
