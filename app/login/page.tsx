'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { LogIn, KeyRound, User, AlertCircle, Loader2, ShieldCheck, UserCheck, GraduationCap } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Login failed. Please check credentials.');
      }

      if (data.user.role === 'ADMIN') {
        router.push('/admin/dashboard');
      } else if (data.user.role === 'TRAINER') {
        router.push('/trainer/dashboard');
      } else {
        router.push('/student/dashboard');
      }
      router.refresh();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('An unexpected error occurred.');
      }
    } finally {
      setLoading(false);
    }
  };

  const fillAdmin = () => {
    setIdentifier('wessamaftab@gmail.com');
    setPassword('Sami@n78600');
  };

  const fillTrainer = () => {
    setIdentifier('wessam.trainer@wls.edu');
    setPassword('TrainerPass123!');
  };

  const fillStudent = () => {
    setIdentifier('REG-1001');
    setPassword('student123');
  };

  return (
    <div className="max-w-md mx-auto py-12 px-4 sm:px-0">
      <div className="wls-card p-8 bg-[var(--card-bg)] border border-[var(--card-border)] shadow-xl rounded-2xl">
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-500 mx-auto mb-3">
            <KeyRound className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-[var(--foreground)]">Portal Sign In</h1>
          <p className="text-xs text-[var(--muted-text)] mt-1">Wessam Learning System (WLS)</p>
        </div>

        {error && (
          <div className="mb-5 p-3.5 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900/80 text-red-600 dark:text-red-300 flex items-center gap-2 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[var(--foreground)] mb-1.5">
              Email Address or Registration ID
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-[var(--muted-text)] absolute left-3 top-3.5" />
              <input
                type="text"
                placeholder="name@wls.edu or REG-1001"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="wls-input w-full pl-9 text-xs"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--foreground)] mb-1.5">
              Password
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-[var(--muted-text)] absolute left-3 top-3.5" />
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="wls-input w-full pl-9 text-xs"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="wls-btn-primary w-full py-2.5 text-xs font-semibold shadow-md"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Authenticating...
              </>
            ) : (
              <>
                <LogIn className="w-4 h-4" /> Sign In
              </>
            )}
          </button>
        </form>

        {/* Demo Credentials Auto-Fill Quick Selectors */}
        <div className="mt-6 pt-5 border-t border-[var(--card-border)] space-y-2">
          <p className="text-[10px] font-bold text-[var(--muted-text)] uppercase tracking-wider text-center">
            1-Click Demo Accounts
          </p>

          <button
            type="button"
            onClick={fillAdmin}
            className="w-full p-2 rounded-lg bg-purple-50 dark:bg-purple-950/40 hover:bg-purple-100 dark:hover:bg-purple-900/60 border border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300 text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors"
          >
            <span className="flex items-center gap-2">
              <ShieldCheck className="w-3.5 h-3.5 text-purple-500" /> Master Admin
            </span>
            <span className="text-[10px] font-mono opacity-80">wessamaftab@gmail.com</span>
          </button>

          <button
            type="button"
            onClick={fillTrainer}
            className="w-full p-2 rounded-lg bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/60 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors"
          >
            <span className="flex items-center gap-2">
              <UserCheck className="w-3.5 h-3.5 text-blue-500" /> Trainer
            </span>
            <span className="text-[10px] font-mono opacity-80">wessam.trainer@wls.edu</span>
          </button>

          <button
            type="button"
            onClick={fillStudent}
            className="w-full p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors"
          >
            <span className="flex items-center gap-2">
              <GraduationCap className="w-3.5 h-3.5 text-emerald-500" /> Student (REG-1001)
            </span>
            <span className="text-[10px] font-mono opacity-80">REG-1001 / student123</span>
          </button>

          <div className="text-center pt-2">
            <span className="text-xs text-[var(--muted-text)]">Need a trainer account? </span>
            <Link href="/register" className="text-xs font-semibold text-blue-500 hover:underline">
              Register Trainer
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
