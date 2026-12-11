import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { selectQuestionsForStudent, shuffleOptionsForStudent } from '@/lib/quiz-randomizer';
import { computeExpiresAt, getEffectiveClosingTime, isWithinSubmissionWindow } from '@/lib/quiz-deadline';

export const dynamic = 'force-dynamic';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'STUDENT') {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { id } = await params;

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
    const effectiveClosingTime = getEffectiveClosingTime(quiz.closingTime, quiz.deadlineExtensions[0]?.extendedDeadline);
    const hasDeadlineExtension = effectiveClosingTime.getTime() > new Date(quiz.closingTime).getTime();
    if (!attempt && !isWithinSubmissionWindow(now, effectiveClosingTime, quiz.allowLateSubmission, quiz.lateSubmissionMinutes)) {
      return NextResponse.json({ error: 'This exam has closed.' }, { status: 403 });
    }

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
    console.error('Reshuffle quiz exam error:', error);
    return NextResponse.json({ error: 'Failed to reshuffle quiz.' }, { status: 500 });
  }
}