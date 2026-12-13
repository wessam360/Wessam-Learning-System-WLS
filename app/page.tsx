import Link from 'next/link';
import {
  UserCheck,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  Timer,
  Upload,
  Award,
  Layers,
  MessageCircle,
  RefreshCw,
  ShieldAlert,
  Zap,
  Lock,
  GraduationCap,
  UserPlus,
  LogIn,
} from 'lucide-react';

const features = [
  { icon: Layers, title: 'Multi-Role RBAC', desc: 'JWT cookies, role hierarchy, up-to-down access control.', color: 'blue' },
  { icon: Timer, title: 'Anti-Leak Quiz Engine', desc: 'Server-anchored timers, per-student question randomization, option shuffling.', color: 'indigo' },
  { icon: ShieldAlert, title: 'Exam Proctoring', desc: 'Fullscreen enforcement, tab switch detection, escalating suspension.', color: 'red' },
  { icon: Upload, title: 'Transactional Ingestion', desc: 'Bulk CSV/Excel student import inside PostgreSQL transactions.', color: 'emerald' },
  { icon: Award, title: 'Excel Matrix Export', desc: 'Styled .xlsx evaluation matrices with totals, percentages, letter grades.', color: 'amber' },
  { icon: MessageCircle, title: 'Social Learning Feed', desc: 'Multi-class targeted posts, comments, likes, profile editing.', color: 'purple' },
  { icon: RefreshCw, title: 'Quiz Rescheduling', desc: 'Reschedule quizzes, clear previous attempts, students retake.', color: 'cyan' },
  { icon: Zap, title: 'Per-Student Randomization', desc: 'FNV-1a + Mulberry32 PRNG, Fisher-Yates shuffle per student.', color: 'orange' },
];

const portals = [
  {
    href: '/student/dashboard',
    title: 'Student Portal',
    desc: 'Timed exams, anti-leak MCQs, reviews, assignments, social feed.',
    icon: GraduationCap,
    color: 'emerald',
    cta: 'Access Student Portal',
  },
  {
    href: '/trainer/dashboard',
    title: 'Trainer Portal',
    desc: 'Text-to-MCQ engine, grading, rescheduling, Excel export.',
    icon: UserCheck,
    color: 'blue',
    cta: 'Access Trainer Portal',
  },
  {
    href: '/admin/dashboard',
    title: 'Master Admin',
    desc: 'Class orchestration, faculty onboarding, bulk CSV ingestion.',
    icon: ShieldCheck,
    color: 'purple',
    cta: 'Access Master Admin',
  },
];

const colorMap: Record<string, { bg: string; border: string; text: string; glow: string }> = {
  blue: { bg: 'bg-blue-500/10', border: 'border-blue-500/30', text: 'text-blue-500', glow: 'shadow-blue-500/20' },
  indigo: { bg: 'bg-indigo-500/10', border: 'border-indigo-500/30', text: 'text-indigo-500', glow: 'shadow-indigo-500/20' },
  red: { bg: 'bg-red-500/10', border: 'border-red-500/30', text: 'text-red-500', glow: 'shadow-red-500/20' },
  emerald: { bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', text: 'text-emerald-500', glow: 'shadow-emerald-500/20' },
  amber: { bg: 'bg-amber-500/10', border: 'border-amber-500/30', text: 'text-amber-500', glow: 'shadow-amber-500/20' },
  purple: { bg: 'bg-purple-500/10', border: 'border-purple-500/30', text: 'text-purple-500', glow: 'shadow-purple-500/20' },
  cyan: { bg: 'bg-cyan-500/10', border: 'border-cyan-500/30', text: 'text-cyan-500', glow: 'shadow-cyan-500/20' },
  orange: { bg: 'bg-orange-500/10', border: 'border-orange-500/30', text: 'text-orange-500', glow: 'shadow-orange-500/20' },
};

export default function HomePage() {
  return (
    <div className="min-h-screen w-full">
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-600/5 via-transparent to-purple-600/5 pointer-events-none" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[800px] bg-blue-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-24 text-center relative z-10">

          <div className="flex justify-center mb-8">
            <img
              src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSnX0M2-cJOayF3Ip63NRsHRqa1k2fumydeznmf5-6LSg&s=10"
              alt="WLS"
              className="w-24 h-24 sm:w-32 sm:h-32 rounded-3xl object-cover shadow-2xl shadow-blue-500/30 ring-4 ring-white/30 transition-transform duration-300 hover:scale-105 "
            />
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight text-[var(--foreground)] max-w-4xl mx-auto leading-[1.1]">
            Wessam Learning System
            <span className="block text-transparent bg-clip-text bg-gradient-to-r from-blue-500 to-purple-500 mt-2">
              (WLS)
            </span>
          </h1>

          <p className="mt-6 text-base sm:text-lg text-[var(--muted-text)] max-w-2xl mx-auto font-medium leading-relaxed">
            A high-performance academic platform for class orchestration, automated quiz generation,
            coursework tracking, social learning, and consolidated evaluation reporting.
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 text-white font-semibold text-sm shadow-lg shadow-blue-500/30 hover:bg-blue-700 hover:shadow-xl hover:shadow-blue-500/40 transition-all duration-300 hover:-translate-y-0.5"
            >
              <UserPlus className="w-4 h-4" /> Get Started <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[var(--card-bg)] border border-[var(--card-border)] text-[var(--foreground)] font-semibold text-sm hover:border-blue-500/50 hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5"
            >
              <LogIn className="w-4 h-4" /> Sign In
            </Link>
            <Link
              href="/feed"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[var(--card-bg)] border border-[var(--card-border)] text-[var(--foreground)] font-semibold text-sm hover:border-blue-500/50 hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5"
            >
              <MessageCircle className="w-4 h-4" /> Social Feed
            </Link>
          </div>
        </div>
      </section>

      {/* Portal Cards */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {portals.map((portal) => {
            const c = colorMap[portal.color];
            const Icon = portal.icon;
            return (
              <Link
                key={portal.href}
                href={portal.href}
                className={`group relative overflow-hidden rounded-2xl border ${c.border} bg-[var(--card-bg)] p-6 transition-all duration-500 hover:shadow-2xl ${c.glow} hover:-translate-y-1`}
              >
                <div className={`absolute -top-12 -right-12 w-32 h-32 ${c.bg} rounded-full blur-2xl pointer-events-none group-hover:scale-150 transition-transform duration-700`} />
                <div className="relative z-10">
                  <div className={`w-12 h-12 rounded-xl ${c.bg} border ${c.border} flex items-center justify-center ${c.text} mb-4 group-hover:scale-110 transition-transform duration-300`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold text-[var(--foreground)] mb-2">{portal.title}</h3>
                  <p className="text-xs text-[var(--muted-text)] leading-relaxed mb-4">{portal.desc}</p>
                  <div className={`flex items-center text-xs font-semibold ${c.text} group-hover:gap-2 transition-all`}>
                    {portal.cta} <ArrowRight className="w-3.5 h-3.5 ml-1 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Features Grid */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        <div className="text-center mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold text-[var(--foreground)]">Platform Capabilities</h2>
          <p className="text-sm text-[var(--muted-text)] mt-2">Engineered for academic precision, security, and scalability</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {features.map((f) => {
            const c = colorMap[f.color];
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="group wls-card p-5 space-y-3 border border-[var(--card-border)] transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5"
              >
                <div className={`w-10 h-10 rounded-xl ${c.bg} border ${c.border} flex items-center justify-center ${c.text} group-hover:scale-110 transition-transform duration-300`}>
                  <Icon className="w-5 h-5" />
                </div>
                <h4 className="text-sm font-bold text-[var(--foreground)]">{f.title}</h4>
                <p className="text-xs text-[var(--muted-text)] leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Footer CTA */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-12 text-center">
        <div className="space-y-4">
          <h2 className="text-2xl sm:text-3xl font-bold text-[var(--foreground)]">Ready to get started?</h2>
          <p className="text-sm text-[var(--muted-text)]">Join Wessam Learning System and transform your academic workflow.</p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white font-bold text-sm shadow-xl shadow-blue-500/30 hover:shadow-2xl hover:shadow-blue-500/40 transition-all duration-300 hover:-translate-y-0.5"
            >
              <UserPlus className="w-4 h-4" /> Create Account <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl bg-[var(--card-bg)] border border-[var(--card-border)] text-[var(--foreground)] font-bold text-sm hover:border-blue-500/50 hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5"
            >
              <LogIn className="w-4 h-4" /> Sign In
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}