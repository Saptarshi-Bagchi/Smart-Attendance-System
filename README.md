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
