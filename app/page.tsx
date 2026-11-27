import Link from 'next/link';
import {
  UserCheck,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  Timer,
  Upload,
  BookOpen,
  Award,
  Layers,
} from 'lucide-react';

export default function HomePage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-12 md:space-y-16">
      {/* Hero Section */}
      <section className="text-center relative py-12 px-4 sm:px-8 lg:px-12 rounded-3xl bg-gradient-to-b from-blue-500/10 via-[var(--card-bg)] to-[var(--card-bg)] border border-[var(--card-border)] shadow-xl overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 sm:w-[500px] h-80 sm:h-[500px] bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

        <img
          src="/images.png"
          alt="WLS Logo"
          className="mx-auto mb-5 w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover shadow-lg shadow-blue-500/30"
        />

        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 dark:bg-blue-950/80 border border-blue-200 dark:border-blue-700/80 text-blue-600 dark:text-blue-400 text-xs font-semibold mb-5 shadow-sm">
          <Sparkles className="w-3.5 h-3.5" />
          Enterprise Learning & Evaluation Platform
        </div>

        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[var(--foreground)] max-w-3xl mx-auto leading-tight">
          Wessam Learning System <span className="text-blue-500">(WLS)</span>
        </h1>

        <p className="mt-4 text-sm sm:text-base text-[var(--muted-text)] max-w-2xl mx-auto font-medium leading-relaxed">
          A high-performance academic management platform built for class orchestration, automated text-to-MCQ quiz generation, coursework tracking, and consolidated Excel evaluation matrix reporting.
        </p>

        {/* 3-Role Direct Portal Access Cards */}
        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-5 max-w-5xl mx-auto text-left">
          {/* Student Portal Card */}
          <Link
            href="/student/dashboard"
            className="wls-card p-6 border border-[var(--card-border)] hover:border-emerald-500/70 group transition-all duration-300 relative overflow-hidden flex flex-col justify-between"
          >
            <div>
              <img
                src="/images.png"
                alt="Student Portal"
                className="w-11 h-11 rounded-xl object-cover bg-emerald-500/10 border border-emerald-500/30 mb-4 group-hover:scale-110 transition-transform"
              />
              <h3 className="text-base font-bold text-[var(--foreground)] group-hover:text-emerald-500 transition-colors flex items-center justify-between">
                Student Examination Portal
                <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
              </h3>
              <p className="text-xs text-[var(--muted-text)] mt-2 leading-relaxed">
                Live countdown timed exams, anti-leak MCQ question delivery, post-deadline answer reviews, and assignment submission dropzone.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-[var(--card-border)] flex items-center text-xs font-semibold text-emerald-500">
              Access Student Exam Portal &rarr;
            </div>
          </Link>

          {/* Trainer Portal Card */}
          <Link
            href="/trainer/dashboard"
            className="wls-card p-6 border border-[var(--card-border)] hover:border-blue-500/70 group transition-all duration-300 relative overflow-hidden flex flex-col justify-between"
          >
            <div>
              <div className="w-11 h-11 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-500 mb-4 group-hover:scale-110 transition-transform">
                <UserCheck className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-[var(--foreground)] group-hover:text-blue-500 transition-colors flex items-center justify-between">
                Trainer Faculty Portal
                <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
              </h3>
              <p className="text-xs text-[var(--muted-text)] mt-2 leading-relaxed">
                Automated text-to-MCQ quiz engine (up to 50 questions), strict opening/closing locks, assignment grading, and 1-click Excel evaluation matrix downloads.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-[var(--card-border)] flex items-center text-xs font-semibold text-blue-500">
              Access Trainer Portal &rarr;
            </div>
          </Link>

          {/* Master Admin Card */}
          <Link
            href="/admin/dashboard"
            className="wls-card p-6 border border-[var(--card-border)] hover:border-purple-500/70 group transition-all duration-300 relative overflow-hidden flex flex-col justify-between"
          >
            <div>
              <div className="w-11 h-11 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-500 mb-4 group-hover:scale-110 transition-transform">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-[var(--foreground)] group-hover:text-purple-500 transition-colors flex items-center justify-between">
                Master Admin Control
                <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
              </h3>
              <p className="text-xs text-[var(--muted-text)] mt-2 leading-relaxed">
                Class batch orchestration, faculty onboarding & assignment, and transactional bulk student registration via CSV.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-[var(--card-border)] flex items-center text-xs font-semibold text-purple-500">
              Access Master Admin &rarr;
            </div>
          </Link>
        </div>
      </section>

      {/* Feature Architecture Matrix */}
      <section className="space-y-6">
        <div className="text-center space-y-1">
          <h2 className="text-xl sm:text-2xl font-bold text-[var(--foreground)]">Enterprise LMS Engine Architecture</h2>
          <p className="text-xs text-[var(--muted-text)]">Engineered for academic precision, security, and scalability</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="wls-card p-5 space-y-2">
            <Layers className="w-6 h-6 text-blue-500" />
            <h4 className="text-sm font-bold text-[var(--foreground)]">Multi-Role RBAC</h4>
            <p className="text-xs text-[var(--muted-text)] leading-relaxed">
              Role-guarded routes with HTTP-only JWT cookies for Master Admin, Faculty Trainers, and Enrolled Students.
            </p>
          </div>

          <div className="wls-card p-5 space-y-2">
            <Timer className="w-6 h-6 text-indigo-500" />
            <h4 className="text-sm font-bold text-[var(--foreground)]">Text-to-MCQ Engine</h4>
            <p className="text-xs text-[var(--muted-text)] leading-relaxed">
              Format up to 50 text questions instantly into structured MCQs with strict opening and closing deadline locks.
            </p>
          </div>

          <div className="wls-card p-5 space-y-2">
            <Upload className="w-6 h-6 text-emerald-500" />
            <h4 className="text-sm font-bold text-[var(--foreground)]">Transactional Ingestion</h4>
            <p className="text-xs text-[var(--muted-text)] leading-relaxed">
              Mass student CSV ingestion executed inside PostgreSQL transaction blocks (BEGIN/COMMIT/ROLLBACK) for integrity.
            </p>
          </div>

          <div className="wls-card p-5 space-y-2">
            <Award className="w-6 h-6 text-amber-500" />
            <h4 className="text-sm font-bold text-[var(--foreground)]">Consolidated Excel Matrix</h4>
            <p className="text-xs text-[var(--muted-text)] leading-relaxed">
              1-click streaming export of styled .xlsx evaluation matrices with totals, percentages, and final letter grades.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
