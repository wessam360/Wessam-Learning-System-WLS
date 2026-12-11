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
│   │   │   ├── classes/route.ts         # GET: List all classes (for registration dropdown)
│   │   │   ├── login/route.ts            # POST: Universal auth (email or reg ID) + auto Master Admin bootstrap
│   │   │   ├── logout/route.ts           # POST: Cookie session destruction
│   │   │   ├── me/route.ts               # GET: Current authenticated user session
│   │   │   └── register/route.ts         # POST: Student/Trainer registration (with optional class assignment)
│   │   ├── export/
│   │   │   └── excel/route.ts            # GET: Stream consolidated class evaluation sheet (.xlsx)
│   │   ├── feed/                         # Social Feed API
│   │   │   ├── route.ts                  # GET/POST: List/create posts (multi-class targeting)
│   │   │   ├── [id]/route.ts             # PATCH/DELETE: Edit/delete post
│   │   │   ├── [id]/comments/route.ts    # GET/POST: List/add comments
│   │   │   ├── [id]/comments/[commentId]/route.ts # PATCH/DELETE: Edit/delete comment
│   │   │   └── [id]/like/route.ts        # POST: Toggle like on post
│   │   ├── student/
│   │   │   ├── assignments/route.ts      # GET/POST: Student assignment listing & submission dropzone
│   │   │   ├── classes/route.ts          # GET: Enrolled classes
│   │   │   ├── profile/route.ts          # GET/PATCH: Student profile (bio, email, phone, photo, password)
│   │   │   ├── quizzes/route.ts          # GET: Available quizzes (active/upcoming/closed)
│   │   │   └── quizzes/[id]/
│   │   │       ├── attempt/route.ts      # GET: Anti-leak question fetch; POST: Auto-grading & score calculation
│   │   │       ├── reshuffle/route.ts    # POST: Increment shuffleSeed on tab switch
│   │   │       ├── review/route.ts       # GET: Post-deadline exam review & answer key breakdown
│   │   │       └── suspension/route.ts   # GET/POST: Tab switch suspension tracking
│   │   └── trainer/
│   │       ├── assignments/route.ts      # GET/POST: Assignment brief management & submissions viewer
│   │       ├── assignments/grade/route.ts# POST: Assignment grading & marks allocation
│   │       ├── classes/route.ts          # GET: Assigned classes for active trainer
│   │       └── quizzes/route.ts          # GET/POST/PATCH: Text-to-MCQ quiz engine & rescheduling
│   ├── feed/page.tsx                     # Full-screen social feed (posts, comments, likes, profile)
│   ├── login/page.tsx                    # Universal login portal
│   ├── register/page.tsx                 # Student/Trainer registration portal (role selector + class dropdown)
│   ├── student/
│   │   ├── dashboard/page.tsx            # Student Portal: Timed exams, assignment uploads & analytics
│   │   └── exam/[id]/page.tsx            # Secure exam taking with proctoring
│   ├── trainer/
│   │   └── dashboard/page.tsx            # Trainer Portal: Quiz engine, assignment grading & Excel export
│   ├── globals.css                       # Global Tailwind CSS & Dark/Light design tokens
│   ├── layout.tsx                        # Root layout (ThemeProvider, Navbar, Footer)
│   └── page.tsx                          # Enterprise landing page featuring RBAC access portals
├── components/                            # Reusable React UI Components
│   ├── Footer.tsx                        # Creator credits & LinkedIn profile link
│   ├── FormattedContent.tsx              # Markdown/code content renderer
│   ├── IconInput.tsx                     # Reusable input with leading icon (consistent spacing)
│   ├── Navbar.tsx                        # Sticky navigation bar with role badges, mobile drawer & feed icon
│   ├── Skeleton.tsx                      # Loading skeleton placeholder
│   ├── StudentDirectory.tsx              # Student CRUD directory (filter/search/add/edit/delete)
│   ├── ThemeProvider.tsx                 # Dark/Light mode React Context provider
│   └── ThemeToggle.tsx                   # Dark/Light theme switcher button
├── lib/                                   # Utility Libraries & Service Layer
│   ├── auth.ts                           # Bcrypt hashing, JWT tokens, RBAC guard & Master Admin seeder
│   ├── export-excel.ts                   # Consolidated marksheet Excel (.xlsx) workbook builder (exceljs)
│   ├── prisma.ts                         # PrismaClient singleton instance with Neon DB auto-fallback
│   └── quiz-randomizer.ts                # Deterministic per-student question selection + option shuffling
├── prisma/                               # Database Configuration & Migration Scripts
│   ├── schema.prisma                     # 15-model Relational Database Schema definition
│   └── seed.ts                           # Seeder script for Master Admin, Trainers, Classes, Students, Quizzes
├── tests/                                  # Vitest unit/integration/component tests
│   ├── setup.ts                          # Global test setup (jest-dom, next/* mocks)
│   ├── auth.test.ts                      # Auth pure functions
│   ├── quiz-randomizer.test.ts           # Quiz randomizer determinism
│   ├── register.test.ts                  # Registration API route
│   ├── IconInput.test.tsx                # IconInput component
│   └── tsconfig.json                     # Test-specific TS config
├── e2e/                                   # Playwright E2E smoke tests
│   └── smoke.spec.ts
├── vitest.config.ts                       # Vitest configuration
├── playwright.config.ts                   # Playwright configuration
├── .env.example                          # Environment Variables Template
├── ARCHITECTURE.md                       # This file
├── DEPLOYMENT.md                         # Vercel & Neon DB 1-Click Deployment Guide
├── feature.md                            # Feature documentation
└── package.json                          # Dependencies & build scripts
```

---

## 2. Database & Data Storage

- **ORM**: Prisma ORM v5.22.0
- **Database Engine**: PostgreSQL (Neon DB / Supabase / Vercel Postgres compatible via `provider = "postgresql"`).
- **Core Models (15 Relational Entities)**:
  1. `User`: Core identity for `ADMIN`, `TRAINER`, and `STUDENT` (`id`, `role`, `registrationId`, `name`, `email`, `phoneNumber`, `bio`, `profilePhoto`, `passwordHash`).
  2. `Class`: Academic classes / batches (`id`, `name`, `description`, `createdAt`).
  3. `ClassTrainer`: Junction table mapping trainers to classes (`classId`, `trainerId`).
  4. `ClassStudent`: Junction table mapping enrolled students to classes (`classId`, `studentId`).
  5. `Quiz`: Quiz metadata and dynamic schedules (`id`, `classId`, `title`, `openingTime`, `closingTime`, `totalMarks`, `questionsPerStudent`, `durationMinutes`, `suspensionEnabled`, `suspensionMinutes`, `allowLateSubmission`, `lateSubmissionMinutes`, `isActive`).
  6. `Question`: Individual quiz questions and options (`id`, `quizId`, `questionText`, `options` [JSON array], `correctOption`, `marks`).
  7. `QuizAttempt`: Student submissions and automated grading results (`id`, `quizId`, `studentId`, `answers` [JSON], `score`, `startedAt`, `submittedAt`, `shuffleSeed`).
  8. `QuizSuspension`: Tab switch violation tracking (`id`, `quizId`, `studentId`, `violationCount`, `suspensionLevel`, `suspendedUntil`).
  9. `QuizDeadlineExtension`: Per-student extended deadline granted with a retake (`id`, `quizId`, `studentId`, `extendedDeadline`, `grantedById`; unique per quiz+student). Replaces `Quiz.closingTime` for that student only in `lib/quiz-deadline.ts` (`getEffectiveClosingTime`).
  10. `Assignment`: Assignment briefs and deadlines (`id`, `classId`, `title`, `description`, `fileUrl`, `deadline`, `totalMarks`).
  11. `AssignmentSubmission`: Student file uploads and instructor grading (`id`, `assignmentId`, `studentId`, `fileUrl`, `obtainedMarks`, `feedback`).
  12. `Post`: Social feed posts (`id`, `authorId`, `content`, `createdAt`, `updatedAt`).
  13. `PostClass`: Junction table mapping posts to multiple classes (`id`, `postId`, `classId`).
  14. `Comment`: Post comments (`id`, `postId`, `authorId`, `content`, `createdAt`).
  15. `PostLike`: Post likes (`id`, `postId`, `userId`, `createdAt`).

### Cascade Deletes:
- Class → ClassTrainer, ClassStudent, Quiz, Assignment, PostClass
- Quiz → Question, QuizAttempt, QuizSuspension, QuizDeadlineExtension
- Assignment → AssignmentSubmission
- User → ClassTrainer, ClassStudent, QuizAttempt, AssignmentSubmission, Post, Comment, PostLike
- Post → Comment, PostLike, PostClass

---

## 3. Role-Based Access Control (RBAC)

- **Hierarchy**: ADMIN(3) > TRAINER(2) > STUDENT(1)
- **Up-to-down access**: Higher roles can access lower role routes
- **Proxy (`proxy.ts`)**: Redirects unauthenticated users to `/login`, authenticated users away from auth pages
- **API**: Every route checks `getSession()` + `hasRoleAccess()`
- **Client**: Dashboards check `/api/auth/me` on mount and redirect if wrong role

### Access Matrix

| Route Type | ADMIN | TRAINER | STUDENT |
|------------|-------|---------|---------|
| `/api/admin/*` | ✅ | ❌ | ❌ |
| `/api/trainer/*` | ✅ | ✅ | ❌ |
| `/api/export/excel` | ✅ | ✅ | ❌ |
| `/api/student/*` | ❌ | ❌ | ✅ |
| `/api/feed` | ✅ | ✅ | ✅ |
| `/feed` (page) | ✅ | ✅ | ✅ |

---

## 4. Key Features

### A. Anti-Leak Quiz System
- `correctOption` stripped from API response before sending to client
- Random question draw per student (deterministic via FNV-1a + Mulberry32)
- Option shuffling per student (different option order)
- Server-anchored countdown timer (no client-side drift)
- Auto-save on every answer selection
- Post-deadline review with answer key unlock

### B. Exam Proctoring
- Fullscreen enforcement with auto re-entry
- Tab switch detection (visibilitychange + blur)
- Suspension system: 2 warnings → 5min, 10min, 20min... (doubling)
- Suspension time counts against exam timer
- Auto-submit on timer expiry
- Keyboard shortcut blocking (F5, Ctrl+R/W, etc.)
- Context menu + text selection disabled

### C. Quiz Rescheduling
- Trainer can reschedule quiz (change times)
- All previous student attempts and marks cleared on reschedule
- Students must retake exam with new schedule

### D. Social Feed
- Full-screen `/feed` page accessible via navbar
- Post text queries with multi-class targeting
- Like/unlike, comments, delete posts/comments
- Profile editing (bio, email, phone, photo, password)
- Role-based post visibility (students see enrolled classes, trainers see assigned classes)

### E. Student Profile
- View/edit bio, email, phone, profile photo
- Change password (requires current password verification)
- Profile photo upload (base64, max 2MB)

### F. Consolidated Excel Export
- 1-click `.xlsx` evaluation matrix
- Quiz scores, assignment scores, grand total, percentage, letter grade
- Styled headers, alternating rows, auto-calculated column widths

---

## 5. Data Flow

```
┌─────────────┐     ┌──────────────┐     ┌─────────────┐
│   Browser   │────▶│  Next.js     │────▶│  Prisma ORM │
│  (Client)   │◀────│  API Routes  │◀────│  PostgreSQL │
└─────────────┘     └──────────────┘     └─────────────┘
      │                    │
      │  JWT Cookie        │  getSession() checks role
      │  (wls_token)       │  hasRoleAccess() enforces hierarchy
```

### Request Lifecycle:
1. Browser sends request with `wls_token` cookie
2. `proxy.ts` middleware checks if route is protected/auth route
3. API route handler calls `getSession()` → verifies JWT
4. `hasRoleAccess(role, minimumRole)` enforces ADMIN > TRAINER > STUDENT
5. Prisma query with user-specific filtering
6. JSON response (sensitive fields excluded)

---

## 6. Tech Stack

- **Framework**: Next.js 16.3.4 (App Router, Turbopack)
- **UI**: React 19.2.8 + Tailwind CSS v4 + Lucide React icons
- **Database**: PostgreSQL via Prisma ORM v5.22
- **Auth**: JWT (jsonwebtoken) in HTTP-only cookies + bcryptjs password hashing
- **Export**: ExcelJS for .xlsx generation
- **CSV**: PapaParse for CSV parsing
- **Fonts**: Inter (Google Fonts)

---

## 7. Environment & Deployment

### Required Env Vars:
- `DATABASE_URL` (or `POSTGRES_PRISMA_URL` / `POSTGRES_URL` for Neon)
- `JWT_SECRET`
- `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`

### Build Commands:
- `npm run dev` — Dev server (Turbopack)
- `npm run build` — `prisma generate && next build`
- `npm run db:setup` — `prisma db push && tsx prisma/seed.ts`
- `npm run start` — Production server
- `npm run lint` — ESLint

---

## 8. Security Model

| Layer | Protection |
|-------|-----------|
| Transport | HTTPS (secure cookie flag in production) |
| Session | JWT in HTTP-only cookie (XSS-safe) |
| CSRF | SameSite: lax |
| Authorization | Role hierarchy on every API route |
| Data Isolation | Students see only own data; trainers see only assigned classes |
| Answer Leakage | correctOption stripped pre-deadline |
| Passwords | bcrypt (10 salt rounds), never returned in API responses |
| Bulk Import | Transactional (all-or-nothing) |
| Referential Integrity | Cascade deletes on all relations |
| Exam Proctoring | Fullscreen enforcement, tab switch detection, suspension system |

---

*Last updated: November 2026*
*Developer: Wessam Aftab*
*Project: Wessam Learning System (WLS)*
