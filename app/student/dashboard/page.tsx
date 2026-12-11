'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { FormattedContent } from '@/components/FormattedContent';
import {
  GraduationCap,
  Clock,
  CheckCircle2,
  AlertCircle,
  Loader2,
  RefreshCw,
  FileText,
  Upload,
  Award,
  ExternalLink,
  CheckSquare,
  Eye,
  Timer,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  LayoutDashboard,
  Menu,
  X,
} from 'lucide-react';
import { SkeletonList } from '@/components/Skeleton';

interface QuizItem {
  id: string;
  title: string;
  class: { id: string; name: string };
  openingTime: string;
  closingTime: string;
  effectiveClosingTime?: string;
  extendedDeadline?: string | null;
  hasDeadlineExtension?: boolean;
  totalMarks: number;
  questionCount: number;
  status: 'UPCOMING' | 'ACTIVE' | 'CLOSED';
  hasAttempted: boolean;
  attemptScore: number | null;
  attemptSubmittedAt: string | null;
  canAttempt: boolean;
  canReview: boolean;
}

interface AssignmentItem {
  id: string;
  title: string;
  description: string;
  fileUrl: string | null;
  deadline: string;
  totalMarks: number;
  class: { id: string; name: string };
  isPastDeadline: boolean;
  isSubmitted: boolean;
  submission: {
    id: string;
    fileUrl: string;
    obtainedMarks: number | null;
    feedback: string | null;
    submittedAt: string;
  } | null;
}

export default function StudentDashboardPage() {
  const router = useRouter();
  const [authChecked, setAuthChecked] = useState(false);

  // Guard: ensure user is authenticated before rendering dashboard
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch('/api/auth/me');
        if (!res.ok) {
          router.replace('/login');
          return;
        }
      } catch {
        router.replace('/login');
        return;
      } finally {
        setAuthChecked(true);
      }
    };
    checkAuth();
  }, []);

  const [activeTab, setActiveTab] = useState<'OVERVIEW' | 'QUIZZES' | 'ASSIGNMENTS' | 'GRADES' | 'FEED'>('OVERVIEW');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [quizzes, setQuizzes] = useState<QuizItem[]>([]);
  const [assignments, setAssignments] = useState<AssignmentItem[]>([]);
const [studentProfile, setStudentProfile] = useState<any | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Active Exam Taking State
  const [activeExam, setActiveExam] = useState<any | null>(null);
  const [loadingExam, setLoadingExam] = useState(false);
  const [studentAnswers, setStudentAnswers] = useState<Record<string, number>>({});
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [submittingExam, setSubmittingExam] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);

  // Post-Deadline Review State
  const [reviewData, setReviewData] = useState<any | null>(null);
  const [loadingReview, setLoadingReview] = useState(false);

  // Assignment Submission State
  const [submittingAssignId, setSubmittingAssignId] = useState<string | null>(null);
  const [assignFileUrl, setAssignFileUrl] = useState('');
  const [savingSubmission, setSavingSubmission] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [qRes, aRes, meRes] = await Promise.all([
        fetch('/api/student/quizzes'),
        fetch('/api/student/assignments'),
        fetch('/api/auth/me'),
      ]);

      if (qRes.status === 401 || aRes.status === 401 || meRes.status === 401) {
        router.push('/login');
        return;
      }

      const qData = await qRes.json();
      const aData = await aRes.json();
      const meData = await meRes.json();

      if (qData.quizzes) setQuizzes(qData.quizzes);
      if (aData.assignments) setAssignments(aData.assignments);
      if (meData.user) setStudentProfile(meData.user);
    } catch {
      setError('Failed to load academic data. Please refresh.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);
  // Exam Countdown Timer
  useEffect(() => {
    if (!activeExam) return;
    const interval = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          handleSubmitExam();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [activeExam, studentAnswers]);

  if (!authChecked) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="w-full min-h-[calc(100vh-4rem)] flex flex-col md:flex-row bg-[var(--background)]">
        <aside className="hidden md:block w-72 shrink-0 p-5 border-r border-[var(--card-border)]">
          <SkeletonList count={1} />
        </aside>
        <main className="flex-1 p-5 sm:p-8 space-y-6">
          <SkeletonList count={3} />
        </main>
      </div>
    );
  }

  const handleStartExam = (quizId: string) => {
    router.push(`/student/exam/${quizId}`);
  };

  const handleOptionSelect = (questionId: string, optionIndex: number) => {
    setStudentAnswers((prev) => ({
      ...prev,
      [questionId]: optionIndex,
    }));
  };

  const handleSubmitExam = async () => {
    if (!activeExam) return;
    setSubmittingExam(true);
    setError(null);
    try {
      const res = await fetch(`/api/student/quizzes/${activeExam.id}/attempt`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers: studentAnswers }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Submission failed');

      setSuccess(`Exam submitted! You scored ${data.score} / ${data.totalMarks} marks.`);
      setActiveExam(null);
      fetchData();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmittingExam(false);
    }
  };

  const handleOpenReview = async (quizId: string) => {
    setLoadingReview(true);
    setError(null);
    try {
      const res = await fetch(`/api/student/quizzes/${quizId}/review`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Cannot review exam');
      setReviewData(data.review || data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoadingReview(false);
    }
  };

  const handleSubmitAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!submittingAssignId || !assignFileUrl.trim()) return;
    setSavingSubmission(true);
    setError(null);
    try {
      const res = await fetch('/api/student/assignments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          assignmentId: submittingAssignId,
          fileUrl: assignFileUrl.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to submit assignment');
      setSuccess('Assignment uploaded successfully!');
      setSubmittingAssignId(null);
      setAssignFileUrl('');
      fetchData();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSavingSubmission(false);
    }
  };

  const formatTimer = (totalSec: number) => {
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    if (hrs > 0) {
      return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Metrics computation
  const attemptedQuizzes = quizzes.filter((q) => q.hasAttempted);
  const totalQuizScore = attemptedQuizzes.reduce((acc, q) => acc + (q.attemptScore || 0), 0);
  const totalQuizPossible = attemptedQuizzes.reduce((acc, q) => acc + q.totalMarks, 0);

  const submittedAssignments = assignments.filter((a) => a.isSubmitted);
  const gradedAssignments = submittedAssignments.filter((a) => a.submission?.obtainedMarks !== null);
  const totalAssignScore = gradedAssignments.reduce((acc, a) => acc + (a.submission?.obtainedMarks || 0), 0);
  const totalAssignPossible = gradedAssignments.reduce((acc, a) => acc + a.totalMarks, 0);

  const totalPossibleOverall = totalQuizPossible + totalAssignPossible;
  const totalScoreOverall = totalQuizScore + totalAssignScore;
  const overallPercentage = totalPossibleOverall > 0 ? Math.round((totalScoreOverall / totalPossibleOverall) * 100) : 0;

  let overallGrade = 'Pending';
  if (totalPossibleOverall > 0) {
    if (overallPercentage >= 90) overallGrade = 'A+';
    else if (overallPercentage >= 80) overallGrade = 'A';
    else if (overallPercentage >= 70) overallGrade = 'B';
    else if (overallPercentage >= 60) overallGrade = 'C';
    else if (overallPercentage >= 50) overallGrade = 'D';
    else overallGrade = 'F';
  }

  const navItems = [
    { id: 'OVERVIEW', label: 'My Dashboard', icon: LayoutDashboard },
    { id: 'QUIZZES', label: 'Exams & Quizzes', icon: Clock, count: quizzes.length },
    { id: 'ASSIGNMENTS', label: 'Assignments', icon: FileText, count: assignments.length },
    { id: 'GRADES', label: 'Scorecard & Analytics', icon: Award },
  ];

  return (
    <div className="w-full min-h-[calc(100vh-4rem)] flex flex-col md:flex-row bg-[var(--background)]">
      {/* Sidebar Navigation */}
      <aside
        className={`wls-sidebar fixed md:sticky top-16 z-30 h-[calc(100vh-4rem)] w-72 shrink-0 p-5 flex flex-col justify-between transition-transform duration-300 ease-in-out shadow-2xl md:shadow-none ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between px-2 pt-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-600/10 text-emerald-500 border border-emerald-500/20 flex items-center justify-center font-bold">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[var(--foreground)]">Student Portal</h2>
                <p className="text-[11px] text-[var(--muted-text)]">Academic Learning</p>
              </div>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="md:hidden p-1 rounded-md text-[var(--muted-text)] hover:text-[var(--foreground)]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id as any);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-blue-600 dark:bg-blue-950/70 text-white dark:text-blue-400 border border-blue-600 dark:border-blue-800/80 shadow-sm'
                      : 'text-[var(--muted-text)] hover:text-[var(--foreground)] hover:bg-[var(--card-border)]/50'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-blue-500' : 'text-[var(--muted-text)]'}`} />
                    <span>{item.label}</span>
                  </div>
                  {item.count !== undefined && (
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                        isActive
                          ? 'bg-blue-200/50 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300'
                          : 'bg-[var(--card-border)] text-[var(--muted-text)]'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Profile Info */}
        <div className="pt-4 border-t border-[var(--sidebar-border)] space-y-3">
          <div className="flex items-center gap-3 px-2">
            <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-500 font-bold flex items-center justify-center text-xs">
              ST
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-xs font-semibold text-[var(--foreground)] truncate">
                {studentProfile?.name || 'Student Learner'}
              </span>
              <span className="text-[10px] text-blue-500 font-mono truncate font-semibold">
                {studentProfile?.registrationId || 'REG-ACTIVE'}
              </span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 p-5 sm:p-8 lg:p-10 space-y-6">
        {/* Top Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[var(--card-border)]">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="md:hidden p-2 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] text-[var(--foreground)]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold">
                {activeTab === 'OVERVIEW' && 'Academic Overview'}
                {activeTab === 'QUIZZES' && 'Quizzes & Timed Exams'}
                {activeTab === 'ASSIGNMENTS' && 'Coursework Assignments'}
                {activeTab === 'GRADES' && 'Performance & Scorecard'}
              </h1>
              <p className="text-xs text-[var(--muted-text)] mt-0.5">
                Wessam Learning System • Active Academic Term
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={fetchData}
              disabled={loading}
              className="wls-btn-secondary py-1.5 px-3 text-xs"
              title="Refresh"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </div>

        {/* Global Feedback Banners */}
        {error && (
          <div className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/80 text-red-700 dark:text-red-300 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
              <span>{error}</span>
            </div>
            <button onClick={() => setError(null)} className="text-red-500 hover:text-red-700 font-bold ml-2">
              ×
            </button>
          </div>
        )}
        {success && (
          <div className="p-3.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900/80 text-emerald-700 dark:text-emerald-300 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
              <span>{success}</span>
            </div>
            <button onClick={() => setSuccess(null)} className="text-emerald-500 hover:text-emerald-700 font-bold ml-2">
              ×
            </button>
          </div>
        )}

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'OVERVIEW' && (
          <div className="space-y-6">
            {/* Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="wls-card p-5 space-y-2">
                <div className="flex items-center justify-between text-[var(--muted-text)]">
                  <span className="text-xs font-semibold">Available Quizzes</span>
                  <Clock className="w-4 h-4 text-blue-500" />
                </div>
                <div className="text-2xl font-bold text-[var(--foreground)]">{quizzes.length}</div>
                <div className="text-[11px] text-[var(--muted-text)]">
                  {quizzes.filter((q) => q.status === 'ACTIVE').length} currently active
                </div>
              </div>

              <div className="wls-card p-5 space-y-2">
                <div className="flex items-center justify-between text-[var(--muted-text)]">
                  <span className="text-xs font-semibold">Assignments</span>
                  <FileText className="w-4 h-4 text-indigo-500" />
                </div>
                <div className="text-2xl font-bold text-[var(--foreground)]">{assignments.length}</div>
                <div className="text-[11px] text-[var(--muted-text)]">
                  {submittedAssignments.length} submitted
                </div>
              </div>

              <div className="wls-card p-5 space-y-2">
                <div className="flex items-center justify-between text-[var(--muted-text)]">
                  <span className="text-xs font-semibold">Overall Percentage</span>
                  <TrendingUp className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="text-2xl font-bold text-emerald-500">{overallPercentage}%</div>
                <div className="text-[11px] text-[var(--muted-text)]">Across quizzes & coursework</div>
              </div>

              <div className="wls-card p-5 space-y-2">
                <div className="flex items-center justify-between text-[var(--muted-text)]">
                  <span className="text-xs font-semibold">Current Standing</span>
                  <Award className="w-4 h-4 text-amber-500" />
                </div>
                <div className="text-2xl font-bold text-blue-500">{overallGrade}</div>
                <div className="text-[11px] text-[var(--muted-text)]">Academic performance grade</div>
              </div>
            </div>

            {/* Quick Sections */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Active / Next Quizzes */}
              <div className="wls-card p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[var(--foreground)]">Pending Exams</h3>
                  <button
                    onClick={() => setActiveTab('QUIZZES')}
                    className="text-xs text-blue-500 hover:underline font-semibold"
                  >
                    View All
                  </button>
                </div>

                {quizzes.length === 0 ? (
                  <p className="text-xs text-[var(--muted-text)] py-6 text-center">No exams scheduled.</p>
                ) : (
                  <div className="space-y-3">
                    {quizzes.slice(0, 3).map((q) => (
                      <div
                        key={q.id}
                        className="p-3 rounded-lg border border-[var(--card-border)] bg-[var(--table-row-hover)] flex items-center justify-between"
                      >
                        <div>
                          <div className="text-xs font-bold text-[var(--foreground)]">{q.title}</div>
                          <div className="text-[11px] text-[var(--muted-text)]">
                            {q.questionCount} Questions • {q.totalMarks} Marks
                          </div>
                        </div>
                        {q.canAttempt ? (
                          <button
                            onClick={() => handleStartExam(q.id)}
                            className="wls-btn-primary py-1 px-3 text-xs"
                          >
                            Take Exam
                          </button>
                        ) : q.hasAttempted ? (
                          <span className="text-xs font-bold text-emerald-500">
                            Score: {q.attemptScore} / {q.totalMarks}
                          </span>
                        ) : (
                          <span className="text-[11px] text-[var(--muted-text)]">
                            {q.status === 'UPCOMING' ? 'Upcoming' : 'Closed'}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Assignments Snapshot */}
              <div className="wls-card p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[var(--foreground)]">Coursework Briefs</h3>
                  <button
                    onClick={() => setActiveTab('ASSIGNMENTS')}
                    className="text-xs text-blue-500 hover:underline font-semibold"
                  >
                    View All
                  </button>
                </div>

                {assignments.length === 0 ? (
                  <p className="text-xs text-[var(--muted-text)] py-6 text-center">No assignments assigned.</p>
                ) : (
                  <div className="space-y-3">
                    {assignments.slice(0, 3).map((a) => (
                      <div
                        key={a.id}
                        className="p-3 rounded-lg border border-[var(--card-border)] bg-[var(--table-row-hover)] flex items-center justify-between"
                      >
                        <div>
                          <div className="text-xs font-bold text-[var(--foreground)]">{a.title}</div>
                          <div className="text-[11px] text-[var(--muted-text)]">
                            Deadline: {new Date(a.deadline).toLocaleDateString()}
                          </div>
                        </div>
                        {a.isSubmitted ? (
                          <span className="text-[11px] font-bold text-emerald-500 flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Submitted
                          </span>
                        ) : (
                          <button
                            onClick={() => {
                              setActiveTab('ASSIGNMENTS');
                              setSubmittingAssignId(a.id);
                            }}
                            className="wls-btn-secondary py-1 px-2.5 text-xs"
                          >
                            Submit
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: QUIZZES */}
        {activeTab === 'QUIZZES' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-[var(--foreground)]">Academic Exams & Quizzes</h3>
                <p className="text-xs text-[var(--muted-text)]">Timed evaluations with automatic score calculation</p>
              </div>
            </div>

            {quizzes.length === 0 ? (
              <div className="wls-card p-12 text-center text-xs text-[var(--muted-text)]">
                No quizzes available for your enrolled classes.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {quizzes.map((quiz) => (
                  <div key={quiz.id} className="wls-card p-5 flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-sm font-bold text-[var(--foreground)] leading-snug min-w-0 break-words">{quiz.title}</h4>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                            quiz.status === 'ACTIVE'
                              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                              : quiz.status === 'UPCOMING'
                              ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800'
                              : 'bg-[var(--table-header)] text-[var(--muted-text)] border border-[var(--card-border)]'
                          }`}
                        >
                          {quiz.status === 'ACTIVE' ? 'Live Exam' : quiz.status === 'UPCOMING' ? 'Upcoming' : 'Closed'}
                        </span>
                      </div>

                      <div className="text-[11px] text-[var(--muted-text)] space-y-1">
                        <div>Class: <span className="text-[var(--foreground)] font-semibold">{quiz.class.name}</span></div>
                        <div>Opens: {new Date(quiz.openingTime).toLocaleString()}</div>
                        <div>Closes: {new Date(quiz.effectiveClosingTime || quiz.closingTime).toLocaleString()}</div>
                        {quiz.hasDeadlineExtension && quiz.extendedDeadline && (
                          <div className="text-amber-500 font-semibold">
                            Extended deadline: {new Date(quiz.extendedDeadline).toLocaleString()} (original {new Date(quiz.closingTime).toLocaleString()})
                          </div>
                        )}
                        {(quiz as any).durationMinutes && (
                          <div className="text-blue-500 font-semibold">
                            Duration: {(quiz as any).durationMinutes} mins
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[var(--card-border)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <span className="text-xs font-bold text-blue-500">
                        {quiz.questionCount} MCQs • {quiz.totalMarks} Marks
                      </span>

                      {quiz.canAttempt ? (
                        <button
                          onClick={() => handleStartExam(quiz.id)}
                          className="wls-btn-primary py-1.5 px-3.5 text-xs shadow-md"
                        >
                          <Timer className="w-3.5 h-3.5" /> {(quiz as any).inProgress ? 'Resume Exam' : 'Start Exam'}
                        </button>
                      ) : quiz.hasAttempted ? (
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-emerald-500">
                            Score: {quiz.attemptScore} / {quiz.totalMarks}
                          </span>
                          {quiz.canReview && (
                            <button
                              onClick={() => handleOpenReview(quiz.id)}
                              className="wls-btn-secondary py-1 px-2.5 text-xs"
                            >
                              <Eye className="w-3 h-3 text-blue-500" /> Review
                            </button>
                          )}
                        </div>
                      ) : (
                        <span className="text-[11px] text-[var(--muted-text)] font-semibold">
                          {quiz.status === 'UPCOMING' ? 'Opens Soon' : 'Missed'}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* LIVE PAGINATED EXAM MODAL */}
            {activeExam && (() => {
              const totalQuestions = activeExam.questions?.length || 0;
              const safeIdx = Math.min(currentQuestionIdx, Math.max(0, totalQuestions - 1));
              const currentQ = activeExam.questions?.[safeIdx];
              const answeredCount = Object.keys(studentAnswers).length;
              const isUrgent = remainingSeconds <= 60;
              const isWarning = remainingSeconds > 60 && remainingSeconds <= 300;

              return (
                <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
                  <div className="wls-card max-w-3xl w-full p-5 sm:p-7 space-y-5 max-h-[92vh] flex flex-col shadow-2xl">
                    {/* Top Bar with Countdown Timer */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-[var(--card-border)]">
                      <div>
                        <h3 className="text-base font-bold text-[var(--foreground)]">{activeExam.title}</h3>
                        {activeExam.hasDeadlineExtension && activeExam.extendedDeadline && (
                          <p className="text-[11px] text-amber-500 font-semibold mt-0.5">
                            Extended deadline: {new Date(activeExam.extendedDeadline).toLocaleString()}
                          </p>
                        )}
                        <p className="text-xs text-[var(--muted-text)] mt-0.5">
                          Question {safeIdx + 1} of {totalQuestions} • Total {activeExam.totalMarks} Marks
                          {activeExam.durationMinutes ? ` • ${activeExam.durationMinutes} min limit` : ''}
                        </p>
                      </div>
                      <div
                        className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border font-mono font-bold text-sm self-start sm:self-auto ${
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

                    {/* Question Number Navigator Pills */}
                    {totalQuestions > 1 && (
                      <div className="flex flex-wrap gap-1.5 pb-2 border-b border-[var(--card-border)] max-h-24 overflow-y-auto">
                        {activeExam.questions.map((q: any, idx: number) => {
                          const isCurrent = idx === safeIdx;
                          const isAnswered = studentAnswers[q.id] !== undefined;
                          return (
                            <button
                              key={q.id}
                              type="button"
                              onClick={() => setCurrentQuestionIdx(idx)}
                              className={`w-8 h-8 rounded-lg text-xs font-bold transition-all border ${
                                isCurrent
                                  ? 'bg-blue-600 text-white border-blue-600 ring-2 ring-blue-500/30'
                                  : isAnswered
                                  ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/40 hover:bg-emerald-500/25'
                                  : 'bg-[var(--table-header)] text-[var(--muted-text)] border-[var(--card-border)] hover:border-blue-400/50 hover:text-[var(--foreground)]'
                              }`}
                              title={`Question ${idx + 1}${isAnswered ? ' (Answered)' : ''}`}
                            >
                              {idx + 1}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Single Paginated Question View */}
                    {currentQ && (
                      <div className="flex-1 overflow-y-auto pr-1 space-y-4">
                        <div className="p-4 sm:p-5 rounded-xl border border-[var(--card-border)] bg-[var(--table-row-hover)] space-y-4">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-start gap-2.5 flex-1 min-w-0">
                              <span className="w-6 h-6 rounded-full bg-blue-500/20 text-blue-500 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                                {safeIdx + 1}
                              </span>
                              <div className="text-sm font-semibold text-[var(--foreground)] flex-1 min-w-0">
                                <FormattedContent text={currentQ.questionText} />
                              </div>
                            </div>
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[var(--card-bg)] border border-[var(--card-border)] text-[var(--muted-text)] shrink-0">
                              {currentQ.marks} {currentQ.marks === 1 ? 'mark' : 'marks'}
                            </span>
                          </div>

                          <div className="space-y-2.5 sm:pl-8">
                            {currentQ.options?.map((opt: string, optIdx: number) => {
                              const isSelected = studentAnswers[currentQ.id] === optIdx;
                              return (
                                <label
                                  key={optIdx}
                                  className={`flex items-start gap-3 p-3 rounded-xl border text-xs cursor-pointer transition-all ${
                                    isSelected
                                      ? 'bg-blue-600 dark:bg-blue-950/70 border-blue-600 text-white dark:text-blue-300 font-semibold shadow-sm'
                                      : 'border-[var(--card-border)] hover:bg-[var(--card-bg)] text-[var(--foreground)]'
                                  }`}
                                >
                                  <input
                                    type="radio"
                                    name={`question_${currentQ.id}`}
                                    checked={isSelected}
                                    onChange={() => handleOptionSelect(currentQ.id, optIdx)}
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
                      </div>
                    )}

                    {/* Pagination & Submission Footer */}
                    <div className="pt-3.5 border-t border-[var(--card-border)] flex flex-col sm:flex-row items-center justify-between gap-3">
                      <span className="text-xs text-[var(--muted-text)]">
                        Answered <strong className="text-[var(--foreground)]">{answeredCount}</strong> of{' '}
                        <strong className="text-[var(--foreground)]">{totalQuestions}</strong>
                      </span>

                      <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                        <button
                          type="button"
                          onClick={() => setCurrentQuestionIdx((i) => Math.max(0, i - 1))}
                          disabled={safeIdx === 0}
                          className="wls-btn-secondary py-2 px-3.5 text-xs disabled:opacity-40"
                        >
                          <ChevronLeft className="w-4 h-4" /> Previous
                        </button>

                        {safeIdx < totalQuestions - 1 ? (
                          <button
                            type="button"
                            onClick={() => setCurrentQuestionIdx((i) => Math.min(totalQuestions - 1, i + 1))}
                            className="wls-btn-primary py-2 px-4 text-xs"
                          >
                            Next <ChevronRight className="w-4 h-4" />
                          </button>
                        ) : null}

                        <button
                          type="button"
                          onClick={handleSubmitExam}
                          disabled={submittingExam}
                          className={`py-2 px-4 text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 transition-all shadow-md ${
                            safeIdx === totalQuestions - 1
                              ? 'wls-btn-primary'
                              : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          }`}
                        >
                          {submittingExam ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                          Submit Exam
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* REVIEW MODAL */}
            {reviewData && (
              <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="wls-card max-w-3xl w-full p-6 space-y-4 max-h-[88vh] flex flex-col">
                  <div className="flex items-center justify-between pb-3 border-b border-[var(--card-border)]">
                    <div>
                      <h3 className="text-base font-bold text-[var(--foreground)]">
                        Exam Review{reviewData.title ? ` — ${reviewData.title}` : ''}
                      </h3>
                      <p className="text-xs text-emerald-500 font-bold">
                        Score: {reviewData.score ?? reviewData.attempt?.score ?? 0} /{' '}
                        {reviewData.totalMarks ?? reviewData.quiz?.totalMarks ?? 0} Marks
                      </p>
                    </div>
                    <button
                      onClick={() => setReviewData(null)}
                      className="text-[var(--muted-text)] hover:text-[var(--foreground)] p-1 rounded"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto space-y-4 pr-1">
                    {reviewData.questions?.map((q: any, idx: number) => {
                      const userAns = q.selectedOption !== undefined ? q.selectedOption : reviewData.attempt?.answers?.[q.id];

                      return (
                        <div key={q.id} className="p-4 rounded-xl border border-[var(--card-border)] bg-[var(--table-row-hover)] space-y-2.5">
                          <div className="text-xs font-bold text-[var(--foreground)] flex items-start gap-2">
                            <span className="w-5 h-5 rounded-full bg-blue-500/20 text-blue-500 flex items-center justify-center text-[11px] shrink-0">
                              {idx + 1}
                            </span>
                            <div className="pt-0.5 flex-1 min-w-0">
                              <FormattedContent text={q.questionText} />
                            </div>
                          </div>

                          <div className="space-y-1.5 pl-7 text-xs">
                            {q.options?.map((opt: string, optIdx: number) => {
                              const isSelected = userAns === optIdx;
                              const isThisCorrect = q.correctOption === optIdx;

                              return (
                                <div
                                  key={optIdx}
                                  className={`p-2.5 rounded-lg border text-xs flex items-center justify-between gap-2 ${
                                    isThisCorrect
                                      ? 'bg-emerald-50 dark:bg-emerald-950/70 border-emerald-500 text-emerald-700 dark:text-emerald-300 font-bold'
                                      : isSelected && !isThisCorrect
                                      ? 'bg-red-50 dark:bg-red-950/70 border-red-500 text-red-700 dark:text-red-300 font-semibold'
                                      : 'border-[var(--card-border)] opacity-70 text-[var(--foreground)]'
                                  }`}
                                >
                                  <div className="flex items-start gap-2 min-w-0 flex-1">
                                    <span className="font-bold shrink-0">{String.fromCharCode(65 + optIdx)}.</span>
                                    <FormattedContent text={opt} inline />
                                  </div>
                                  {isThisCorrect && <span className="text-[10px] uppercase font-bold shrink-0">Correct Answer</span>}
                                  {isSelected && !isThisCorrect && <span className="text-[10px] uppercase font-bold shrink-0">Your Choice</span>}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="pt-3 border-t border-[var(--card-border)] flex justify-end">
                    <button
                      onClick={() => setReviewData(null)}
                      className="wls-btn-secondary py-1.5 px-4 text-xs"
                    >
                      Close Review
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: ASSIGNMENTS */}
        {activeTab === 'ASSIGNMENTS' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-[var(--foreground)]">Coursework Submissions</h3>
                <p className="text-xs text-[var(--muted-text)]">Submit your code repositories and project file links</p>
              </div>
            </div>

            {assignments.length === 0 ? (
              <div className="wls-card p-12 text-center text-xs text-[var(--muted-text)]">
                No assignments published yet.
              </div>
            ) : (
              <div className="space-y-4">
                {assignments.map((asgn) => (
                  <div key={asgn.id} className="wls-card p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h4 className="text-sm font-bold text-[var(--foreground)]">{asgn.title}</h4>
                        <p className="text-xs text-[var(--muted-text)] mt-0.5">
                          Class: {asgn.class.name} • Deadline: {new Date(asgn.deadline).toLocaleString()} • Total Marks: {asgn.totalMarks}
                        </p>
                      </div>
                      {asgn.fileUrl && (
                        <a
                          href={asgn.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="wls-btn-secondary py-1 px-2.5 text-xs inline-flex items-center gap-1.5"
                        >
                          <ExternalLink className="w-3 h-3 text-blue-500" /> Resource Brief
                        </a>
                      )}
                    </div>

                    {asgn.description && (
                      <p className="text-xs text-[var(--foreground)] bg-[var(--table-header)] p-3 rounded-lg">
                        {asgn.description}
                      </p>
                    )}

                    {/* Submission Status */}
                    <div className="pt-3 border-t border-[var(--card-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        {asgn.isSubmitted ? (
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-emerald-500 flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Submitted on {new Date(asgn.submission!.submittedAt).toLocaleDateString()}
                              </span>
                              <a
                                href={asgn.submission!.fileUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs text-blue-500 hover:underline flex items-center gap-1 font-semibold"
                              >
                                View Uploaded Link <ExternalLink className="w-3 h-3" />
                              </a>
                            </div>
                            {asgn.submission!.obtainedMarks !== null ? (
                              <div className="text-xs font-bold text-[var(--foreground)]">
                                Graded: <span className="text-blue-500">{asgn.submission!.obtainedMarks}</span> / {asgn.totalMarks} marks
                                {asgn.submission!.feedback && (
                                  <span className="font-normal text-[var(--muted-text)] ml-2">
                                    • "{asgn.submission!.feedback}"
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-[11px] text-amber-500 font-semibold">
                                Pending trainer grading
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-amber-500 font-semibold">
                            Pending submission
                          </span>
                        )}
                      </div>

                      <button
                        onClick={() => {
                          setSubmittingAssignId(asgn.id);
                          setAssignFileUrl(asgn.submission?.fileUrl || '');
                        }}
                        className="wls-btn-secondary py-1.5 px-4 text-xs font-semibold shrink-0"
                      >
                        <Upload className="w-3.5 h-3.5 text-blue-500" />
                        {asgn.isSubmitted ? 'Update Submission' : 'Submit Work'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Submission Dropzone Modal */}
            {submittingAssignId && (
              <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="wls-card max-w-md w-full p-6 space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-[var(--card-border)]">
                    <h3 className="text-base font-bold text-[var(--foreground)]">Upload Assignment Solution</h3>
                    <button
                      onClick={() => setSubmittingAssignId(null)}
                      className="text-[var(--muted-text)] hover:text-[var(--foreground)] p-1 rounded"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                  <form onSubmit={handleSubmitAssignment} className="space-y-4">
                    <div>
                      <label className="text-xs font-semibold text-[var(--foreground)]">
                        Solution URL (GitHub Repo, Google Drive, or Live Demo)
                      </label>
                      <input
                        type="url"
                        placeholder="https://github.com/my-profile/project-repo"
                        value={assignFileUrl}
                        onChange={(e) => setAssignFileUrl(e.target.value)}
                        className="wls-input w-full mt-1.5 text-xs"
                        required
                      />
                      <p className="text-[11px] text-[var(--muted-text)] mt-1">
                        Ensure your repository or link is set to public or accessible by your instructor.
                      </p>
                    </div>

                    <div className="pt-2 flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setSubmittingAssignId(null)}
                        className="wls-btn-secondary py-1.5 px-3 text-xs"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingSubmission}
                        className="wls-btn-primary py-1.5 px-4 text-xs font-semibold"
                      >
                        {savingSubmission ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                        Confirm Submission
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: GRADES */}
        {activeTab === 'GRADES' && (
          <div className="space-y-6">
            <div className="wls-card p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--card-border)]">
                <div>
                  <h3 className="text-base font-bold text-[var(--foreground)] flex items-center gap-2">
                    <Award className="w-5 h-5 text-amber-500" /> Academic Scorecard & Evaluation Matrix
                  </h3>
                  <p className="text-xs text-[var(--muted-text)] mt-1">
                    Consolidated marks breakdown across examinations and coursework tasks
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold text-[var(--muted-text)]">Final Grade</span>
                  <div className="text-3xl font-extrabold text-blue-500">{overallGrade}</div>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-[var(--foreground)]">
                  <span>Overall Cumulative Performance</span>
                  <span>{overallPercentage}% ({totalScoreOverall} / {totalPossibleOverall} Marks)</span>
                </div>
                <div className="w-full h-3 rounded-full bg-[var(--table-header)] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-blue-600 to-indigo-500 rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, overallPercentage)}%` }}
                  />
                </div>
              </div>

              {/* Detailed Breakdown */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Quizzes Breakdown */}
                <div className="p-4 rounded-xl border border-[var(--card-border)] bg-[var(--table-row-hover)] space-y-3">
                  <h4 className="text-xs font-bold text-[var(--foreground)] flex items-center justify-between">
                    <span>Quizzes & Exams</span>
                    <span className="text-blue-500 font-mono">
                      {totalQuizScore} / {totalQuizPossible} Marks
                    </span>
                  </h4>
                  {attemptedQuizzes.length === 0 ? (
                    <p className="text-[11px] text-[var(--muted-text)]">No completed exams yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {attemptedQuizzes.map((q) => (
                        <div key={q.id} className="text-xs flex items-center justify-between py-1 border-b border-[var(--card-border)]/50">
                          <span className="text-[var(--foreground)] truncate max-w-[200px]">{q.title}</span>
                          <span className="font-bold text-emerald-500">
                            {q.attemptScore} / {q.totalMarks}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Assignments Breakdown */}
                <div className="p-4 rounded-xl border border-[var(--card-border)] bg-[var(--table-row-hover)] space-y-3">
                  <h4 className="text-xs font-bold text-[var(--foreground)] flex items-center justify-between">
                    <span>Coursework Assignments</span>
                    <span className="text-blue-500 font-mono">
                      {totalAssignScore} / {totalAssignPossible} Marks
                    </span>
                  </h4>
                  {gradedAssignments.length === 0 ? (
                    <p className="text-[11px] text-[var(--muted-text)]">No graded assignments yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {gradedAssignments.map((a) => (
                        <div key={a.id} className="text-xs flex items-center justify-between py-1 border-b border-[var(--card-border)]/50">
                          <span className="text-[var(--foreground)] truncate max-w-[200px]">{a.title}</span>
                          <span className="font-bold text-emerald-500">
                            {a.submission?.obtainedMarks} / {a.totalMarks}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
