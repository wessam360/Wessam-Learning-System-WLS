import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { selectQuestionsForStudent, shuffleOptionsForStudent } from '@/lib/quiz-randomizer';
import { computeExpiresAt, getEffectiveClosingTime, isWithinSubmissionWindow } from '@/lib/quiz-deadline';

export const dynamic = 'force-dynamic';

function gradeQuestions(
  questions: { id: string; options: string; correctOption: number; marks: number }[],
  studentAnswers: Record<string, string>,
  quizId: string,
  studentId: string
): number {
  let score = 0;
  for (const question of questions) {
    const selectedText = studentAnswers[question.id];
    if (typeof selectedText !== 'string') continue;

    let optionsArray: string[] = [];
    try {
      optionsArray = JSON.parse(question.options);
    } catch {
      optionsArray = ['A', 'B', 'C', 'D'];
    }

    const correctText = optionsArray[question.correctOption];
    if (selectedText === correctText) {
      score += question.marks;
    }
  }
  return score;
}

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'STUDENT') {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { id } = await params;

    // Check suspension status
    const suspension = await prisma.quizSuspension.findUnique({
      where: { quizId_studentId: { quizId: id, studentId: session.id } },
    });
    if (suspension) {
      const now = new Date();
      let isSuspended = false;
      if (suspension.suspensionLevel >= 3) {
        isSuspended = true;
      } else if (suspension.suspendedUntil && now < suspension.suspendedUntil) {
        isSuspended = true;
      }
      if (isSuspended) {
        const msg =
          suspension.suspensionLevel >= 3
            ? 'You have been permanently suspended from this exam due to repeated violations.'
            : `You are suspended from this exam until ${suspension.suspendedUntil?.toLocaleString()}.`;
        return NextResponse.json({ error: msg }, { status: 403 });
      }
    }

    const quiz = await prisma.quiz.findUnique({
      where: { id },
      include: {
        class: {
          include: {
            students: { where: { studentId: session.id } },
          },
        },
        questions: {
          orderBy: { id: 'asc' },
          select: {
            id: true,
            questionText: true,
            options: true,
            correctOption: true,
            marks: true,
          },
        },
        attempts: {
          where: { studentId: session.id },
        },
        deadlineExtensions: {
          where: { studentId: session.id },
          select: { extendedDeadline: true },
        },
      },
    });

    if (!quiz) {
      return NextResponse.json({ error: 'Quiz not found.' }, { status: 404 });
    }

    if (quiz.isActive === false) {
      return NextResponse.json({ error: 'This quiz has been deactivated by the trainer.' }, { status: 403 });
    }

    if (quiz.class.students.length === 0) {
      return NextResponse.json({ error: 'You are not enrolled in this class.' }, { status: 403 });
    }

    const now = new Date();
    let attempt = quiz.attempts[0] || null;

    if (attempt && attempt.submittedAt !== null) {
      return NextResponse.json({ error: 'You have already submitted this quiz.' }, { status: 400 });
    }

    if (now < new Date(quiz.openingTime)) {
      return NextResponse.json({ error: 'This exam has not opened yet.' }, { status: 403 });
    }
    // Per-student extension (granted with a retake) replaces the quiz deadline for this student.
    const effectiveClosingTime = getEffectiveClosingTime(quiz.closingTime, quiz.deadlineExtensions[0]?.extendedDeadline);
    const hasDeadlineExtension = effectiveClosingTime.getTime() > new Date(quiz.closingTime).getTime();
    if (!attempt && !isWithinSubmissionWindow(now, effectiveClosingTime, quiz.allowLateSubmission, quiz.lateSubmissionMinutes)) {
      return NextResponse.json({ error: 'This exam has closed.' }, { status: 403 });
    }

    // Create persistent session on first open; reuse existing session on reload/re-entry
    if (!attempt) {
      attempt = await prisma.quizAttempt.create({
        data: {
          quizId: quiz.id,
          studentId: session.id,
          answers: '{}',
          score: 0,
          startedAt: now,
          submittedAt: null,
        },
      });
    }

    const expiresAt = computeExpiresAt(attempt.startedAt, quiz.durationMinutes, effectiveClosingTime);
    const remainingSeconds = Math.max(0, Math.floor((expiresAt.getTime() - now.getTime()) / 1000));

    let savedAnswers: Record<string, string> = {};
    try {
      savedAnswers = JSON.parse(attempt.answers || '{}');
    } catch {
      savedAnswers = {};
    }

    const selectedQuestions = selectQuestionsForStudent(
      quiz.questions,
      quiz.questionsPerStudent,
      quiz.id,
      session.id,
      attempt.shuffleSeed ?? 0
    );

    // Strip correctOption before sending questions to the client; shuffle options per student
    const sanitizedQuestions = selectedQuestions.map((q) => {
      let optionsArray: string[] = [];
      try {
        optionsArray = JSON.parse(q.options);
      } catch {
        optionsArray = ['A', 'B', 'C', 'D'];
      }
      const { shuffledOptions } = shuffleOptionsForStudent(
        optionsArray,
        q.correctOption,
        quiz.id,
        session.id,
        q.id,
        attempt.shuffleSeed ?? 0
      );
      return {
        id: q.id,
        questionText: q.questionText,
        options: shuffledOptions,
        marks: q.marks,
      };
    });

    return NextResponse.json({
      success: true,
      quiz: {
        id: quiz.id,
        title: quiz.title,
        className: quiz.class.name,
        totalMarks: quiz.totalMarks,
        durationMinutes: quiz.durationMinutes,
        openingTime: quiz.openingTime,
        closingTime: quiz.closingTime,
        effectiveClosingTime: effectiveClosingTime.toISOString(),
        extendedDeadline: hasDeadlineExtension ? effectiveClosingTime.toISOString() : null,
        hasDeadlineExtension,
        startedAt: attempt.startedAt,
        expiresAt: expiresAt.toISOString(),
        remainingSeconds,
        serverTime: now.toISOString(),
        savedAnswers,
        questions: sanitizedQuestions,
      },
    });
  } catch (error) {
    console.error('Fetch quiz exam error:', error);
    return NextResponse.json({ error: 'Failed to start quiz.' }, { status: 500 });
  }
}

/**
 * PATCH: Auto-save student's selected answers during an active session so reloads never lose progress.
 */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'STUDENT') {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();
    const answers = body.answers && typeof body.answers === 'object' ? body.answers : {};

    const attempt = await prisma.quizAttempt.findUnique({
      where: {
        quizId_studentId: {
          quizId: id,
          studentId: session.id,
        },
      },
      include: {
        quiz: {
          include: {
            deadlineExtensions: {
              where: { studentId: session.id },
              select: { extendedDeadline: true },
            },
          },
        },
      },
    });

    if (!attempt || attempt.submittedAt !== null) {
      return NextResponse.json({ error: 'No active exam session.' }, { status: 400 });
    }

    const effectiveClosingTime = getEffectiveClosingTime(attempt.quiz.closingTime, attempt.quiz.deadlineExtensions[0]?.extendedDeadline);
    const expiresAt = computeExpiresAt(attempt.startedAt, attempt.quiz.durationMinutes, effectiveClosingTime);
    if (Date.now() > expiresAt.getTime() + 30 * 1000) {
      return NextResponse.json({ error: 'Exam session expired.' }, { status: 403 });
    }

    await prisma.quizAttempt.update({
      where: { id: attempt.id },
      data: { answers: JSON.stringify(answers) },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Auto-save quiz error:', error);
    return NextResponse.json({ error: 'Failed to auto-save answers.' }, { status: 500 });
  }
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'STUDENT') {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();
    const { answers } = body;

    // Check suspension
    const suspension = await prisma.quizSuspension.findUnique({
      where: { quizId_studentId: { quizId: id, studentId: session.id } },
    });
    if (suspension) {
      const now = new Date();
      let isSuspended = false;
      if (suspension.suspensionLevel >= 3) isSuspended = true;
      else if (suspension.suspendedUntil && now < suspension.suspendedUntil) isSuspended = true;
      if (isSuspended) {
        return NextResponse.json({ error: 'You are suspended from this exam.' }, { status: 403 });
      }
    }

    const quiz = await prisma.quiz.findUnique({
      where: { id },
      include: {
        questions: {
          orderBy: { id: 'asc' },
        },
        attempts: {
          where: { studentId: session.id },
        },
        deadlineExtensions: {
          where: { studentId: session.id },
          select: { extendedDeadline: true },
        },
      },
    });

    if (!quiz) {
      return NextResponse.json({ error: 'Quiz not found.' }, { status: 404 });
    }

    if (quiz.isActive === false) {
      return NextResponse.json({ error: 'This quiz has been deactivated by the trainer.' }, { status: 403 });
    }

    const existingAttempt = quiz.attempts[0] || null;
    if (existingAttempt && existingAttempt.submittedAt !== null) {
      return NextResponse.json({ error: 'You have already submitted this exam.' }, { status: 400 });
    }

    const now = new Date();
    if (now < new Date(quiz.openingTime)) {
      return NextResponse.json({ error: 'Exam is not yet open.' }, { status: 403 });
    }

    // Enforce server-side session expiration + grace buffer.
    // A per-student extension (granted with a retake) replaces the quiz deadline for this student,
    // so they can submit late up to their extended deadline (+ quiz late grace when enabled).
    const startedAt = existingAttempt?.startedAt ?? now;
    const effectiveClosingTime = getEffectiveClosingTime(quiz.closingTime, quiz.deadlineExtensions[0]?.extendedDeadline);
    const expiresAt = computeExpiresAt(startedAt, quiz.durationMinutes, effectiveClosingTime);
    let graceBuffer = 30 * 1000;
    if (quiz.allowLateSubmission) {
      graceBuffer = (quiz.lateSubmissionMinutes || 0) * 60 * 1000 + 30 * 1000;
    }
    if (now.getTime() > expiresAt.getTime() + graceBuffer) {
      return NextResponse.json({ error: 'Exam submission deadline has passed.' }, { status: 403 });
    }

    const assignedQuestions = selectQuestionsForStudent(
      quiz.questions,
      quiz.questionsPerStudent,
      quiz.id,
      session.id,
      existingAttempt?.shuffleSeed ?? 0
    );

    const studentAnswers = answers && typeof answers === 'object' ? answers : {};
    const calculatedScore = gradeQuestions(assignedQuestions, studentAnswers as Record<string, string>, quiz.id, session.id);

    const attempt = existingAttempt
      ? await prisma.quizAttempt.update({
          where: { id: existingAttempt.id },
          data: {
            answers: JSON.stringify(studentAnswers),
            score: calculatedScore,
            submittedAt: now,
          },
        })
      : await prisma.quizAttempt.create({
          data: {
            quizId: quiz.id,
            studentId: session.id,
            answers: JSON.stringify(studentAnswers),
            score: calculatedScore,
            startedAt: now,
            submittedAt: now,
          },
        });

    return NextResponse.json({
      success: true,
      message: 'Exam submitted and auto-graded successfully.',
      score: attempt.score,
      totalMarks: quiz.totalMarks,
    });
  } catch (error) {
    console.error('Submit quiz attempt error:', error);
    return NextResponse.json({ error: 'Failed to submit quiz attempt.' }, { status: 500 });
  }
}
