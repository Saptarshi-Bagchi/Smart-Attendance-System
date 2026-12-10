import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { ATTENDANCE_THRESHOLD, getRecords, getStats, getSubject, isAttendanceEditableDate, setRecord, subjectGuidance } from '../services/dashboardService';
import { buildMonthGrid } from '../utils/monthGrid';
import { getSubjectCalendarState, getSubjectMonthTotals } from '../utils/subjectCalendar';

const localDateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export function StudentSubjectPage({ studentId, enrollments, section, teacherEditable = false }: { studentId: string; enrollments: string[]; section: string; teacherEditable?: boolean }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [belowThreshold, setBelowThreshold] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [savedMessage, setSavedMessage] = useState('');
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const allSubjects = useMemo(() => enrollments.map((code) => ({ subject: getSubject(code), stats: getStats(code, [studentId]) })), [enrollments, studentId, refresh]);
  const requested = searchParams.get('subject');
  const lowest = [...allSubjects].sort((a, b) => a.stats.percentage - b.stats.percentage)[0];
  const selected = (requested && enrollments.includes(requested) ? requested : lowest?.subject.code) ?? enrollments[0];
  const list = allSubjects.filter(({ subject, stats }) => (!query || `${subject.code} ${subject.name} ${subject.teacherName}`.toLowerCase().includes(query.toLowerCase()))
    && (!belowThreshold || (stats.held > 0 && stats.percentage < ATTENDANCE_THRESHOLD)));

  const subject = getSubject(selected);
  const allSubjectRecords = useMemo(() => getRecords(selected, [studentId]), [selected, studentId, refresh]);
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
  const monthTotals = getSubjectMonthTotals(month.getFullYear(), month.getMonth(), selected, section, records);
  const editableSelectedDay = Boolean(teacherEditable && selectedDate && selectedDayRecords.length && isAttendanceEditableDate(selectedDate));
  const setSelectedDayStatus = (status: 'Present' | 'Absent') => {
    if (!editableSelectedDay || !selectedDate) return;
    selectedDayRecords.forEach((record) => setRecord(studentId, selected, selectedDate, record.period, status, record.classType));
    setRefresh((current) => current + 1);
    setSavedMessage('Attendance saved to this device.');
  };

  return <div className={`content student-subject-page${teacherEditable ? ' teacher-calendar-mode' : ''}`}>
    <div className="student-subject-layout">
      {!teacherEditable && <aside className="subject-list-pane" aria-label="Enrolled subjects">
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
      </aside>}

      <main className="subject-detail-pane" id="subject-details">
        <h2 className="subject-editorial-title">{subject.name}</h2>
        <div className="subject-summary-line"><strong>{subject.code}</strong><span>{stats.held ? `${stats.percentage}%` : 'No classes yet'}</span><span>{stats.attended} attended / {stats.held} held</span><span>{summaryGuidance}</span></div>
        <section className="card calendar-card subject-calendar" aria-label="Attendance calendar">
          <div className="calendar-card-header"><button className="icon-control" aria-label="Previous month" onClick={() => { setSelectedDate(null); setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1)); }}><ChevronLeft size={17}/></button><h3>{month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h3><button className="icon-control" aria-label="Next month" onClick={() => { setSelectedDate(null); setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1)); }}><ChevronRight size={17}/></button></div>
          <div className="calendar-grid"><div className="weekday-row">{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((name) => <span key={name}>{name}</span>)}</div><div className="month-days">{monthCells.map((date, index) => {
            if (!date) return <span className="calendar-blank" key={`blank-${index}`}/>;
            const key = localDateKey(date);
            const classification = getSubjectCalendarState(date, selected, section, records);
            const today = localDateKey(new Date()) === key;
            const dateText = date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
            const ariaText = classification.detail ? `${classification.label}: ${classification.detail}` : classification.label;
            return <button type="button" key={key} aria-label={`${dateText}. ${ariaText}. Click to view classes.`} aria-pressed={selectedDate === key} className={`month-day calendar-date-button day-${classification.state}${today ? ' today' : ''}${selectedDate === key ? ' selected-date' : ''}`} onClick={() => { setSavedMessage(''); setSelectedDate(key); }}>
              <span className="calendar-date-number">{date.getDate()}</span>
              {classification.state === 'present' && <span className="calendar-status-label"><span className="calendar-label-full">Present</span><span className="calendar-label-short" aria-hidden="true">P</span></span>}
              {classification.state === 'absent' && <span className="calendar-status-label"><span className="calendar-label-full">Absent</span><span className="calendar-label-short" aria-hidden="true">A</span></span>}
              {!['present', 'absent'].includes(classification.state) && <span className="calendar-status-label">{classification.label}</span>}
            </button>;
          })}</div></div>
          <div className="calendar-legend"><span><i className="legend-present"/>Present</span><span><i className="legend-absent"/>Absent</span><span><i className="legend-holiday"/>Holiday</span><span><i className="legend-empty"/>No class</span><span><i className="legend-not-started"/>Not started</span><span><i className="legend-upcoming"/>Upcoming</span></div>
          <p className="calendar-month-total">{monthTotals.present} present · {monthTotals.absent} absent · {monthTotals.holidays} holidays</p>
        </section>
        {selectedDate && <section className="selected-day-panel" aria-live="polite"><h3>{selectedDateLabel}</h3>{selectedDayRecords.length ? <><div className="selected-day-classes">{selectedDayRecords.map((record) => <div className="selected-day-class" key={record.id}><time>{record.startTime || `Period ${record.period}`}</time><span>{record.classType}</span><strong className={record.status === 'Absent' ? 'student-low-attendance' : ''}>{record.status}</strong></div>)}</div>{teacherEditable && <div className="calendar-edit-actions"><span>{savedMessage || (editableSelectedDay ? 'Edit this subject’s attendance' : 'This date cannot be edited.')}</span><button className="secondary" disabled={!editableSelectedDay} onClick={() => setSelectedDayStatus('Present')}>Present</button><button className="secondary" disabled={!editableSelectedDay} onClick={() => setSelectedDayStatus('Absent')}>Absent</button></div>}</> : <p>No classes recorded on this date.</p>}</section>}
      </main>
    </div>
  </div>;
}
