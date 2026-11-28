# Wessam Learning System (WLS) - 1-Click Automated Vercel & Neon DB Deployment Guide

This guide details how to make Vercel **automatically create all database tables and seed the Master Admin** during deployment with **ZERO manual database commands required**.

---

## 🚀 1-Click Automated Deployment Pipeline

```mermaid
flowchart LR
    A[1. Import GitHub Repo to Vercel] --> B[2. Connect Vercel Storage Neon DB]
    B --> C[3. Set Vercel Build Command]
    C --> D[4. Auto-Create Tables & Seed Admin]
    D --> E[5. Production Live with 200 OK]
```

---

## Step 1: Push Project to GitHub

```bash
git add .
git commit -m "Rebuild WLS enterprise platform with RBAC, Text-to-MCQ & Excel matrix"
git push -u origin main
```

---

## Step 2: Deploy on Vercel & Connect Vercel Storage (Neon DB)

1. Open [vercel.com/new](https://vercel.com/new) and import your `wls` repository.
2. Under **Environment Variables**, add:
   - `JWT_SECRET`: `wls_super_secret_jwt_key_2026_wessam_learning_system_secure_786`
   - `ADMIN_EMAIL`: `wessamaftab@gmail.com`
   - `ADMIN_PASSWORD`: `default@123`
   - `ADMIN_NAME`: `Wessam Aftab (Master Admin)`
3. Under **Build & Development Settings**:
   - Turn ON **Override Build Command** and set:
     ```bash
     npx prisma db push --accept-data-loss && npx tsx prisma/seed.ts && npx prisma generate && next build
     ```
4. Click **Deploy**.
5. Once created, click the **Storage** tab in your Vercel Project Dashboard $\rightarrow$ Click **Create Database** $\rightarrow$ Select **Postgres (Neon)** $\rightarrow$ Select your `wls` project and click **Connect**.
   *(Vercel will automatically inject `DATABASE_URL` and `POSTGRES_PRISMA_URL`)*.

---

## Step 3: Trigger Redeploy (Automatic Table Creation & Seeding)

In your Vercel Dashboard, go to **Deployments** $\rightarrow$ click **Redeploy**.

During this build, Vercel will automatically:
1. Connect to Neon DB.
2. Run `prisma db push` to create all 9 PostgreSQL tables:
   - `users`
   - `classes`
   - `class_trainers`
   - `class_students`
   - `quizzes`
   - `questions`
   - `quiz_attempts`
   - `assignments`
   - `assignment_submissions`
3. Run `prisma/seed.ts` to automatically create:
   - Master Admin: `wessamaftab@gmail.com` | `default@123`
   - Lead Trainer: `trainer@wls.edu` | `TrainerPass123!`
   - 2 Academic Classes: `CS-101: Introduction to Computer Science` & `SE-202: Advanced Software Engineering`
   - 3 Enrolled Students with standard credentials
   - Active & Closed Quizzes with anti-leak questions and attempts
   - Sample Assignment briefs and student submissions
4. Compile the Next.js App Router with Turbopack and generate all static & dynamic routes.

---

## 🔑 Default Production Access Credentials

| Role | Identifier / Email | Default Password | Access Portal |
| :--- | :--- | :--- | :--- |
| **Master Admin** | `wessamaftab@gmail.com` | `default@123` | `/admin/dashboard` |
| **Lead Trainer** | `trainer@wls.edu` | `TrainerPass123!` | `/trainer/dashboard` |
| **Student 1** | `REG-2026-001` or `ali@student.wls.edu` | `StudentPass123!` | `/student/dashboard` |
| **Student 2** | `REG-2026-002` or `fatima@student.wls.edu` | `StudentPass123!` | `/student/dashboard` |
| **Student 3** | `REG-2026-003` or `zain@student.wls.edu` | `StudentPass123!` | `/student/dashboard` |

> [!NOTE]
> All portal dashboards feature quick-fill demo buttons on the `/login` screen for instant testing.
