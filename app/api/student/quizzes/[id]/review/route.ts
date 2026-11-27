import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { selectQuestionsForStudent } from '@/lib/quiz-randomizer';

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
      },
    });

    if (!quiz) {
      return NextResponse.json({ error: 'Quiz not found.' }, { status: 404 });
    }

    const attempt = quiz.attempts[0];
    if (!attempt || !attempt.submittedAt) {
      return NextResponse.json({ error: 'No submitted attempt found for this quiz.' }, { status: 404 });
    }

    // Secure post-deadline lock check
    const now = new Date();
    if (now <= new Date(quiz.closingTime)) {
      return NextResponse.json(
        {
          error:
            'Detailed answer key and review are securely locked until the exam deadline passes at ' +
            new Date(quiz.closingTime).toLocaleString(),
        },
        { status: 403 }
      );
    }

    let studentAnswersMap: Record<string, number> = {};
    try {
      studentAnswersMap = JSON.parse(attempt.answers);
    } catch {
      studentAnswersMap = {};
    }

    const assignedQuestions = selectQuestionsForStudent(
      quiz.questions,
      quiz.questionsPerStudent,
      quiz.id,
      session.id
    );

    const reviewQuestions = assignedQuestions.map((q) => {
      let optionsArray: string[] = [];
      try {
        optionsArray = JSON.parse(q.options);
      } catch {
        optionsArray = ['A', 'B', 'C', 'D'];
      }

      const selectedIdx = studentAnswersMap[q.id];
      const isCorrect = typeof selectedIdx === 'number' && selectedIdx === q.correctOption;

      return {
        id: q.id,
        questionText: q.questionText,
        options: optionsArray,
        selectedOption: selectedIdx !== undefined ? selectedIdx : null,
        correctOption: q.correctOption,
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
