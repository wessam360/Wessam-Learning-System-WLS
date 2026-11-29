'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { ThemeToggle } from './ThemeToggle';
import { LogOut, ShieldCheck, UserCheck, Home, LogIn, Menu, X, CheckSquare, MessageCircle, UserPlus } from 'lucide-react';

interface UserSession {
  id: string;
  email: string;
  name: string;
  role: 'ADMIN' | 'TRAINER' | 'STUDENT';
  registrationId?: string | null;
}

export function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<UserSession | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const fetchSession = async () => {
    try {
      const res = await fetch('/api/auth/me');
      const data = await res.json();
      setUser(data.user);
    } catch {
      setUser(null);
    }
  };

  useEffect(() => {
    fetchSession();
  }, [pathname]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    router.push('/login');
    router.refresh();
  };

  if (pathname?.startsWith('/student/exam')) {
    return null;
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[var(--sidebar-border)] bg-[var(--sidebar-bg)]/90 backdrop-blur-md transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-3 group">
          <img
            src="/images.png"
            alt="WLS Logo"
            className="w-9 h-9 rounded-xl object-cover shadow-md shadow-blue-500/20 group-hover:scale-105 transition-transform duration-200"
          />
          <div className="flex flex-col">
            <span className="font-bold text-sm sm:text-base tracking-tight text-[var(--foreground)] group-hover:text-blue-500 transition-colors">
              Wessam Learning System
            </span>
            <span className="text-[10px] font-semibold text-blue-500 tracking-wider uppercase -mt-0.5">
              Enterprise LMS
            </span>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-6">
          <Link
            href="/"
            className={`flex items-center gap-1.5 text-xs sm:text-sm font-medium transition-colors ${
              pathname === '/' ? 'text-blue-500 font-semibold' : 'text-[var(--muted-text)] hover:text-[var(--foreground)]'
            }`}
          >
            <Home className="w-4 h-4" /> Home
          </Link>

          {user?.role === 'STUDENT' && (
            <Link
              href="/student/dashboard"
              className={`flex items-center gap-1.5 text-xs sm:text-sm font-medium transition-colors ${
                pathname.startsWith('/student') ? 'text-blue-500 font-semibold' : 'text-[var(--muted-text)] hover:text-[var(--foreground)]'
              }`}
            >
              <CheckSquare className="w-4 h-4" /> Student Portal
            </Link>
          )}

          {user?.role === 'STUDENT' && (
            <Link
              href="/feed"
              className={`flex items-center gap-1.5 text-xs sm:text-sm font-medium transition-colors ${
                pathname === '/feed' ? 'text-blue-500 font-semibold' : 'text-[var(--muted-text)] hover:text-[var(--foreground)]'
              }`}
            >
              <MessageCircle className="w-4 h-4" /> Feed
            </Link>
          )}

          {user?.role === 'TRAINER' && (
            <Link
              href="/trainer/dashboard"
              className={`flex items-center gap-1.5 text-xs sm:text-sm font-medium transition-colors ${
                pathname.startsWith('/trainer') ? 'text-blue-500 font-semibold' : 'text-[var(--muted-text)] hover:text-[var(--foreground)]'
              }`}
            >
              <UserCheck className="w-4 h-4" /> Trainer Portal
            </Link>
          )}

          {user?.role === 'TRAINER' && (
            <Link
              href="/feed"
              className={`flex items-center gap-1.5 text-xs sm:text-sm font-medium transition-colors ${
                pathname === '/feed' ? 'text-blue-500 font-semibold' : 'text-[var(--muted-text)] hover:text-[var(--foreground)]'
              }`}
            >
              <MessageCircle className="w-4 h-4" /> Feed
            </Link>
          )}

          {user?.role === 'ADMIN' && (
            <>
              <Link
                href="/admin/dashboard"
                className={`flex items-center gap-1.5 text-xs sm:text-sm font-medium transition-colors ${
                  pathname.startsWith('/admin') ? 'text-blue-500 font-semibold' : 'text-[var(--muted-text)] hover:text-[var(--foreground)]'
                }`}
              >
                <ShieldCheck className="w-4 h-4" /> Master Admin
              </Link>
              <Link
                href="/trainer/dashboard"
                className={`flex items-center gap-1.5 text-xs sm:text-sm font-medium transition-colors ${
                  pathname.startsWith('/trainer') ? 'text-blue-500 font-semibold' : 'text-[var(--muted-text)] hover:text-[var(--foreground)]'
                }`}
              >
                <UserCheck className="w-4 h-4" /> Trainer View
              </Link>
              <Link
                href="/feed"
                className={`flex items-center gap-1.5 text-xs sm:text-sm font-medium transition-colors ${
                  pathname === '/feed' ? 'text-blue-500 font-semibold' : 'text-[var(--muted-text)] hover:text-[var(--foreground)]'
                }`}
              >
                <MessageCircle className="w-4 h-4" /> Feed
              </Link>
            </>
          )}

          {!user && (
            <>
              <Link
                href="/register"
                className="text-xs sm:text-sm font-medium text-[var(--muted-text)] hover:text-[var(--foreground)] transition-colors"
              >
                <UserPlus className="w-3.5 h-3.5 inline mr-1" /> Register
              </Link>
              <Link
                href="/login"
                className="text-xs sm:text-sm font-medium text-[var(--muted-text)] hover:text-[var(--foreground)] transition-colors"
              >
                <LogIn className="w-3.5 h-3.5 inline mr-1" /> Sign In
              </Link>
            </>
          )}
        </nav>

        {/* User Status & Theme Toggle (Desktop) */}
        <div className="hidden md:flex items-center gap-3">
          <ThemeToggle />

          {user ? (
            <div className="flex items-center gap-3">
              <div className="flex flex-col items-end text-xs">
                <span className="font-semibold text-[var(--foreground)]">{user.name}</span>
                <span className=" font-bold px-1.5 py-0.5 rounded not-dark:text-black dark:text-white   text-[10px]">
                  {user.role} {user.registrationId ? `(${user.registrationId})` : ''}
                </span>
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg border-2 border-black dark:border-white hover:bg-red-600 cursor-pointer"
                title="Log Out"
              >
                <LogOut className="w-3.5 h-3.5" /> Logout
              </button>
            </div>
          ) : null}
        </div>

        {/* Mobile Hamburger Toggle Button */}
        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-lg bg-(--card-bg) border border-(--card-border) text-(--foreground) focus:outline-none"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-[var(--sidebar-border)] bg-[var(--sidebar-bg)] px-4 pt-3 pb-6 space-y-4 shadow-xl">
          <nav className="flex flex-col space-y-2">
            <Link
              href="/"
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                pathname === '/' ? 'bg-blue-50 dark:bg-blue-950/80 text-blue-500 font-semibold' : 'text-[var(--muted-text)] hover:bg-[var(--card-border)]/50'
              }`}
            >
              <Home className="w-4 h-4" /> Home
            </Link>

{user?.role === 'STUDENT' && (
              <Link
                href="/student/dashboard"
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  pathname.startsWith('/student') ? 'bg-blue-50 dark:bg-blue-950/80 text-blue-500 font-semibold' : 'text-[var(--muted-text)] hover:bg-[var(--card-border)]/50'
                }`}
              >
                <CheckSquare className="w-4 h-4" /> Student Portal
              </Link>
            )}

            {user?.role === 'STUDENT' && (
              <Link
                href="/feed"
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  pathname === '/feed' ? 'bg-blue-50 dark:bg-blue-950/80 text-blue-500 font-semibold' : 'text-[var(--muted-text)] hover:bg-[var(--card-border)]/50'
                }`}
              >
                <MessageCircle className="w-4 h-4" /> Social Feed
              </Link>
            )}

            {user?.role === 'TRAINER' && (
              <Link
                href="/trainer/dashboard"
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  pathname.startsWith('/trainer') ? 'bg-blue-50 dark:bg-blue-950/80 text-blue-500 font-semibold' : 'text-[var(--muted-text)] hover:bg-[var(--card-border)]/50'
                }`}
              >
                <UserCheck className="w-4 h-4" /> Trainer Portal
              </Link>
            )}

            {user?.role === 'TRAINER' && (
              <Link
                href="/feed"
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  pathname === '/feed' ? 'bg-blue-50 dark:bg-blue-950/80 text-blue-500 font-semibold' : 'text-[var(--muted-text)] hover:bg-[var(--card-border)]/50'
                }`}
              >
                <MessageCircle className="w-4 h-4" /> Social Feed
              </Link>
            )}

            {user?.role === 'ADMIN' && (
              <>
                <Link
                  href="/admin/dashboard"
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    pathname.startsWith('/admin') ? 'bg-blue-50 dark:bg-blue-950/80 text-blue-500 font-semibold' : 'text-[var(--muted-text)] hover:bg-[var(--card-border)]/50'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4" /> Master Admin
                </Link>
                <Link
                  href="/trainer/dashboard"
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    pathname.startsWith('/trainer') ? 'bg-blue-50 dark:bg-blue-950/80 text-blue-500 font-semibold' : 'text-[var(--muted-text)] hover:bg-[var(--card-border)]/50'
                  }`}
                >
                  <UserCheck className="w-4 h-4" /> Trainer View
                </Link>
                <Link
                  href="/feed"
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    pathname === '/feed' ? 'bg-blue-50 dark:bg-blue-950/80 text-blue-500 font-semibold' : 'text-[var(--muted-text)] hover:bg-[var(--card-border)]/50'
                  }`}
                >
                  <MessageCircle className="w-4 h-4" /> Social Feed
                </Link>
              </>
            )}
          </nav>

          <div className="pt-3 border-t border-[var(--sidebar-border)] flex items-center justify-between">
            {user ? (
              <div className="flex items-center justify-between w-full">
                <div className="flex flex-col text-xs">
                  <span className="font-semibold text-[var(--foreground)]">{user.name}</span>
                  <span className="text-blue-500 text-[10px]">{user.role}</span>
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900 text-red-600 dark:text-red-300"
                >
                  <LogOut className="w-3.5 h-3.5" /> Logout
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <Link
                  href="/register"
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 text-white font-semibold text-xs shadow-lg shadow-blue-500/30 hover:bg-blue-700 transition-all duration-300"
                >
                  <UserPlus className="w-3.5 h-3.5" /> Register
                </Link>
                <Link
                  href="/login"
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--card-bg)] border border-[var(--card-border)] text-[var(--foreground)] font-semibold text-xs hover:border-blue-500/50 transition-all duration-300"
                >
                  <LogIn className="w-3.5 h-3.5" /> Sign In
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
