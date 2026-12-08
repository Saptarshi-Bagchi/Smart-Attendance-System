import { useMemo } from 'react';
import { CalendarDays } from 'lucide-react';
import { getRoutineForSection, getRoutineForTeacher, ROUTINE_DAYS, timeToMinutes, type RoutineDay, type RoutineSlot } from '../services/routineService';

const WEEKDAY_NAMES: Record<RoutineDay, string> = {
  Sun: 'Sunday',
  Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday',
};

const TIME_COLUMNS = [
  { start: '08:00', end: '09:00' }, { start: '09:00', end: '10:00' },
  { start: '10:00', end: '11:00' }, { start: '11:00', end: '12:00' },
  { start: '12:00', end: '13:00' }, { start: '13:50', end: '14:50' },
  { start: '14:50', end: '15:50' }, { start: '15:50', end: '16:50' },
  { start: '16:50', end: '17:50' }, { start: '17:50', end: '18:50' },
];

function minutes(time: string) {
  const [hours, mins] = time.split(':').map(Number);
  return hours * 60 + mins;
}

function durationInHours(slot: RoutineSlot) {
  return Math.max(1, Math.round((timeToMinutes(slot.end) - timeToMinutes(slot.start)) / 60));
}

function RoutineCell({ slots, span }: { slots: RoutineSlot[]; span: number }) {
  return <td colSpan={span} className={slots.length ? 'routine-filled-cell' : 'routine-empty-cell'}>
    {slots.map((slot) => <div className="routine-cell-class" key={slot.id}>
      <strong>{slot.subjectCode}</strong>
      <span>{slot.room}</span>
      {slot.section !== '24E1Q1' && <small>Section {slot.section}</small>}
      {slot.isSample && <small className="routine-sample-tag">Sample</small>}
    </div>)}
  </td>;
}

export function RoutinePage({ section, subjectCode }: { section?: string; subjectCode?: string }) {
  const isTeacher = Boolean(subjectCode);
  const slots = useMemo(() => subjectCode ? getRoutineForTeacher(subjectCode) : getRoutineForSection(section || '24E1Q1'),
    [section, subjectCode]);
  const title = isTeacher ? `${subjectCode} weekly teaching routine` : 'Your weekly routine';
  const dateLabel = new Intl.DateTimeFormat('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  }).format(new Date());
  const faculty = [...new Map(slots.map((slot) => [slot.subjectCode, slot.teacher])).entries()]
    .sort(([codeA], [codeB]) => codeA.localeCompare(codeB));

  return <div className="content routine-page">
    <div className="routine-date"><CalendarDays size={18} aria-hidden="true"/><time>{dateLabel}</time></div>
    <div className="page-intro"><div><p className="eyebrow">{isTeacher ? 'TEACHER SCHEDULE' : `STUDENT ROUTINE · SECTION ${section}`}</p><h2>{title}</h2><p className="muted">5th semester B.Tech · Odd Semester 2026 · Room E-408 · Lab sessions in CNC Comp Lab</p></div></div>
    <div className="routine-timetable-wrap" role="region" aria-label="Weekly routine timetable" tabIndex={0}>
      <table className="routine-timetable">
        <thead><tr><th scope="col">Day</th>{TIME_COLUMNS.map((column) => <th scope="col" key={column.start}>{column.start}<span>–{column.end}</span></th>)}</tr></thead>
        <tbody>{ROUTINE_DAYS.map((day) => {
          const daySlots = slots.filter((slot) => slot.day === day).sort((a, b) => minutes(a.start) - minutes(b.start));
          let coveredThrough = 0;
          return <tr key={day}><th scope="row">{WEEKDAY_NAMES[day]}</th>{TIME_COLUMNS.map((column, index) => {
            if (index < coveredThrough) return null;
            const classes = daySlots.filter((slot) => slot.start === column.start);
            const span = classes.reduce((longest, slot) => Math.max(longest, durationInHours(slot)), 1);
            coveredThrough = index + (classes.length ? span : 1);
            return <RoutineCell key={`${day}-${column.start}`} slots={classes} span={span}/>;
          })}</tr>;
        })}</tbody>
      </table>
    </div>
    <section className="routine-faculty"><h3>Faculty</h3><ul>{faculty.map(([code, name]) => <li key={code}><strong>{code}</strong><span>{name}</span></li>)}</ul></section>
  </div>;
}
