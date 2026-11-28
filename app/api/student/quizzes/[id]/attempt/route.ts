import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { selectQuestionsForStudent } from '@/lib/quiz-randomizer';

export const dynamic = 'force-dynamic';

function computeExpiresAt(startedAt: Date, durationMinutes: number | null, closingTime: Date): Date {
  const closeMs = new Date(closingTime).getTime();
  if (!durationMinutes || durationMinutes <= 0) {
    return new Date(closeMs);
  }
  const durationEndMs = new Date(startedAt).getTime() + durationMinutes * 60 * 1000;
  return new Date(Math.min(durationEndMs, closeMs));
}

function gradeQuestions(
  questions: { id: string; correctOption: number; marks: number }[],
  studentAnswers: Record<string, number>
): number {
  let score = 0;
  for (const question of questions) {
    const selected = studentAnswers[question.id];
    if (typeof selected === 'number' && selected === question.correctOption) {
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
      },
    });

    if (!quiz) {
      return NextResponse.json({ error: 'Quiz not found.' }, { status: 404 });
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
    if (!attempt && now > new Date(quiz.closingTime)) {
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

    const expiresAt = computeExpiresAt(attempt.startedAt, quiz.durationMinutes, quiz.closingTime);
    const remainingSeconds = Math.max(0, Math.floor((expiresAt.getTime() - now.getTime()) / 1000));

    let savedAnswers: Record<string, number> = {};
    try {
      savedAnswers = JSON.parse(attempt.answers || '{}');
    } catch {
      savedAnswers = {};
    }

    const selectedQuestions = selectQuestionsForStudent(
      quiz.questions,
      quiz.questionsPerStudent,
      quiz.id,
      session.id
    );

    // If session timer already expired while student closed tab / reloaded, finalize & auto-submit
    if (remainingSeconds <= 0) {
      const finalScore = gradeQuestions(selectedQuestions, savedAnswers);
      await prisma.quizAttempt.update({
        where: { id: attempt.id },
        data: {
          score: finalScore,
          submittedAt: now,
        },
      });
      return NextResponse.json(
        { error: `Exam time expired. Your saved answers were auto-submitted (Score: ${finalScore} / ${quiz.totalMarks}).` },
        { status: 400 }
      );
    }

    // Strip correctOption before sending questions to the client
    const sanitizedQuestions = selectedQuestions.map((q) => {
      let optionsArray: string[] = [];
      try {
        optionsArray = JSON.parse(q.options);
      } catch {
        optionsArray = ['A', 'B', 'C', 'D'];
      }
      return {
        id: q.id,
        questionText: q.questionText,
        options: optionsArray,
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
        startedAt: attempt.startedAt,
        expiresAt: expiresAt.toISOString(),
        remainingSeconds,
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
      include: { quiz: true },
    });

    if (!attempt || attempt.submittedAt !== null) {
      return NextResponse.json({ error: 'No active exam session.' }, { status: 400 });
    }

    const expiresAt = computeExpiresAt(attempt.startedAt, attempt.quiz.durationMinutes, attempt.quiz.closingTime);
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
      },
    });

    if (!quiz) {
      return NextResponse.json({ error: 'Quiz not found.' }, { status: 404 });
    }

    const existingAttempt = quiz.attempts[0] || null;
    if (existingAttempt && existingAttempt.submittedAt !== null) {
      return NextResponse.json({ error: 'You have already submitted this exam.' }, { status: 400 });
    }

    const now = new Date();
    if (now < new Date(quiz.openingTime)) {
      return NextResponse.json({ error: 'Exam is not yet open.' }, { status: 403 });
    }

    // Enforce server-side session expiration + 30s grace buffer
    const startedAt = existingAttempt?.startedAt ?? now;
    const expiresAt = computeExpiresAt(startedAt, quiz.durationMinutes, quiz.closingTime);
    const graceBuffer = 30 * 1000;
    if (now.getTime() > expiresAt.getTime() + graceBuffer) {
      return NextResponse.json({ error: 'Exam submission deadline has passed.' }, { status: 403 });
    }

    const assignedQuestions = selectQuestionsForStudent(
      quiz.questions,
      quiz.questionsPerStudent,
      quiz.id,
      session.id
    );

    const studentAnswers = answers && typeof answers === 'object' ? answers : {};
    const calculatedScore = gradeQuestions(assignedQuestions, studentAnswers);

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
