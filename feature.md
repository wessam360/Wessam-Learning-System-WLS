# Wessam Learning System (WLS) — Feature Documentation

## Overview
WLS is a high-performance Learning Management System designed for class orchestration, automated quiz generation, coursework tracking, and consolidated evaluation reporting. Built with Next.js 16, React 19, Prisma ORM, PostgreSQL, and Tailwind CSS v4.

---

## 1. Authentication & RBAC

### Universal Login
- Login via email or registration ID + password
- JWT-based session tokens stored in HTTP-only cookies (7-day expiry)
- Role-based redirect after login (Admin → `/admin/dashboard`, Trainer → `/trainer/dashboard`, Student → `/student/dashboard`)

### Role Hierarchy (Up-to-Down Access)
| Role | Access Level | Can Access |
|------|-------------|------------|
| **ADMIN** (Master) | 3 | All routes (admin, trainer, export) |
| **TRAINER** (Faculty) | 2 | Trainer routes + export (not admin routes) |
| **STUDENT** | 1 | Student routes only |

### Auto Master Admin Bootstrap
- Master admin account auto-created on first login if none exists
- Credentials configurable via `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` env vars

### Self-Registration (Student & Trainer)
- `/register` page allows both student and trainer account creation
- Role selector (Student / Trainer cards) with descriptive subtitles
- Optional class selection from dropdown of existing classes
- "No Class" option leaves the account unassigned (master assigns later)
- Trainers may create a new class via "Course Name" field instead of selecting an existing one
- Cannot self-register as ADMIN (enforced server-side)
- Registration API supports STUDENT and TRAINER roles; trainer creates a Class with courseName when no class selected

---

## 2. Admin Dashboard (Master Console)

### Class Management
- Create/delete academic classes with name and description
- View class roster (students, quizzes, assignments count)
- Assign/unassign trainers to classes

### Trainer Management
- Register new trainers (name, email, phone, password)
- Assign trainers to classes
- Delete trainer accounts (cascades class-trainer associations)

### Bulk Student Ingestion (CSV/Excel)
- Upload `.csv`, `.xlsx`, `.xls` files or paste raw CSV
- Required columns: `registration_id`, `student_name`, `phone_number`, `password`
- Transactional import (BEGIN/COMMIT/ROLLBACK) — all-or-nothing integrity
- Download sample CSV template
- Supports any number of students per batch

### Student Directory
- View all students across all classes
- Filter by class
- Search by name, email, registration ID, or phone
- Add individual students
- Edit student details (name, email, registration ID, phone, password)
- Delete student (cascades enrollments, attempts, submissions)

---

## 3. Trainer Dashboard (Faculty Portal)

### Class Overview
- Select assigned class batch from dropdown
- Stats: enrolled students, quizzes, assignments
- Student roster table (registration ID, name, phone, email)

### Quiz Engine (Text-to-MCQ)
- **Text Mode**: Paste raw questions in any numbered format
  - Supports: `1.`, `1)`, `Q1.`, `Q1)`, `Q1:` formats
  - Options: `A)`, `A.`, `A-`, `(A)` formats
  - Answer keys: `Answer: A`, `Ans: B`, `Correct: C`, `Key: D`
  - Inline answer: `(Answer: A)` at end of question
  - Multi-line code snippets supported (fenced code blocks)
  - Blank lines between questions optional
- **Excel/CSV Mode**: Upload `.xlsx`/`.csv` with columns:
  - `question`, `option_a`, `option_b`, `option_c`, `option_d`, `correct_option`, `marks`
- Download sample Excel template
- Live preview with parsed question count
- Edit correct option per question in preview
- Remove individual questions

### Quiz Configuration
- Quiz title, opening time, closing time
- Questions per student (random draw from pool)
- Marks per question (1-100)
- Test duration in minutes (or until closing time)
- Tab-switch suspension: configurable enable/disable, base suspension minutes (doubles per violation)
- Late submission: optional grace period after closing time
- Total marks auto-calculated

### Random Question Draw
- `questionsPerStudent` draws a random subset per student
- Deterministic (same quizId + studentId = same questions every time)
- FNV-1a hash + Mulberry32 PRNG + Fisher-Yates shuffle
- Ensures distinct subsets per student

### Tab Switch Reshuffle
- Tab switch triggers question and option reshuffle
- Answers stored as option text (survive reshuffling)
- New API: POST /api/student/quizzes/[id]/reshuffle (increments shuffleSeed)
- shuffleSeed changes deterministic seed for question selection and option shuffling
- Student's progress preserved (answers keyed by option text, not index)

### Quiz Activate / Deactivate
- Single toggle button per quiz card (▶ Activate / ⏸ Deactivate)
- Immediate stop/start of quiz availability (server-side `isActive` flag)
- Deactivating auto-submits all in-progress attempts (graded, `submittedAt=now`)
- Inactive quizzes show as "Deactivated" and are not attemptable by students

### Quiz Change Questions
- "Change Qs" button opens a modal supporting text paste + Excel/CSV upload (same parser as creation)
- Replaces all questions, recalculates totalMarks, clears prior attempts

### Quiz Submissions View
- Clickable submissions count opens a modal listing each submitted student: Name, Registration ID, Marks (score/total), percentage

### Quiz Scheduling (Server Time Authority)
- All opening/closing comparisons use server UTC time (`new Date()` in API routes)
- Trainer inputs converted to ISO (UTC) on the client before sending
- Student device clock does not affect quiz access or timer
- Exam timer seeded from server-provided `remainingSeconds` + `serverTime` offset for countdown accuracy

### Quiz Card UI
- Responsive layout (buttons wrap on small screens, titles break words)
- Status badge: Active Exam / Upcoming / Closed / Deactivated
- Trainer can reschedule any quiz (change opening/closing times and duration)
- "Reschedule" button on each quiz card in trainer dashboard
- Reschedule modal with new opening time, closing time, and optional duration
- **Old marks cleared**: All previous student attempts and scores are deleted on reschedule
- Students must retake the exam with the new schedule
- Warning shown before confirming reschedule

### Assignment Management
- Create assignment briefs (title, description, file URL, deadline, total marks)
- View submissions per assignment
- Grade submissions (obtained marks + feedback)
- View submission file links

### Excel Export (Consolidated Evaluation Matrix)
- 1-click export of `.xlsx` evaluation matrix
- Columns: Student info, quiz scores, quiz total, assignment scores, assignment total, grand total, max marks, percentage, final grade
- Styled headers (color-coded by section)
- Alternating row colors
- Auto-calculated column widths
- Letter grades: A+ (≥90%), A (≥80%), B (≥70%), C (≥60%), D (≥50%), F (<50%)

### Student Directory (Trainer View)
- View students in assigned classes
- Add/edit/delete students
- Class filtering
- Search by name, email, reg ID, phone

---

## 4. Student Dashboard (Learner Portal)

### Academic Overview
- Stats: available quizzes, assignments, overall percentage, current grade
- Pending exams list with "Take Exam" button
- Coursework briefs snapshot

### Quiz Listing
- Shows quizzes for enrolled classes
- Status badges: Upcoming (amber), Active (emerald), Closed (gray)
- Question count, total marks, opening/closing times
- Duration display (if set)
- "Take Exam" button for active quizzes
- Score display for completed quizzes
- "Review" button for closed quizzes (post-deadline)

### Assignment Listing
- Assignment title, class, deadline, total marks
- Resource file link
- Submission status (submitted/pending)
- Grade display (obtained/total marks)
- Feedback display
- "Submit Work" / "Update Submission" button
- Submission dropzone (URL input for GitHub/Drive/Demo links)

### Scorecard & Analytics
- Overall percentage across quizzes and assignments
- Letter grade (A+ to F)
- Progress bar
- Breakdown by quiz and assignment

---

## 5. Secure Exam Taking (Anti-Leak System)

### Exam Session
- Server-anchored countdown timer (no client-side drift)
- Timer persists across page reloads (server-stored `startedAt`)
- Auto-submit on timer expiry
- 30-second grace buffer for network latency
- Persistent session (resume on reload/re-entry)

### Anti-Leak Question Delivery
- `correctOption` stripped from API response before sending to client
- Questions sanitized (only id, questionText, options, marks sent)
- Answer key never exposed during active exam

### Random Question Draw
- Per-student random subset from question pool
- Deterministic (same questions on refresh, grading, review)
- Each student gets distinct subset

### Auto-Save
- Every answer selection auto-saved to server via PATCH
- Progress restored on page reload
- Final POST sends complete answer set

### Post-Deadline Review
- Answer key unlocked only after `closingTime` passes
- Shows correct/incorrect per question
- Shows student's selected answer vs correct answer
- Score and percentage display

---

## 6. Exam Proctoring (Secure Mode)

### Fullscreen Enforcement
- Auto-enters fullscreen on exam start
- Auto re-enters fullscreen when student exits
- Blocking overlay shown when not in fullscreen
- Exam content hidden until fullscreen restored

### Tab/Window Switch Detection
- `visibilitychange` event tracks tab switches
- `window.blur` event tracks Alt+Tab / clicking outside
- Tab warning counter incremented per violation

### Auto-Submit on Violations
- After 3+ tab switches, exam auto-submits with current answers

### Keyboard Shortcut Blocking
- F5, Ctrl+R/W/T/N/Q, Alt+Left, ESC, Alt+F4, Cmd+W blocked
- ESC key triggers fullscreen re-entry instead of exiting

### Additional Protections
- Context menu disabled (right-click)
- Text selection disabled
- Browser back button locked (history pushState)
- Beforeunload warning (reload/close tab confirmation)
- Right-click context menu prevented

### Tab Switch Suspension System
- First 2 tab switches: warnings only
- 3rd tab switch: suspend for 5 minutes
- 4th: 10 minutes, 5th: 20 minutes, etc. (doubling each time)
- Suspension time counts against exam timer (time is deducted)
- Suspension overlay shown during suspension (blocks interaction)
- Exam resumes automatically after suspension expires
- Suspension persisted in database (survives page reload)
- No auto-submit on tab switches (warnings + suspension only)

---

## 7. Database Schema (15 Models)

| Model | Purpose | Key Fields |
|-------|---------|------------|
| `User` | Core identity | id, role (ADMIN/TRAINER/STUDENT), registrationId, name, email, phoneNumber, passwordHash |
| `Class` | Academic batches | id, name, description, createdAt |
| `ClassTrainer` | Junction: Trainer ↔ Class | classId, trainerId (unique pair) |
| `ClassStudent` | Junction: Student ↔ Class | classId, studentId (unique pair) |
| `Quiz` | Timed exams | id, classId, title, openingTime, closingTime, totalMarks, questionsPerStudent, durationMinutes, suspensionEnabled, suspensionMinutes, allowLateSubmission, lateSubmissionMinutes, isActive (manual toggle) |
| `Question` | MCQs | id, quizId, questionText, options (JSON), correctOption, marks |
| `QuizAttempt` | Student submissions | id, quizId, studentId, answers (JSON), score, startedAt, submittedAt, shuffleSeed (unique per quiz+student) |
| `QuizSuspension` | Tab-switch violations | id, quizId, studentId, violationCount, suspensionLevel, suspendedUntil (unique per quiz+student) |
| `QuizDeadlineExtension` | Per-student extended deadline (retake) | id, quizId, studentId, extendedDeadline, grantedById (unique per quiz+student) |
| `Assignment` | Coursework briefs | id, classId, title, description, fileUrl, deadline, totalMarks |
| `AssignmentSubmission` | Student uploads + grading | id, assignmentId, studentId, fileUrl, obtainedMarks, feedback, submittedAt (unique per assignment+student) |
| `Post` | Social feed posts | id, authorId, content, createdAt, updatedAt |
| `PostClass` | Junction: Post ↔ Class | id, postId, classId (unique pair) |
| `Comment` | Post comments | id, postId, authorId, content, createdAt |
| `PostLike` | Post likes | id, postId, userId (unique pair) |

### Cascade Deletes
- Class deletion cascades to ClassTrainer, ClassStudent, Quiz, Assignment
- Quiz deletion cascades to Question, QuizAttempt, QuizSuspension, QuizDeadlineExtension
- Assignment deletion cascades to AssignmentSubmission
- User deletion cascades to ClassTrainer, ClassStudent, QuizAttempt, QuizDeadlineExtension (as student), AssignmentSubmission

---

## 8. Theme & UI

### Dark/Light Mode
- ThemeProvider with React Context
- Persists to localStorage (`wls_theme`)
- Toggle via ThemeToggle component
- Default: dark mode
- CSS custom properties for design tokens

### Responsive Design
- Mobile-first with sidebar drawer navigation
- Sticky navbar with role badges
- Mobile hamburger menu
- Adaptive layouts (grid/flex)

### Design System
- Tailwind CSS v4 with custom properties
- Utility classes: `wls-card`, `wls-input`, `wls-btn-primary`, `wls-btn-secondary`, `wls-btn-danger`, `wls-sidebar`
- Lucide React icons
- Inter font family

---

## 9. Deployment & Infrastructure

### Environment Variables
| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | PostgreSQL connection string |
| `POSTGRES_PRISMA_URL` | Alternative (Vercel Neon) |
| `POSTGRES_URL` | Alternative (Vercel Neon) |
| `JWT_SECRET` | JWT signing key |
| `ADMIN_EMAIL` | Master admin email |
| `ADMIN_PASSWORD` | Master admin password |
| `ADMIN_NAME` | Master admin display name |

### Neon DB Auto-Fallback
- `prisma.ts` auto-detects `POSTGRES_PRISMA_URL` or `POSTGRES_URL` if `DATABASE_URL` missing
- Supports Neon DB, Supabase, Vercel Postgres

### Build Scripts
- `npm run dev` — Development server
- `npm run build` — `prisma generate && next build`
- `npm run db:setup` — `prisma db push --accept-data-loss && tsx prisma/seed.ts`
- `npm run start` — Production server
- `npm run lint` — ESLint

### Proxy/Middleware
- `proxy.ts` handles route protection
- Protected prefixes: `/admin`, `/trainer`, `/student`
- Auth routes: `/login`, `/register`
- Redirects unauthenticated users to login
- Redirects authenticated users away from login/register

---

## 10. Testing

### Test Stack
- Unit/Integration/Component: Vitest 3 + jsdom + @testing-library/react
- E2E: Playwright (Chromium + mobile Chrome)
- Coverage: @vitest/coverage-v8 (./coverage, gitignored)

### Test Layers
- Unit: `lib/quiz-randomizer.ts`, `lib/auth.ts` pure functions (hash, JWT, RBAC)
- Integration: `POST /api/auth/register` (validation, duplicate, student/trainer, class assignment, no-class)
- Component: `IconInput` (spacing, prop forwarding)
- E2E: smoke tests (home/login/register render, unauth redirects, icon padding)

### Test Files
- `tests/quiz-randomizer.test.ts` (14)
- `tests/auth.test.ts` (9)
- `tests/register.test.ts` (7)
- `tests/IconInput.test.tsx` (3)
- `e2e/smoke.spec.ts` (6)

### Run Commands
- `npm test` — unit/integration/component
- `npm run test:watch` — watch mode
- `npm run test:coverage` — coverage report
- `npm run test:e2e` — Playwright E2E
- `npm run test:e2e:ui` — Playwright UI mode

### Test Results (latest)
- 4 test files, 33 tests passed
- E2E not run locally (requires DB + dev server); CI runs via webServer

## 11. Performance & Security

### Performance
- Next.js 16 with Turbopack
- Server Components where possible
- Dynamic routes with `force-dynamic`
- Prisma query logging in development only
- Static page generation for dashboards

### Security
- HTTP-only JWT cookies (XSS protection)
- Secure flag in production (HTTPS)
- SameSite: lax (CSRF mitigation)
- Role-based API authorization on every route
- Student data isolation (can only access own data)
- Anti-leak quiz delivery (correct answers stripped pre-deadline)
- Password hashing with bcrypt (salt rounds: 10)
- No password hashes in API responses
- Transactional bulk imports (data integrity)
- Cascade deletes (referential integrity)
- Input validation on all API endpoints

---

## Student Profile
- View profile (name, email, registration ID, phone)
- Edit bio (textarea)
- Change email address (with duplicate check)
- Change phone number
- Upload profile photo (base64, max 2MB)
- Change password (requires current password verification)
- Password validation (min 6 characters, confirm match)
- Profile API: GET/PATCH /api/student/profile
*Developer: Wessam Aftab*
*Project: Wessam Learning System (WLS)*
## Social Feed
- Feed tab in student and trainer dashboards
- Post text queries (max 2000 chars) with optional class filter
- Filter posts by specific class/course
- Students see posts from enrolled classes + global posts
- Trainers see posts from assigned classes
- Like/unlike posts
- Comment on posts
- Expandable comments section
- Author info with role badge and profile photo
- Class badge on posts
- API: GET/POST /api/feed, GET/POST /api/feed/[id]/comments, POST /api/feed/[id]/like

### Post & Comment Management
- Edit posts (author only)
- Delete posts (author, admin, or trainer for assigned classes)
- Edit comments (author only)
- Delete comments (author, admin, or trainer)
- API: PATCH/DELETE /api/feed/[id], PATCH/DELETE /api/feed/[id]/comments/[commentId]

### Multi-Class Post Targeting
- Posts can target multiple classes simultaneously
- Toggle button UI for selecting target classes
- Filter dropdown for viewing posts by class
- Global posts (no class) visible to all
- PostClass junction table (postId, classId)

### Full-Screen Social Feed
- Dedicated /feed page (full screen, not a dashboard tab)
- Removed from dashboard sidebars
- Accessible via MessageCircle icon in navbar (logged-in users only)
- Includes post composer, class filter, multi-class targeting, likes, comments

### Profile Editing in Feed
- Profile button in feed top bar (replaces logout)
- Edit profile: bio, email, phone, photo, password
- Profile panel with all editing fields
- Profile API accessible to all authenticated users (not just students)

### Navbar Social Feed Access
- MessageCircle (Feed) icon in navbar for all authenticated users
- Students, trainers, and admin (master) can access /feed
- Active state highlighting when on /feed page

### Quiz Retake (Specific Students)
- Trainer can enable retake for specific students by ID
- Select students via checkbox modal with Select All
- Deletes selected students' attempts and suspensions
- Students can retake quiz with fresh attempt
- API: POST /api/trainer/quizzes/retake (quizId, studentIds[])

### Quiz Retake Deadline Extension (Late Submission for Selected Students)
- In the Retake modal, trainer can tick "Extend deadline for selected students" and pick a new deadline (datetime picker or quick presets +1h / +6h / +24h / +2 days from the later of closing time or now)
- Stored per student in `QuizDeadlineExtension` (quizId + studentId unique, extendedDeadline, grantedById); the quiz-wide `closingTime` is unchanged for everyone else
- Extended deadline must be in the future and after the original closing time (validated in the modal and server-side via `validateExtendedDeadline` in `lib/quiz-deadline.ts`)
- Retake API validates that every selected student is enrolled in the quiz class; with an extension it upserts `QuizDeadlineExtension` rows, without one it clears any stale extension for those students
- Student side uses the effective deadline (`getEffectiveClosingTime`) everywhere: quiz list status/canAttempt, exam start, auto-save, submit (plus quiz late grace when enabled), reshuffle, and review lock; dashboard/exam UI show an "Extended deadline" notice
- Rescheduling a quiz or replacing its questions clears all deadline extensions with the attempts
- API: POST /api/trainer/quizzes/retake (quizId, studentIds[], extendedDeadline? ISO string); GET .../retake?quizId= also returns `extensions` per student

### Quiz Retake (Enhanced)
- Retake modal shows student status: score, submission date, suspension info
- Students with no attempt shown as 'No attempt yet'
- Select All / individual selection
- Status fetched via GET /api/trainer/quizzes/retake?quizId=xxx
- Clears both attempts and suspensions for selected students

### Retake Search
- Search input in retake modal (filter by name, reg ID, email)
- Student names and IDs prominently displayed
- Select All button for bulk selection
- 'No students found' message when search yields no results

### Retake Student Display Fix
- Flattened classStudents data (student objects extracted from nested structure)
- Student names, IDs, emails, phone numbers now properly visible
- Fixed roster and student directory displays that referenced cs.student.*
- Retake modal shows student info + attempt/suspension status

### Quiz Delete
- Delete quiz and all related data (questions, attempts, suspensions)
- Confirmation dialog before deletion
- Cascade delete via Prisma (quiz ? questions, attempts, suspensions)
- Trainer access verification before deletion
- API: POST /api/trainer/quizzes/delete (quizId)

### Assignment Management (Retake, Delete, Reschedule)
- Reschedule assignment (update deadline, clears all submissions)
- Delete assignment and all submissions (with confirmation)
- Retake for specific students (clears their submissions)
- Retake modal with student search, status display (submitted/not submitted, score)
- Select All for bulk retake
- API: POST /api/trainer/assignments/reschedule, /delete, /retake
- GET /api/trainer/assignments/retake?assignmentId=xxx for submission status

### Progressive Web App (PWA)
- Web manifest with app name, icons, theme color
- Service worker with offline caching (network-first for navigation, cache-first for assets)
- Installable on mobile devices (Add to Home Screen)
- Apple touch icon and mobile web app meta tags
- Shortcuts to Student Portal, Trainer Portal, and Social Feed
- Standalone display mode (no browser chrome)

### Mobile & PWA Responsiveness
- Viewport meta tag with proper mobile settings
- All navigation links (including Feed) in mobile drawer menu
- Role-based links (Student Portal, Trainer Portal, Master Admin, Feed) in mobile menu
- Feed page responsive composer with flex-wrap
- PWA standalone mode compatible
