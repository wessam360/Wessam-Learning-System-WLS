# WLS Task Improvements

## Priority Tasks

### 1. Delete Dead Code
- **File**: `app/teacher/dashboard/page.tsx`
- **Action**: ✅ COMPLETED — Removed dead leftover folder `app/teacher/` entirely
- **Impact**: Cleans codebase, reduces confusion, removes 40+ lines of unused UI

### 2. Fix Student Dashboard Padding Inconsistency
- **File**: `app/student/dashboard/page.tsx`
- **Action**: ✅ COMPLETED — Changed `p-4 sm:p-6 lg:p-8` → `p-5 sm:p-8 lg:p-10`
- **Impact**: Visual consistency across all three portals

### 8. UI: Enhance Dashboard Visual Design
- **Action**: ✅ COMPLETED — Enhanced globals.css with professional styling:
  - Card hover lift effect with shadow depth
  - Button active states and hover transitions
  - Input hover/focus improvements
  - Added badge component styles (primary/success/warning/danger)
  - Added fade-in-up animation utility
  - Added pulse-soft animation for live indicators
  - Added gradient-text utility
  - Improved scrollbar sizing
  - Student sidebar aligned to w-72 matching admin/trainer
- **Impact**: More professional, aesthetic user experience across all portals

### 3. Add API Middleware for Auth Guards
- **Issue**: Role checks duplicated in every API route (e.g., `if (!session || session.role !== 'ADMIN')`)
- **Action**: Extract to middleware or higher-order function
- **Impact**: Reduce boilerplate, ensure consistent auth guards across all routes

### 4. Add File Storage Integration for Assignments
- **Current**: Assignment uploads store URL strings only, no actual file storage integrated
- **Action**: Integrate with AWS S3, Vercel Blob, or Supabase Storage
- **Create**: `/api/storage/upload` endpoint, update `AssignmentSubmission` model

### 5. Add Email Verification Flow
- **Issue**: No email verification currently exists
- **Action**: Add verification link resend, verify-email route, `emailVerified DateTime?` field on User model

### 6. Improve Type Safety in API Routes
- **Issue**: CSV import route uses `any[]` types
- **Action**: Add proper TypeScript interfaces for CSV payloads
- **Create**: `import-csv` type with `{ csvText: string; classId: string }`

### 7. Add Rate Limiting to Auth Routes
- **Issue**: No rate limiting on login/register endpoints
- **Action**: Add middleware protection against brute-force attacks
- **Limit**: Attempts per IP/registration ID

### 8. UI: Enhance Dashboard Visual Design
- **Action**: Modernize color schemes, add subtle gradients, improve spacing, add micro-interactions
- **Impact**: More professional, aesthetic user experience across all portals

### 9. Add Session Revalidation on Dashboard Reload
- **Issue**: Student dashboard has duplicate `useEffect` for auth check (lines 68-86 and 93-109)
- **Action**: Consolidate into single effect to avoid redundant API calls

### 10. Add Unit Tests for Core Logic
- **Issue**: No test files visible in project
- **Action**: Add Vitest/Jest tests for auth, quiz-randomizer, export-excel functions

### 11. Fix Quiz Review Accessibility
- **Current**: Review endpoint returns questions WITH `correctOption` after deadline passes
- **Action**: Verify access control is strict — only after `now > closingTime`

### 13. Student Directory Feature
- **Status**: ✅ API COMPLETE (UI pending integration)
- **API Routes**:
  - `GET /api/admin/students` — List all students, filter by classId
  - `PUT /api/admin/students` — Update student credentials (admin, any student)
  - `GET /api/trainer/students` — List students in assigned classes, filter by classId
  - `PUT /api/trainer/students` — Update student credentials (trainer, only their class students)
- **Capabilities**: View name, email, phone, registrationId, classes; edit all credentials including password
- **Access**: Admin sees all students with class filter; Trainer sees only their assigned classes' students
- **Action**: Add clearer comments on `questionsPerStudent` field purpose
- **Impact**: Better developer onboarding, clearer schema intent