# AURA · Smart Attendance

AURA is a student attendance dashboard with separate Teacher and Student modes. It is a frontend demo that runs on mock data.

## Features

### Teacher mode
- Dashboard with section tabs for 24E1Q1 and 24E1P2
- Search students and filter below 75% in the selected section
- Open a student's subject attendance calendar and edit past records
- Mark or edit attendance for scheduled classes in either section
- View the teacher's own subject in one compact timetable combining both sections
- Each of 7 teachers is scoped to their assigned subject and both sections

### Seed data
- 2 sections with 6 students each (12 students total)
- The student account picker contains Saptarshi Bagchi, Mohammed Junaid Abedin and Sainandan Bose; 24E1Q1 students 4–6 are Shobhini Upadhay, Nippani Meghana and Tejaswini Baral
- All 7 subjects are enrolled for each student; attendance is generated from the clash-free routines

## Mock data

The active demo dataset is defined in [`src/config/mockConfig.ts`](src/config/mockConfig.ts). Edit that typed object to change mock values; validation runs when the app loads and reports problems in the console. Attendance overrides in localStorage are cleared automatically when the config content hash changes.

- **App settings:** name, tagline, the attendance threshold, default room, semester label, first date used for attendance generation, and the holiday dates and names.
- **Subjects:** code, full name, weekly timetable hours, teacher login id, and target classes held for each section. Both sections have explicit targets so the generated totals remain stable.
- **Teachers:** display name and login id. `teacherAssignments` is the single assignment table; each entry links a teacher to one section and subject. This supports teachers with multiple subjects or a single section without duplicating subject-level ownership.
- **Sections and routines:** each routine entry stores weekday, start and end time, subject code, room, and lab flag. Faculty is resolved from `teacherAssignments` for that exact section and subject. Validation checks class overlaps, lunch-gap crossings, room assignments, weekly subject hours, complete assignments, and teacher clashes across sections.
- **Students:** id, name, roll number, section, enrolled subjects, attendance profile, and per-subject attendance constraints or fixed attended/held overrides. `studentLoginIds` controls which students appear in the login picker; all roster entries remain available to Teacher pages.
- **Generator settings:** fixed random seed, mock data version, and attendance profile parameters for excellent, average, borderline, low, improving, and declining patterns.

When changing the dataset, update the values in this file rather than editing generated records in a page or service. Increment `generator.mockDataVersion` when changing the generator algorithm; any content change also changes the storage hash and clears old attendance overrides once.

### Student mode (read-only)
- See today's classes and subject attendance from the dashboard
- Subject-wise attendance for enrolled subjects only
- Guidance on classes needed to recover when a subject is below 75%
- Select a calendar date to review that day's subject classes
- Routine page with one Monday-to-Saturday, 10-slot timetable, today's row highlighted, and faculty list below the Student table

## Subjects

| Code | Subject |
|------|---------|
| AITW | Applied Internet of Things Workshop |
| SPIU | System Programming in UNIX |
| UOSD | UNIX Operating System Design |
| IPS  | Intermediate Programming Skills |
| IES  | Introduction to Environmental Studies |
| RVC  | Robotics, Vision & Control |
| CNC  | Computer Network: Concepts |

## Tech stack

- React and TypeScript
- Vite
- Tailwind CSS
- React Router
- Espresso #4A2C2A, Cream #F3E6D4, Brick #A33A2B color palette

## Getting started

You need [Node.js](https://nodejs.org/) installed.

```bash
git clone <your-repository-url>
cd smart-attendance-system
npm install
npm run dev
```

Open the local address shown in the terminal, usually `http://localhost:5173`.

To create a production build:

```bash
npm run build
```

## Limitations

- There is no backend or real authentication.
- Data is mock data stored in the browser's localStorage.
- Role restrictions apply to the interface only and are not a security boundary.
