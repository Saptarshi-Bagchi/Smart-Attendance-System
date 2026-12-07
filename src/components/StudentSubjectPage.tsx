import { useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { getRecords, getStats, getSubject, subjectGuidance } from '../services/dashboardService';

export function StudentSubjectPage({ studentId, enrollments }: { studentId: string; enrollments: string[] }) {
  const [selected, setSelected] = useState(enrollments[0]);
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const subject = getSubject(selected);
  const records = getRecords(selected, [studentId]).sort((a, b) => b.date.localeCompare(a.date));
  const stats = getStats(selected, [studentId]);
  const guidance = subjectGuidance(studentId, selected);
  const monthLabel = month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const cells = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    const offset = (first.getDay() + 6) % 7;
    return [...Array.from({ length: offset }, () => null), ...Array.from({ length: days }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1))];
  }, [month]);
  const byDate = new Map(records.map((record) => [record.date, record.status]));
  const percent = stats.held ? stats.percentage : 0;
  return <div className="content">
    <div className="page-intro"><div><p className="eyebrow">SUBJECT HISTORY · READ ONLY</p><h2>{subject.code} · {subject.name}</h2><p className="muted">Your attendance history and progress at a glance.</p></div>
      <label className="subject-select"><span>Subject</span><select value={selected} onChange={(e) => setSelected(e.target.value)}>{enrollments.map((code) => <option value={code} key={code}>{code} · {getSubject(code).name}</option>)}</select></label></div>
    <div className="student-stat-grid">
      <section className="student-stat"><span className="eyebrow">ATTENDANCE</span><div className="progress-stat"><div className="progress-ring" style={{ '--progress': `${percent}%` } as React.CSSProperties}><span>{stats.held ? `${percent}%` : '—'}</span></div><div><strong>{stats.held ? `${percent}%` : 'No classes yet'}</strong><small>{percent >= 75 ? 'Meeting the 75% requirement' : 'Below the 75% requirement'}</small></div></div></section>
      <section className="student-stat"><span className="eyebrow">ATTENDED / HELD</span><strong className="large-number">{stats.attended}<small> / {stats.held}</small></strong><p className="muted">Classes attended</p></section>
      <section className="student-stat"><span className="eyebrow">YOUR NEXT STEP</span><strong className="guidance-copy">{guidance.kind === 'attend' ? `Attend the next ${guidance.value} classes to reach 75%.` : guidance.kind === 'miss' ? `You may miss ${guidance.value} classes and remain at 75% or above.` : 'No classes have been held yet.'}</strong></section>
    </div>
    <div className="grid-two subject-content-grid">
      <section className="card calendar-card"><div className="card-head"><div><h3>Attendance calendar</h3><p className="muted">{monthLabel}</p></div><div className="month-controls"><button className="icon-control" aria-label="Previous month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}><ChevronLeft size={17}/></button><button className="icon-control" aria-label="Next month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}><ChevronRight size={17}/></button></div></div>
        <div className="calendar-grid"><div className="weekday-row">{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((day) => <span key={day}>{day}</span>)}</div><div className="month-days">{cells.map((date, i) => { if (!date) return <span className="calendar-blank" key={`blank-${i}`}/>; const key = `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`; const status = byDate.get(key); const today = new Date().toDateString() === date.toDateString(); return <span aria-label={`${key}: ${status || 'No class'}${today ? ', today' : ''}`} className={`month-day ${status ? status.toLowerCase() : 'no-class'} ${today ? 'today' : ''}`} key={key}><b>{date.getDate()}</b>{status && <small>{status}</small>}{today && <i>Today</i>}</span>; })}</div></div>
        <div className="calendar-legend"><span><i className="present-dot"/>Present</span><span><i className="absent-dot"/>Absent</span><span><i className="neutral-dot"/>No class</span></div></section>
      <section className="card history-card"><div className="card-head"><div><h3>Attendance history</h3><p className="muted">Most recent classes first</p></div></div><div className="history-list">{records.slice(0, 60).map((record) => { const date = new Date(`${record.date}T12:00:00`); return <div className="history-row" key={record.id}><CalendarDays size={16}/><div className="history-date"><b>{date.toLocaleDateString(undefined,{weekday:'long',month:'short',day:'numeric'})}</b><small>Period {record.period}</small></div><span className={`badge ${record.status === 'Present' ? 'success' : 'danger'}`}>{record.status}</span></div>; })}{!records.length && <p className="empty-state">No attendance records yet.</p>}</div></section>
    </div>
  </div>;
}
