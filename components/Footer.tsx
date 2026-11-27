'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { Code2, Heart } from 'lucide-react';

export function Footer() {
  const pathname = usePathname();
  if (pathname?.startsWith('/student/exam')) {
    return null;
  }

  return (
    <footer className="w-full border-t border-[var(--card-border)] bg-[var(--card-bg)] text-[var(--muted-text)] py-8 px-4 sm:px-6 lg:px-8 mt-auto transition-colors">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
        {/* Left Column: Brand & Creator Credit */}
        <div className="flex flex-col items-center md:items-start text-center md:text-left gap-1">
          <div className="flex items-center gap-2">
            <span className="font-bold text-base text-[var(--foreground)]">Wessam Learning System (WLS)</span>
            <span className="text-[11px] font-semibold text-blue-500 px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800">
              v1.0 Production
            </span>
          </div>
          <p className="text-xs text-[var(--foreground)] font-medium">
            Developer & Educator: <span className="text-blue-500 font-semibold">Wessam Learning System (WLS)</span>
          </p>
          <p className="text-xs text-[var(--muted-text)] flex items-center gap-1.5 justify-center md:justify-start">
            <Code2 className="w-3.5 h-3.5 text-blue-500 inline" />
            Title: AI & Software Engineer | Technical Educator | Community Builder
          </p>
        </div>

        {/* Right Column: Social Links & Accreditation */}
        <div className="flex flex-col items-center md:items-end gap-2">
          <a
            href="https://www.linkedin.com/in/wessam-aftab/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 text-xs font-semibold px-4 py-2 rounded-lg bg-blue-50 dark:bg-blue-950/70 hover:bg-blue-100 dark:hover:bg-blue-900 border border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-300 transition-all shadow-sm cursor-pointer group"
          >
            <svg
              className="w-4 h-4 text-blue-500 group-hover:scale-110 transition-transform fill-current"
              viewBox="0 0 24 24"
            >
              <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 10.9v8.37H9.25V10.9H6.46M7.86 6.74a1.64 1.64 0 1 0 0 3.28 1.64 1.64 0 0 0 0-3.28Z" />
            </svg>
            Connect on LinkedIn: wessam-aftab
          </a>
          <p className="text-[11px] text-[var(--muted-text)] flex items-center gap-1">
            Built with <Heart className="w-3 h-3 text-red-500 fill-red-500 inline" /> for Academy Students
          </p>
        </div>
      </div>
    </footer>
  );
}
