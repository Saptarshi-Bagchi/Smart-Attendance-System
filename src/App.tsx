import { useMemo, useState, type ReactNode } from 'react';
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BarChart3, BookOpen, CalendarDays, Check, ChevronRight, ClipboardCheck, Download, LogOut, Menu, Search, Users, X } from 'lucide-react';
import { ACCOUNTS, ATTENDANCE_THRESHOLD, getRecords, getStats, getStudent, getSubject, saveAttendance, setRecord, STUDENTS, SUBJECTS, SECTIONS, subjectGuidance, type Account, type AttendanceStatus, type Section } from './services/dashboardService';
import { StudentSubjectPage } from './components/StudentSubjectPage';
import { RoutinePage } from './pages/RoutinePage';
import { getRoutineForSection, ROUTINE_DAYS, timeToMinutes } from './services/routineService.ts';

function App() { const [account, setAccount] = useState<Account | null>(() => { try { const saved = JSON.parse(localStorage.getItem('attendance-account') || 'null') as Account | null; if (saved?.role === 'Teacher' && saved.subjectCode) { const subject = getSubject(saved.subjectCode); return { ...saved, id: subject.teacherId, name: subject.teacherName }; } return saved; } catch { return null; } }); const login = (next: Account) => { localStorage.setItem('attendance-account', JSON.stringify(next)); setAccount(next); }; const logout = () => { localStorage.removeItem('attendance-account'); setAccount(null); }; return <Routes><Route path="/login" element={account ? <Navigate to={`/${account.role.toLowerCase()}`} /> : <Login onLogin={login} />} /><Route path="/teacher/*" element={account?.role === 'Teacher' ? <TeacherApp account={account} logout={logout} /> : <Navigate to="/login" />} /><Route path="/student/*" element={account?.role === 'Student' ? <StudentApp account={account} logout={logout} /> : <Navigate to="/login" />} /><Route path="*" element={<Navigate to={account ? `/${account.role.toLowerCase()}` : '/login'} />} /></Routes>; }

function AURAMark() { return <span className="aura-mark" aria-hidden="true"><span>A</span></span>; }
function Login({ onLogin }: { onLogin: (account: Account) => void }) { const [role, setRole] = useState<'Teacher' | 'Student'>('Teacher'); const options = ACCOUNTS.filter((account) => account.role === role); const [selected, setSelected] = useState(options[0].id); const selectedId = options.some((option) => option.id === selected) ? selected : options[0].id; return <div className="login"><section className="login-brand"><div className="brand-lockup"><AURAMark/><div><strong>AURA</strong><small>Smart Attendance</small></div></div><p>Clarity for every<br/>classroom moment.</p></section><div className="login-card"><div className="login-mobile-brand"><AURAMark/><span>AURA</span></div><h1>Attendance, made clear.</h1><p className="muted">Choose a role and demo account to explore the workspace.</p><div className="mode-toggle"><button className={role === 'Teacher' ? 'selected' : ''} onClick={() => setRole('Teacher')}>Teacher</button><button className={role === 'Student' ? 'selected' : ''} onClick={() => setRole('Student')}>Student</button></div><label className="login-select">Demo account<select value={selectedId} onChange={(event) => setSelected(event.target.value)}>{options.map((option) => <option key={option.id} value={option.id}>{option.name}{option.subjectCode ? ` · ${option.subjectCode}` : ''}</option>)}</select></label><button className="primary full" onClick={() => onLogin(options.find((option) => option.id === selectedId) || options[0])}>Continue as {role}<ChevronRight size={16} /></button><p className="demo-note">Mock login only · no real authentication</p></div></div>; }

function Shell({ account, logout, children, items }: { account: Account; logout: () => void; children: ReactNode; items: { label: string; path: string; icon: typeof Users }[] }) { const navigate = useNavigate(); const location = useLocation(); const [mobile, setMobile] = useState(false); const isStudent = account.role === 'Student'; return <div className={isStudent ? 'app student-app' : 'app'}><aside className={mobile ? 'sidebar open' : 'sidebar'}><div className="brand"><AURAMark/><div><strong>AURA</strong><small>SMART ATTENDANCE</small></div></div><div className="role-pill">{account.role}</div><nav>{items.map(({ label, path, icon: Icon }) => <button key={path} className={location.pathname === path ? 'active' : ''} onClick={() => { navigate(path); setMobile(false); }}><Icon size={18} />{label}</button>)}</nav><div className="sidebar-bottom"><button onClick={logout}><LogOut size={18} />Log out</button></div></aside>{mobile && <button className="mobile-scrim" onClick={() => setMobile(false)} aria-label="Close navigation" />}<main className="main"><header><button className="mobile-menu" onClick={() => setMobile(true)} aria-label="Open navigation"><Menu /></button><div><h1>{items.find((item) => item.path === location.pathname)?.label || 'Dashboard'}</h1></div><div className="profile"><div className="avatar">{account.name[0]}</div><div><b>{account.name}</b><small>{account.subjectCode || 'Read-only student'}</small></div></div></header><div className="page-transition" key={location.pathname}>{children}</div></main></div>; }

function TeacherApp({ account, logout }: { account: Account; logout: () => void }) { const subject = getSubject(account.subjectCode!); const items = [{ label: 'Dashboard', path: '/teacher', icon: BarChart3 }, { label: 'Sections', path: '/teacher/sections', icon: Users }, { label: 'Mark attendance', path: '/teacher/mark', icon: ClipboardCheck }, { label: 'Analytics', path: '/teacher/analytics', icon: BarChart3 }, { label: 'Routine', path: '/teacher/routine', icon: CalendarDays }]; return <Shell account={account} logout={logout} items={items}><Routes><Route index element={<TeacherDashboard subjectCode={subject.code} />} /><Route path="sections" element={<TeacherSections subjectCode={subject.code} />} /><Route path="mark" element={<TeacherMark subjectCode={subject.code} />} /><Route path="analytics" element={<Analytics subjectCode={subject.code} />} /><Route path="routine" element={<RoutinePage subjectCode={subject.code} />} /></Routes></Shell>; }
function TeacherDashboard({ subjectCode }: { subjectCode: string }) {
  const [section, setSection] = useState<Section>('24E1Q1');
  const rows = useMemo(() => STUDENTS.filter((student) => student.section === section)
    .map((student) => ({ student, stats: getStats(subjectCode, [student.id]) })), [section, subjectCode]);
  return <div className="content teacher-dashboard">
    <div className="teacher-section-picker" aria-label="Choose section">{SECTIONS.map((item) => <button className={section === item ? 'selected' : ''} key={item} onClick={() => setSection(item)}>Section {item}</button>)}</div>
    <div className="table-wrap teacher-register"><table><thead><tr><th>Student</th><th>Roll</th><th>Attended</th><th>Held</th><th>Attendance</th><th>Status</th></tr></thead><tbody>{rows.map(({ student, stats }) => <tr key={student.id}><td>{student.name}</td><td>{student.roll}</td><td>{stats.attended}</td><td>{stats.held}</td><td>{stats.held ? stats.percentage + '%' : 'No classes yet'}</td><td><span className={'badge ' + (stats.percentage < ATTENDANCE_THRESHOLD ? 'danger' : 'success')}>{stats.percentage < ATTENDANCE_THRESHOLD ? 'Below 75%' : 'On track'}</span></td></tr>)}</tbody></table></div>
  </div>;
}
function TeacherSections({ subjectCode }: { subjectCode: string }) {
  const [section, setSection] = useState<Section>('24E1Q1');
  const [search, setSearch] = useState('');
  const [below, setBelow] = useState(false);
  const [sort, setSort] = useState('roll');
  const rows = useMemo(() => STUDENTS.filter((student) => student.section === section)
    .map((student) => ({ student, stats: getStats(subjectCode, [student.id]) }))
    .filter((row) => (!search || (row.student.name + ' ' + row.student.roll).toLowerCase().includes(search.toLowerCase())) && (!below || row.stats.percentage < ATTENDANCE_THRESHOLD))
    .sort((a, b) => sort === 'roll' ? a.student.roll.localeCompare(b.student.roll) : a.stats.percentage - b.stats.percentage), [section, search, below, sort, subjectCode]);
  const exportCsv = () => {
    const csv = ['Roll,Name,Attended,Held,Percentage,Status', ...rows.map(({ student, stats }) => [student.roll, student.name, stats.attended, stats.held, stats.percentage + '%', stats.percentage < ATTENDANCE_THRESHOLD ? 'Below 75%' : 'On track'].join(','))].join('\n');
    const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); link.download = subjectCode + '-' + section + '.csv'; link.click(); URL.revokeObjectURL(link.href);
  };
  return <div className="content teacher-sections">
    <div className="teacher-sections-controls"><div className="teacher-section-picker" aria-label="Choose section">{SECTIONS.map((item) => <button className={section === item ? 'selected' : ''} key={item} onClick={() => setSection(item)}>Section {item}</button>)}</div>
      <label className="search"><Search size={17}/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name or roll"/></label>
      <label className="teacher-sort"><span>Sort</span><select value={sort} onChange={(event) => setSort(event.target.value)}><option value="roll">Roll number</option><option value="percentage">Attendance</option></select></label>
      <label className="check-filter"><input type="checkbox" checked={below} onChange={(event) => setBelow(event.target.checked)}/>Below 75%</label>
      <button className="secondary" onClick={exportCsv}><Download size={16}/>Export CSV</button>
    </div>
    <div className="table-wrap teacher-register"><table><thead><tr><th>Student</th><th>Roll</th><th>Attended</th><th>Held</th><th>Attendance</th><th>Status</th></tr></thead><tbody>{rows.map(({ student, stats }) => <tr key={student.id}><td>{student.name}</td><td>{student.roll}</td><td>{stats.attended}</td><td>{stats.held}</td><td>{stats.held ? stats.percentage + '%' : 'No classes yet'}</td><td><span className={'badge ' + (stats.percentage < ATTENDANCE_THRESHOLD ? 'danger' : 'success')}>{stats.percentage < ATTENDANCE_THRESHOLD ? 'Below 75%' : 'On track'}</span></td></tr>)}</tbody></table>{!rows.length && <EmptyState label="No students match these filters."/>}</div>
  </div>;
}
function TeacherMark({ subjectCode }: { subjectCode: string }) {
  const [section, setSection] = useState<Section>('24E1Q1');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [blockId, setBlockId] = useState('');
  const [message, setMessage] = useState('');
  const today = new Date().toISOString().slice(0, 10);
  const students = STUDENTS.filter((student) => student.section === section);
  const dateObject = new Date(`${date}T12:00:00`);
  const routineDay = ROUTINE_DAYS[(dateObject.getDay() + 6) % 7];
  const blocks = getRoutineForSection(section).filter((slot) => slot.day === routineDay && slot.subjectCode === subjectCode)
    .sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start));
  const selectedBlock = blocks.find((slot) => slot.id === blockId) ?? blocks[0];
  const period = selectedBlock ? Math.floor(timeToMinutes(selectedBlock.start) / 60) : 1;
  const status = (id: string) => getRecords(subjectCode, [id]).find((record) => record.date === date && record.period === period)?.status || 'Present';
  const bulk = (next: AttendanceStatus) => { if (date <= today) { saveAttendance(subjectCode, section, date, period, next); setMessage('Section ' + section + ' saved.'); } };
  return <div className="content teacher-mark">
    <div className="teacher-mark-controls">
      <label>Section<select value={section} onChange={(event) => setSection(event.target.value as Section)}>{SECTIONS.map((item) => <option key={item}>{item}</option>)}</select></label>
      <label>Date<input type="date" value={date} max={today} onChange={(event) => setDate(event.target.value)}/></label>
      <label>Class block<select value={selectedBlock?.id ?? ''} onChange={(event) => setBlockId(event.target.value)} disabled={!blocks.length}>{blocks.length ? blocks.map((slot) => <option key={slot.id} value={slot.id}>{slot.start}–{slot.end}</option>) : <option value="">No class scheduled</option>}</select></label>
      <button className="secondary" onClick={() => bulk('Present')}><Check size={16}/>Mark all present</button>
      <button className="secondary" onClick={() => bulk('Absent')}><X size={16}/>Mark all absent</button>
    </div>
    {message && <p className="teacher-save-note" role="status">{message}</p>}
    <div className="table-wrap teacher-register"><table><thead><tr><th>Roll</th><th>Student</th><th>Current status</th><th>Update</th></tr></thead><tbody>{students.map((student) => <tr key={student.id}><td>{student.roll}</td><td>{student.name}</td><td><span className={'badge ' + (status(student.id) === 'Present' ? 'success' : 'danger')}>{status(student.id)}</span></td><td><div className="status-actions"><button className={status(student.id) === 'Present' ? 'selected' : ''} onClick={() => { if (date <= today) { setRecord(student.id, subjectCode, date, period, 'Present'); setMessage('Attendance updated.'); } }}><Check size={14}/>Present</button><button className={status(student.id) === 'Absent' ? 'selected' : ''} onClick={() => { if (date <= today) { setRecord(student.id, subjectCode, date, period, 'Absent'); setMessage('Attendance updated.'); } }}><X size={14}/>Absent</button></div></td></tr>)}</tbody></table></div>
  </div>;
}
function Analytics({ subjectCode }: { subjectCode: string }) {
  const trend = Array.from({ length: 10 }, (_, i) => { const date = new Date(); date.setDate(date.getDate() - (9 - i)); const key = date.toISOString().slice(0, 10); const records = getRecords(subjectCode).filter((record) => record.date === key); return { day: key.slice(5), attendance: records.length ? Math.round(records.filter((record) => record.status === 'Present').length / records.length * 100) : 0 }; });
  return <div className="content teacher-analytics"><div className="grid-two"><Card title="Section comparison"><ResponsiveContainer width="100%" height={300}><BarChart data={SECTIONS.map((section) => ({ section, attendance: getStats(subjectCode, STUDENTS.filter((student) => student.section === section).map((student) => student.id)).percentage }))}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--espresso-line)"/><XAxis dataKey="section" axisLine={false} tickLine={false}/><YAxis domain={[50, 100]} axisLine={false} tickLine={false}/><Tooltip/><Bar dataKey="attendance" fill="var(--espresso)" radius={[0, 0, 0, 0]}/></BarChart></ResponsiveContainer></Card><Card title="10-day trend"><ResponsiveContainer width="100%" height={300}><LineChart data={trend}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--espresso-line)"/><XAxis dataKey="day" axisLine={false} tickLine={false}/><YAxis domain={[50, 100]} axisLine={false} tickLine={false}/><Tooltip/><Line type="monotone" dataKey="attendance" stroke="var(--espresso)" strokeWidth={2} dot={{ fill: 'var(--espresso)', r: 3 }}/></LineChart></ResponsiveContainer></Card></div></div>;
}
function StudentApp({ account, logout }: { account: Account; logout: () => void }) { const student = getStudent(account.studentId!); const items = [{ label: 'Dashboard', path: '/student', icon: BarChart3 }, { label: 'Subjects', path: '/student/subjects', icon: BookOpen }, { label: 'Routine', path: '/student/routine', icon: CalendarDays }]; return <Shell account={account} logout={logout} items={items}><Routes><Route index element={<StudentDashboard studentId={student.id} />} /><Route path="subjects" element={<StudentSubjectPage studentId={student.id} enrollments={student.enrollments} section={student.section} />} /><Route path="routine" element={<RoutinePage section={student.section} />} /></Routes></Shell>; }
function getStudentDayPlan(section: string, now = new Date()) {
  const week = ['Sun', ...ROUTINE_DAYS.slice(0, 6)];
  const today = week[now.getDay()];
  const minute = now.getHours() * 60 + now.getMinutes();
  const slots = getRoutineForSection(section);
  for (let offset = 0; offset < 7; offset += 1) {
    const day = week[(now.getDay() + offset) % 7];
    const scheduled = slots.filter((slot) => slot.day === day).sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start));
    const remaining = offset === 0 ? scheduled.filter((slot) => timeToMinutes(slot.end) > minute) : scheduled;
    if (!remaining.length) continue;
    const current = remaining.find((slot) => timeToMinutes(slot.start) <= minute && timeToMinutes(slot.end) > minute);
    const highlighted = current ?? remaining.find((slot) => offset > 0 || timeToMinutes(slot.start) >= minute) ?? remaining[0];
    return { day, isToday: offset === 0, slots: remaining, highlightedId: highlighted.id, today };
  }
  return { day: null, isToday: false, slots: [], highlightedId: null, today };
}

function StudentDashboard({ studentId }: { studentId: string }) {
  const student = getStudent(studentId);
  const subjects = student.enrollments.map((code) => ({ subject: getSubject(code), stats: getStats(code, [studentId]), guide: subjectGuidance(studentId, code) }));
  const dayPlan = getStudentDayPlan(student.section);

  return <div className="content student-dashboard student-dashboard-now">
    <section className="student-focus-card student-today-card">
      <h2>{dayPlan?.day ? (dayPlan.isToday ? "Today's classes" : 'Next class day · ' + dayPlan.day) : "Today's classes"}</h2>
      {dayPlan?.slots.length ? <div className="student-today-list">{dayPlan.slots.map((slot) => { const subject = getSubject(slot.subjectCode); const active = slot.id === dayPlan.highlightedId; return <div className={'student-today-row' + (active ? ' highlighted' : '')} key={slot.id} aria-current={active ? 'true' : undefined}>
        <time>{slot.start}–{slot.end}</time><div className="student-today-details"><strong>{subject.code} · {subject.name}</strong><span>{slot.room} · {subject.teacherName}</span></div>{slot.isSample && <small className="routine-sample">Sample</small>}
      </div>; })}</div> : <p className="muted">No classes scheduled in this routine.</p>}
    </section>
    <section className="student-dashboard-subjects"><h2>Subjects</h2><div className="student-subject-cards">{subjects.map(({ subject, stats, guide }) => {
      const below = stats.held > 0 && stats.percentage < ATTENDANCE_THRESHOLD;
      const percentage = Math.min(stats.percentage, 100);
      return <Link className={'student-subject-card' + (below ? ' below-threshold' : '')} to={'/student/subjects?subject=' + subject.code} key={subject.code}>
        <div className="student-subject-card-top"><span>{subject.code}</span>{below && <b>Below 75%</b>}</div>
        <h3>{subject.name}</h3>
        <strong className="student-card-percentage">{stats.held ? `${stats.percentage}%` : 'No classes yet'}</strong>
        <span className="student-card-count">{stats.attended} / {stats.held} attended</span>
        <div className="student-card-progress" role="progressbar" aria-label={`${subject.code} attendance`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percentage}>
          <span style={{ width: `${percentage}%` }}/><i aria-hidden="true"/>
        </div>
        <span className="student-card-threshold">75% threshold</span>
        {below && guide.kind === 'attend' && <p className="student-card-guidance">Attend the next {guide.value} classes to reach 75%</p>}
        {!below && guide.kind === 'miss' && <p className="student-card-guidance student-card-guidance-safe">{guide.value === 0 ? "You can't miss any classes" : `You can miss ${guide.value} classes`}</p>}
        {guide.kind === 'none' && <p className="student-card-guidance">No classes yet</p>}
      </Link>;
    })}</div></section>
  </div>;
}
function Card({ title, children }: { title: string; children: ReactNode }) { return <section className="card"><div className="card-head"><h3>{title}</h3></div>{children}</section>; }
function EmptyState({ label }: { label: string }) { return <div className="empty-state"><Search size={20} /><p>{label}</p></div>; }
export default App;
