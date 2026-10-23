# Wessam Learning System (WLS) - Architecture Overview

This document provides a comprehensive technical overview of the file structure, component architecture, database schemas, external API routes, and data flow for **Wessam Learning System (WLS)**.

---

## 1. Directory & File Structure

```text
wls/
├── app/                                   # Next.js App Router (Turbopack)
│   ├── admin/
│   │   └── dashboard/page.tsx            # Master Admin: Classes, Trainers & Transactional CSV Ingestion
│   ├── api/                              # Backend API Route Handlers
│   │   ├── admin/
│   │   │   ├── classes/route.ts          # GET/POST: Class management
│   │   │   ├── classes/[id]/route.ts     # DELETE: Class removal
│   │   │   ├── students/import-csv/route.ts # POST: Transactional bulk CSV student ingestion
│   │   │   └── trainers/route.ts         # GET/POST: Trainer registration & class assignments
│   │   ├── auth/
│   │   │   ├── login/route.ts            # POST: Universal auth (email or reg ID) + auto Master Admin bootstrap
│   │   │   ├── logout/route.ts           # POST: Cookie session destruction
│   │   │   ├── me/route.ts               # GET: Current authenticated user session
│   │   │   └── register/route.ts         # POST: Trainer registration
│   │   ├── export/
│   │   │   └── excel/route.ts            # GET: Stream consolidated class evaluation sheet (.xlsx)
│   │   ├── student/
│   │   │   ├── assignments/route.ts      # GET/POST: Student assignment listing & submission dropzone
│   │   │   ├── classes/route.ts          # GET: Enrolled classes
│   │   │   ├── quizzes/route.ts          # GET: Available quizzes (active/upcoming/closed)
│   │   │   └── quizzes/[id]/
│   │   │       ├── attempt/route.ts      # GET: Anti-leak question fetch; POST: Auto-grading & score calculation
│   │   │       └── review/route.ts       # GET: Post-deadline exam review & answer key breakdown
│   │   └── trainer/
│   │       ├── assignments/route.ts      # GET/POST: Assignment brief management & submissions viewer
│   │       ├── assignments/grade/route.ts# POST: Assignment grading & marks allocation
│   │       ├── classes/route.ts          # GET: Assigned classes for active trainer
│   │       └── quizzes/route.ts          # GET/POST: Text-to-MCQ quiz engine (up to 50 questions) & timer locks
│   ├── login/page.tsx                    # Universal login portal with 1-click demo role switcher
│   ├── register/page.tsx                 # Trainer registration portal
│   ├── student/
│   │   └── dashboard/page.tsx            # Student Portal: Timed exams, assignment uploads & performance analytics
│   ├── trainer/
│   │   └── dashboard/page.tsx            # Trainer Portal: Quiz engine, assignment grading & Excel export
│   ├── teacher/
│   │   └── dashboard/page.tsx            # Backwards-compatible route redirecting to /trainer/dashboard
│   ├── globals.css                       # Global Tailwind CSS & Dark/Light design tokens
│   ├── layout.tsx                        # Root layout (ThemeProvider, Navbar, Footer)
│   └── page.tsx                          # Enterprise landing page featuring RBAC access portals
├── components/                            # Reusable React UI Components
│   ├── Footer.tsx                        # Mandatory creator credits & LinkedIn profile link
│   ├── Navbar.tsx                        # Sticky navigation bar with role badges & mobile drawer
│   ├── ThemeProvider.tsx                 # Dark/Light mode React Context provider
│   └── ThemeToggle.tsx                   # Dark/Light theme switcher button
├── lib/                                   # Utility Libraries & Service Layer
│   ├── auth.ts                           # Bcrypt hashing, JWT tokens, RBAC guard & Master Admin seeder
│   ├── export-excel.ts                   # Consolidated marksheet Excel (.xlsx) workbook builder (exceljs)
│   └── prisma.ts                         # PrismaClient singleton instance with Neon DB auto-fallback
├── prisma/                               # Database Configuration & Migration Scripts
│   ├── schema.prisma                     # 9-model Relational Database Schema definition
│   └── seed.ts                           # Seeder script for Master Admin, Trainers, Classes, Students, Quizzes
├── .env                                  # Local Environment Variables
├── .env.example                          # Environment Variables Template
├── DEPLOYMENT.md                         # Vercel & Neon DB 1-Click Deployment Guide
└── package.json                          # Dependencies & build scripts
```

---

## 2. Database & Data Storage

- **ORM**: Prisma ORM v5.22.0
- **Database Engine**: PostgreSQL (Neon DB / Supabase / Vercel Postgres compatible via `provider = "postgresql"`).
- **Core Models (9 Relational Entities)**:
  1. `User`: Core identity for `ADMIN`, `TRAINER`, and `STUDENT` (`id`, `role`, `registrationId`, `name`, `email`, `phoneNumber`, `passwordHash`).
  2. `Class`: Academic classes / batches (`id`, `name`, `createdAt`).
  3. `ClassTrainer`: Junction table mapping trainers to classes (`classId`, `trainerId`).
  4. `ClassStudent`: Junction table mapping enrolled students to classes (`classId`, `studentId`).
  5. `Quiz`: Quiz metadata and dynamic schedules (`id`, `classId`, `title`, `openingTime`, `closingTime`, `totalMarks`).
  6. `Question`: Individual quiz questions and options (`id`, `quizId`, `questionText`, `options` [JSON array], `correctOption`).
  7. `QuizAttempt`: Student submissions and automated grading results (`id`, `quizId`, `studentId`, `answers` [JSON], `score`, `submittedAt`).
  8. `Assignment`: Assignment briefs and deadlines (`id`, `classId`, `title`, `description`, `fileUrl`, `deadline`, `totalMarks`).
  9. `AssignmentSubmission`: Student file uploads and instructor grading (`id`, `assignmentId`, `studentId`, `fileUrl`, `obtainedMarks`, `feedback`).

---

## 3. Data Flow Diagram

```mermaid
sequenceDiagram
    autonumber
    actor Student
    actor Trainer
    actor Admin
    participant Frontend as Next.js App Router
    participant API as Server API Routes
    participant Auth as Auth & RBAC Middleware
    participant DB as Prisma (PostgreSQL / Neon)
    participant Excel as Excel Engine (exceljs)

    %% Admin CSV Import Workflow
    Admin->>Frontend: Upload student CSV at /admin/dashboard
    Frontend->>API: POST /api/admin/students/import-csv
    API->>Auth: Verify Admin JWT
    API->>DB: prisma.$transaction (BEGIN/COMMIT/ROLLBACK)
    DB-->>API: All students inserted / updated
    API-->>Frontend: Ingestion summary (count & errors)

    %% Trainer Quiz & Excel Workflow
    Trainer->>Frontend: Paste text-based MCQs (up to 50) at /trainer/dashboard
    Frontend->>API: POST /api/trainer/quizzes (with opening/closing locks)
    API->>DB: Insert Quiz & Questions
    Trainer->>Frontend: Click "Export Class Matrix (.xlsx)"
    Frontend->>API: GET /api/export/excel?classId=xxx
    API->>DB: Aggregate all Quizzes, Assignments, Attempts & Submissions
    API->>Excel: Generate styled .xlsx matrix with percentages & letter grades
    Excel-->>Frontend: Stream file download

    %% Student Exam Workflow
    Student->>Frontend: Enter /student/dashboard
    Frontend->>API: GET /api/student/quizzes/[id]/attempt
    Note over API,DB: Strips correctOption to prevent network inspection
    API-->>Frontend: Return sanitized questions & deadline
    Student->>Frontend: Submit answers before countdown closes
    Frontend->>API: POST /api/student/quizzes/[id]/attempt
    API->>DB: Calculate score & record QuizAttempt
    DB-->>Frontend: Return immediate marks obtained
```
