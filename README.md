# Wessam Learning System (WLS)

A robust, full-stack enterprise learning and evaluation platform built to streamline class management, automated quiz generation, assignment tracking, and consolidated academic performance reporting.

---

## 🚀 Key Features

### 1. Multi-Role Access Control (RBAC)
* **Master Admin (`ADMIN`)**: Platform bootstrapping, class/batch creation, trainer onboarding & class assignment, and transactional bulk student ingestion via CSV.
* **Trainer (`TRAINER`)**: Class portal management, automated text-to-MCQ quiz engine (up to 50 questions) with strict opening/closing locks, assignment grading, and 1-click consolidated Excel matrix generation.
* **Student (`STUDENT`)**: Timed exam environment with live countdown clocks, anti-leak question delivery, assignment dropzones, and post-deadline performance reviews.

### 2. Automated Quiz Engine
* Trainers can paste up to 50 text-based questions, which automatically format into structured Multiple Choice Questions (MCQs) with interactive preview.
* Dynamic scheduling with strict `opening_time` and `closing_time` enforcement.
* Automated grading upon submission with secure post-deadline result release.

### 3. Consolidated Excel Evaluation Reporting
* Trainers can export a comprehensive class evaluation sheet (`.xlsx`) generated via `exceljs` containing a complete matrix of every student's scores across all quizzes and assignments, complete with percentage summaries and final letter grades (A+, A, B, C, D, F).

### 4. Transactional CSV Student Ingestion
* Compulsory CSV format:
  ```csv
  registration_id,student_name,phone_number,password
  REG-1001,John Doe,+923001234567,secret123
  REG-1002,Jane Smith,+923007654321,secure456
  ```
* Enforces atomic database transactions (`prisma.$transaction`) to guarantee consistency (BEGIN/COMMIT/ROLLBACK).

---

## 🗄️ Database Schema Overview (14 Models)

1. **`users`**: Base identity for Admins, Trainers, and Students (`id`, `role`, `registration_id`, `name`, `email`, `phone_number`, `password_hash`, `bio`, `profile_photo`).
2. **`classes`**: Academic batches/classes (`id`, `name`, `description`).
3. **`class_trainers`**: Junction table mapping trainers to classes (`class_id`, `trainer_id`).
4. **`class_students`**: Junction table mapping enrolled students to classes (`class_id`, `student_id`).
5. **`quizzes`**: Quiz metadata and dynamic schedules (`id`, `class_id`, `title`, `opening_time`, `closing_time`, `total_marks`, `questions_per_student`, `duration_minutes`, `suspension_enabled`, `suspension_minutes`, `allow_late_submission`, `late_submission_minutes`).
6. **`questions`**: Individual quiz questions and options (`id`, `quiz_id`, `question_text`, `options` [JSON], `correct_option`, `marks`).
7. **`quiz_attempts`**: Student submissions and automated grading scores (`id`, `quiz_id`, `student_id`, `answers` [JSON], `score`, `shuffle_seed`, `started_at`, `submitted_at`).
8. **`quiz_suspensions`**: Tab-switch violation tracking (`id`, `quiz_id`, `student_id`, `violation_count`, `suspension_level`, `suspended_until`).
9. **`assignments`**: Assignment briefs and deadlines (`id`, `class_id`, `title`, `description`, `file_url`, `deadline`, `total_marks`).
10. **`assignment_submissions`**: Student file uploads and instructor marks (`id`, `assignment_id`, `student_id`, `file_url`, `obtained_marks`, `feedback`).
11. **`posts`**: Social feed posts (`id`, `author_id`, `content`, `created_at`).
12. **`post_classes`**: Junction table mapping posts to multiple classes (`post_id`, `class_id`).
13. **`comments`**: Post comments (`id`, `post_id`, `author_id`, `content`).
14. **`post_likes`**: Post likes (`id`, `post_id`, `user_id`).

---

## 🔑 Default Production Credentials

| Role | Identifier / Email | Default Password | Access Portal |
| :--- | :--- | :--- | :--- |
| **Master Admin** | `wessamaftab@gmail.com` | `default@123` | `/admin/dashboard` |
| **Lead Trainer** | `trainer@wls.edu` | `default@123` | `/trainer/dashboard` |
| **Student 1** | `REG-2026-001` or `ali@student.wls.edu` | `StudentPass123!` | `/student/dashboard` |
| **Student 2** | `REG-2026-002` or `fatima@student.wls.edu` | `StudentPass123!` | `/student/dashboard` |
| **Student 3** | `REG-2026-003` or `zain@student.wls.edu` | `StudentPass123!` | `/student/dashboard` |

---

## 🛠️ Getting Started Locally

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables (.env)
cp .env.example .env

# 3. Push schema to PostgreSQL and seed default data
npm run db:setup

# 4. Start Next.js development server
npm run dev

# 5. Run tests (optional)
npm test

# 6. Run E2E tests (requires running dev server or CI)
npm run test:e2e
```

---

## 🚢 1-Click Vercel & Neon DB Deployment

See [DEPLOYMENT.md](file:///DEPLOYMENT.md) for full instructions:
1. Connect repository on Vercel.
2. In Project Settings $\rightarrow$ **Storage**, connect **Postgres (Neon)**.
3. In **Build & Development Settings**, set the Build Command:
   ```bash
   npx prisma db push --accept-data-loss && npx tsx prisma/seed.ts && npx prisma generate && next build
   ```
4. Add environment variables:
   - `JWT_SECRET`
   - `ADMIN_EMAIL`: `wessamaftab@gmail.com`
   - `ADMIN_PASSWORD`: `default@123`
   - `ADMIN_NAME`: `Wessam Aftab (Master Admin)`

---

## 📚 Project Files & Documentation Index

All project files are listed below so you know what to read and where things live.

### Documentation (read these first)
| File | Description |
| :--- | :--- |
| `README.md` | Project overview, features, setup, and this file index |
| `ARCHITECTURE.md` | Full technical architecture: directory structure, DB schema, RBAC, data flow, security |
| `feature.md` | Detailed feature documentation for every module |
| `DEPLOYMENT.md` | Vercel & Neon DB deployment guide (local-only, gitignored) |
| `testing.md` | Test plan, setup, edge cases, run commands, latest results (local-only, gitignored) |
| `AGENTS.md` | Agent/coding rules (local-only, gitignored) |
| `CLAUDE.md` | Claude context (local-only, gitignored) |
| `design.md` | Design notes (local-only, gitignored) |
| `task.md` | Task tracking (local-only, gitignored) |
| `WLS_STRUCTURE.md` | Structure notes (local-only, gitignored) |
| `PROMPT_CONTEXT_LOG.md` | Prompt context log (local-only, gitignored) |

### Application Source
| Path | Description |
| :--- | :--- |
| `app/` | Next.js App Router pages and API routes |
| `app/admin/dashboard/page.tsx` | Master admin console (classes, trainers, CSV import, student directory) |
| `app/trainer/dashboard/page.tsx` | Trainer portal (quiz engine, assignments, export, student directory) |
| `app/student/dashboard/page.tsx` | Student portal (quizzes, assignments, scorecard) |
| `app/student/exam/[id]/page.tsx` | Secure exam taking with proctoring |
| `app/feed/page.tsx` | Full-screen social feed |
| `app/login/page.tsx` | Universal login portal |
| `app/register/page.tsx` | Student/Trainer registration (role selector + class dropdown) |
| `app/page.tsx` | Landing page |
| `components/` | Reusable UI components (Navbar, Footer, ThemeProvider, ThemeToggle, IconInput, Skeleton, StudentDirectory, FormattedContent) |
| `lib/` | Utilities: `auth.ts` (JWT/bcrypt/RBAC), `prisma.ts`, `quiz-randomizer.ts`, `export-excel.ts` |
| `proxy.ts` | Middleware route protection (RBAC) |

### Database
| Path | Description |
| :--- | :--- |
| `prisma/schema.prisma` | 14-model Prisma schema (PostgreSQL) |
| `prisma/seed.ts` | Seeder (master admin, trainers, classes, students, quizzes) |

### Configuration
| Path | Description |
| :--- | :--- |
| `package.json` | Dependencies & scripts |
| `tsconfig.json` | TypeScript config |
| `next.config.ts` | Next.js config |
| `eslint.config.mjs` | ESLint config |
| `postcss.config.mjs` | PostCSS/Tailwind config |
| `.env.example` | Environment variable template |
| `.gitignore` | Git ignore rules |

### Static Assets
| Path | Description |
| :--- | :--- |
| `public/` | Static files, PWA manifest, service worker |

### Testing (local-only, gitignored)
| Path | Description |
| :--- | :--- |
| `tests/` | Vitest unit/integration/component tests |
| `e2e/` | Playwright E2E smoke tests |
| `vitest.config.ts` | Vitest configuration |
| `playwright.config.ts` | Playwright configuration |

---

## 👨‍💻 Developer & Attribution

- **Developer & Educator**: Wessam Learning System (WLS)
- **Title**: AI & Software Engineer | Technical Educator | Community Builder
- **LinkedIn Profile**: [https://www.linkedin.com/in/wessam-aftab/](https://www.linkedin.com/in/wessam-aftab/)
