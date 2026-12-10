import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import { BarChart3, BookOpen, CalendarDays, Check, ChevronRight, ClipboardCheck, Download, LogOut, Menu, Search, Users, X } from 'lucide-react';
import { ACCOUNTS, ATTENDANCE_THRESHOLD, getRecords, getStats, getStudent, getSubject, isAttendanceEditableDate, saveAttendanceChanges, STUDENTS, SUBJECTS, SECTIONS, subjectGuidance, type Account, type AttendanceStatus, type Section } from './services/dashboardService';
import { StudentSubjectPage } from './components/StudentSubjectPage';
import { ACTIVE_MOCK_CONFIG } from './config/mockConfig.ts';
import { RoutinePage } from './pages/RoutinePage';
import { getRoutineForSection, ROUTINE_DAYS, getWeeklyHours, timeToMinutes } from './services/routineService.ts';
import { canEditAttendance, canViewStudentSubject, clearSignedInSession, redirectForRoute, shouldConfirmUnsavedAttendance, TEACHER_NAVIGATION } from './utils/access';

let hasUnsavedAttendance = false;
function mayLeaveAttendance(role: Account['role']) {
  if (!shouldConfirmUnsavedAttendance(role, hasUnsavedAttendance)) return true;
  if (!window.confirm('You have unsaved attendance changes. Leave without saving?')) return false;
  hasUnsavedAttendance = false;
  return true;
}

function UnsavedNavigationGuard({ currentPath, role }: { currentPath: string; role: Account['role'] }) {
  const navigate = useNavigate();
  useEffect(() => {
    const onPopState = () => {
      if (!mayLeaveAttendance(role)) navigate(currentPath, { replace: true });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [currentPath, navigate, role]);
  return null;
}

function App() {
  useEffect(() => {
    document.title = `${ACTIVE_MOCK_CONFIG.app.name} · ${ACTIVE_MOCK_CONFIG.app.tagline}`;
  }, []);
  const [account, setAccount] = useState<Account | null>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('attendance-account') || 'null') as Account | null;
      const canonical = ACCOUNTS.find((item) => item.id === saved?.id);
      return canonical ?? null;
    } catch { return null; }
  });
  const location = useLocation();
  const login = (next: Account) => { localStorage.setItem('attendance-account', JSON.stringify(next)); setAccount(next); };
  const logout = () => { clearSignedInSession(localStorage); setAccount(null); };
  const redirect = redirectForRoute(account, location.pathname);
  if (redirect) return <Navigate to={redirect} replace />;
  return <Routes>
    <Route path="/login" element={<Login onLogin={login} />} />
    <Route path="/teacher/*" element={account?.role === 'Teacher' ? <TeacherApp account={account} logout={logout} /> : <Navigate to="/login" replace />} />
    <Route path="/student/*" element={account?.role === 'Student' ? <StudentApp account={account} logout={logout} /> : <Navigate to="/login" replace />} />
    <Route path="*" element={<Navigate to={account ? `/${account.role.toLowerCase()}` : '/login'} replace />} />
  </Routes>;
}

function AURAMark() { return <span className="aura-mark" aria-hidden="true"><span>A</span></span>; }
function Login({ onLogin }: { onLogin: (account: Account) => void }) {
  const [role, setRole] = useState<Account['role'] | null>(null);
  const [selected, setSelected] = useState('');
  const options = role ? ACCOUNTS.filter((account) => account.role === role) : [];
  const selectedId = options.some((option) => option.id === selected) ? selected : options[0]?.id ?? '';
  return <div className="login">
    <section className="login-brand"><div className="brand-lockup"><AURAMark/><div><strong>{ACTIVE_MOCK_CONFIG.app.name}</strong><small>{ACTIVE_MOCK_CONFIG.app.tagline}</small></div></div><p>Clarity for every<br/>classroom moment.</p></section>
    <div className="login-card"><div className="login-mobile-brand"><AURAMark/><span>{ACTIVE_MOCK_CONFIG.app.name}</span></div>
      {!role ? <>
        <h1>Welcome to {ACTIVE_MOCK_CONFIG.app.name}.</h1><p className="muted">Choose how you want to continue.</p>
        <div className="role-choice-list">
          <button className="role-choice" onClick={() => { setRole('Student'); setSelected(''); }}><span className="role-choice-icon"><BookOpen size={21}/></span><span><strong>I&apos;m a Student</strong><small>View your attendance and routine</small></span><ChevronRight size={18}/></button>
          <button className="role-choice" onClick={() => { setRole('Teacher'); setSelected(''); }}><span className="role-choice-icon"><Users size={21}/></span><span><strong>I&apos;m a Teacher</strong><small>Manage your subject attendance</small></span><ChevronRight size={18}/></button>
        </div>
      </> : <>
        <button className="back-link" onClick={() => { setRole(null); setSelected(''); }}>‹ Change role</button>
        <h1>Continue as {role.toLowerCase()}.</h1><p className="muted">Choose a demo account to open your workspace.</p>
        <label className="login-select">Demo account<select value={selectedId} onChange={(event) => setSelected(event.target.value)}>{options.map((option) => <option key={option.id} value={option.id}>{option.name}{option.subjectCode ? ` · ${option.subjectCode}` : ''}</option>)}</select></label>
        <button className="primary full" onClick={() => { const selectedAccount = options.find((option) => option.id === selectedId); if (selectedAccount) onLogin(selectedAccount); }}>Continue as {role}<ChevronRight size={16}/></button>
      </>}
    </div>
  </div>;
}

function Shell({ account, logout, children, items }: { account: Account; logout: () => void; children: ReactNode; items: { label: string; path: string; icon: typeof Users }[] }) { const navigate = useNavigate(); const location = useLocation(); const [mobile, setMobile] = useState(false); const isStudent = account.role === 'Student'; const assignmentLabel = account.assignments?.map(({ subjectCode, section }) => `${subjectCode} · ${section}`).join(', '); const safeNavigate = (path: string) => { if (mayLeaveAttendance(account.role)) { navigate(path); setMobile(false); } }; const safeLogout = () => { if (mayLeaveAttendance(account.role)) logout(); }; useEffect(() => { const beforeLeave = (event: BeforeUnloadEvent) => { if (account.role === 'Teacher' && hasUnsavedAttendance) { event.preventDefault(); event.returnValue = ''; } }; window.addEventListener('beforeunload', beforeLeave); return () => window.removeEventListener('beforeunload', beforeLeave); }, [account.role]); return <div className={isStudent ? 'app student-app' : 'app'}><UnsavedNavigationGuard currentPath={location.pathname} role={account.role}/><aside className={mobile ? 'sidebar open' : 'sidebar'}><div className="brand"><AURAMark/><div><strong>{ACTIVE_MOCK_CONFIG.app.name}</strong><small>{ACTIVE_MOCK_CONFIG.app.tagline}</small></div></div><div className="role-pill">{account.role}</div><nav>{items.map(({ label, path, icon: Icon }) => <button key={path} className={location.pathname === path ? 'active' : ''} onClick={() => safeNavigate(path)}><Icon size={18}/>{label}</button>)}</nav><button className="sidebar-logout" onClick={safeLogout}><LogOut size={18} aria-hidden="true"/>Log out</button></aside>{mobile && <button className="mobile-scrim" onClick={() => setMobile(false)} aria-label="Close navigation" />}<main className="main"><header><button className="mobile-menu" onClick={() => setMobile(true)} aria-label="Open navigation"><Menu /></button><div><h1>{items.find((item) => item.path === location.pathname)?.label || (location.pathname.includes('/students/') ? 'Attendance calendar' : 'Dashboard')}</h1></div><div className="profile"><div className="avatar">{account.name[0]}</div><div><b>{account.name}</b><small>{isStudent ? 'Read-only student' : assignmentLabel}</small></div></div></header><div className="page-transition" key={location.pathname}>{children}</div></main></div>; }

function TeacherApp({ account, logout }: { account: Account; logout: () => void }) {
  const assignments = account.assignments ?? [];
  const sections = [...new Set(assignments.map(({ section }) => section))] as Section[];
  const [section, setSection] = useState<Section>(sections[0]);
  const icons = [BarChart3, ClipboardCheck, CalendarDays] as const;
  const items = TEACHER_NAVIGATION.map(({ label, path }, index) => ({ label, path, icon: icons[index] }));
  return <Shell account={account} logout={logout} items={items}><Routes>
    <Route index element={<TeacherDashboard assignments={assignments} sections={sections} section={section} onSectionChange={setSection} />} />
    <Route path="students/:studentId" element={<TeacherStudentCalendar assignments={assignments} />} />
    <Route path="mark" element={<TeacherMark assignments={assignments} sections={sections} section={section} onSectionChange={setSection} />} />
    <Route path="routine" element={<RoutinePage teacherAssignments={assignments} />} />
    <Route path="*" element={<Navigate to="/teacher" replace />} />
  </Routes></Shell>;
}
function TeacherSectionTabs({ section, sections, onChange }: { section: Section; sections: Section[]; onChange: (section: Section) => void }) {
  if (sections.length <= 1) return null;
  return <div className="teacher-section-picker" aria-label="Choose section">{sections.map((item) => <button type="button" className={section === item ? 'selected' : ''} key={item} aria-pressed={section === item} onClick={() => onChange(item)}>{item}</button>)}</div>;
}

function TeacherDashboard({ assignments, sections, section, onSectionChange }: { assignments: NonNullable<Account['assignments']>; sections: Section[]; section: Section; onSectionChange: (section: Section) => void }) {
  const [search, setSearch] = useState('');
  const [below, setBelow] = useState(false);
  const subjectCode = assignments.find((assignment) => assignment.section === section)?.subjectCode ?? '';
  const rows = useMemo(() => STUDENTS.filter((student) => student.section === section)
    .map((student) => ({ student, stats: getStats(subjectCode, [student.id]) }))
    .filter(({ student, stats }) => (!search || `${student.name} ${student.roll}`.toLowerCase().includes(search.toLowerCase()))
      && (!below || (stats.held > 0 && stats.percentage < ATTENDANCE_THRESHOLD))), [section, search, below, subjectCode]);
  const exportCsv = () => {
    const csv = ['Roll number,Name,Attended,Held,Percentage,Status', ...rows.map(({ student, stats }) => [student.roll, student.name, stats.attended, stats.held, stats.held ? `${stats.percentage}%` : 'No classes yet', stats.held && stats.percentage < ATTENDANCE_THRESHOLD ? `Below ${ATTENDANCE_THRESHOLD}%` : 'On track'].join(','))].join('\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    link.download = `${subjectCode}-${section}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };
  return <div className="content teacher-dashboard">
    <div className="teacher-dashboard-controls">
      <TeacherSectionTabs section={section} sections={sections} onChange={onSectionChange}/>
      <label className="search"><Search size={17}/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name or roll" aria-label="Search name or roll"/></label>
      <label className="check-filter"><input type="checkbox" checked={below} onChange={(event) => setBelow(event.target.checked)}/>{`Below ${ATTENDANCE_THRESHOLD}%`}</label>
      <button className="secondary" onClick={exportCsv}><Download size={16}/>Export CSV</button>
    </div>
    <div className="table-wrap teacher-register"><table><thead><tr><th>Roll number</th><th>Name</th><th>Attended</th><th>Held</th><th>Percentage</th><th>Status</th></tr></thead><tbody>{rows.map(({ student, stats }) => {
      const isBelow = stats.held > 0 && stats.percentage < ATTENDANCE_THRESHOLD;
      return <tr key={student.id}><td>{student.roll}</td><td><Link className="teacher-student-link" to={`/teacher/students/${student.id}`}>{student.name}</Link></td><td>{stats.attended}</td><td>{stats.held}</td><td>{stats.held ? `${stats.percentage}%` : 'No classes yet'}</td><td>{isBelow ? <span className="below-marker">{`Below ${ATTENDANCE_THRESHOLD}%`}</span> : <span>On track</span>}</td></tr>;
    })}</tbody></table>{!rows.length && <EmptyState label="No students match these filters."/>}</div>
  </div>;
}
function TeacherStudentCalendar({ assignments }: { assignments: NonNullable<Account['assignments']> }) {
  const { studentId = '' } = useParams();
  const student = STUDENTS.find((item) => item.id === studentId);
  const subjectCode = student ? assignments.find((item) => item.section === student.section)?.subjectCode : undefined;
  if (!student || !subjectCode) return <div className="content"><EmptyState label="This student attendance is unavailable."/><Link className="back-link" to="/teacher">Back to attendance</Link></div>;
  const teacherAccess = { role: 'Teacher' as const, assignments };
  if (!canViewStudentSubject(teacherAccess, student.id, subjectCode, student.section)) return <div className="content"><EmptyState label="This student attendance is unavailable."/><Link className="back-link" to="/teacher">Back to attendance</Link></div>;
  const subjectForSection = getSubject(subjectCode, student.section);
  return <div className="teacher-student-page"><div className="content teacher-student-heading"><Link className="back-link" to="/teacher">‹ Dashboard</Link><h2>{student.name}</h2><p>{student.roll} · Section {student.section} · {subjectForSection.code} — {subjectForSection.name}</p></div><StudentSubjectPage studentId={student.id} enrollments={[subjectCode]} section={student.section} teacherEditable /></div>;
}
function TeacherMark({ assignments, sections, section, onSectionChange }: { assignments: NonNullable<Account['assignments']>; sections: Section[]; section: Section; onSectionChange: (section: Section) => void }) {
  const subjectCode = assignments.find((assignment) => assignment.section === section)?.subjectCode ?? '';
  const [date, setDate] = useState(() => { const now = new Date(); return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`; });
  const [blockId, setBlockId] = useState('');
  const [message, setMessage] = useState('');
  const [draft, setDraft] = useState<Record<string, AttendanceStatus>>({});
  const dirty = Object.keys(draft).length > 0;
  useEffect(() => { hasUnsavedAttendance = dirty; }, [dirty]);
  const today = (() => { const now = new Date(); return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`; })();
  const students = STUDENTS.filter((student) => student.section === section);
  const dateObject = new Date(`${date}T12:00:00`);
  const routineDay = ROUTINE_DAYS[(dateObject.getDay() + 6) % 7];
  const blocks = getRoutineForSection(section).filter((slot) => slot.day === routineDay && slot.subjectCode === subjectCode)
    .sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start));
  const selectedBlock = blocks.find((slot) => slot.id === blockId) ?? blocks[0];
  const period = selectedBlock ? Math.floor(timeToMinutes(selectedBlock.start) / 60) : 1;
  const editable = Boolean(selectedBlock) && canEditAttendance({ role: 'Teacher', assignments }, subjectCode, section) && isAttendanceEditableDate(date);
  const savedStatus = (id: string) => getRecords(subjectCode, [id]).find((record) => record.date === date && record.period === period)?.status || 'Present';
  const status = (id: string) => draft[id] ?? savedStatus(id);
  const changeContext = (change: () => void) => { if (!mayLeaveAttendance('Teacher')) return; setDraft({}); setMessage(''); change(); };
  const bulk = (next: AttendanceStatus) => { if (editable) { hasUnsavedAttendance = true; setDraft(Object.fromEntries(students.map((student) => [student.id, next]))); setMessage(''); } };
  const save = () => {
    const updates = Object.entries(draft).map(([studentId, nextStatus]) => ({ studentId, status: nextStatus }));
    if (editable && updates.length && saveAttendanceChanges(subjectCode, section, date, period, updates)) {
      hasUnsavedAttendance = false;
      setDraft({});
      setMessage(`Attendance saved for Section ${section}.`);
    }
  };
  return <div className="content teacher-mark">
    <div className="teacher-mark-controls">
      <div className="teacher-mark-section"><span>Section</span>{sections.length > 1 ? <TeacherSectionTabs section={section} sections={sections} onChange={(next) => changeContext(() => { setBlockId(''); onSectionChange(next); })}/> : <strong>{section}</strong>}</div>
      <label>Date<input type="date" value={date} max={today} onChange={(event) => changeContext(() => setDate(event.target.value))}/></label>
      <label>Class block<select value={selectedBlock?.id ?? ''} onChange={(event) => changeContext(() => setBlockId(event.target.value))} disabled={!blocks.length}>{blocks.length ? blocks.map((slot) => <option key={slot.id} value={slot.id}>{slot.start}–{slot.end}</option>) : <option value="">No class scheduled</option>}</select></label>
      <button className="secondary" onClick={() => bulk('Present')} disabled={!editable}><Check size={16}/>Mark all present</button>
      <button className="secondary" onClick={() => bulk('Absent')} disabled={!editable}><X size={16}/>Mark all absent</button>
    </div>
    {message && <p className="teacher-save-note" role="status">{message}</p>}
    <div className="table-wrap teacher-register"><table><thead><tr><th>Roll</th><th>Student</th><th>Current status</th><th>Update</th></tr></thead><tbody>{students.map((student) => <tr key={student.id}><td>{student.roll}</td><td>{student.name}</td><td><span aria-label={`Current status: ${status(student.id)}`} className={'badge ' + (status(student.id) === 'Present' ? 'success' : 'danger')}>{status(student.id)}</span></td><td><div className="status-actions"><button disabled={!editable} className={status(student.id) === 'Present' ? 'selected' : ''} onClick={() => { hasUnsavedAttendance = true; setDraft((current) => ({ ...current, [student.id]: 'Present' })); setMessage(''); }}><Check size={14}/>Present</button><button disabled={!editable} className={status(student.id) === 'Absent' ? 'selected' : ''} onClick={() => { hasUnsavedAttendance = true; setDraft((current) => ({ ...current, [student.id]: 'Absent' })); setMessage(''); }}><X size={14}/>Absent</button></div></td></tr>)}</tbody></table></div>
    <div className="teacher-save-bar"><span role="status">{dirty ? 'Unsaved changes' : message || 'Changes save to this device.'}</span><button className="primary" onClick={save} disabled={!dirty || !editable}>Save changes</button></div>
  </div>;
}
function StudentApp({ account, logout }: { account: Account; logout: () => void }) { const student = getStudent(account.studentId!); const scopedAccount = { ...account, enrollments: student.enrollments }; const items = [{ label: 'Dashboard', path: '/student', icon: BarChart3 }, { label: 'Subjects', path: '/student/subjects', icon: BookOpen }, { label: 'Routine', path: '/student/routine', icon: CalendarDays }]; if (!student.enrollments.every((code) => canViewStudentSubject(scopedAccount, student.id, code))) return <Navigate to="/login" replace/>; return <Shell account={account} logout={logout} items={items}><Routes><Route index element={<StudentDashboard studentId={student.id} />} /><Route path="subjects" element={<StudentSubjectPage studentId={student.id} enrollments={student.enrollments} section={student.section} />} /><Route path="routine" element={<RoutinePage section={student.section} />} /></Routes></Shell>; }
function StudentDashboard({ studentId }: { studentId: string }) {
  const student = getStudent(studentId);
  const weeklyHours = getWeeklyHours(student.section);
  const subjects = student.enrollments.map((code) => ({ subject: getSubject(code, student.section), stats: getStats(code, [studentId]), guide: subjectGuidance(studentId, code), weeklyHours: weeklyHours[code] ?? 0 }));

  return <div className="content student-dashboard student-ledger-page">
    <section className="student-ledger" aria-label="Subject attendance">
      <div className="student-ledger-head" aria-hidden="true"><span>Subject</span><span>Faculty</span><span>Classes / week</span><span>Attended / held</span><span>Attendance</span><span>Status &amp; guidance</span></div>
      {subjects.map(({ subject, stats, guide, weeklyHours: hours }) => {
      const below = stats.held > 0 && stats.percentage < ATTENDANCE_THRESHOLD;
      const percentage = Math.min(stats.percentage, 100);
      const guidance = guide.kind === 'attend' ? `Attend next ${guide.value} classes to reach ${ATTENDANCE_THRESHOLD}%` : guide.kind === 'miss' ? `Can miss ${guide.value} classes` : 'No classes yet';
      return <Link className={'student-ledger-row' + (below ? ' below-threshold' : '')} to={'/student/subjects?subject=' + subject.code} key={subject.code}>
        <span className="student-ledger-cell student-ledger-subject" data-label="Subject" aria-label={`Subject: ${subject.code}, ${subject.name}`}><strong>{subject.code}</strong><span>{subject.name}</span></span>
        <span className="student-ledger-cell student-ledger-faculty" data-label="Faculty" aria-label={`Faculty: ${subject.teacherName}`}>{subject.teacherName}</span>
        <span className="student-ledger-cell student-ledger-hours" data-label="Classes per week" aria-label={`${hours} classes per week`}><strong>{hours}</strong><small>classes</small></span>
        <span className="student-ledger-cell student-ledger-count" data-label="Attended / held" aria-label={`${stats.attended} attended out of ${stats.held}`}><strong>{stats.attended}</strong><span>/ {stats.held}</span></span>
        <span className="student-ledger-cell student-ledger-attendance" data-label="Attendance"><strong>{stats.held ? `${stats.percentage}%` : 'No classes yet'}</strong>{stats.held > 0 && <span className="student-ledger-progress" role="progressbar" aria-label={`${subject.code} attendance`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percentage}><i style={{ width: `${percentage}%` }}/><b aria-hidden="true"/></span>}</span>
        <span className="student-ledger-cell student-ledger-guidance" data-label="Status & guidance">{below && <strong className="student-ledger-below-label">{`Below ${ATTENDANCE_THRESHOLD}%`}</strong>}<span>{guidance}</span></span>
      </Link>;
    })}
    </section>
  </div>;
}
function EmptyState({ label }: { label: string }) { return <div className="empty-state"><Search size={20} /><p>{label}</p></div>; }
export default App;
