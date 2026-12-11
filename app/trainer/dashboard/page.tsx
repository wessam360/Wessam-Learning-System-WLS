'use client';

import React, { useState, useEffect } from 'react';
import StudentDirectory from '@/components/StudentDirectory';
import { useRouter } from 'next/navigation';
import { FormattedContent } from '@/components/FormattedContent';
import {
  UserCheck,
  FileSpreadsheet,
  Plus,
  Clock,
  CheckCircle2,
  AlertCircle,
  Loader2,
  RefreshCw,
  FileText,
  Award,
  ExternalLink,
  Sparkles,
  Users,
  LayoutDashboard,
  Download,
  Menu,
  X,
  Upload,
  Search,
  Trash2,
} from 'lucide-react';

interface ClassItem {
  id: string;
  name: string;
  description: string | null;
  _count: { students: number; quizzes: number; assignments: number };
}

interface ParsedQuestion {
  questionText: string;
  options: string[];
  correctOption: number;
  marks: number;
}

export default function TrainerDashboardPage() {
  const router = useRouter();
  const [authChecked, setAuthChecked] = useState(false);

  // Guard: ensure trainer is authenticated before rendering dashboard
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch('/api/auth/me');
        if (!res.ok) {
          router.replace('/login');
          return;
        }
        const data = await res.json();
        if (data?.user?.role !== 'TRAINER' && data?.user?.role !== 'ADMIN') {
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
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'OVERVIEW' | 'QUIZZES' | 'ASSIGNMENTS' | 'GRADEBOOK' | 'STUDENT_DIRECTORY'>('OVERVIEW');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Class Roster
  const [classStudents, setClassStudents] = useState<any[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(false);

  // Quizzes State
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [loadingQuizzes, setLoadingQuizzes] = useState(false);
  const [showQuizModal, setShowQuizModal] = useState(false);
  // Reschedule state
  const [rescheduleQuiz, setRescheduleQuiz] = useState<any | null>(null);
  // Assignment retake state
  const [retakeAssignment, setRetakeAssignment] = useState<any | null>(null);
  const [retakeAssignmentStudentIds, setRetakeAssignmentStudentIds] = useState<string[]>([]);
  const [retakingAssignment, setRetakingAssignment] = useState(false);
  const [retakeAssignmentStatus, setRetakeAssignmentStatus] = useState<Record<string, any> | null>(null);
  const [retakeAssignmentSearch, setRetakeAssignmentSearch] = useState('');
  // Retake state
  const [retakeQuiz, setRetakeQuiz] = useState<any | null>(null);
  const [retakeStudentIds, setRetakeStudentIds] = useState<string[]>([]);
  const [retaking, setRetaking] = useState(false);
  const [retakeStatus, setRetakeStatus] = useState<{ attempts: Record<string, any>; suspensions: Record<string, any>; extensions?: Record<string, any> } | null>(null);
  const [retakeSearch, setRetakeSearch] = useState('');
  const [retakeExtendDeadline, setRetakeExtendDeadline] = useState(false);
  const [retakeDeadline, setRetakeDeadline] = useState('');
  const [rescheduleOpening, setRescheduleOpening] = useState('');
  const [rescheduleClosing, setRescheduleClosing] = useState('');
  const [rescheduleDuration, setRescheduleDuration] = useState('');
  const [rescheduling, setRescheduling] = useState(false);
  const [quizTitle, setQuizTitle] = useState('');
  const [openingTime, setOpeningTime] = useState('');
  const [closingTime, setClosingTime] = useState('');
  const [quizTextPrompt, setQuizTextPrompt] = useState('');
  const [parsedQuestions, setParsedQuestions] = useState<ParsedQuestion[]>([]);
  const [changeQQuiz, setChangeQQuiz] = useState<any>(null);
  const [changeQText, setChangeQText] = useState('');
  const [changeQParsed, setChangeQParsed] = useState<any[]>([]);
  const [changeQError, setChangeQError] = useState<string | null>(null);
  const [changeQFileName, setChangeQFileName] = useState('');
  const [changingQ, setChangingQ] = useState(false);
  const [viewSubmissionsQuiz, setViewSubmissionsQuiz] = useState<any>(null);
  const [creatingQuiz, setCreatingQuiz] = useState(false);
  const [marksPerQuestion, setMarksPerQuestion] = useState(1);
  const [questionsToDraw, setQuestionsToDraw] = useState<string>(''); // empty = all; number = random subset per student
  const [durationMinutes, setDurationMinutes] = useState<string>('30'); // exam timer in minutes
  const [suspensionEnabled, setSuspensionEnabled] = useState<boolean>(true);
  const [suspensionMinutes, setSuspensionMinutes] = useState<string>('5');
  const [allowLateSubmission, setAllowLateSubmission] = useState<boolean>(false);
  const [lateSubmissionMinutes, setLateSubmissionMinutes] = useState<string>('0');
  const [rescheduleSuspensionEnabled, setRescheduleSuspensionEnabled] = useState<boolean>(true);
  const [rescheduleSuspensionMinutes, setRescheduleSuspensionMinutes] = useState<string>('5');
  const [rescheduleAllowLate, setRescheduleAllowLate] = useState<boolean>(false);
  const [rescheduleLateMinutes, setRescheduleLateMinutes] = useState<string>('0');
  const [parseError, setParseError] = useState<string | null>(null);
  const [quizInputMode, setQuizInputMode] = useState<'text' | 'excel'>('text');
  const [quizExcelFileName, setQuizExcelFileName] = useState('');
  const [parsingExcel, setParsingExcel] = useState(false);
  // Which parsed question is expanded in preview
  const [expandedQ, setExpandedQ] = useState<number | null>(null);

  // Assignments State
  const [assignments, setAssignments] = useState<any[]>([]);
  const [loadingAssignments, setLoadingAssignments] = useState(false);
  const [showAssignmentModal, setShowAssignmentModal] = useState(false);
  const [assignmentTitle, setAssignmentTitle] = useState('');
  const [assignmentDesc, setAssignmentDesc] = useState('');
  const [assignmentFileUrl, setAssignmentFileUrl] = useState('');
  const [assignmentDeadline, setAssignmentDeadline] = useState('');
  const [assignmentTotalMarks, setAssignmentTotalMarks] = useState(100);
  const [creatingAssignment, setCreatingAssignment] = useState(false);
  // Assignment reschedule state
  const [rescheduleAssignment, setRescheduleAssignment] = useState<any | null>(null);
  const [rescheduleAssignmentDeadline, setRescheduleAssignmentDeadline] = useState('');
  const [reschedulingAssignment, setReschedulingAssignment] = useState(false);

  // Grade Submissions State
  const [gradingSubmission, setGradingSubmission] = useState<any | null>(null);
  const [gradeInput, setGradeInput] = useState<number>(0);
  const [feedbackInput, setFeedbackInput] = useState<string>('');
  const [savingGrade, setSavingGrade] = useState(false);

  // Excel Export State
  const [exportingExcel, setExportingExcel] = useState(false);

  // Fetch Trainer Classes
  const fetchClasses = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/trainer/classes');
      if (res.status === 401) {
        router.push('/login');
        return;
      }
      const data = await res.json();
      if (data.classes) {
        setClasses(data.classes);
        if (data.classes.length > 0 && !selectedClassId) {
          setSelectedClassId(data.classes[0].id);
        }
      }
    } catch {
      setError('Failed to load assigned classes.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClasses();
  }, []);

  // Fetch Quizzes & Assignments when selectedClassId changes
  const fetchClassDetails = async (classId: string) => {
    if (!classId) return;
    setLoadingQuizzes(true);
    setLoadingAssignments(true);
    setLoadingStudents(true);

    try {
      const [quizzesRes, assignmentsRes, classRes] = await Promise.all([
        fetch(`/api/trainer/quizzes?classId=${classId}`),
        fetch(`/api/trainer/assignments?classId=${classId}`),
        fetch(`/api/trainer/classes?classId=${classId}`),
      ]);

      const quizzesData = await quizzesRes.json();
      const assignmentsData = await assignmentsRes.json();
      const classData = await classRes.json();

      if (quizzesData.quizzes) setQuizzes(quizzesData.quizzes);
      if (assignmentsData.assignments) setAssignments(assignmentsData.assignments);
      if (classData.classes && classData.classes.length > 0) {
        const found = classData.classes.find((c: any) => c.id === classId) || classData.classes[0];
        setClassStudents((found?.students || []).map((cs: any) => cs.student));
      }
    } catch {
      setError('Failed to load class content.');
    } finally {
      setLoadingQuizzes(false);
      setLoadingAssignments(false);
      setLoadingStudents(false);
    }
  };

  useEffect(() => {
    if (selectedClassId) {
      fetchClassDetails(selectedClassId);
    }
  }, [selectedClassId]);

  // ─── Robust Text-to-MCQ Parser ────────────────────────────────────────────
  // Supported formats (any mix):
  //  • "1. Question text" / "1) ..." / "Q1. ..." / "Q1) ..."
  //  • Options: "A. ..." / "A) ..." / "a. ..." / "A- ..."
  //  • Answer key: "Answer: A" / "Ans: B" / "Correct: C" / "Key: D"
  //    OR inline in question: "(Answer: A)" at end
  //  • Blank lines between questions are OPTIONAL
  const parseRawTextToQuestions = (raw: string): ParsedQuestion[] => {
    if (!raw.trim()) return [];

    // Normalize line endings
    const lines = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
    const results: ParsedQuestion[] = [];

    let qText = '';
    const opts: string[] = [];
    let correct = 0;
    let inCodeFence = false;
    let inOptions = false;

    const flush = () => {
      if (qText && opts.length >= 2) {
        results.push({
          questionText: qText.trim(),
          options: opts.slice(),
          correctOption: correct,
          marks: 1,
        });
      }
      qText = '';
      opts.length = 0;
      correct = 0;
      inCodeFence = false;
      inOptions = false;
    };

    const optionLetterToIdx = (letter: string): number => {
      const l = letter.toUpperCase();
      if (l === 'A' || l === '1') return 0;
      if (l === 'B' || l === '2') return 1;
      if (l === 'C' || l === '3') return 2;
      if (l === 'D' || l === '4') return 3;
      return 0;
    };

    for (let i = 0; i < lines.length; i++) {
      const rawLine = lines[i];
      const line = rawLine.trim();

      // Track fenced code blocks (``` ... ```) so lines inside code aren't treated as options/questions
      if (line.startsWith('```')) {
        inCodeFence = !inCodeFence;
        qText = qText ? `${qText}\n${rawLine.trimEnd()}` : rawLine.trimEnd();
        continue;
      }
      if (inCodeFence) {
        qText = qText ? `${qText}\n${rawLine.trimEnd()}` : rawLine.trimEnd();
        continue;
      }

      if (!line) continue; // skip blank lines outside code blocks

      // --- Answer key line ---
      const ansMatch = line.match(/^(?:answer|ans|correct(?:\s+answer)?|key)\s*[:.)]?\s*([A-Da-d1-4])\b/i);
      if (ansMatch) {
        correct = optionLetterToIdx(ansMatch[1]);
        continue;
      }

      // --- Option line: A) / A. / A- / (A) ---
      const optMatch = line.match(/^[(\[]?\s*([A-Da-d])\s*[).\-\]]\s+(.+)/);
      if (optMatch) {
        inOptions = true;
        opts.push(optMatch[2].trim());
        continue;
      }

      // --- Question line: 1. / 1) / Q1. / Q1) / Q. ---
      const qMatch = line.match(/^(?:Q\s*\.?\s*\d*\s*[.):]?\s*|\d+\s*[.):\-]\s*|Q\d+\s*[.):\-]\s*)/i);
      if (qMatch && (inOptions || !qText)) {
        // Start of new question — flush previous
        if (qText) flush();
        let text = line.replace(/^(?:Q\s*\.?\s*\d*\s*[.):]?\s*|\d+\s*[.):\-]\s*|Q\d+\s*[.):\-]\s*)/i, '').trim();
        const inlineAns = text.match(/\(?(?:answer|ans|correct|key)\s*[:.]\s*([A-Da-d1-4])\)?$/i);
        if (inlineAns) {
          correct = optionLetterToIdx(inlineAns[1]);
          text = text.replace(/\(?(?:answer|ans|correct|key)\s*[:.]\s*[A-Da-d1-4]\)?/i, '').trim();
        }
        qText = text;
        continue;
      }

      // --- Multi-line question / code snippet continuation before options ---
      if (!inOptions) {
        qText = qText ? `${qText}\n${rawLine.trimEnd()}` : rawLine.trimEnd();
      }
    }
    // Flush last question
    flush();

    return results;
  };

  const handleTextPromptChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setQuizTextPrompt(val);
    const parsed = parseRawTextToQuestions(val);
    setParsedQuestions(parsed);
    setParseError(parsed.length === 0 && val.trim().length > 20
      ? 'No questions detected. Check the format hint below.'
      : null);
  };

  const handleCorrectOptionChange = (qIdx: number, optIdx: number) => {
    setParsedQuestions((prev) =>
      prev.map((q: any, i: number) => i === qIdx ? { ...q, correctOption: optIdx } : q)
    );
  };

  const handleRemoveQuestion = (qIdx: number) => {
    setParsedQuestions((prev: any[]) => prev.filter((_: any, i: number) => i !== qIdx));
  };

  const handleQuizExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setQuizExcelFileName(file.name);
    setParsingExcel(true);
    setParseError(null);
    setParsedQuestions([]);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/trainer/quizzes/parse-excel', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to parse Excel MCQ file.');
      setParsedQuestions(data.questions || []);
    } catch (err: any) {
      setParseError(err.message || 'Failed to parse Excel file.');
      setParsedQuestions([]);
    } finally {
      setParsingExcel(false);
      e.target.value = '';
    }
  };

  const downloadSampleMcqExcel = () => {
    window.location.href = '/api/trainer/quizzes/parse-excel';
  };

  const handleCreateQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClassId || !quizTitle.trim()) {
      setError('Please select a class and enter a quiz title.');
      return;
    }
    if (parsedQuestions.length === 0) {
      setError('No questions found. Please paste questions or upload a valid Excel/CSV MCQ file.');
      return;
    }
    if (!openingTime || !closingTime) {
      setError('Please set both Opening Time and Closing Time.');
      return;
    }
    if (new Date(closingTime) <= new Date(openingTime)) {
      setError('Closing time must be after opening time.');
      return;
    }

    const drawCount = questionsToDraw.trim() ? Number(questionsToDraw) : null;
    if (drawCount !== null && (isNaN(drawCount) || drawCount < 1)) {
      setError('Questions per student must be at least 1 (or leave blank for all).');
      return;
    }
    if (drawCount !== null && drawCount > parsedQuestions.length) {
      setError(`You asked to select ${drawCount} random MCQs, but only ${parsedQuestions.length} MCQs are loaded.`);
      return;
    }

    const parsedDur = durationMinutes.trim() ? Number(durationMinutes) : null;
    if (parsedDur !== null && (isNaN(parsedDur) || parsedDur < 1)) {
      setError('Duration (minutes) must be at least 1, or leave blank for closing-time limit.');
      return;
    }

    setCreatingQuiz(true);
    setError(null);
    try {
      const questionsToSend = parsedQuestions.map((q: any) => ({
        ...q,
        marks: quizInputMode === 'excel' ? (q.marks || marksPerQuestion) : marksPerQuestion,
      }));
      const poolMarks = questionsToSend.reduce((sum: number, q: any) => sum + Number(q.marks || 1), 0);
      const effectiveDraw = drawCount && drawCount < questionsToSend.length ? drawCount : null;
      const totalQuizMarks = effectiveDraw
        ? Math.round((poolMarks / questionsToSend.length) * effectiveDraw * 100) / 100
        : poolMarks;

      const res = await fetch('/api/trainer/quizzes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          classId: selectedClassId,
          title: quizTitle.trim(),
          openingTime: new Date(openingTime).toISOString(),
          closingTime: new Date(closingTime).toISOString(),
          totalMarks: totalQuizMarks,
          questionsPerStudent: effectiveDraw,
          durationMinutes: parsedDur,
          suspensionEnabled,
          suspensionMinutes: suspensionMinutes.trim() ? Number(suspensionMinutes) : 5,
          allowLateSubmission,
          lateSubmissionMinutes: lateSubmissionMinutes.trim() ? Number(lateSubmissionMinutes) : 0,
          questions: questionsToSend,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create quiz');
      const servedMsg = effectiveDraw
        ? ` (${effectiveDraw} randomly selected per student from ${data.quiz.questions.length} pool)`
        : '';
      setSuccess(`Quiz "${data.quiz.title}" created with ${data.quiz.questions.length} MCQs${servedMsg}! Total: ${data.quiz.totalMarks} marks`);
      setShowQuizModal(false);
      setQuizTitle('');
      setOpeningTime('');
      setClosingTime('');
      setQuizTextPrompt('');
      setQuizExcelFileName('');
      setParsedQuestions([]);
      setMarksPerQuestion(1);
      setQuestionsToDraw('');
      setDurationMinutes('30');
      setSuspensionEnabled(true);
      setSuspensionMinutes('5');
      setAllowLateSubmission(false);
      setLateSubmissionMinutes('0');
      setExpandedQ(null);
      fetchClassDetails(selectedClassId);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setCreatingQuiz(false);
    }
  };

const handleRescheduleQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleQuiz || !rescheduleOpening || !rescheduleClosing) {
      setError('Please set both opening and closing times.');
      return;
    }
    if (new Date(rescheduleClosing) <= new Date(rescheduleOpening)) {
      setError('Closing time must be after opening time.');
      return;
    }
    setRescheduling(true);
    setError(null);
    try {
      const res = await fetch('/api/trainer/quizzes', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          quizId: rescheduleQuiz.id,
          openingTime: new Date(rescheduleOpening).toISOString(),
          closingTime: new Date(rescheduleClosing).toISOString(),
          durationMinutes: rescheduleDuration.trim() || null,
          suspensionEnabled: rescheduleSuspensionEnabled,
          suspensionMinutes: rescheduleSuspensionMinutes.trim() ? Number(rescheduleSuspensionMinutes) : 5,
          allowLateSubmission: rescheduleAllowLate,
          lateSubmissionMinutes: rescheduleLateMinutes.trim() ? Number(rescheduleLateMinutes) : 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to reschedule quiz');
      setSuccess(`Quiz "${data.quiz.title}" rescheduled. All previous student attempts and marks cleared.`);
      setRescheduleQuiz(null);
      setRescheduleOpening('');
      setRescheduleClosing('');
      setRescheduleDuration('');
      setRescheduleSuspensionEnabled(true);
      setRescheduleSuspensionMinutes('5');
      setRescheduleAllowLate(false);
      setRescheduleLateMinutes('0');
      fetchClassDetails(selectedClassId);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setRescheduling(false);
    }
  };

const toLocalInputValue = (d: Date) => {
  const _pad = (n: number) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + _pad(d.getMonth() + 1) + '-' + _pad(d.getDate()) + 'T' + _pad(d.getHours()) + ':' + _pad(d.getMinutes());
};

const handleRetakeDeadlinePreset = (addHours: number) => {
  if (!retakeQuiz) return;
  const base = Math.max(new Date(retakeQuiz.closingTime).getTime(), Date.now());
  setRetakeDeadline(toLocalInputValue(new Date(base + addHours * 60 * 60 * 1000)));
};

const handleRetakeQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!retakeQuiz || retakeStudentIds.length === 0) {
      setError('Please select at least one student.');
      return;
    }
    let extendedDeadlineIso: string | undefined;
    if (retakeExtendDeadline) {
      if (!retakeDeadline) {
        setError('Please choose an extended deadline for the selected students.');
        return;
      }
      const extDate = new Date(retakeDeadline);
      if (isNaN(extDate.getTime())) {
        setError('Please provide a valid extended deadline.');
        return;
      }
      if (extDate.getTime() <= new Date(retakeQuiz.closingTime).getTime()) {
        setError(`Extended deadline must be after the original closing time (${new Date(retakeQuiz.closingTime).toLocaleString()}).`);
        return;
      }
      if (extDate.getTime() <= Date.now()) {
        setError('Extended deadline must be in the future.');
        return;
      }
      extendedDeadlineIso = extDate.toISOString();
    }
    setRetaking(true);
    setError(null);
    try {
      const res = await fetch('/api/trainer/quizzes/retake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quizId: retakeQuiz.id, studentIds: retakeStudentIds, extendedDeadline: extendedDeadlineIso }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to enable retake');
      setSuccess(data.message);
      setRetakeQuiz(null);
      setRetakeStudentIds([]);
      setRetakeSearch('');
      setRetakeExtendDeadline(false);
      setRetakeDeadline('');
      fetchClassDetails(selectedClassId);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setRetaking(false);
    }
  };

const handleRetakeAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!retakeAssignment || retakeAssignmentStudentIds.length === 0) {
      setError('Please select at least one student.');
      return;
    }
    setRetakingAssignment(true);
    setError(null);
    try {
      const res = await fetch('/api/trainer/assignments/retake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assignmentId: retakeAssignment.id, studentIds: retakeAssignmentStudentIds }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to enable retake');
      setSuccess(data.message);
      setRetakeAssignment(null);
      setRetakeAssignmentStudentIds([]);
      setRetakeAssignmentSearch('');
      fetchClassDetails(selectedClassId);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setRetakingAssignment(false);
    }
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClassId || !assignmentTitle.trim() || !assignmentDeadline) {
      setError('Please fill in title and deadline.');
      return;
    }
    setCreatingAssignment(true);
    setError(null);
    try {
      const res = await fetch('/api/trainer/assignments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          classId: selectedClassId,
          title: assignmentTitle.trim(),
          description: assignmentDesc.trim() || undefined,
          fileUrl: assignmentFileUrl.trim() || undefined,
           deadline: new Date(assignmentDeadline).toISOString(),
          totalMarks: assignmentTotalMarks,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create assignment');
      setSuccess(`Assignment "${data.assignment.title}" published!`);
      setShowAssignmentModal(false);
      setAssignmentTitle('');
      setAssignmentDesc('');
      setAssignmentFileUrl('');
      setAssignmentDeadline('');
      fetchClassDetails(selectedClassId);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setCreatingAssignment(false);
    }
  };

  const handleRescheduleAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleAssignment || !rescheduleAssignmentDeadline) {
      setError('Please select a new deadline.');
      return;
    }
    const parsedDeadline = new Date(rescheduleAssignmentDeadline);
    if (isNaN(parsedDeadline.getTime())) {
      setError('Invalid deadline format.');
      return;
    }
    if (parsedDeadline.getTime() <= Date.now()) {
      setError('New deadline must be in the future.');
      return;
    }
    setReschedulingAssignment(true);
    setError(null);
    try {
      const res = await fetch('/api/trainer/assignments/reschedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          assignmentId: rescheduleAssignment.id,
          deadline: parsedDeadline.toISOString(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to reschedule assignment');
      setSuccess(data.message || `Assignment "${data.assignment?.title || rescheduleAssignment.title}" rescheduled.`);
      setRescheduleAssignment(null);
      setRescheduleAssignmentDeadline('');
      fetchClassDetails(selectedClassId);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setReschedulingAssignment(false);
    }
  };

  const handleSaveGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gradingSubmission) return;
    setSavingGrade(true);
    setError(null);
    try {
      const res = await fetch('/api/trainer/assignments/grade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          submissionId: gradingSubmission.id,
          obtainedMarks: Number(gradeInput),
          feedback: feedbackInput.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to record grade');
      setSuccess('Grade recorded successfully.');
      setGradingSubmission(null);
      fetchClassDetails(selectedClassId);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSavingGrade(false);
    }
  };

  const handleExportExcel = async () => {
    if (!selectedClassId) return;
    setExportingExcel(true);
    setError(null);
    try {
      const res = await fetch(`/api/export/excel?classId=${selectedClassId}`);
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Excel export failed');
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const currentClass = classes.find((c: any) => c.id === selectedClassId);
      const safeName = currentClass ? currentClass.name.replace(/[^a-zA-Z0-9]/g, '_') : 'Class';
      a.download = `WLS_${safeName}_Evaluation_Matrix.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      setSuccess('Consolidated evaluation sheet exported successfully!');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setExportingExcel(false);
    }
  };

  const currentClass = classes.find((c: any) => c.id === selectedClassId);

  const navItems = [
    { id: 'OVERVIEW', label: 'Class Overview', icon: LayoutDashboard },
    { id: 'QUIZZES', label: 'Quiz Engine (MCQs)', icon: FileSpreadsheet, count: quizzes.length },
    { id: 'ASSIGNMENTS', label: 'Coursework & Grading', icon: FileText, count: assignments.length },
    { id: 'GRADEBOOK', label: 'Marksheet & Export', icon: Award },
    { id: 'STUDENT_DIRECTORY', label: 'Student Directory', icon: Users },
  ];
  
  if (!authChecked) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="w-full min-h-[calc(100vh-4rem)] flex flex-col md:flex-row bg-[var(--background)]">
        <aside className="hidden md:block w-72 shrink-0 p-5 border-r border-[var(--card-border)]">
          <div className="space-y-3">
            <div className="h-4 w-32 bg-[var(--card-border)] animate-pulse rounded" />
            <div className="h-4 w-24 bg-[var(--card-border)] animate-pulse rounded" />
          </div>
        </aside>
        <main className="flex-1 p-5 sm:p-8 space-y-6">
          <div className="space-y-4">
            <div className="h-6 w-48 bg-[var(--card-border)] animate-pulse rounded" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[1, 2, 3].map((i) => (
                <div key={i} className="wls-card p-6 space-y-3">
                  <div className="h-4 w-3/4 bg-[var(--card-border)] animate-pulse rounded" />
                  <div className="h-3 w-1/2 bg-[var(--card-border)] animate-pulse rounded" />
                  <div className="h-3 w-2/3 bg-[var(--card-border)] animate-pulse rounded" />
                </div>
              ))}
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="w-full min-h-[calc(100vh-4rem)] flex flex-col md:flex-row bg-[var(--background)]">
      {/* Mobile Backdrop Overlay */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 md:hidden"
        />
      )}

      {/* Professional Trainer LMS Sidebar */}
      <aside
        className={`wls-sidebar fixed md:sticky top-0 md:top-16 z-50 md:z-30 h-screen md:h-[calc(100vh-4rem)] w-72 shrink-0 p-5 sm:p-6 flex flex-col justify-between transition-transform duration-300 ease-in-out shadow-2xl md:shadow-none ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-[var(--sidebar-border)]">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-500 border border-indigo-500/20 flex items-center justify-center font-bold">
                <UserCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[var(--foreground)]">Trainer Portal</h2>
                <p className="text-[11px] text-[var(--muted-text)]">Academic Evaluation</p>
              </div>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="md:hidden p-1.5 rounded-lg text-[var(--muted-text)] hover:text-[var(--foreground)] hover:bg-[var(--card-border)]/50 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Prominent Class Selector Dropdown */}
          <div className="space-y-1.5">
            <label className="text-[10px] uppercase font-bold text-[var(--muted-text)] tracking-wider">
              Assigned Class Batch
            </label>
            <div className="relative">
              <select
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
                className="wls-input w-full text-xs font-semibold cursor-pointer py-2 pl-3 pr-8"
              >
                {classes.length === 0 ? (
                  <option value="">No classes assigned</option>
                ) : (
                  classes.map((c: any) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1.5">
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
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-blue-600 dark:bg-blue-950/70 text-white dark:text-blue-400 border border-blue-600 dark:border-blue-800/80 shadow-sm'
                      : 'text-[var(--muted-text)] hover:text-[var(--foreground)] hover:bg-[var(--card-border)]/40'
                  }`}
                >
                  <div className="flex items-center gap-3">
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
          <div className="flex items-center gap-3 px-1">
            <div className="w-9 h-9 rounded-full bg-indigo-500/10 text-indigo-500 font-bold flex items-center justify-center text-xs border border-indigo-500/20">
              TR
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-xs font-bold text-[var(--foreground)] truncate">Faculty Trainer</span>
              <span className="text-[11px] text-[var(--muted-text)] truncate">{currentClass?.name || 'Academic Console'}</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Responsive Canvas */}
      <main className="flex-1 min-w-0 p-5 sm:p-8 lg:p-10 space-y-6 sm:space-y-8 max-w-7xl mx-auto w-full">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[var(--card-border)]">
          <div className="flex items-center gap-3.5">
            <button
              onClick={() => setSidebarOpen(true)}
              className="md:hidden p-2 rounded-xl border border-[var(--card-border)] bg-[var(--card-bg)] text-[var(--foreground)] shadow-sm"
              aria-label="Open navigation sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--foreground)]">
                {activeTab === 'OVERVIEW' && 'Class Overview & Enrolled Roster'}
                {activeTab === 'QUIZZES' && 'Automated Text-to-MCQ Quiz Engine'}
                {activeTab === 'ASSIGNMENTS' && 'Coursework Briefs & Submissions'}
                {activeTab === 'GRADEBOOK' && 'Consolidated Evaluation Marksheet'}
                {activeTab === 'STUDENT_DIRECTORY' && 'Student Directory & Credentials'}
              </h1>
              <p className="text-xs text-[var(--muted-text)] mt-0.5">
                Current Batch: <span className="text-[var(--foreground)] font-semibold">{currentClass ? currentClass.name : 'Select a class'}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => fetchClassDetails(selectedClassId)}
              disabled={loadingStudents}
              className="wls-btn-secondary py-2 px-3.5 text-xs font-semibold"
              title="Refresh"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingStudents ? 'animate-spin' : ''}`} />
              <span>Refresh Content</span>
            </button>
          </div>
        </div>

        {/* Global Feedback Banners */}
        {error && (
          <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/80 text-red-700 dark:text-red-300 text-xs flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
              <span className="font-medium">{error}</span>
            </div>
            <button onClick={() => setError(null)} className="text-red-500 hover:text-red-700 font-bold ml-2">
              ×
            </button>
          </div>
        )}
        {success && (
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900/80 text-emerald-700 dark:text-emerald-300 text-xs flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
              <span className="font-medium">{success}</span>
            </div>
            <button onClick={() => setSuccess(null)} className="text-emerald-500 hover:text-emerald-700 font-bold ml-2">
              ×
            </button>
          </div>
        )}

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'OVERVIEW' && (
          <div className="space-y-6 sm:space-y-8">
            {/* Class Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
              <div className="wls-card p-5 sm:p-6 space-y-2">
                <div className="flex items-center justify-between text-[var(--muted-text)]">
                  <span className="text-xs font-bold uppercase tracking-wider">Enrolled Students</span>
                  <Users className="w-4 h-4 text-blue-500" />
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold text-[var(--foreground)]">{classStudents.length}</div>
                <div className="text-[11px] text-[var(--muted-text)]">Active learners in batch</div>
              </div>

              <div className="wls-card p-5 sm:p-6 space-y-2">
                <div className="flex items-center justify-between text-[var(--muted-text)]">
                  <span className="text-xs font-bold uppercase tracking-wider">Examinations</span>
                  <FileSpreadsheet className="w-4 h-4 text-indigo-500" />
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold text-[var(--foreground)]">{quizzes.length}</div>
                <div className="text-[11px] text-[var(--muted-text)]">Scheduled evaluations</div>
              </div>

              <div className="wls-card p-5 sm:p-6 space-y-2">
                <div className="flex items-center justify-between text-[var(--muted-text)]">
                  <span className="text-xs font-bold uppercase tracking-wider">Assignments</span>
                  <FileText className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold text-[var(--foreground)]">{assignments.length}</div>
                <div className="text-[11px] text-[var(--muted-text)]">Coursework briefs</div>
              </div>
            </div>

            {/* Enrolled Students Table */}
            <div className="wls-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-[var(--foreground)]">Enrolled Student Roster</h3>
                  <p className="text-xs text-[var(--muted-text)]">Official students enrolled in this batch</p>
                </div>
              </div>

              {loadingStudents ? (
                <div className="py-12 flex justify-center text-blue-500">
                  <Loader2 className="w-6 h-6 animate-spin" />
                </div>
              ) : classStudents.length === 0 ? (
                <p className="text-xs text-[var(--muted-text)] py-8 text-center">
                  No students enrolled in this class yet. Contact admin to import students via CSV.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[var(--table-header)] text-[var(--muted-text)] uppercase font-semibold text-[10px]">
                      <tr>
                        <th className="py-3 px-4 rounded-l-lg">Registration ID</th>
                        <th className="py-3 px-4">Student Name</th>
                        <th className="py-3 px-4">Phone</th>
                        <th className="py-3 px-4 rounded-r-lg">Email Address</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--card-border)]">
                      {classStudents.map((cs: any) => (
                        <tr key={cs.id} className="hover:bg-[var(--table-row-hover)] transition-colors">
                          <td className="py-3.5 px-4 font-mono font-semibold text-blue-500">
                            {cs.registrationId || 'N/A'}
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-[var(--foreground)]">
                            {cs.name}
                          </td>
                          <td className="py-3.5 px-4 text-[var(--muted-text)]">
                            {cs.phoneNumber || '—'}
                          </td>
                          <td className="py-3.5 px-4 text-[var(--muted-text)] truncate max-w-[200px]">
                            {cs.email}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: QUIZZES */}
        {activeTab === 'QUIZZES' && (
          <div className="space-y-6 sm:space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-[var(--foreground)]">Class Quizzes & Examinations</h3>
                <p className="text-xs text-[var(--muted-text)]">Automated MCQ generator with timer enforcement</p>
              </div>
              <button
                onClick={() => setShowQuizModal(true)}
                className="wls-btn-primary py-2 px-3.5 text-xs font-semibold shadow-md"
              >
                <Plus className="w-4 h-4" /> Create MCQ Quiz
              </button>
            </div>

            {/* Quizzes List */}
            {quizzes.length === 0 ? (
              <div className="wls-card p-12 text-center space-y-3">
                <FileSpreadsheet className="w-10 h-10 text-[var(--muted-text)] mx-auto opacity-50" />
                <p className="text-xs text-[var(--muted-text)]">No quizzes published for this class yet.</p>
                <button
                  onClick={() => setShowQuizModal(true)}
                  className="wls-btn-primary py-2 px-3.5 text-xs inline-flex font-semibold shadow-md"
                >
                  <Plus className="w-3.5 h-3.5" /> Create First Quiz
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {quizzes.map((quiz: any) => {
                  const now = new Date();
                  const open = new Date(quiz.openingTime);
                  const close = new Date(quiz.closingTime);
                  const isOpen = quiz.isActive !== false && now >= open && now <= close;
                  const isUpcoming = quiz.isActive !== false && now < open;

                  return (
                    <div key={quiz.id} className="wls-card p-6 flex flex-col justify-between space-y-4">
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-3">
                          <h4 className="text-sm font-bold text-[var(--foreground)] leading-snug min-w-0 break-words">
                            {quiz.title}
                          </h4>
                          <span
                            className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full shrink-0 ${
                              isOpen
                                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                                : isUpcoming
                                ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800'
                                : 'bg-[var(--table-header)] text-[var(--muted-text)] border border-[var(--card-border)]'
                            }`}
                          >
                            {quiz.isActive === false ? 'Deactivated' : isOpen ? 'Active Exam' : isUpcoming ? 'Upcoming' : 'Closed'}
                          </span>
                        </div>

                        <div className="text-xs text-[var(--muted-text)] space-y-1">
                          <div className="flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-blue-500" />
                            <span>Opens: {new Date(quiz.openingTime).toLocaleString()}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-red-500" />
                            <span>Closes: {new Date(quiz.closingTime).toLocaleString()}</span>
                          </div>
                          {quiz.durationMinutes && (
                            <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium">
                              <Clock className="w-3.5 h-3.5" />
                              <span>Test Timer: {quiz.durationMinutes} mins</span>
                            </div>
                          )}
                          <div className="flex flex-wrap gap-1.5 mt-1">
                            {quiz.suspensionEnabled && (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 font-semibold">
                                Suspension: {quiz.suspensionMinutes}m
                              </span>
                            )}
                            {quiz.allowLateSubmission && (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800 font-semibold">
                                Late: +{quiz.lateSubmissionMinutes}m
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="pt-3.5 border-t border-[var(--card-border)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs font-semibold">
                        <span className="text-blue-500">
                          {quiz.questionsPerStudent && quiz.questionsPerStudent < (quiz.questions?.length || 0)
                            ? `${quiz.questionsPerStudent} / ${quiz.questions?.length} Questions (Random Draw)`
                            : `${quiz.questions?.length || 0} Questions`}{' '}
                          ({quiz.totalMarks} Marks)
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            onClick={() => setViewSubmissionsQuiz(quiz)}
                            className="text-[var(--muted-text)] hover:text-blue-500 underline-offset-2 hover:underline"
                            title="View submitted students"
                          >
                            {quiz._count?.attempts || 0} Submissions
                          </button>
                          <button
                            onClick={async () => {
                              const newActive = quiz.isActive === false;
                              try {
                                const res = await fetch('/api/trainer/quizzes', {
                                  method: 'PATCH',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({ quizId: quiz.id, isActive: newActive }),
                                });
                                const data = await res.json();
                                if (data.success) {
                                  setSuccess(data.message);
                                  fetchClassDetails(selectedClassId);
                                } else {
                                  setError(data.error || 'Failed to toggle quiz.');
                                }
                              } catch {
                                setError('Failed to toggle quiz.');
                              }
                            }}
                            className={'wls-btn-secondary py-1 px-2.5 text-[10px] font-semibold ' + (quiz.isActive === false ? 'text-emerald-600' : 'text-amber-600')}
                            title={quiz.isActive === false ? 'Activate quiz (start now)' : 'Deactivate quiz (stop now)'}
                          >
                            {quiz.isActive === false ? 'Activate' : 'Deactivate'}
                          </button>
                          <button
                            onClick={() => {
                              setChangeQQuiz(quiz);
                              setChangeQText('');
                              setChangeQParsed([]);
                              setChangeQError(null);
                              setChangeQFileName('');
                            }}
                            className="wls-btn-secondary py-1 px-2.5 text-[10px] font-semibold"
                            title="Replace quiz questions using text or Excel/CSV"
                          >
                            Change Qs
                          </button>
                          <button
                            onClick={() => {
                              setRescheduleQuiz(quiz);
                              const _o = new Date(quiz.openingTime); const _c = new Date(quiz.closingTime);
                              const _pad = (n: number) => String(n).padStart(2, '0');
                              setRescheduleOpening(_o.getFullYear() + '-' + _pad(_o.getMonth()+1) + '-' + _pad(_o.getDate()) + 'T' + _pad(_o.getHours()) + ':' + _pad(_o.getMinutes()));
                              setRescheduleClosing(_c.getFullYear() + '-' + _pad(_c.getMonth()+1) + '-' + _pad(_c.getDate()) + 'T' + _pad(_c.getHours()) + ':' + _pad(_c.getMinutes()));
                              setRescheduleDuration(quiz.durationMinutes ? String(quiz.durationMinutes) : '');
                              setRescheduleSuspensionEnabled(quiz.suspensionEnabled !== false);
                              setRescheduleSuspensionMinutes(String(quiz.suspensionMinutes ?? 5));
                              setRescheduleAllowLate(Boolean(quiz.allowLateSubmission));
                              setRescheduleLateMinutes(String(quiz.lateSubmissionMinutes ?? 0));
                            }}
                            className="wls-btn-secondary py-1 px-2.5 text-[10px] font-semibold"
                            title="Reschedule quiz and clear all previous attempts"
                          >
                            <RefreshCw className="w-3 h-3" /> Reschedule
                          </button>
                          <button
                            onClick={async () => {
                              setRetakeQuiz(quiz);
                              setRetakeStudentIds([]);
                              setRetakeStatus(null);
                              setRetakeExtendDeadline(false);
                              setRetakeDeadline(toLocalInputValue(new Date(Math.max(new Date(quiz.closingTime).getTime(), Date.now()) + 24 * 60 * 60 * 1000)));
                              // Fetch student status for this quiz
                              try {
                                const res = await fetch(`/api/trainer/quizzes/retake?quizId=${quiz.id}`);
                                const data = await res.json();
                                if (data.success) {
                                  setRetakeStatus({ attempts: data.attempts || {}, suspensions: data.suspensions || {}, extensions: data.extensions || {} });
                                }
                              } catch {
                                // ignore
                              }
                            }}
                            className="wls-btn-secondary py-1 px-2.5 text-[10px] font-semibold"
                            title="Allow specific students to retake this quiz, optionally with an extended deadline"
                          >
                            <RefreshCw className="w-3 h-3" /> Retake
                          </button>
                          <button
                            onClick={async () => {
                              if (!confirm(`Delete quiz "${quiz.title}" and all related data? This cannot be undone.`)) return;
                              try {
                                const res = await fetch('/api/trainer/quizzes/delete', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ quizId: quiz.id }),
                              });
                                const data = await res.json();
                                if (data.success) {
                                  setSuccess(data.message);
                                  fetchClassDetails(selectedClassId);
                                } else {
                                  setError(data.error || 'Failed to delete quiz.');
                                }
                              } catch {
                                setError('Failed to delete quiz.');
                              }
                            }}
                            className="wls-btn-secondary py-1 px-2.5 text-[10px] font-semibold text-red-500 hover:bg-red-500/10"
                            title="Delete quiz and all related data"
                          >
                            <Trash2 className="w-3 h-3" /> Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Create Quiz Modal with Text-to-MCQ Engine */}
            {showQuizModal && (
              <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-start justify-center p-4 overflow-y-auto">
                <div className="wls-card max-w-3xl w-full p-6 sm:p-7 space-y-5 shadow-2xl my-8">
                  <div className="flex items-center justify-between pb-3.5 border-b border-[var(--card-border)]">
                    <div>
                      <h3 className="text-base font-bold text-[var(--foreground)] flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-blue-500" /> Text-to-MCQ Quiz Engine
                      </h3>
                      <p className="text-xs text-[var(--muted-text)] mt-0.5">
                        Paste questions in any numbered format — parser auto-detects options &amp; answers
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => { setShowQuizModal(false); setParseError(null); }}
                      className="text-[var(--muted-text)] hover:text-[var(--foreground)] p-1.5 rounded-lg"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <form onSubmit={handleCreateQuiz} className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
                      <div className="sm:col-span-2">
                        <label className="text-xs font-semibold text-[var(--foreground)]">Quiz Title *</label>
                        <input
                          type="text"
                          placeholder="e.g. Week 3 — Database Design MCQ"
                          value={quizTitle}
                          onChange={(e) => setQuizTitle(e.target.value)}
                          className="wls-input w-full mt-1.5 text-xs"
                          required
                        />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-[var(--foreground)]">
                          Questions / Student
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={parsedQuestions.length || undefined}
                          placeholder={parsedQuestions.length > 0 ? `All (${parsedQuestions.length})` : 'All (Random)'}
                          value={questionsToDraw}
                          onChange={(e) => setQuestionsToDraw(e.target.value)}
                          className="wls-input w-full mt-1.5 text-xs"
                          title="Leave blank to give all questions, or enter a number to randomly select that many MCQs per student"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-[var(--foreground)]">Marks / Question</label>
                        <input
                          type="number"
                          min={1}
                          max={100}
                          value={marksPerQuestion}
                          onChange={(e) => setMarksPerQuestion(Number(e.target.value) || 1)}
                          className="wls-input w-full mt-1.5 text-xs"
                        />
                      </div>
                    </div>
                    {parsedQuestions.length > 0 && (
                      <p className="text-[11px] text-[var(--muted-text)] -mt-2">
                        {questionsToDraw.trim() && Number(questionsToDraw) > 0 && Number(questionsToDraw) < parsedQuestions.length
                          ? `🎲 Random Draw Active: Each student will receive ${Number(questionsToDraw)} randomly selected MCQs out of the ${parsedQuestions.length}-question pool.`
                          : `All ${parsedQuestions.length} MCQs will be served to every student. Enter a smaller number in "Questions / Student" to draw randomly.`}
                      </p>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                      <div>
                        <label className="text-xs font-semibold text-[var(--foreground)]">Opening Time *</label>
                        <input
                          type="datetime-local"
                          value={openingTime}
                          onChange={(e) => setOpeningTime(e.target.value)}
                          className="wls-input w-full mt-1.5 text-xs"
                          required
                        />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-[var(--foreground)]">Closing Time *</label>
                        <input
                          type="datetime-local"
                          value={closingTime}
                          onChange={(e) => setClosingTime(e.target.value)}
                          className="wls-input w-full mt-1.5 text-xs"
                          required
                        />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-[var(--foreground)]">Test Duration (Mins)</label>
                        <input
                          type="number"
                          min={1}
                          max={600}
                          placeholder="e.g. 30 (blank = until close)"
                          value={durationMinutes}
                          onChange={(e) => setDurationMinutes(e.target.value)}
                          className="wls-input w-full mt-1.5 text-xs"
                        />
                      </div>
                    </div>

                    {/* Quiz Features */}
                    <div className="p-4 rounded-xl bg-[var(--table-header)] border border-[var(--card-border)] space-y-4">
                      <h4 className="text-xs font-bold text-[var(--foreground)]">Quiz Features</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {/* Suspension Feature */}
                        <div className="space-y-2">
                          <label className="flex items-center gap-2 text-xs font-semibold text-[var(--foreground)] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={suspensionEnabled}
                              onChange={(e) => setSuspensionEnabled(e.target.checked)}
                              className="w-4 h-4 text-blue-600 rounded"
                            />
                            Enable Suspension (Tab Switch)
                          </label>
                          {suspensionEnabled && (
                            <div>
                              <label className="text-[11px] text-[var(--muted-text)]">Base Suspension (mins)</label>
                              <input
                                type="number"
                                min={1}
                                max={60}
                                value={suspensionMinutes}
                                onChange={(e) => setSuspensionMinutes(e.target.value)}
                                className="wls-input w-full mt-1 text-xs"
                              />
                            </div>
                          )}
                        </div>
                        {/* Late Submission Feature */}
                        <div className="space-y-2">
                          <label className="flex items-center gap-2 text-xs font-semibold text-[var(--foreground)] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={allowLateSubmission}
                              onChange={(e) => setAllowLateSubmission(e.target.checked)}
                              className="w-4 h-4 text-blue-600 rounded"
                            />
                            Allow Late Submission
                          </label>
                          {allowLateSubmission && (
                            <div>
                              <label className="text-[11px] text-[var(--muted-text)]">Grace Minutes After Close</label>
                              <input
                                type="number"
                                min={0}
                                max={120}
                                value={lateSubmissionMinutes}
                                onChange={(e) => setLateSubmissionMinutes(e.target.value)}
                                className="wls-input w-full mt-1 text-xs"
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Input Mode Toggle */}
                    <div className="flex rounded-xl overflow-hidden border border-[var(--card-border)] text-xs font-semibold">
                      <button
                        type="button"
                        onClick={() => {
                          setQuizInputMode('text');
                          setParseError(null);
                          setParsedQuestions(parseRawTextToQuestions(quizTextPrompt));
                        }}
                        className={`flex-1 py-2.5 flex items-center justify-center gap-1.5 transition-colors ${
                          quizInputMode === 'text'
                            ? 'bg-blue-600 text-white'
                            : 'bg-[var(--card-bg)] text-[var(--muted-text)] hover:bg-[var(--table-header)]'
                        }`}
                      >
                        <FileText className="w-3.5 h-3.5" /> Paste Raw Text
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setQuizInputMode('excel');
                          setParseError(null);
                          setParsedQuestions([]);
                          setQuizExcelFileName('');
                        }}
                        className={`flex-1 py-2.5 flex items-center justify-center gap-1.5 transition-colors border-l border-[var(--card-border)] ${
                          quizInputMode === 'excel'
                            ? 'bg-blue-600 text-white'
                            : 'bg-[var(--card-bg)] text-[var(--muted-text)] hover:bg-[var(--table-header)]'
                        }`}
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5" /> Upload Excel / CSV
                      </button>
                    </div>

                    {quizInputMode === 'text' ? (
                      <>
                        <div className="p-3.5 rounded-xl bg-[var(--table-header)] border border-[var(--card-border)] text-[11px] font-mono text-[var(--muted-text)] leading-relaxed">
                          <p className="font-semibold text-[var(--foreground)] font-sans mb-1.5">Accepted format (blank lines between Qs optional):</p>
                          <p>1. Question text &nbsp;<span className="opacity-50">or</span>&nbsp; Q1) Question text</p>
                          <p>A) Option &nbsp;<span className="opacity-50">or</span>&nbsp; A. Option &nbsp;<span className="opacity-50">or</span>&nbsp; A- Option</p>
                          <p>B) Option &nbsp; C) Option &nbsp; D) Option</p>
                          <p>Answer: A &nbsp;<span className="opacity-50">or</span>&nbsp; Ans: B &nbsp;<span className="opacity-50">or</span>&nbsp; Correct: C</p>
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <label className="text-xs font-semibold text-[var(--foreground)]">
                              Paste Bulk MCQ Questions (any amount)
                            </label>
                            <span className={`text-[11px] font-bold font-mono px-2 py-0.5 rounded-lg ${
                              parsedQuestions.length > 0
                                ? 'bg-emerald-500/15 text-emerald-500'
                                : 'bg-[var(--table-header)] text-[var(--muted-text)]'
                            }`}>
                              {parsedQuestions.length} detected
                            </span>
                          </div>
                          <textarea
                            rows={10}
                            placeholder={`1. What is ACID in databases?\nA) Atomicity, Consistency, Isolation, Durability\nB) Automated Code Integration Deployment\nC) Advanced Cloud Infrastructure Design\nD) Asynchronous Cache Index Directory\nAnswer: A\n\n2. Which clause guarantees atomicity?\nA) COMMIT / ROLLBACK\nB) SELECT DISTINCT\nC) GROUP BY\nD) DROP INDEX\nAns: A`}
                            value={quizTextPrompt}
                            onChange={handleTextPromptChange}
                            className="wls-input w-full font-mono text-xs leading-relaxed resize-y"
                            style={{ minHeight: '200px' }}
                          />
                        </div>
                      </>
                    ) : (
                      <div className="space-y-4">
                        {/* Excel Guidelines + Sample Template Download */}
                        <div className="p-4 rounded-xl bg-[var(--table-header)] border border-[var(--card-border)] space-y-3">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                              <p className="text-xs font-bold text-[var(--foreground)]">
                                Excel / CSV MCQ Format &amp; Guidelines
                              </p>
                              <p className="text-[11px] text-[var(--muted-text)] mt-0.5">
                                Row 1 must contain column headers. Upload any number of MCQs.
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={downloadSampleMcqExcel}
                              className="wls-btn-secondary py-2 px-3.5 text-xs font-semibold shrink-0"
                            >
                              <Download className="w-3.5 h-3.5 text-blue-500" />
                              Sample Excel (.xlsx)
                            </button>
                          </div>

                          <div className="text-[11px] font-mono bg-[var(--card-bg)] border border-[var(--card-border)] rounded-lg p-3 space-y-1 text-[var(--muted-text)]">
                            <p className="text-blue-500 font-semibold">
                              question | option_a | option_b | option_c | option_d | correct_option | marks
                            </p>
                            <p>
                              • <strong className="text-[var(--foreground)]">Required:</strong> question, option_a, option_b, correct_option
                            </p>
                            <p>
                              • <strong className="text-[var(--foreground)]">Optional:</strong> option_c, option_d, marks (default: 1)
                            </p>
                            <p>
                              • <strong className="text-[var(--foreground)]">correct_option:</strong> A, B, C, D (or 1-4, or exact option text)
                            </p>
                          </div>
                        </div>

                        {/* Excel Dropzone */}
                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <label className="text-xs font-semibold text-[var(--foreground)]">
                              Upload MCQ Excel or CSV File
                            </label>
                            <span className={`text-[11px] font-bold font-mono px-2 py-0.5 rounded-lg ${
                              parsedQuestions.length > 0
                                ? 'bg-emerald-500/15 text-emerald-500'
                                : 'bg-[var(--table-header)] text-[var(--muted-text)]'
                            }`}>
                              {parsedQuestions.length} parsed
                            </span>
                          </div>
                          <label className="flex flex-col items-center justify-center border-2 border-dashed border-[var(--card-border)] hover:border-blue-500/60 rounded-2xl p-7 cursor-pointer transition-colors bg-[var(--table-row-hover)]">
                            {parsingExcel ? (
                              <>
                                <Loader2 className="w-8 h-8 animate-spin text-blue-500 mb-2" />
                                <span className="text-xs font-semibold text-[var(--foreground)]">
                                  Parsing {quizExcelFileName}...
                                </span>
                              </>
                            ) : (
                              <>
                                <Upload className="w-8 h-8 text-[var(--muted-text)] mb-2" />
                                <span className="text-xs font-semibold text-[var(--foreground)]">
                                  {quizExcelFileName || 'Click to select .xlsx or .csv MCQ file'}
                                </span>
                                <span className="text-[11px] text-[var(--muted-text)] mt-1">
                                  Supports Excel Workbook (.xlsx) and UTF-8 CSV (.csv)
                                </span>
                              </>
                            )}
                            <input
                              type="file"
                              accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
                              onChange={handleQuizExcelUpload}
                              className="hidden"
                            />
                          </label>
                        </div>
                      </div>
                    )}

                    {parseError && (
                      <p className="text-[11px] text-red-500 flex items-center gap-1.5 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {parseError}
                      </p>
                    )}

                    {parsedQuestions.length > 0 && (
                      <div className="rounded-xl border border-[var(--card-border)] overflow-hidden">
                        <div className="flex items-center justify-between px-4 py-2.5 bg-[var(--table-header)]">
                          <span className="text-xs font-bold text-[var(--foreground)] flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                            {parsedQuestions.length} question{parsedQuestions.length !== 1 ? 's' : ''} ·{' '}
                            {parsedQuestions.reduce(
                              (sum, q) => sum + (quizInputMode === 'excel' ? (q.marks || marksPerQuestion) : marksPerQuestion),
                              0
                            )}{' '}
                            total marks
                          </span>
                          <span className="text-[11px] text-[var(--muted-text)]">Click option to change answer · X to remove</span>
                        </div>
                        <div className="max-h-72 overflow-y-auto divide-y divide-[var(--card-border)]">
                          {parsedQuestions.map((pq: any, idx: number) => (
                            <div key={idx} className="p-3.5 bg-[var(--card-bg)] text-xs">
                              <div className="flex items-start justify-between gap-2 mb-2">
                                <span className="font-semibold text-blue-500 shrink-0">Q{idx + 1}.</span>
                                <div className="flex-1 text-[var(--foreground)] font-medium leading-snug min-w-0">
                                  <FormattedContent text={pq.questionText} />
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveQuestion(idx)}
                                  className="shrink-0 text-red-400 hover:text-red-600 p-0.5 rounded"
                                  title="Remove question"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                                {pq.options.map((opt: string, oIdx: number) => (
                                  <button
                                    key={oIdx}
                                    type="button"
                                    onClick={() => handleCorrectOptionChange(idx, oIdx)}
                                    className={`text-left px-2.5 py-1.5 rounded-lg border text-[11px] flex items-center gap-1.5 transition-colors ${
                                      pq.correctOption === oIdx
                                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-600 dark:text-emerald-400 font-semibold'
                                        : 'border-[var(--card-border)] text-[var(--muted-text)] hover:border-blue-400/50 hover:text-[var(--foreground)]'
                                    }`}
                                  >
                                    <span className="font-bold shrink-0">{String.fromCharCode(65 + oIdx)}.</span>
                                    <span className="truncate">{opt}</span>
                                    {pq.correctOption === oIdx && <span className="ml-auto shrink-0 text-emerald-500">✓</span>}
                                  </button>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="pt-1 flex justify-end gap-2.5">
                      <button
                        type="button"
                        onClick={() => { setShowQuizModal(false); setParseError(null); }}
                        className="wls-btn-secondary py-2 px-4 text-xs font-semibold"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={creatingQuiz || parsedQuestions.length === 0 || !quizTitle.trim() || !openingTime || !closingTime}
                        className="wls-btn-primary py-2 px-5 text-xs font-semibold shadow-md"
                      >
                        {creatingQuiz ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                        Save &amp; Schedule Quiz
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

          </div>
        )}

{/* Reschedule Quiz Modal */}
        {rescheduleQuiz && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="wls-card max-w-md w-full p-6 sm:p-7 space-y-5 shadow-2xl">
              <div className="flex items-center justify-between pb-3.5 border-b border-[var(--card-border)]">
                <div>
                  <h3 className="text-base font-bold text-[var(--foreground)] flex items-center gap-2">
                    <RefreshCw className="w-5 h-5 text-blue-500" /> Reschedule Quiz
                  </h3>
                  <p className="text-xs text-[var(--muted-text)] mt-0.5">
                    {rescheduleQuiz.title}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => { setRescheduleQuiz(null); setError(null); }}
                  className="text-[var(--muted-text)] hover:text-[var(--foreground)] p-1.5 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-700 dark:text-amber-300">
                <strong>Warning:</strong> Rescheduling will delete all previous student attempts and marks for this quiz. Students will need to retake the exam.
              </div>

              <form onSubmit={handleRescheduleQuiz} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="text-xs font-semibold text-[var(--foreground)]">New Opening Time *</label>
                    <input
                      type="datetime-local"
                      value={rescheduleOpening}
                      onChange={(e) => setRescheduleOpening(e.target.value)}
                      className="wls-input w-full mt-1.5 text-xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[var(--foreground)]">New Closing Time *</label>
                    <input
                      type="datetime-local"
                      value={rescheduleClosing}
                      onChange={(e) => setRescheduleClosing(e.target.value)}
                      className="wls-input w-full mt-1.5 text-xs"
                      required
                    />
                  </div>
                </div>
<div>
                    <label className="text-xs font-semibold text-[var(--foreground)]">Test Duration (Mins)</label>
                    <input
                      type="number"
                      min={1}
                      max={600}
                      placeholder="Leave blank for closing-time limit"
                      value={rescheduleDuration}
                      onChange={(e) => setRescheduleDuration(e.target.value)}
                      className="wls-input w-full mt-1.5 text-xs"
                    />
                  </div>

                  {/* Quiz Features */}
                  <div className="p-4 rounded-xl bg-[var(--table-header)] border border-[var(--card-border)] space-y-4">
                    <h4 className="text-xs font-bold text-[var(--foreground)]">Quiz Features</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="flex items-center gap-2 text-xs font-semibold text-[var(--foreground)] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={rescheduleSuspensionEnabled}
                            onChange={(e) => setRescheduleSuspensionEnabled(e.target.checked)}
                            className="w-4 h-4 text-blue-600 rounded"
                          />
                          Enable Suspension
                        </label>
                        {rescheduleSuspensionEnabled && (
                          <div>
                            <label className="text-[11px] text-[var(--muted-text)]">Base Suspension (mins)</label>
                            <input
                              type="number"
                              min={1}
                              max={60}
                              value={rescheduleSuspensionMinutes}
                              onChange={(e) => setRescheduleSuspensionMinutes(e.target.value)}
                              className="wls-input w-full mt-1 text-xs"
                            />
                          </div>
                        )}
                      </div>
                      <div className="space-y-2">
                        <label className="flex items-center gap-2 text-xs font-semibold text-[var(--foreground)] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={rescheduleAllowLate}
                            onChange={(e) => setRescheduleAllowLate(e.target.checked)}
                            className="w-4 h-4 text-blue-600 rounded"
                          />
                          Allow Late Submission
                        </label>
                        {rescheduleAllowLate && (
                          <div>
                            <label className="text-[11px] text-[var(--muted-text)]">Grace Minutes After Close</label>
                            <input
                              type="number"
                              min={0}
                              max={120}
                              value={rescheduleLateMinutes}
                              onChange={(e) => setRescheduleLateMinutes(e.target.value)}
                              className="wls-input w-full mt-1 text-xs"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => { setRescheduleQuiz(null); setError(null); }}
                    className="wls-btn-secondary py-2 px-4 text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={rescheduling}
                    className="wls-btn-primary py-2 px-4 text-xs font-semibold shadow-md"
                  >
                    {rescheduling ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                    {rescheduling ? 'Rescheduling...' : 'Confirm Reschedule'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Change Questions Modal */}
        {changeQQuiz && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="wls-card max-w-2xl w-full p-6 sm:p-7 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-3.5 border-b border-[var(--card-border)]">
                <div>
                  <h3 className="text-base font-bold text-[var(--foreground)] flex items-center gap-2">
                    Change Questions
                  </h3>
                  <p className="text-xs text-[var(--muted-text)] mt-0.5">{changeQQuiz.title}</p>
                </div>
                <button onClick={() => { setChangeQQuiz(null); setChangeQError(null); }} className="p-1.5 rounded-lg hover:bg-[var(--card-border)] text-[var(--muted-text)]">X</button>
              </div>

              <div className="space-y-3">
                <label className="text-xs font-semibold text-[var(--foreground)]">Paste questions (text format) or upload Excel/CSV</label>
                <textarea
                  value={changeQText}
                  onChange={(e) => { setChangeQText(e.target.value); const p = parseRawTextToQuestions(e.target.value); setChangeQParsed(p); setChangeQError(p.length === 0 && e.target.value.trim().length > 20 ? 'No questions detected.' : null); }}
                  className="wls-input w-full text-xs font-mono"
                  rows={6}
                  placeholder="1. Question text&#10;A. Option A&#10;B. Option B&#10;Answer: A"
                />
                <div className="flex items-center gap-3">
                  <label className="wls-btn-secondary py-2 px-3 text-xs font-semibold cursor-pointer">
                    Upload Excel/CSV
                    <input type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={async (e) => {
                      const file = e.target.files?.[0]; if (!file) return;
                      setChangeQFileName(file.name);
                      setChangingQ(true); setChangeQError(null);
                      try {
                        const fd = new FormData(); fd.append('file', file);
                        const r = await fetch('/api/trainer/quizzes/parse-excel', { method: 'POST', body: fd });
                        const d = await r.json();
                        if (!r.ok) throw new Error(d.error || 'Parse failed');
                        setChangeQParsed(d.questions || []);
                      } catch (err: any) { setChangeQError(err.message || 'Parse failed'); }
                      finally { setChangingQ(false); }
                    }} />
                  </label>
                  {changeQFileName && <span className="text-[11px] text-[var(--muted-text)]">{changeQFileName}</span>}
                  {changingQ && <Loader2 className="w-4 h-4 animate-spin text-blue-500" />}
                </div>
                {changeQError && <p className="text-xs text-red-500">{changeQError}</p>}
                {changeQParsed.length > 0 && (
                  <p className="text-xs text-emerald-600 font-semibold">{changeQParsed.length} questions parsed.</p>
                )}
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button type="button" onClick={() => { setChangeQQuiz(null); setChangeQError(null); }} className="wls-btn-secondary py-2 px-4 text-xs font-semibold">Cancel</button>
                <button
                  type="button"
                  disabled={changingQ || changeQParsed.length === 0}
                  onClick={async () => {
                    if (changeQParsed.length === 0) return;
                    setChangingQ(true); setChangeQError(null);
                    try {
                      const res = await fetch('/api/trainer/quizzes', {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ quizId: changeQQuiz.id, questions: changeQParsed }),
                      });
                      const data = await res.json();
                      if (!data.success) throw new Error(data.error || 'Failed to update questions');
                      setSuccess(data.message || 'Questions updated.');
                      setChangeQQuiz(null);
                      fetchClassDetails(selectedClassId);
                    } catch (err: any) { setChangeQError(err.message || 'Failed to update questions.'); }
                    finally { setChangingQ(false); }
                  }}
                  className="wls-btn-primary py-2 px-4 text-xs font-semibold shadow-md"
                >
                  {changingQ ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  {changingQ ? 'Updating...' : 'Update Questions'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Submissions Modal */}
        {viewSubmissionsQuiz && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="wls-card max-w-2xl w-full p-6 sm:p-7 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-3.5 border-b border-[var(--card-border)]">
                <div>
                  <h3 className="text-base font-bold text-[var(--foreground)] flex items-center gap-2">
                    Submissions
                  </h3>
                  <p className="text-xs text-[var(--muted-text)] mt-0.5">{viewSubmissionsQuiz.title}</p>
                </div>
                <button onClick={() => setViewSubmissionsQuiz(null)} className="p-1.5 rounded-lg hover:bg-[var(--card-border)] text-[var(--muted-text)]">X</button>
              </div>

              {(viewSubmissionsQuiz.attempts || []).length === 0 ? (
                <p className="text-sm text-[var(--muted-text)] text-center py-6">No submissions yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-[var(--card-border)] text-[var(--muted-text)]">
                        <th className="text-left py-2 px-3 font-semibold">Name</th>
                        <th className="text-left py-2 px-3 font-semibold">ID</th>
                        <th className="text-right py-2 px-3 font-semibold">Marks</th>
                        <th className="text-right py-2 px-3 font-semibold">%</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(viewSubmissionsQuiz.attempts || []).map((a: any) => {
                        const pct = viewSubmissionsQuiz.totalMarks ? Math.round((a.score / viewSubmissionsQuiz.totalMarks) * 100) : 0;
                        return (
                          <tr key={a.id} className="border-b border-[var(--card-border)]">
                            <td className="py-2 px-3 font-medium text-[var(--foreground)]">{a.student?.name || '-'}</td>
                            <td className="py-2 px-3 text-[var(--muted-text)]">{a.student?.registrationId || a.student?.id}</td>
                            <td className="py-2 px-3 text-right font-bold text-blue-500">{a.score} / {viewSubmissionsQuiz.totalMarks}</td>
                            <td className="py-2 px-3 text-right text-[var(--muted-text)]">{pct}%</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="pt-2 flex justify-end">
                <button type="button" onClick={() => setViewSubmissionsQuiz(null)} className="wls-btn-secondary py-2 px-4 text-xs font-semibold">Close</button>
              </div>
            </div>
          </div>
        )}



{/* Retake Quiz Modal */}
        {retakeQuiz && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="wls-card max-w-lg w-full p-6 sm:p-7 space-y-5 shadow-2xl max-h-[80vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-3.5 border-b border-[var(--card-border)]">
                <div>
                  <h3 className="text-base font-bold text-[var(--foreground)] flex items-center gap-2">
                    <RefreshCw className="w-5 h-5 text-blue-500" /> Enable Retake
                  </h3>
                  <p className="text-xs text-[var(--muted-text)] mt-0.5">
                    {retakeQuiz.title}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => { setRetakeQuiz(null); setRetakeStudentIds([]); setRetakeSearch(''); setRetakeExtendDeadline(false); setRetakeDeadline(''); setError(null); }}
                  className="text-[var(--muted-text)] hover:text-[var(--foreground)] p-1.5 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-700 dark:text-amber-300">
                <strong>Warning:</strong> This will delete the selected students' previous attempts and suspensions, allowing them to retake the quiz. If you also extend their deadline below, those students can start and submit after the original deadline has passed.
              </div>

              <form onSubmit={handleRetakeQuiz} className="space-y-4">
                <div className="p-3.5 rounded-xl border border-[var(--card-border)] bg-[var(--table-header)] space-y-3">
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={retakeExtendDeadline}
                      onChange={(e) => setRetakeExtendDeadline(e.target.checked)}
                      className="w-4 h-4 rounded border-[var(--card-border)] text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-xs font-semibold text-[var(--foreground)]">Extend deadline for selected students</span>
                  </label>
                  <p className="text-[11px] text-[var(--muted-text)]">
                    Original deadline: <span className="font-semibold text-[var(--foreground)]">{new Date(retakeQuiz.closingTime).toLocaleString()}</span>. Only the selected students get the extra time; everyone else keeps the original deadline.
                  </p>
                  {retakeExtendDeadline && (
                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-[var(--foreground)] block">New Deadline for Selected Students *</label>
                      <input
                        type="datetime-local"
                        value={retakeDeadline}
                        onChange={(e) => setRetakeDeadline(e.target.value)}
                        className="wls-input w-full text-xs"
                        required
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] text-[var(--muted-text)] font-semibold">Quick:</span>
                        {[
                          { label: '+1 hour', hours: 1 },
                          { label: '+6 hours', hours: 6 },
                          { label: '+24 hours', hours: 24 },
                          { label: '+2 days', hours: 48 },
                        ].map((preset) => (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => handleRetakeDeadlinePreset(preset.hours)}
                            className="wls-btn-secondary py-1 px-2.5 text-[10px] font-semibold"
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                      {retakeDeadline && (
                        <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
                          Selected students can submit until: {new Date(retakeDeadline).toLocaleString()}
                        </p>
                      )}
                      {new Date(retakeQuiz.closingTime).getTime() < Date.now() && (
                        <p className="text-[11px] text-amber-600 dark:text-amber-400">
                          The original deadline has already passed. Without an extension these students would not be able to enter the quiz.
                        </p>
                      )}
                    </div>
                  )}
                </div>
<div>
                  <label className="text-xs font-semibold text-[var(--foreground)] mb-2 block">
                    Select Students ({retakeStudentIds.length} selected)
                  </label>
                  {/* Search input */}
                  <div className="relative mb-2">
                    <input
                      type="text"
                      value={retakeSearch}
                      onChange={(e) => setRetakeSearch(e.target.value)}
                      placeholder="Search by name, reg ID, or email..."
                      className="wls-input w-full text-xs py-2 pl-8"
                    />
                    <Search className="w-3.5 h-3.5 text-[var(--muted-text)] absolute left-2.5 top-1/2 -translate-y-1/2" />
                  </div>
                  <div className="max-h-60 overflow-y-auto space-y-1.5 border border-[var(--card-border)] rounded-xl p-3">
                    {classStudents
                      .filter((s: any) => {
                        if (!retakeSearch.trim()) return true;
                        const q = retakeSearch.toLowerCase();
                        return (
                          (s.name || '').toLowerCase().includes(q) ||
                          (s.registrationId || '').toLowerCase().includes(q) ||
                          (s.email || '').toLowerCase().includes(q)
                        );
                      })
                      .map((s: any) => {
                      const isSelected = retakeStudentIds.includes(s.id);
                      return (
                        <label
                          key={s.id}
                          className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-colors ${
                            isSelected ? 'bg-blue-500/10' : 'hover:bg-[var(--table-row-hover)]'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => {
                              setRetakeStudentIds((prev) =>
                                isSelected ? prev.filter((id) => id !== s.id) : [...prev, s.id]
                              );
                            }}
                            className="w-4 h-4 rounded border-[var(--card-border)] text-blue-600 focus:ring-blue-500"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-[var(--foreground)] truncate">{s.name}</p>
                            <p className="text-[10px] text-[var(--muted-text)]">{s.registrationId || s.email}</p>
                            {/* Show attempt/suspension status */}
                            {retakeStatus?.attempts[s.id] && (
                              <p className="text-[10px] text-blue-500 mt-0.5">
                                Score: {retakeStatus.attempts[s.id].score} | Submitted: {retakeStatus.attempts[s.id].submittedAt ? new Date(retakeStatus.attempts[s.id].submittedAt).toLocaleDateString() : 'In progress'}
                              </p>
                            )}
                            {retakeStatus?.suspensions[s.id] && (
                              <p className="text-[10px] text-red-500 mt-0.5">
                                Suspended: {retakeStatus.suspensions[s.id].suspensionLevel}x | Violations: {retakeStatus.suspensions[s.id].violationCount}
                                {retakeStatus.suspensions[s.id].suspendedUntil && ` | Until: ${new Date(retakeStatus.suspensions[s.id].suspendedUntil).toLocaleString()}`}
                              </p>
                            )}
                            {retakeStatus?.extensions?.[s.id] && (
                              <p className="text-[10px] text-amber-500 mt-0.5">
                                Extended deadline: {new Date(retakeStatus.extensions[s.id].extendedDeadline).toLocaleString()}
                              </p>
                            )}
                            {!retakeStatus?.attempts[s.id] && !retakeStatus?.suspensions[s.id] && retakeStatus && (
                              <p className="text-[10px] text-emerald-500 mt-0.5">No attempt yet</p>
                            )}
                          </div>
                        </label>
                      );
                    })}
                    {classStudents.filter((s: any) => {
                      if (!retakeSearch.trim()) return true;
                      const q = retakeSearch.toLowerCase();
                      return (
                        (s.name || '').toLowerCase().includes(q) ||
                        (s.registrationId || '').toLowerCase().includes(q) ||
                        (s.email || '').toLowerCase().includes(q)
                      );
                    }).length === 0 && (
                      <p className="text-xs text-[var(--muted-text)] text-center py-4">No students found.</p>
                    )}
                  </div>
                </div>

                <div className="flex justify-between items-center pt-2">
                  <button
                    type="button"
                    onClick={() => setRetakeStudentIds(classStudents.map((s: any) => s.id))}
                    className="text-xs text-blue-500 hover:text-blue-700 font-semibold"
                  >
                    Select All
                  </button>
                  <div className="flex gap-2">
                    <button
                      type="button"
onClick={() => { setRetakeQuiz(null); setRetakeStudentIds([]); setRetakeSearch(''); setRetakeExtendDeadline(false); setRetakeDeadline(''); setError(null); }}
                      className="wls-btn-secondary py-2 px-4 text-xs font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={retaking || retakeStudentIds.length === 0}
                      className="wls-btn-primary py-2 px-4 text-xs font-semibold shadow-md"
                    >
                      {retaking ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                      {retaking ? 'Enabling...' : retakeExtendDeadline ? `Enable Retake + Extend (${retakeStudentIds.length})` : `Enable Retake (${retakeStudentIds.length})`}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}

{/* Reschedule Assignment Modal */}
        {rescheduleAssignment && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="wls-card max-w-lg w-full p-6 sm:p-7 space-y-5 shadow-2xl">
              <div className="flex items-center justify-between pb-3.5 border-b border-[var(--card-border)]">
                <div>
                  <h3 className="text-base font-bold text-[var(--foreground)] flex items-center gap-2">
                    <RefreshCw className="w-5 h-5 text-blue-500" /> Reschedule Assignment
                  </h3>
                  <p className="text-xs text-[var(--muted-text)] mt-0.5">{rescheduleAssignment.title}</p>
                </div>
                <button
                  type="button"
                  onClick={() => { setRescheduleAssignment(null); setRescheduleAssignmentDeadline(''); setError(null); }}
                  className="text-[var(--muted-text)] hover:text-[var(--foreground)] p-1.5 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-700 dark:text-amber-300">
                <strong>Warning:</strong> Rescheduling clears all previous student submissions for this assignment.
              </div>

              <form onSubmit={handleRescheduleAssignment} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-[var(--foreground)] mb-1.5 block">Current Deadline</label>
                  <p className="text-xs text-[var(--muted-text)]">{new Date(rescheduleAssignment.deadline).toLocaleString()}</p>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[var(--foreground)] mb-1.5 block">New Deadline *</label>
                  <input
                    type="datetime-local"
                    value={rescheduleAssignmentDeadline}
                    onChange={(e) => setRescheduleAssignmentDeadline(e.target.value)}
                    className="wls-input w-full text-xs"
                    required
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => { setRescheduleAssignment(null); setRescheduleAssignmentDeadline(''); setError(null); }}
                    className="wls-btn-secondary py-2 px-4 text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={reschedulingAssignment || !rescheduleAssignmentDeadline}
                    className="wls-btn-primary py-2 px-4 text-xs font-semibold shadow-md"
                  >
                    {reschedulingAssignment ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                    {reschedulingAssignment ? 'Rescheduling...' : 'Reschedule'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

{/* Assignment Retake Modal */}
        {retakeAssignment && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="wls-card max-w-lg w-full p-6 sm:p-7 space-y-5 shadow-2xl max-h-[80vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-3.5 border-b border-[var(--card-border)]">
                <div>
                  <h3 className="text-base font-bold text-[var(--foreground)] flex items-center gap-2">
                    <RefreshCw className="w-5 h-5 text-blue-500" /> Enable Assignment Retake
                  </h3>
                  <p className="text-xs text-[var(--muted-text)] mt-0.5">{retakeAssignment.title}</p>
                </div>
                <button
                  type="button"
                  onClick={() => { setRetakeAssignment(null); setRetakeAssignmentStudentIds([]); setRetakeAssignmentSearch(''); setError(null); }}
                  className="text-[var(--muted-text)] hover:text-[var(--foreground)] p-1.5 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-700 dark:text-amber-300">
                <strong>Warning:</strong> This will delete selected students' submissions, allowing them to resubmit.
              </div>

              <form onSubmit={handleRetakeAssignment} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-[var(--foreground)] mb-2 block">
                    Select Students ({retakeAssignmentStudentIds.length} selected)
                  </label>
                  <div className="relative mb-2">
                    <input
                      type="text"
                      value={retakeAssignmentSearch}
                      onChange={(e) => setRetakeAssignmentSearch(e.target.value)}
                      placeholder="Search by name, reg ID, or email..."
                      className="wls-input w-full text-xs py-2 pl-8"
                    />
                    <Search className="w-3.5 h-3.5 text-[var(--muted-text)] absolute left-2.5 top-1/2 -translate-y-1/2" />
                  </div>
                  <div className="max-h-60 overflow-y-auto space-y-1.5 border border-[var(--card-border)] rounded-xl p-3">
                    {classStudents
                      .filter((s: any) => {
                        if (!retakeAssignmentSearch.trim()) return true;
                        const q = retakeAssignmentSearch.toLowerCase();
                        return (
                          (s.name || '').toLowerCase().includes(q) ||
                          (s.registrationId || '').toLowerCase().includes(q) ||
                          (s.email || '').toLowerCase().includes(q)
                        );
                      })
                      .map((s: any) => {
                        const isSelected = retakeAssignmentStudentIds.includes(s.id);
                        const sub = retakeAssignmentStatus?.[s.id];
                        return (
                          <label
                            key={s.id}
                            className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-colors ${
                              isSelected ? 'bg-blue-500/10' : 'hover:bg-[var(--table-row-hover)]'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => {
                                setRetakeAssignmentStudentIds((prev) =>
                                  isSelected ? prev.filter((id) => id !== s.id) : [...prev, s.id]
                                );
                              }}
                              className="w-4 h-4 rounded border-[var(--card-border)] text-blue-600 focus:ring-blue-500"
                            />
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-semibold text-[var(--foreground)] truncate">{s.name}</p>
                              <p className="text-[10px] text-[var(--muted-text)]">{s.registrationId || s.email}</p>
                              {sub && (
                                <p className="text-[10px] text-blue-500 mt-0.5">
                                  Submitted: {new Date(sub.submittedAt).toLocaleDateString()} | Score: {sub.obtainedMarks ?? 'Not graded'}
                                </p>
                              )}
                              {!sub && retakeAssignmentStatus && (
                                <p className="text-[10px] text-emerald-500 mt-0.5">Not submitted</p>
                              )}
                            </div>
                          </label>
                        );
                      })}
                    {classStudents.filter((s: any) => {
                      if (!retakeAssignmentSearch.trim()) return true;
                      const q = retakeAssignmentSearch.toLowerCase();
                      return (
                        (s.name || '').toLowerCase().includes(q) ||
                        (s.registrationId || '').toLowerCase().includes(q) ||
                        (s.email || '').toLowerCase().includes(q)
                      );
                    }).length === 0 && (
                      <p className="text-xs text-[var(--muted-text)] text-center py-4">No students found.</p>
                    )}
                  </div>
                </div>

                <div className="flex justify-between items-center pt-2">
                  <button
                    type="button"
                    onClick={() => setRetakeAssignmentStudentIds(classStudents.map((s: any) => s.id))}
                    className="text-xs text-blue-500 hover:text-blue-700 font-semibold"
                  >
                    Select All
                  </button>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => { setRetakeAssignment(null); setRetakeAssignmentStudentIds([]); setRetakeAssignmentSearch(''); setError(null); }}
                      className="wls-btn-secondary py-2 px-4 text-xs font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={retakingAssignment || retakeAssignmentStudentIds.length === 0}
                      className="wls-btn-primary py-2 px-4 text-xs font-semibold shadow-md"
                    >
                      {retakingAssignment ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                      {retakingAssignment ? 'Enabling...' : `Enable Retake (${retakeAssignmentStudentIds.length})`}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* TAB 3: ASSIGNMENTS */}
        {activeTab === 'ASSIGNMENTS' && (
          <div className="space-y-6 sm:space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-[var(--foreground)]">Coursework & Assignment Grading</h3>
                <p className="text-xs text-[var(--muted-text)]">Manage assignment briefs and grade student file uploads</p>
              </div>
              <button
                onClick={() => setShowAssignmentModal(true)}
                className="wls-btn-primary py-2 px-3.5 text-xs font-semibold shadow-md"
              >
                <Plus className="w-4 h-4" /> Create Assignment Brief
              </button>
            </div>

            {/* Assignments List */}
            {assignments.length === 0 ? (
              <div className="wls-card p-12 text-center space-y-3">
                <FileText className="w-10 h-10 text-[var(--muted-text)] mx-auto opacity-50" />
                <p className="text-xs text-[var(--muted-text)]">No assignments created yet.</p>
                <button
                  onClick={() => setShowAssignmentModal(true)}
                  className="wls-btn-primary py-2 px-3.5 text-xs inline-flex font-semibold shadow-md"
                >
                  <Plus className="w-3.5 h-3.5" /> Publish First Assignment
                </button>
              </div>
            ) : (
              <div className="space-y-5">
                {assignments.map((asgn: any) => (
                  <div key={asgn.id} className="wls-card p-6 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h4 className="text-sm font-bold text-[var(--foreground)]">{asgn.title}</h4>
                        <p className="text-xs text-[var(--muted-text)] mt-0.5">
                          Deadline: {new Date(asgn.deadline).toLocaleString()} • Total Marks: {asgn.totalMarks}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        {asgn.fileUrl && (
                          <a
                            href={asgn.fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="wls-btn-secondary py-1 px-2.5 text-[10px] inline-flex items-center gap-1 font-semibold"
                          >
                            <ExternalLink className="w-3 h-3 text-blue-500" /> Resource
                          </a>
                        )}
                        <button
                            onClick={() => {
                              setRescheduleAssignment(asgn);
                              setRescheduleAssignmentDeadline(toLocalInputValue(new Date(asgn.deadline)));
                              setError(null);
                            }}
                          className="wls-btn-secondary py-1 px-2.5 text-[10px] font-semibold"
                          title="Reschedule assignment and clear submissions"
                        >
                          <RefreshCw className="w-3 h-3" /> Reschedule
                        </button>
                        <button
                          onClick={async () => {
                            if (!confirm(`Delete assignment "${asgn.title}" and all submissions?`)) return;
                            try {
                              const res = await fetch('/api/trainer/assignments/delete', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ assignmentId: asgn.id }),
                              });
                              const data = await res.json();
                              if (data.success) { setSuccess(data.message); fetchClassDetails(selectedClassId); }
                              else setError(data.error);
                            } catch { setError('Failed to delete assignment.'); }
                          }}
                          className="wls-btn-secondary py-1 px-2.5 text-[10px] font-semibold text-red-500 hover:bg-red-500/10"
                          title="Delete assignment and all submissions"
                        >
                          <Trash2 className="w-3 h-3" /> Delete
                        </button>
                        <button
                          onClick={async () => {
                            setRetakeAssignment(asgn);
                            setRetakeAssignmentStudentIds([]);
                            setRetakeAssignmentStatus(null);
                            setRetakeAssignmentSearch('');
                            try {
                              const res = await fetch(`/api/trainer/assignments/retake?assignmentId=${asgn.id}`);
                              const data = await res.json();
                              if (data.success) setRetakeAssignmentStatus(data.submissions || {});
                            } catch { /* ignore */ }
                          }}
                          className="wls-btn-secondary py-1 px-2.5 text-[10px] font-semibold"
                          title="Allow specific students to resubmit this assignment"
                        >
                          <RefreshCw className="w-3 h-3" /> Retake
                        </button>
                      </div>
                    </div>

                    {asgn.description && (
                      <p className="text-xs text-[var(--foreground)] bg-[var(--table-header)] p-3.5 rounded-xl leading-relaxed">
                        {asgn.description}
                      </p>
                    )}

                    {/* Submissions Section */}
                    <div className="pt-3.5 border-t border-[var(--card-border)] space-y-2.5">
                      <span className="text-xs font-bold text-[var(--foreground)]">
                        Student Submissions ({asgn.submissions?.length || 0})
                      </span>

                      {asgn.submissions?.length === 0 ? (
                        <p className="text-[11px] text-[var(--muted-text)]">No submissions received yet.</p>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-[var(--table-header)] text-[var(--muted-text)] uppercase font-semibold text-[10px]">
                              <tr>
                                <th className="py-2.5 px-3.5 rounded-l-lg">Student</th>
                                <th className="py-2.5 px-3.5">File / Work Link</th>
                                <th className="py-2.5 px-3.5">Submitted At</th>
                                <th className="py-2.5 px-3.5">Marks</th>
                                <th className="py-2.5 px-3.5 text-right rounded-r-lg">Action</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--card-border)]">
                              {asgn.submissions.map((sub: any) => (
                                <tr key={sub.id} className="hover:bg-[var(--table-row-hover)] transition-colors">
                                  <td className="py-3 px-3.5">
                                    <div className="font-semibold text-[var(--foreground)]">{sub.student.name}</div>
                                    <div className="text-[10px] text-[var(--muted-text)] font-mono">
                                      {sub.student.registrationId || sub.student.email}
                                    </div>
                                  </td>
                                  <td className="py-3 px-3.5">
                                    <a
                                      href={sub.fileUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-xs font-semibold text-blue-500 hover:underline flex items-center gap-1"
                                    >
                                      <ExternalLink className="w-3 h-3" /> View Work
                                    </a>
                                  </td>
                                  <td className="py-3 px-3.5 text-[var(--muted-text)] text-[11px]">
                                    {new Date(sub.submittedAt).toLocaleDateString()}
                                  </td>
                                  <td className="py-3 px-3.5">
                                    {sub.obtainedMarks !== null ? (
                                      <span className="font-bold text-emerald-500">
                                        {sub.obtainedMarks} / {asgn.totalMarks}
                                      </span>
                                    ) : (
                                      <span className="text-[10px] text-amber-500 font-bold px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60">
                                        Pending Grade
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-3 px-3.5 text-right">
                                    <button
                                      onClick={() => {
                                        setGradingSubmission(sub);
                                        setGradeInput(sub.obtainedMarks || 0);
                                        setFeedbackInput(sub.feedback || '');
                                      }}
                                      className="wls-btn-secondary py-1 px-3 text-xs font-semibold"
                                    >
                                      Grade Work
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Create Assignment Modal */}
            {showAssignmentModal && (
              <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="wls-card max-w-lg w-full p-6 sm:p-7 space-y-4 shadow-2xl">
                  <div className="flex items-center justify-between pb-3.5 border-b border-[var(--card-border)]">
                    <h3 className="text-base font-bold text-[var(--foreground)]">Publish Assignment Brief</h3>
                    <button
                      onClick={() => setShowAssignmentModal(false)}
                      className="text-[var(--muted-text)] hover:text-[var(--foreground)] p-1.5 rounded-lg"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                  <form onSubmit={handleCreateAssignment} className="space-y-3.5">
                    <div>
                      <label className="text-xs font-semibold text-[var(--foreground)]">Assignment Title</label>
                      <input
                        type="text"
                        placeholder="e.g. Build RESTful Microservice with PostgreSQL"
                        value={assignmentTitle}
                        onChange={(e) => setAssignmentTitle(e.target.value)}
                        className="wls-input w-full mt-1.5 text-xs"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-[var(--foreground)]">Description / Brief</label>
                      <textarea
                        rows={3}
                        placeholder="Detailed assignment guidelines and rubric requirements..."
                        value={assignmentDesc}
                        onChange={(e) => setAssignmentDesc(e.target.value)}
                        className="wls-input w-full mt-1.5 text-xs"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="text-xs font-semibold text-[var(--foreground)]">Deadline</label>
                        <input
                          type="datetime-local"
                          value={assignmentDeadline}
                          onChange={(e) => setAssignmentDeadline(e.target.value)}
                          className="wls-input w-full mt-1.5 text-xs"
                          required
                        />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-[var(--foreground)]">Total Marks</label>
                        <input
                          type="number"
                          value={assignmentTotalMarks}
                          onChange={(e) => setAssignmentTotalMarks(Number(e.target.value))}
                          className="wls-input w-full mt-1.5 text-xs font-semibold"
                          required
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-[var(--foreground)]">Resource / Starter File URL</label>
                      <input
                        type="url"
                        placeholder="https://github.com/... or Google Drive link"
                        value={assignmentFileUrl}
                        onChange={(e) => setAssignmentFileUrl(e.target.value)}
                        className="wls-input w-full mt-1.5 text-xs"
                      />
                    </div>
                    <div className="pt-2 flex justify-end gap-2.5">
                      <button
                        type="button"
                        onClick={() => setShowAssignmentModal(false)}
                        className="wls-btn-secondary py-2 px-3.5 text-xs font-semibold"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={creatingAssignment}
                        className="wls-btn-primary py-2 px-4 text-xs font-semibold shadow-md"
                      >
                        {creatingAssignment ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                        Publish Assignment
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* Grading Modal */}
            {gradingSubmission && (
              <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="wls-card max-w-md w-full p-6 sm:p-7 space-y-4 shadow-2xl">
                  <div className="flex items-center justify-between pb-3.5 border-b border-[var(--card-border)]">
                    <div>
                      <h3 className="text-base font-bold text-[var(--foreground)]">Grade Student Submission</h3>
                      <p className="text-xs text-[var(--muted-text)]">{gradingSubmission.student.name}</p>
                    </div>
                    <button
                      onClick={() => setGradingSubmission(null)}
                      className="text-[var(--muted-text)] hover:text-[var(--foreground)] p-1.5 rounded-lg"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                  <form onSubmit={handleSaveGrade} className="space-y-3.5">
                    <div>
                      <label className="text-xs font-semibold text-[var(--foreground)]">Obtained Marks</label>
                      <input
                        type="number"
                        value={gradeInput}
                        onChange={(e) => setGradeInput(Number(e.target.value))}
                        className="wls-input w-full mt-1.5 text-sm font-bold"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-[var(--foreground)]">Feedback / Comments</label>
                      <textarea
                        rows={3}
                        placeholder="Specific feedback on technical implementation, code quality, etc."
                        value={feedbackInput}
                        onChange={(e) => setFeedbackInput(e.target.value)}
                        className="wls-input w-full mt-1.5 text-xs"
                      />
                    </div>
                    <div className="pt-2 flex justify-end gap-2.5">
                      <button
                        type="button"
                        onClick={() => setGradingSubmission(null)}
                        className="wls-btn-secondary py-2 px-3.5 text-xs font-semibold"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingGrade}
                        className="wls-btn-primary py-2 px-4 text-xs font-semibold shadow-md"
                      >
                        {savingGrade ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Grade'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: GRADEBOOK & EXCEL EXPORT */}
        {activeTab === 'GRADEBOOK' && (
          <div className="space-y-6 sm:space-y-8">
            <div className="wls-card p-6 sm:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[var(--card-border)]">
                <div>
                  <h3 className="text-base font-bold text-[var(--foreground)] flex items-center gap-2">
                    <Award className="w-5 h-5 text-amber-500" /> Class Evaluation Matrix & Report Export
                  </h3>
                  <p className="text-xs text-[var(--muted-text)] mt-1">
                    Export a consolidated class evaluation sheet (.xlsx) containing all quiz & assignment scores, percentages, and final letter grades.
                  </p>
                </div>
                <button
                  onClick={handleExportExcel}
                  disabled={exportingExcel || !selectedClassId}
                  className="wls-btn-primary py-2.5 px-4 text-xs font-semibold shrink-0 shadow-lg"
                >
                  {exportingExcel ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Generating Sheet...
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4" /> Export Class Matrix (.xlsx)
                    </>
                  )}
                </button>
              </div>

              {/* Matrix Feature Highlights */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="p-4 rounded-xl bg-[var(--table-header)] space-y-1">
                  <span className="text-xs font-bold text-[var(--foreground)]">Consolidated Matrix</span>
                  <p className="text-[11px] text-[var(--muted-text)]">
                    Single sheet mapping every student against every Quiz 1..N and Assignment 1..N.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[var(--table-header)] space-y-1">
                  <span className="text-xs font-bold text-[var(--foreground)]">Automatic Percentages</span>
                  <p className="text-[11px] text-[var(--muted-text)]">
                    Auto-computed totals and weighted overall percentages across all assessments.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[var(--table-header)] space-y-1">
                  <span className="text-xs font-bold text-[var(--foreground)]">Final Letter Grades</span>
                  <p className="text-[11px] text-[var(--muted-text)]">
                    Graded into standard academic bands: A+ (≥90%), A (≥80%), B (≥70%), C (≥60%), D (≥50%), F.
                  </p>
                </div>
              </div>

              {/* Roster Preview */}
              <div className="space-y-3.5">
                <h4 className="text-xs font-bold text-[var(--foreground)]">Class Enrolled Roster Preview</h4>
                {classStudents.length === 0 ? (
                  <p className="text-xs text-[var(--muted-text)] py-8 text-center">No students enrolled yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[var(--table-header)] text-[var(--muted-text)] uppercase font-semibold text-[10px]">
                        <tr>
                          <th className="py-3 px-4 rounded-l-lg">Student Name</th>
                          <th className="py-3 px-4">Registration ID</th>
                          <th className="py-3 px-4">Phone</th>
                          <th className="py-3 px-4 text-right rounded-r-lg">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--card-border)]">
                        {classStudents.map((cs: any) => (
                          <tr key={cs.id} className="hover:bg-[var(--table-row-hover)] transition-colors">
                            <td className="py-3.5 px-4 font-semibold text-[var(--foreground)]">{cs.name}</td>
                            <td className="py-3.5 px-4 font-mono text-blue-500 font-semibold">
                              {cs.registrationId || 'N/A'}
                            </td>
                            <td className="py-3.5 px-4 text-[var(--muted-text)]">{cs.phoneNumber || '—'}</td>
                            <td className="py-3.5 px-4 text-right">
                              <span className="text-[10px] font-bold text-emerald-500 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50">
                                Enrolled
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
{activeTab === 'STUDENT_DIRECTORY' && (
          <StudentDirectory
            apiBase="/api/trainer"
            classes={classes}
            onChanged={() => { if (selectedClassId) fetchClassDetails(selectedClassId); }}
          />
        )}
      </main>
    </div>
  );
}






