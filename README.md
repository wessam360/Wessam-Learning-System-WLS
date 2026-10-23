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

## 🗄️ Database Schema Overview (9 Models)

1. **`users`**: Base identity for Admins, Trainers, and Students (`id`, `role`, `registration_id`, `name`, `email`, `phone_number`, `password_hash`).
2. **`classes`**: Academic batches/classes (`id`, `name`).
3. **`class_trainers`**: Junction table mapping trainers to classes (`class_id`, `trainer_id`).
4. **`class_students`**: Junction table mapping enrolled students to classes (`class_id`, `student_id`).
5. **`quizzes`**: Quiz metadata and dynamic schedules (`id`, `class_id`, `title`, `opening_time`, `closing_time`, `total_marks`).
6. **`questions`**: Individual quiz questions and options (`id`, `quiz_id`, `question_text`, `options` [JSONB], `correct_option`).
7. **`quiz_attempts`**: Student submissions and automated grading scores (`id`, `quiz_id`, `student_id`, `answers` [JSONB], `score`).
8. **`assignments`**: Assignment briefs and deadlines (`id`, `class_id`, `title`, `description`, `file_url`, `deadline`, `total_marks`).
9. **`assignment_submissions`**: Student file uploads and instructor marks (`id`, `assignment_id`, `student_id`, `file_url`, `obtained_marks`).

---

## 🔑 Default Production Credentials

| Role | Identifier / Email | Default Password | Access Portal |
| :--- | :--- | :--- | :--- |
| **Master Admin** | `wessamaftab@gmail.com` | `Sami@n78600` | `/admin/dashboard` |
| **Lead Trainer** | `trainer@wls.edu` | `TrainerPass123!` | `/trainer/dashboard` |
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
   - `ADMIN_PASSWORD`: `Sami@n78600`
   - `ADMIN_NAME`: `Wessam Aftab (Master Admin)`

---

## 👨‍💻 Developer & Attribution

- **Developer & Educator**: Wessam Learning System (WLS)
- **Title**: AI & Software Engineer | Technical Educator | Community Builder
- **LinkedIn Profile**: [https://www.linkedin.com/in/wessam-aftab/](https://www.linkedin.com/in/wessam-aftab/)
