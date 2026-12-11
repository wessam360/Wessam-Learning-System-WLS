'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { FormattedContent } from '@/components/FormattedContent';
import {
  Timer,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Maximize2,
  ShieldAlert,
  Lock,
  ArrowRight,
} from 'lucide-react';

interface ExamQuestion {
  id: string;
  questionText: string;
  options: string[];
  marks: number;
}

interface ExamPayload {
  id: string;
  title: string;
  className: string;
  totalMarks: number;
  durationMinutes: number | null;
  closingTime?: string;
  effectiveClosingTime?: string;
  extendedDeadline?: string | null;
  hasDeadlineExtension?: boolean;
  startedAt?: string;
  expiresAt: string;
  remainingSeconds: number;
  serverTime?: string;
  savedAnswers: Record<string, string>;
  questions: ExamQuestion[];
}

export default function SecureExamPage() {
  const params = useParams();
  const router = useRouter();
  const quizId = String(params?.id || '');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exam, setExam] = useState<ExamPayload | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState<{ score: number; totalMarks: number } | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [tabWarnings, setTabWarnings] = useState(0);
  const [suspendedUntil, setSuspendedUntil] = useState<Date | null>(null);
  const [suspensionMessage, setSuspensionMessage] = useState<string | null>(null);
  const [savingIndicator, setSavingIndicator] = useState(false);

  const answersRef = useRef<Record<string, string>>({});
  const submittingRef = useRef(false);
  const lastViolationRef = useRef(0);
  const serverOffsetRef = useRef(0);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  const formatTimer = (totalSec: number) => {
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    if (hrs > 0) {
      return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const enterFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Browser may block fullscreen outside user gesture; user can click the banner button
    }
  }, []);

  const exitFullscreenSafe = useCallback(async () => {
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // ignore
    }
  }, []);

  const submitExam = useCallback(async () => {
    if (!quizId || submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch(`/api/student/quizzes/${quizId}/attempt`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers: answersRef.current }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to submit exam.');

      await exitFullscreenSafe();
      setSubmittedResult({
        score: data.score,
        totalMarks: data.totalMarks,
      });
    } catch (err: any) {
      setError(err.message || 'Submission failed.');
      submittingRef.current = false;
    } finally {
      setSubmitting(false);
    }
  }, [quizId, exitFullscreenSafe]);

  const reshuffleExam = useCallback(async () => {
    try {
      const res = await fetch(`/api/student/quizzes/${quizId}/reshuffle`, { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        // Reload exam session with new shuffle
        const reloadRes = await fetch(`/api/student/quizzes/${quizId}/attempt`, { cache: 'no-store' });
        const reloadData = await reloadRes.json();
        if (reloadData.success && reloadData.quiz) {
          setExam(reloadData.quiz);
          // Answers are stored as option text, so they survive reshuffling
          const savedAnswers = reloadData.quiz.savedAnswers || {};
          setAnswers(savedAnswers);
          answersRef.current = savedAnswers;
        }
      }
    } catch {
      // Non-fatal
    }
  }, [quizId]);

  const recordViolation = useCallback(() => {
    if (submittingRef.current) return;
    const now = Date.now();
    // Debounce: ignore violations within 2 seconds of the last one
    if (now - lastViolationRef.current < 2000) return;
    lastViolationRef.current = now;

    setTabWarnings((prev) => {
      const next = Math.min(prev + 1, 10);
      return next;
    });

// Report to backend (fire and forget)
    fetch(`/api/student/quizzes/${quizId}/suspension`, { method: 'POST' })
      .then((r) => r.json())
      .then((data) => {
        if (data.suspended) {
          setSuspendedUntil(data.suspendedUntil ? new Date(data.suspendedUntil) : null);
          setSuspensionMessage(data.message || 'You have been suspended from this exam.');
          setSubmitting(true);
          submittingRef.current = true;
          exitFullscreenSafe();
        } else {
          // Update warning count from backend
          if (data.violationCount) {
            setTabWarnings(data.violationCount);
          }
          // Reshuffle questions and options on tab switch
          reshuffleExam();
        }
      })
      .catch(() => {});
  }, [quizId, exitFullscreenSafe]);

  // Load or resume persistent exam session
  useEffect(() => {
    if (!quizId) return;
    let active = true;

    const loadSession = async () => {
      setLoading(true);
      setError(null);
      try {
        // Always fetch exam data first (for timer)
        const res = await fetch(`/api/student/quizzes/${quizId}/attempt`, {
          cache: 'no-store',
        });
        const data = await res.json();

        // Check suspension status
        const suspRes = await fetch(`/api/student/quizzes/${quizId}/suspension`, { cache: 'no-store' });
        const suspData = await suspRes.json();

        if (!res.ok && !suspData.suspended) {
          throw new Error(data.error || 'Unable to load exam session.');
        }

        if (!active) return;

        // Set exam data if available (for timer)
        if (data.success && data.quiz) {
          const payload: ExamPayload = data.quiz;
          setExam(payload);
          const savedAnswers = payload.savedAnswers || {};
          setAnswers(savedAnswers);
          answersRef.current = savedAnswers;
        }

        if (suspData.suspended) {
          setSuspendedUntil(suspData.suspendedUntil ? new Date(suspData.suspendedUntil) : null);
          setSuspensionMessage(suspData.message || 'You are suspended from this exam.');
          setLoading(false);
          return;
        }

        if (suspData.violationCount > 0) {
          setTabWarnings(suspData.violationCount);
        }
        lastViolationRef.current = 0; // Reset debounce on load

// Calculate remaining seconds from exam data
        if (data.success && data.quiz) {
          const payload: ExamPayload = data.quiz;
          // Use server-provided remainingSeconds to avoid client clock skew
          setRemainingSeconds(payload.remainingSeconds ?? 0);
          if (payload.serverTime) {
            serverOffsetRef.current = new Date(payload.serverTime).getTime() - Date.now();
          }
          enterFullscreen();
        }

        setLoading(false);
      } catch (err: any) {
        if (active) setError(err.message);
        setLoading(false);
      }
    };

    loadSession();
    return () => {
      active = false;
    };
  }, [quizId, enterFullscreen]);

  // Server-anchored countdown timer (cannot drift or reset on reload)
  useEffect(() => {
    if (!exam || submittedResult) return;

    const tick = () => {
      setRemainingSeconds((prev) => {
        const next = Math.max(0, prev - 1);
        return next;
      });
    };

    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [exam, submittedResult]);

  // Lock navigation: prevent Back button, accidental reload, keyboard refresh, and track tab switches
  useEffect(() => {
    if (!exam || submittedResult) return;

    // 1. Lock browser Back button
    window.history.pushState(null, '', window.location.href);
    const handlePopState = () => {
      window.history.pushState(null, '', window.location.href);
    };
    window.addEventListener('popstate', handlePopState);

    // 2. Warn/block reload or tab close
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!submittingRef.current) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    // 3. Block refresh/back keyboard shortcuts + common exit shortcuts
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (
        e.key === 'F5' ||
        ((e.ctrlKey || e.metaKey) && (key === 'r' || key === 'w' || key === 't' || key === 'n' || key === 'q')) ||
        (e.altKey && e.key === 'ArrowLeft') ||
        e.key === 'Escape' ||
        (e.altKey && key === 'f4') ||
        (e.metaKey && key === 'w')
      ) {
        e.preventDefault();
        e.stopPropagation();
        if (e.key === 'Escape') {
          enterFullscreen();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);

    // 4. Track fullscreen state + auto re-enter fullscreen
    const handleFullscreenChange = () => {
      const isFull = !!document.fullscreenElement;
      setIsFullscreen(isFull);
      if (!isFull && !submittingRef.current) {
        // Auto re-enter fullscreen immediately
        enterFullscreen();
        recordViolation();
      }
    };
    setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handleFullscreenChange);

    // 5. Track tab switching / window hiding
    const handleVisibilityChange = () => {
      if (document.hidden && !submittingRef.current) {
        recordViolation();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // 6. Track window blur (Alt+Tab, clicking outside)
    const handleBlur = () => {
      if (!submittingRef.current) {
        recordViolation();
        enterFullscreen();
      }
    };
    window.addEventListener('blur', handleBlur);

    // 7. Prevent context menu
    const handleContextMenu = (e: Event) => {
      e.preventDefault();
    };
    document.addEventListener('contextmenu', handleContextMenu);

    // 8. Prevent text selection
    const handleSelectStart = (e: Event) => {
      e.preventDefault();
    };
    document.addEventListener('selectstart', handleSelectStart);

    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('keydown', handleKeyDown, true);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('selectstart', handleSelectStart);
    };
  }, [exam, submittedResult, enterFullscreen]);

// No auto-submit on tab switches. Warnings tracked up to 10, then suspension.
  // Suspension is handled per-violation via recordViolation() -> API call.
  // (Suspension handled via API call when tabWarnings reaches 10)
  const handleSelectOption = async (questionId: string, optionIndex: number) => {
    if (!exam) return;
    const q = exam.questions.find((q) => q.id === questionId);
    if (!q) return;
    const optionText = q.options[optionIndex];
    const updated = { ...answersRef.current, [questionId]: optionText };
    setAnswers(updated);
    answersRef.current = updated;

    setSavingIndicator(true);
    try {
      await fetch(`/api/student/quizzes/${quizId}/attempt`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers: updated }),
      });
    } catch {
      // Non-fatal; final POST still sends full answersRef.current
    } finally {
      setSavingIndicator(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center gap-3 bg-[var(--background)] p-6">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
        <p className="text-sm font-medium text-[var(--muted-text)]">
          Loading secure exam session...
        </p>
      </div>
    );
  }

  if (error && !exam) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-[var(--background)] p-6">
        <div className="wls-card max-w-md w-full p-7 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-red-500/15 text-red-500 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-[var(--foreground)]">Exam Session Unavailable</h2>
          <p className="text-xs text-[var(--muted-text)] leading-relaxed">{error}</p>
          <button
            type="button"
            onClick={() => router.replace('/student/dashboard')}
            className="wls-btn-primary w-full py-2.5 text-xs"
          >
            Return to Student Dashboard <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  if (submittedResult) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-[var(--background)] p-6">
        <div className="wls-card max-w-md w-full p-8 text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[var(--foreground)]">Exam Submitted</h2>
            <p className="text-xs text-[var(--muted-text)] mt-1">{exam?.title}</p>
          </div>
          <div className="p-4 rounded-xl bg-[var(--table-header)] border border-[var(--card-border)]">
            <span className="text-xs text-[var(--muted-text)]">Your Auto-Graded Score</span>
            <div className="text-3xl font-extrabold text-emerald-500 mt-1">
              {submittedResult.score} / {submittedResult.totalMarks}
            </div>
          </div>
          <button
            type="button"
            onClick={() => router.replace('/student/dashboard')}
            className="wls-btn-primary w-full py-2.5 text-xs"
          >
            Back to Dashboard <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

// Suspension overlay (blocks interaction but timer keeps running)
  if (suspendedUntil && !submittedResult) {
    const now = new Date(Date.now() + serverOffsetRef.current);
    const remainingSuspension = Math.max(0, Math.ceil((suspendedUntil.getTime() - now.getTime()) / 1000));
    if (remainingSuspension > 0) {
      return (
        <div className="min-h-screen w-full flex flex-col items-center justify-center gap-4 bg-black/95 p-6 text-center">
          <div className="w-16 h-16 rounded-2xl bg-red-500/20 text-red-500 flex items-center justify-center">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-white">Exam Suspended</h2>
          <p className="text-sm text-gray-400 max-w-md">
            {suspensionMessage || 'You have been suspended from this exam.'}
          </p>
          <div className="text-2xl font-bold text-red-400">
            Suspension: {Math.floor(remainingSuspension / 60)}:{(remainingSuspension % 60).toString().padStart(2, '0')}
          </div>
          {exam && (
            <div className="text-lg font-mono text-blue-400">
              Exam Timer: {formatTimer(remainingSeconds)}
            </div>
          )}
          <p className="text-xs text-gray-500">
            Suspension time counts against your exam timer. Exam will resume automatically.
          </p>
        </div>
      );
    } else {
      // Suspension expired, clear it
      setSuspendedUntil(null);
      setSuspensionMessage(null);
      setSubmitting(false);
      submittingRef.current = false;
    }
  }

  if (!exam) return null;

  // Fullscreen enforcement overlay
  if (!isFullscreen && !submittedResult) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center gap-4 bg-black/95 p-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-red-500/20 text-red-500 flex items-center justify-center">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-white">Fullscreen Required</h2>
        <p className="text-sm text-gray-400 max-w-md">
          You must remain in fullscreen mode during the exam. Click below to re-enter fullscreen.
        </p>
        <button
          type="button"
          onClick={enterFullscreen}
          className="wls-btn-primary py-3 px-6 text-sm"
        >
          <Maximize2 className="w-4 h-4" /> Re-enter Fullscreen
        </button>
        <p className="text-xs text-red-400 mt-2">
          Tab switches detected: {tabWarnings}
        </p>
      </div>
    );
  }

  const totalQuestions = exam.questions.length;
  const safeIdx = Math.min(currentIdx, Math.max(0, totalQuestions - 1));
  const currentQ = exam.questions[safeIdx];
  const answeredCount = Object.keys(answers).length;
  const isUrgent = remainingSeconds <= 60;
  const isWarning = remainingSeconds > 60 && remainingSeconds <= 300;

  return (
    <div
      className="min-h-screen w-full flex flex-col bg-[var(--background)] select-none"
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Top Secure Exam Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--card-border)] bg-[var(--sidebar-bg)] px-4 sm:px-8 py-3.5">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-blue-600/15 border border-blue-500/30 flex items-center justify-center text-blue-500 shrink-0">
              <Lock className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-bold text-[var(--foreground)] truncate">
                {exam.title}
              </h1>
              <p className="text-[11px] text-[var(--muted-text)]">
                {exam.className} • Question {safeIdx + 1} of {totalQuestions} • {exam.totalMarks} Marks
                {savingIndicator ? ' • Saving...' : ' • Auto-saved'}
              </p>
              {exam.hasDeadlineExtension && exam.extendedDeadline && (
                <p className="text-[11px] text-amber-500 font-semibold mt-0.5">
                  Extended deadline: {new Date(exam.extendedDeadline).toLocaleString()}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-auto">
            {!isFullscreen && (
              <button
                type="button"
                onClick={enterFullscreen}
                className="wls-btn-secondary py-1.5 px-3 text-xs"
                title="Enter Fullscreen Mode"
              >
                <Maximize2 className="w-3.5 h-3.5 text-blue-500" />
                Fullscreen
              </button>
            )}
            <div
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border font-mono font-bold text-sm ${
                isUrgent
                  ? 'bg-red-500/15 border-red-500/50 text-red-500 animate-pulse'
                  : isWarning
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-500'
                  : 'bg-blue-500/10 border-blue-500/30 text-blue-500'
              }`}
            >
              <Timer className="w-4 h-4" />
              {formatTimer(remainingSeconds)}
            </div>
          </div>
        </div>
      </header>

      {/* Security / Proctoring Warnings */}
      {(tabWarnings > 0 || error) && (
        <div className="max-w-5xl w-full mx-auto px-4 sm:px-8 pt-4 space-y-2">
          {tabWarnings > 0 && (
            <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-600 dark:text-amber-400 text-xs font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              Proctoring Notice: Tab or window switch detected (violation #{tabWarnings}). {tabWarnings <= 2 ? `${2 - tabWarnings} warning${2 - tabWarnings !== 1 ? 's' : ''} remaining before suspension.` : 'Suspension applied.'} Stay on the exam screen; your timer continues running on the server.
            </div>
          )}
          {error && (
            <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/40 text-red-500 text-xs font-semibold flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              {error}
            </div>
          )}
        </div>
      )}

      {/* Main Paginated Exam Workspace */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-8 py-6 flex flex-col gap-5">
        {/* Question Navigator Pills */}
        {totalQuestions > 1 && (
          <div className="wls-card p-3.5 flex flex-wrap gap-1.5">
            {exam.questions.map((q, idx) => {
              const isCurrent = idx === safeIdx;
              const isAnswered = answers[q.id] !== undefined;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIdx(idx)}
                  className={`w-8 h-8 rounded-lg text-xs font-bold transition-all border ${
                    isCurrent
                      ? 'bg-blue-600 text-white border-blue-600 ring-2 ring-blue-500/30'
                      : isAnswered
                      ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/40 hover:bg-emerald-500/25'
                      : 'bg-[var(--table-header)] text-[var(--muted-text)] border-[var(--card-border)] hover:border-blue-400/50 hover:text-[var(--foreground)]'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        )}

        {/* Active Question Card */}
        {currentQ && (
          <div className="wls-card p-5 sm:p-7 space-y-5 flex-1">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 flex-1 min-w-0">
                <span className="w-7 h-7 rounded-full bg-blue-500/20 text-blue-500 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                  {safeIdx + 1}
                </span>
                <div className="text-sm sm:text-base font-semibold text-[var(--foreground)] flex-1 min-w-0">
                  <FormattedContent text={currentQ.questionText} />
                </div>
              </div>
              <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-[var(--table-header)] border border-[var(--card-border)] text-[var(--muted-text)] shrink-0">
                {currentQ.marks} {currentQ.marks === 1 ? 'mark' : 'marks'}
              </span>
            </div>

            <div className="space-y-3 sm:pl-10">
              {currentQ.options.map((opt, optIdx) => {
                const isSelected = answers[currentQ.id] === opt;
                return (
                  <label
                    key={optIdx}
                    className={`flex items-start gap-3 p-3.5 rounded-xl border text-xs sm:text-sm cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-blue-50 dark:bg-blue-950/70 border-blue-500 text-blue-600 dark:text-blue-300 font-semibold shadow-sm'
                        : 'border-[var(--card-border)] hover:bg-[var(--table-row-hover)] text-[var(--foreground)]'
                    }`}
                  >
                    <input
                      type="radio"
                      name={`exam_q_${currentQ.id}`}
                      checked={isSelected}
                      onChange={() => handleSelectOption(currentQ.id, optIdx)}
                      className="w-4 h-4 mt-0.5 text-blue-600 focus:ring-blue-500 shrink-0"
                    />
                    <span className="font-bold text-[var(--muted-text)] shrink-0 mt-0.5">
                      {String.fromCharCode(65 + optIdx)}.
                    </span>
                    <div className="flex-1 min-w-0">
                      <FormattedContent text={opt} inline />
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* Bottom Sticky Pagination & Submit Bar */}
      <footer className="sticky bottom-0 z-30 border-t border-[var(--card-border)] bg-[var(--sidebar-bg)] px-4 sm:px-8 py-3.5">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <span className="text-xs text-[var(--muted-text)]">
            Answered <strong className="text-[var(--foreground)]">{answeredCount}</strong> of{' '}
            <strong className="text-[var(--foreground)]">{totalQuestions}</strong> questions
          </span>

          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              disabled={safeIdx === 0}
              className="wls-btn-secondary py-2 px-4 text-xs disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" /> Previous
            </button>

            {safeIdx < totalQuestions - 1 && (
              <button
                type="button"
                onClick={() => setCurrentIdx((i) => Math.min(totalQuestions - 1, i + 1))}
                className="wls-btn-primary py-2 px-4 text-xs"
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={submitExam}
              disabled={submitting}
              className={`py-2 px-5 text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 transition-all shadow-md ${
                safeIdx === totalQuestions - 1
                  ? 'wls-btn-primary'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
              }`}
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              Submit Exam
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
