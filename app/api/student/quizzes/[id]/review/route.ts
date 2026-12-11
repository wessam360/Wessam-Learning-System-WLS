import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { selectQuestionsForStudent, shuffleOptionsForStudent } from '@/lib/quiz-randomizer';
import { getEffectiveClosingTime } from '@/lib/quiz-deadline';

export const dynamic = 'force-dynamic';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'STUDENT') {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { id } = await params;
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

    const attempt = quiz.attempts[0];
    if (!attempt || !attempt.submittedAt) {
      return NextResponse.json({ error: 'No submitted attempt found for this quiz.' }, { status: 404 });
    }

    // Secure post-deadline lock check. For a student with a retake extension
    // their personal deadline governs, so answers stay locked until it passes.
    const effectiveClosingTime = getEffectiveClosingTime(quiz.closingTime, quiz.deadlineExtensions[0]?.extendedDeadline);
    const now = new Date();
    if (now <= effectiveClosingTime) {
      return NextResponse.json(
        {
          error:
            'Detailed answer key and review are securely locked until the exam deadline passes at ' +
            effectiveClosingTime.toLocaleString(),
        },
        { status: 403 }
      );
    }

    let studentAnswersMap: Record<string, string> = {};
    try {
      const parsed = JSON.parse(attempt.answers);
      if (typeof parsed === 'object' && parsed !== null) studentAnswersMap = parsed;
    } catch {
      studentAnswersMap = {};
    }

    const assignedQuestions = selectQuestionsForStudent(
      quiz.questions,
      quiz.questionsPerStudent,
      quiz.id,
      session.id,
      attempt.shuffleSeed ?? 0
    );

    const reviewQuestions = assignedQuestions.map((q) => {
      let optionsArray: string[] = [];
      try {
        optionsArray = JSON.parse(q.options);
      } catch {
        optionsArray = ['A', 'B', 'C', 'D'];
      }

      const { shuffledOptions, shuffledCorrect } = shuffleOptionsForStudent(
        optionsArray,
        q.correctOption,
        quiz.id,
        session.id,
        q.id,
        attempt.shuffleSeed ?? 0
      );

      const selectedText = studentAnswersMap[q.id];
      const selectedIdx = typeof selectedText === 'string' ? shuffledOptions.indexOf(selectedText) : null;
      const correctText = optionsArray[q.correctOption];
      const isCorrect = typeof selectedText === 'string' && selectedText === correctText;

      return {
        id: q.id,
        questionText: q.questionText,
        options: shuffledOptions,
        selectedOption: selectedIdx !== null && selectedIdx >= 0 ? selectedIdx : null,
        correctOption: shuffledCorrect,
        isCorrect,
        marks: q.marks,
      };
    });

    return NextResponse.json({
      success: true,
      review: {
        quizId: quiz.id,
        title: quiz.title,
        totalMarks: quiz.totalMarks,
        score: attempt.score,
        percentage: quiz.totalMarks > 0 ? (attempt.score / quiz.totalMarks) * 100 : 0,
        submittedAt: attempt.submittedAt,
        questions: reviewQuestions,
      },
    });
  } catch (error) {
    console.error('Quiz review error:', error);
    return NextResponse.json({ error: 'Failed to retrieve quiz review.' }, { status: 500 });
  }
}
