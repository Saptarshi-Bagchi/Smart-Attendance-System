import { useMemo } from 'react';
import { CalendarDays } from 'lucide-react';
import { getRoutineForSection, getRoutineForTeacher, getRoutineTeacher, ROUTINE_DISPLAY_DAYS, ROUTINE_TIME_COLUMNS, routineDayForDate, timeToMinutes, type RoutineDay, type RoutineSlot } from '../services/routineService';
import { ACTIVE_MOCK_CONFIG } from '../config/mockConfig.ts';

const WEEKDAY_NAMES: Record<(typeof ROUTINE_DISPLAY_DAYS)[number], string> = {
  Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday',
};
const TIME_COLUMNS = ROUTINE_TIME_COLUMNS;
const minutes = (time: string) => timeToMinutes(time);
const durationInHours = (slot: RoutineSlot) => Math.max(1, Math.round((minutes(slot.end) - minutes(slot.start)) / 60));
const displayTime = (time: string) => {
  const [hour, minute] = time.split(':').map(Number);
  return `${hour % 12 || 12}:${String(minute).padStart(2, '0')}`;
};

function RoutineCell({ slots, span, isTeacher }: { slots: RoutineSlot[]; span: number; isTeacher: boolean }) {
  return <td colSpan={span} className={slots.length ? 'routine-filled-cell' : 'routine-empty-cell'}>
    {slots.map((slot) => <div className="routine-cell-class" key={slot.id}>
      <strong className={isTeacher ? 'routine-teacher-label' : undefined}>{isTeacher ? `${slot.subjectCode} · ${slot.section}` : slot.subjectCode}</strong>
      <span>{slot.room}</span>
      {slot.isSample && !isTeacher && <small className="routine-sample-tag">Sample</small>}
    </div>)}
  </td>;
}

function RoutineTimetable({ slots, isTeacher, section, currentDay }: { slots: RoutineSlot[]; isTeacher: boolean; section: string; currentDay: RoutineDay }) {
  const days = ROUTINE_DISPLAY_DAYS;
  return <div className="routine-timetable-wrap" role="region" aria-label={isTeacher ? `${section} weekly routine` : 'Weekly routine timetable'} tabIndex={0}>
    <table className="routine-timetable">
      <thead><tr><th scope="col">Day</th>{TIME_COLUMNS.map(({ start, end }) => <th scope="col" key={start}>
        <span className="routine-time-range">{displayTime(start)}-{displayTime(end)}</span>
        <span className="routine-time-meridiem">{Number(start.slice(0, 2)) < 12 ? 'AM' : 'PM'}</span>
      </th>)}</tr></thead>
      <tbody>{days.map((day) => {
        const daySlots = slots.filter((slot) => slot.day === day).sort((a, b) => minutes(a.start) - minutes(b.start));
        let coveredThrough = 0;
        return <tr key={day} className={day === currentDay ? 'routine-today-row' : undefined} aria-current={day === currentDay ? 'date' : undefined}>
          <th scope="row">{WEEKDAY_NAMES[day]}</th>{TIME_COLUMNS.map((column, index) => {
            if (index < coveredThrough) return null;
            const classes = daySlots.filter((slot) => slot.start === column.start);
            const span = classes.reduce((longest, slot) => Math.max(longest, durationInHours(slot)), 1);
            coveredThrough = index + (classes.length ? span : 1);
            return <RoutineCell key={`${day}-${column.start}`} slots={classes} span={span} isTeacher={isTeacher}/>;
          })}
        </tr>;
      })}</tbody>
    </table>
  </div>;
}

function StudentFacultyList({ slots }: { slots: RoutineSlot[] }) {
  const subjects = [...new Map(slots.map((slot) => [slot.subjectCode, getRoutineTeacher(slot.section, slot.subjectCode)] as const))]
    .filter(([, name]) => Boolean(name));
  return <div className="routine-faculty" aria-label="Faculty">
    <strong>Faculty</strong>
    {subjects.map(([code, name]) => <span key={code}>{code} · {name}</span>)}
  </div>;
}

export function RoutinePage({ section, teacherAssignments }: { section?: string; teacherAssignments?: Array<{ section: string; subjectCode: string }> }) {
  const isTeacher = teacherAssignments !== undefined;
  const defaultSection = ACTIVE_MOCK_CONFIG.sections[0].code;
  const slots = useMemo(() => teacherAssignments ? getRoutineForTeacher(teacherAssignments) : getRoutineForSection(section || defaultSection), [section, teacherAssignments, defaultSection]);
  const now = new Date();
  const dateLabel = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(now);
  const currentDay = routineDayForDate(now);
  const sections = isTeacher ? [...new Set((teacherAssignments ?? []).map(({ section: assignmentSection }) => assignmentSection))] : [section || defaultSection];
  const visibleSlots = isTeacher ? slots : slots.filter((slot) => slot.section === sections[0]);
  const sectionLabel = isTeacher ? sections.join(' and ') : sections[0];

  return <div className="content routine-page">
    <div className="routine-date"><CalendarDays size={18} aria-hidden="true"/><time>Today · {dateLabel}</time></div>
    <RoutineTimetable slots={visibleSlots} isTeacher={isTeacher} section={sectionLabel} currentDay={currentDay}/>
    {!isTeacher && <StudentFacultyList slots={visibleSlots}/>} 
  </div>;
}
