'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { UserPlus, Mail, KeyRound, User, Phone, AlertCircle, Loader2, BookOpen, GraduationCap, ArrowRight } from 'lucide-react';
import { IconInput } from '@/components/IconInput';

type Role = 'TRAINER' | 'STUDENT';

export default function RegisterPage() {
  const router = useRouter();
  const [role, setRole] = useState<Role>('STUDENT');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [courseName, setCourseName] = useState('');
  const [courseCode, setCourseCode] = useState('');
  const [selectedClassId, setSelectedClassId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [classes, setClasses] = useState<{ id: string; name: string }[]>([]);
  const [loadingClasses, setLoadingClasses] = useState(true);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const body: Record<string, string> = { name, email, phoneNumber, password, role, classId: selectedClassId };
      if (role === 'TRAINER') {
        const formatted = [courseName, name, courseCode].filter(Boolean).join('-');
        body.courseName = formatted;
      }

      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Registration failed.');

      router.push(role === 'TRAINER' ? '/trainer/dashboard' : '/student/dashboard');
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const fetchClasses = async () => {
      try {
        const res = await fetch('/api/auth/classes');
        const data = await res.json();
        if (data.classes) setClasses(data.classes);
      } catch {
        // Classes not needed
      } finally {
        setLoadingClasses(false);
      }
    };
    fetchClasses();
  }, []);

  const roleOptions = [
    { value: 'STUDENT', label: 'Student', icon: GraduationCap, desc: 'Access exams, assignments, and social feed' },
    { value: 'TRAINER', label: 'Trainer', icon: BookOpen, desc: 'Create courses, quizzes, and grade students' },
  ];

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-gradient-to-b from-blue-500/5 via-[var(--background)] to-[var(--background)]">
      <div className="w-full max-w-xl animate-fade-in">
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/30 mx-auto mb-4">
            <UserPlus className="w-7 h-7" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--foreground)]">
            Create Account
          </h1>
          <p className="text-sm text-[var(--muted-text)] mt-2">Join Wessam Learning System</p>
        </div>

        <div className="wls-card p-4 mb-6">
          <label className="block text-sm font-semibold text-[var(--foreground)] mb-3">Register as</label>
          <div className="grid grid-cols-2 gap-3">
            {roleOptions.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setRole(opt.value as Role)}
                className={`flex flex-col items-center p-4 rounded-xl border-2 transition-all ${
                  role === opt.value
                    ? 'border-blue-500 bg-blue-500/5 shadow-lg shadow-blue-500/10'
                    : 'border-[var(--card-border)] hover:border-blue-300/50'
                }`}
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-2 ${
                  role === opt.value ? 'bg-blue-500 text-white' : 'bg-[var(--card-bg)] text-[var(--muted-text)] border border-[var(--card-border)]'
                }`}>
                  <opt.icon className="w-5 h-5" />
                </div>
                <span className="font-semibold text-sm text-[var(--foreground)]">{opt.label}</span>
                <p className="text-[10px] text-[var(--muted-text)] text-center mt-1">{opt.desc}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="wls-card p-8 space-y-6 shadow-2xl">
          {error && (
            <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900/80 text-red-600 dark:text-red-300 flex items-start gap-3 text-sm">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <span className="font-medium">{error}</span>
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-5">
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-[var(--foreground)]">Full Name *</label>
              <IconInput icon={<User className="w-4 h-4" />} type="text" placeholder={role === 'TRAINER' ? 'Prof. Wessam Aftab' : 'John Doe'} value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" />
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-semibold text-[var(--foreground)]">Email Address *</label>
              <IconInput icon={<Mail className="w-4 h-4" />} type="email" placeholder={role === 'TRAINER' ? 'trainer@wls.edu' : 'student@wls.edu'} value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-semibold text-[var(--foreground)]">Phone Number</label>
              <IconInput icon={<Phone className="w-4 h-4" />} type="tel" placeholder="+923001234567" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} autoComplete="tel" />
            </div>

            {role === 'TRAINER' && (
              <>
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-[var(--foreground)]">Course / Class Name *</label>
                  <IconInput icon={<BookOpen className="w-4 h-4" />} type="text" placeholder="e.g. Web Engineering" value={courseName} onChange={(e) => setCourseName(e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-[var(--foreground)]">Course Code *</label>
                  <IconInput icon={<BookOpen className="w-4 h-4" />} type="text" placeholder="e.g. CS-101" value={courseCode} onChange={(e) => setCourseCode(e.target.value)} required />
                </div>
                <p className="text-[11px] text-[var(--muted-text)]">
                  New class will be created as: <span className="font-mono">{[courseName || 'classname', name || 'trainer-name', courseCode || 'course-code'].join('-')}</span>
                </p>
              </>
            )}

            {role === 'STUDENT' && !loadingClasses && (
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-[var(--foreground)]">Select Class</label>
                <select value={selectedClassId} onChange={(e) => setSelectedClassId(e.target.value)} className="wls-input w-full text-sm">
                  <option value="">No Class</option>
                  {classes.map((c) => (<option key={c.id} value={c.id}>{c.name}</option>))}
                </select>
              </div>
            )}

            <div className="space-y-2">
              <label className="block text-sm font-semibold text-[var(--foreground)]">Account Password *</label>
              <IconInput icon={<KeyRound className="w-4 h-4" />} type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="new-password" />
            </div>

            <button type="submit" disabled={loading} className="wls-btn-primary w-full py-3.5 text-sm font-semibold shadow-lg mt-2 rounded-xl">
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" /> Creating Account...
                </>
              ) : (
                <>
                  <UserPlus className="w-5 h-5" /> Create {role} Account <ArrowRight className="w-4 h-4 ml-2" />
                </>
              )}
            </button>
          </form>

          <div className="pt-4 border-t border-[var(--card-border)] text-center">
            <p className="text-xs text-[var(--muted-text)]">
              Already have an account?{' '}
              <Link href="/login" className="font-semibold text-blue-500 hover:underline">Sign In</Link>
            </p>
          </div>
        </div>

        <div className="text-center mt-6">
          <Link href="/" className="text-xs text-[var(--muted-text)] hover:text-[var(--accent-primary)] transition-colors font-medium">
            ← Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}