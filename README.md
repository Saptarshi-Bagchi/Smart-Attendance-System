# AURA · Smart Attendance

AURA is a student attendance dashboard with separate Teacher and Student modes. It is a frontend demo that runs on mock data.

## Features

### Teacher mode
- Choose a section and view its student roster
- Mark and edit attendance
- Search and filter students, including those below 75%
- Export attendance as CSV
- Compare sections in Analytics and view the teaching routine

### Student mode (read-only)
- See today's classes and subject attendance from the dashboard
- Subject-wise attendance for enrolled subjects only
- Guidance on classes needed to recover when a subject is below 75%
- Select a calendar date to review that day's subject classes
- Weekly class routine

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
