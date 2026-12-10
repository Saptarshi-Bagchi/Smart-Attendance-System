export type MockAttendanceProfile = 'excellent' | 'average' | 'borderline' | 'low' | 'improving' | 'declining';
export type MockDay = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';

export type MockConfig = {
  app: {
    name: string;
    tagline: string;
    attendanceThreshold: number;
    room: string;
    semesterLabel: string;
    attendanceStartDate: string;
    holidays: Array<{ date: string; name: string }>;
  };
  subjects: Array<{
    code: string;
    name: string;
    weeklyHours: number;
    targetClassesHeld: Record<string, number>;
  }>;
  teachers: Array<{ id: string; name: string; loginId: string }>;
  teacherAssignments: Array<{ teacherId: string; teacher: string; section: string; subject: string }>;
  sections: Array<{
    code: string;
    routine: Array<{ day: MockDay; start: string; end: string; subjectCode: string; room: string; lab: boolean }>;
  }>;
  students: Array<{
    id: string;
    name: string;
    rollNumber: string;
    section: string;
    enrollments: string[];
    profile: MockAttendanceProfile;
    attendanceOverrides: Record<string, { attended?: number; held?: number; minimumPercent?: number; preferLatest?: boolean }>;
  }>;
  studentLoginIds: string[];
  generator: {
    randomSeed: number;
    mockDataVersion: number;
    profileParameters: Record<MockAttendanceProfile, { base?: number; variation?: number; step?: number; cap?: number; floor?: number; progressFactor?: number }>;
    borderlineVariationSteps: number;
  };
};

const subjects: MockConfig['subjects'] = [
  { code: 'AITW', name: 'Applied Internet of Things Workshop', weeklyHours: 8, targetClassesHeld: { '24E1Q1': 40, '24E1P2': 34 } },
  { code: 'SPIU', name: 'System Programming in UNIX', weeklyHours: 4, targetClassesHeld: { '24E1Q1': 34, '24E1P2': 37 } },
  { code: 'UOSD', name: 'UNIX Operating System Design', weeklyHours: 4, targetClassesHeld: { '24E1Q1': 36, '24E1P2': 35 } },
  { code: 'IPS', name: 'Intermediate Programming Skills', weeklyHours: 3, targetClassesHeld: { '24E1Q1': 32, '24E1P2': 39 } },
  { code: 'IES', name: 'Introduction to Environmental Studies', weeklyHours: 2, targetClassesHeld: { '24E1Q1': 30, '24E1P2': 38 } },
  { code: 'RVC', name: 'Robotics, Vision & Control', weeklyHours: 4, targetClassesHeld: { '24E1Q1': 33, '24E1P2': 36 } },
  { code: 'CNC', name: 'Computer Network: Concepts', weeklyHours: 5, targetClassesHeld: { '24E1Q1': 38, '24E1P2': 31 } },
];

const q1 = (day: MockDay, start: string, end: string, subjectCode: string, lab = false) => ({ day, start, end, subjectCode, room: lab ? 'CNC Comp Lab' : 'E-408', lab });
const p2 = q1;

export const MOCK_CONFIG: MockConfig = {
  app: {
    name: 'AURA',
    tagline: 'Smart Attendance',
    attendanceThreshold: 75,
    room: 'E-408',
    semesterLabel: 'Odd Semester 2026',
    attendanceStartDate: '2026-07-01',
    holidays: [
      { date: '2026-08-15', name: 'Independence Day' },
      { date: '2026-10-02', name: 'Gandhi Jayanti' },
      { date: '2026-10-20', name: 'Dussehra' },
      { date: '2026-10-26', name: 'Maharishi Valmiki Jayanti' },
      { date: '2026-11-08', name: 'Diwali' },
      { date: '2026-12-25', name: 'Christmas' },
    ],
  },
  subjects,
  teachers: [
    { id: 'teacher-aitw', name: 'Bhanja Kishore Swain', loginId: 'teacher-aitw' },
    { id: 'teacher-spiu', name: 'Rohit Kumar', loginId: 'teacher-spiu' },
    { id: 'teacher-uosd', name: 'Siddhant Jain', loginId: 'teacher-uosd' },
    { id: 'teacher-ips', name: 'Biswajit Jena', loginId: 'teacher-ips' },
    { id: 'teacher-ies', name: 'Abhipsa Kar', loginId: 'teacher-ies' },
    { id: 'teacher-rvc', name: 'Shaktijeet Mohapatra', loginId: 'teacher-rvc' },
    { id: 'teacher-cnc', name: 'Dibyaranjan Das Adhikari', loginId: 'teacher-cnc' },
    { id: 'teacher-bidula', name: 'Bidula Bose', loginId: 'teacher-bidula' },
  ],
  teacherAssignments: [
    { teacherId: 'teacher-uosd', teacher: 'Siddhant Jain', section: '24E1Q1', subject: 'UOSD' },
    { teacherId: 'teacher-uosd', teacher: 'Siddhant Jain', section: '24E1P2', subject: 'UOSD' },
    { teacherId: 'teacher-cnc', teacher: 'Dibyaranjan Das Adhikari', section: '24E1Q1', subject: 'CNC' },
    { teacherId: 'teacher-cnc', teacher: 'Dibyaranjan Das Adhikari', section: '24E1P2', subject: 'CNC' },
    { teacherId: 'teacher-spiu', teacher: 'Rohit Kumar', section: '24E1Q1', subject: 'SPIU' },
    { teacherId: 'teacher-spiu', teacher: 'Rohit Kumar', section: '24E1P2', subject: 'SPIU' },
    { teacherId: 'teacher-ies', teacher: 'Abhipsa Kar', section: '24E1Q1', subject: 'IES' },
    { teacherId: 'teacher-bidula', teacher: 'Bidula Bose', section: '24E1P2', subject: 'IES' },
    { teacherId: 'teacher-aitw', teacher: 'Bhanja Kishore Swain', section: '24E1Q1', subject: 'AITW' },
    { teacherId: 'teacher-rvc', teacher: 'Shaktijeet Mohapatra', section: '24E1P2', subject: 'AITW' },
    { teacherId: 'teacher-rvc', teacher: 'Shaktijeet Mohapatra', section: '24E1Q1', subject: 'RVC' },
    { teacherId: 'teacher-aitw', teacher: 'Bhanja Kishore Swain', section: '24E1P2', subject: 'RVC' },
    { teacherId: 'teacher-ips', teacher: 'Biswajit Jena', section: '24E1Q1', subject: 'IPS' },
    { teacherId: 'teacher-ips', teacher: 'Biswajit Jena', section: '24E1P2', subject: 'IPS' },
  ],
  sections: [
    { code: '24E1Q1', routine: [
      q1('Mon', '13:50', '14:50', 'UOSD', true), q1('Mon', '14:50', '16:50', 'SPIU', true), q1('Mon', '16:50', '18:50', 'AITW', true),
      q1('Tue', '13:50', '15:50', 'AITW', true), q1('Tue', '15:50', '16:50', 'UOSD', true), q1('Tue', '16:50', '18:50', 'CNC', true),
      q1('Wed', '13:50', '14:50', 'SPIU'), q1('Wed', '14:50', '15:50', 'CNC'), q1('Wed', '15:50', '16:50', 'RVC'), q1('Wed', '16:50', '18:50', 'IPS'),
      q1('Thu', '08:00', '10:00', 'RVC', true), q1('Thu', '10:00', '11:00', 'IES'), q1('Thu', '11:00', '12:00', 'CNC'), q1('Thu', '12:00', '13:00', 'UOSD'),
      q1('Fri', '08:00', '09:00', 'RVC'), q1('Fri', '09:00', '10:00', 'CNC'), q1('Fri', '10:00', '11:00', 'UOSD'), q1('Fri', '11:00', '13:00', 'AITW', true),
      q1('Sat', '08:00', '10:00', 'AITW', true), q1('Sat', '10:00', '11:00', 'IPS'), q1('Sat', '11:00', '12:00', 'IES'), q1('Sat', '12:00', '13:00', 'SPIU'),
    ] },
    { code: '24E1P2', routine: [
      p2('Mon', '08:00', '09:00', 'UOSD'), p2('Mon', '09:00', '10:00', 'CNC'), p2('Mon', '10:00', '11:00', 'IES'), p2('Mon', '11:00', '13:00', 'AITW', true),
      p2('Tue', '08:00', '10:00', 'AITW', true), p2('Tue', '10:00', '11:00', 'UOSD'), p2('Tue', '11:00', '12:00', 'SPIU'), p2('Tue', '12:00', '13:00', 'CNC'),
      p2('Wed', '08:00', '09:00', 'CNC'), p2('Wed', '09:00', '10:00', 'UOSD'), p2('Wed', '10:00', '11:00', 'IPS'), p2('Wed', '11:00', '13:00', 'AITW', true),
      p2('Thu', '13:50', '14:50', 'RVC', true), p2('Thu', '14:50', '16:50', 'AITW', true), p2('Thu', '16:50', '18:50', 'SPIU', true),
      p2('Fri', '13:50', '14:50', 'IPS', true), p2('Fri', '14:50', '16:50', 'CNC', true), p2('Fri', '16:50', '18:50', 'RVC', true),
      p2('Sat', '13:50', '14:50', 'RVC'), p2('Sat', '14:50', '15:50', 'IPS'), p2('Sat', '15:50', '16:50', 'IES'), p2('Sat', '16:50', '17:50', 'UOSD'), p2('Sat', '17:50', '18:50', 'SPIU'),
    ] },
  ],
  students: [
    { id: 's1', name: 'Saptarshi Bagchi', rollNumber: '24E1Q1-01', section: '24E1Q1', enrollments: subjects.map(({ code }) => code), profile: 'excellent', attendanceOverrides: { UOSD: { attended: 25, held: 36 }, SPIU: { attended: 31, held: 34 }, CNC: { attended: 34, held: 38 } } },
    { id: 's2', name: 'Mohammed Junaid Abedin', rollNumber: '24E1Q1-02', section: '24E1Q1', enrollments: subjects.map(({ code }) => code), profile: 'average', attendanceOverrides: { UOSD: { attended: 24, held: 36 }, SPIU: { attended: 24, held: 34 }, CNC: { attended: 27, held: 38 }, AITW: { minimumPercent: 75 }, IPS: { minimumPercent: 75 }, IES: { minimumPercent: 75 }, RVC: { minimumPercent: 75 } } },
    { id: 's3', name: 'Sainandan Bose', rollNumber: '24E1Q1-03', section: '24E1Q1', enrollments: subjects.map(({ code }) => code), profile: 'borderline', attendanceOverrides: { AITW: { attended: 30, held: 40 }, UOSD: { attended: 26, held: 36 }, SPIU: { attended: 26, held: 34 }, CNC: { attended: 29, held: 38 } } },
    { id: 's4', name: 'Shobhini Upadhay', rollNumber: '24E1Q1-04', section: '24E1Q1', enrollments: subjects.map(({ code }) => code), profile: 'improving', attendanceOverrides: Object.fromEntries(subjects.map(({ code, targetClassesHeld }) => [code, { minimumPercent: 77, held: targetClassesHeld['24E1Q1'] }])) },
    { id: 's5', name: 'Nippani Meghana', rollNumber: '24E1Q1-05', section: '24E1Q1', enrollments: subjects.map(({ code }) => code), profile: 'improving', attendanceOverrides: Object.fromEntries(subjects.map(({ code, targetClassesHeld }) => [code, { minimumPercent: 77, held: targetClassesHeld['24E1Q1'], preferLatest: true }])) },
    { id: 's6', name: 'Tejaswini Baral', rollNumber: '24E1Q1-06', section: '24E1Q1', enrollments: subjects.map(({ code }) => code), profile: 'declining', attendanceOverrides: {} },
    { id: 's7', name: 'Riya Sen', rollNumber: '24E1P2-01', section: '24E1P2', enrollments: subjects.map(({ code }) => code), profile: 'excellent', attendanceOverrides: {} },
    { id: 's8', name: 'Arnav Mohanty', rollNumber: '24E1P2-02', section: '24E1P2', enrollments: subjects.map(({ code }) => code), profile: 'average', attendanceOverrides: {} },
    { id: 's9', name: 'Ishaan Patra', rollNumber: '24E1P2-03', section: '24E1P2', enrollments: subjects.map(({ code }) => code), profile: 'borderline', attendanceOverrides: {} },
    { id: 's10', name: 'Sneha Behera', rollNumber: '24E1P2-04', section: '24E1P2', enrollments: subjects.map(({ code }) => code), profile: 'low', attendanceOverrides: {} },
    { id: 's11', name: 'Kunal Sahoo', rollNumber: '24E1P2-05', section: '24E1P2', enrollments: subjects.map(({ code }) => code), profile: 'improving', attendanceOverrides: {} },
    { id: 's12', name: 'Tanvi Pradhan', rollNumber: '24E1P2-06', section: '24E1P2', enrollments: subjects.map(({ code }) => code), profile: 'declining', attendanceOverrides: {} },
  ],
  studentLoginIds: ['s1', 's2', 's3'],
  generator: {
    randomSeed: 240126,
    mockDataVersion: 6,
    profileParameters: {
      excellent: { base: 0.94, variation: 0.01 },
      average: { base: 0.84, variation: 0.01 },
      borderline: { base: 0.73, step: 0.01 },
      low: { base: 0.57, variation: 0.01 },
      improving: { base: 0.54, cap: 0.97, progressFactor: 0.43, variation: 0.01 },
      declining: { base: 0.98, floor: 0.55, progressFactor: 0.42, variation: 0.01 },
    },
    borderlineVariationSteps: 5,
  },
};

function inspectMockConfig(config: MockConfig): { valid: boolean; issues: string[] } {
  const issues: string[] = [];
  const subjectCodes = new Set(config.subjects.map((subject) => subject.code));
  const sectionCodes = new Set(config.sections.map((section) => section.code));
  if (!config.app.name || !config.app.tagline || config.app.attendanceThreshold <= 0 || config.app.attendanceThreshold > 100) issues.push('App settings require a name, tagline and threshold from 1 to 100.');
  if (new Set(config.subjects.map((subject) => subject.code)).size !== config.subjects.length) issues.push('Subject codes must be unique.');
  if (new Set(config.teachers.map((teacher) => teacher.id)).size !== config.teachers.length) issues.push('Teacher login ids must be unique.');
  if (new Set(config.students.map((student) => student.name.toLocaleLowerCase())).size !== config.students.length) issues.push('Student names must be unique.');
  if (new Set(config.students.map((student) => student.rollNumber.toLocaleLowerCase())).size !== config.students.length) issues.push('Student roll numbers must be unique.');
  for (const section of config.sections) {
    const roster = config.students.filter((student) => student.section === section.code);
    if (roster.length !== 6) issues.push(`${section.code} must contain 6 students; found ${roster.length}.`);
    const slots = section.routine;
    for (const slot of slots) {
      if (!subjectCodes.has(slot.subjectCode)) issues.push(`${section.code} ${slot.day} ${slot.start}: unknown subject ${slot.subjectCode}.`);
      if (slot.end <= slot.start || (slot.start < '13:50' && slot.end > '13:00')) issues.push(`${section.code} ${slot.day} ${slot.start}-${slot.end} crosses an invalid time or lunch gap.`);
      if (slot.lab && slot.room !== 'CNC Comp Lab') issues.push(`${section.code} ${slot.day} ${slot.start}: lab slots must use CNC Comp Lab.`);
      if (!slot.lab && slot.room !== config.app.room) issues.push(`${section.code} ${slot.day} ${slot.start}: non-lab slots must use ${config.app.room}.`);
    }
    slots.forEach((slot, index) => slots.slice(index + 1).forEach((other) => {
      if (slot.day === other.day && slot.start < other.end && other.start < slot.end) issues.push(`${section.code} has overlapping ${slot.subjectCode}/${other.subjectCode} classes on ${slot.day}.`);
    }));
    for (const subject of config.subjects) {
      const hours = slots.filter((slot) => slot.subjectCode === subject.code).reduce((sum, slot) => sum + (Number(slot.end.slice(0, 2)) * 60 + Number(slot.end.slice(3)) - Number(slot.start.slice(0, 2)) * 60 - Number(slot.start.slice(3))) / 60, 0);
      if (hours !== subject.weeklyHours) issues.push(`${section.code} ${subject.code} has ${hours} weekly hours; expected ${subject.weeklyHours}.`);
      if (!Number.isFinite(subject.targetClassesHeld[section.code])) issues.push(`${subject.code} has no held-class target for ${section.code}.`);
    }
  }
  const assignmentKeys = config.teacherAssignments.map(({ section, subject }) => `${section}|${subject}`);
  if (new Set(assignmentKeys).size !== assignmentKeys.length) issues.push('Each section and subject pair must have only one teacher assignment.');
  for (const section of config.sections) for (const subject of config.subjects) {
    if (!config.teacherAssignments.some((assignment) => assignment.section === section.code && assignment.subject === subject.code)) issues.push(`${section.code} ${subject.code} needs one teacher assignment.`);
  }
  const allSlots = config.sections.flatMap((section) => section.routine.map((slot) => ({ ...slot, section: section.code })));
  allSlots.forEach((slot, index) => allSlots.slice(index + 1).forEach((other) => {
    if (slot.section === other.section || slot.day !== other.day || slot.start >= other.end || other.start >= slot.end) return;
    const firstTeacher = config.teacherAssignments.find((assignment) => assignment.section === slot.section && assignment.subject === slot.subjectCode)?.teacherId;
    const secondTeacher = config.teacherAssignments.find((assignment) => assignment.section === other.section && assignment.subject === other.subjectCode)?.teacherId;
    if (firstTeacher && firstTeacher === secondTeacher) issues.push(`${firstTeacher} is double-booked in ${slot.section}/${other.section} on ${slot.day}.`);
    if (slot.lab && other.lab && slot.room === other.room) issues.push(`${slot.room} is double-booked in ${slot.section}/${other.section} on ${slot.day}.`);
  }));
  for (const student of config.students) {
    if (!sectionCodes.has(student.section)) issues.push(`${student.name} references unknown section ${student.section}.`);
    if (student.enrollments.some((code) => !subjectCodes.has(code))) issues.push(`${student.name} has an unknown subject enrollment.`);
    if (!config.generator.profileParameters[student.profile]) issues.push(`${student.name} has an unknown attendance profile.`);
  }
  for (const teacher of config.teachers) {
    if (!teacher.loginId || !teacher.name) issues.push(`Teacher ${teacher.id} requires a name and login id.`);
  }
  for (const assignment of config.teacherAssignments) {
    if (!config.teachers.some((teacher) => teacher.id === assignment.teacherId && teacher.name === assignment.teacher)) issues.push(`${assignment.teacher} has an assignment without a matching teacher login.`);
    if (!sectionCodes.has(assignment.section)) issues.push(`${assignment.teacher} has an unknown section assignment.`);
    if (!subjectCodes.has(assignment.subject)) issues.push(`${assignment.teacher} has an unknown subject assignment.`);
  }
  const dates = config.app.holidays.map(({ date }) => date);
  if (new Set(dates).size !== dates.length) issues.push('Holiday dates must be unique.');
  return { valid: issues.length === 0, issues };
}

export function validateMockConfig(config: MockConfig): { valid: boolean; issues: string[] } {
  try {
    return inspectMockConfig(config);
  } catch (error) {
    return { valid: false, issues: [`Configuration could not be inspected: ${error instanceof Error ? error.message : 'invalid structure'}.`] };
  }
}

function safeFallbackConfig(config: MockConfig): MockConfig {
  const subjects = Array.isArray(config.subjects) && config.subjects.length ? config.subjects : [{ code: 'AURA', name: 'Attendance', weeklyHours: 0, targetClassesHeld: {}, teacherId: 'teacher-safe' }];
  const sections = Array.isArray(config.sections) && config.sections.length ? config.sections : [{ code: '24E1Q1', routine: [] }];
  const students = Array.isArray(config.students) ? config.students.filter((student) => sections.some((section) => section.code === student.section)) : [];
  const safeStudents = students.length ? students : [{ id: 'safe-student', name: 'Demo Student', rollNumber: 'SAFE-001', section: sections[0].code, enrollments: subjects.map(({ code }) => code), profile: 'average' as const, attendanceOverrides: {} }];
  return {
    ...config,
    app: { name: config.app?.name || 'AURA', tagline: config.app?.tagline || 'Smart Attendance', attendanceThreshold: Number.isFinite(config.app?.attendanceThreshold) && config.app.attendanceThreshold > 0 && config.app.attendanceThreshold <= 100 ? config.app.attendanceThreshold : 75, room: config.app?.room || 'E-408', semesterLabel: config.app?.semesterLabel || 'Odd Semester 2026', attendanceStartDate: config.app?.attendanceStartDate || '2026-07-01', holidays: Array.isArray(config.app?.holidays) ? config.app.holidays : [] },
    subjects,
    sections,
    students: safeStudents,
    teachers: Array.isArray(config.teachers) && config.teachers.length ? config.teachers : [{ id: 'teacher-safe', name: 'Demo Teacher', loginId: 'teacher-safe' }],
    teacherAssignments: Array.isArray(config.teacherAssignments) ? config.teacherAssignments : MOCK_CONFIG.teacherAssignments,
    studentLoginIds: (Array.isArray(config.studentLoginIds) ? config.studentLoginIds : []).filter((id) => safeStudents.some((student) => student.id === id)).length ? config.studentLoginIds : [safeStudents[0].id],
    generator: config.generator ?? MOCK_CONFIG.generator,
  };
}

export const MOCK_CONFIG_VALIDATION = validateMockConfig(MOCK_CONFIG);
if (!MOCK_CONFIG_VALIDATION.valid) {
  MOCK_CONFIG_VALIDATION.issues.forEach((issue) => console.error(`[AURA mock config] ${issue}`));
  console.error('[AURA mock config] Using the built-in safe mock configuration.');
}
export const ACTIVE_MOCK_CONFIG = MOCK_CONFIG_VALIDATION.valid ? MOCK_CONFIG : safeFallbackConfig(MOCK_CONFIG);

function stableSerialize(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableSerialize).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([key, item]) => `${JSON.stringify(key)}:${stableSerialize(item)}`).join(',')}}`;
  return JSON.stringify(value) ?? 'null';
}

export function hashMockConfig(config: MockConfig = ACTIVE_MOCK_CONFIG): string {
  const source = stableSerialize(config);
  let hash = 2166136261;
  for (let index = 0; index < source.length; index += 1) hash = Math.imul(hash ^ source.charCodeAt(index), 16777619);
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export const MOCK_CONFIG_HASH = hashMockConfig();
