import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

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
        class: {
          include: {
            students: { where: { studentId: session.id } },
          },
        },
        questions: {
          select: {
            id: true,
            questionText: true,
            options: true,
            marks: true, // Note: correctOption is intentionally excluded to prevent exam leakage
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

    // Verify enrollment
    if (quiz.class.students.length === 0) {
      return NextResponse.json({ error: 'You are not enrolled in this class.' }, { status: 403 });
    }

    // Verify single attempt
    if (quiz.attempts.length > 0) {
      return NextResponse.json({ error: 'You have already attempted this quiz.' }, { status: 400 });
    }

    // Verify exam window
    const now = new Date();
    if (now < new Date(quiz.openingTime)) {
      return NextResponse.json({ error: 'This exam has not opened yet.' }, { status: 403 });
    }
    if (now > new Date(quiz.closingTime)) {
      return NextResponse.json({ error: 'This exam has closed.' }, { status: 403 });
    }

    const sanitizedQuestions = quiz.questions.map((q) => {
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
        openingTime: quiz.openingTime,
        closingTime: quiz.closingTime,
        questions: sanitizedQuestions,
      },
    });
  } catch (error) {
    console.error('Fetch quiz exam error:', error);
    return NextResponse.json({ error: 'Failed to start quiz.' }, { status: 500 });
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
    const { answers } = body; // Map of { [questionId: string]: number }

    const quiz = await prisma.quiz.findUnique({
      where: { id },
      include: {
        questions: true,
        attempts: {
          where: { studentId: session.id },
        },
      },
    });

    if (!quiz) {
      return NextResponse.json({ error: 'Quiz not found.' }, { status: 404 });
    }

    // Enforce single attempt
    if (quiz.attempts.length > 0) {
      return NextResponse.json({ error: 'You have already submitted this exam.' }, { status: 400 });
    }

    // Enforce exam window
    const now = new Date();
    if (now < new Date(quiz.openingTime)) {
      return NextResponse.json({ error: 'Exam is not yet open.' }, { status: 403 });
    }
    // Allow small 30-second grace buffer for network transit latency
    const graceBuffer = 30 * 1000;
    if (now.getTime() > new Date(quiz.closingTime).getTime() + graceBuffer) {
      return NextResponse.json({ error: 'Exam submission deadline has passed.' }, { status: 403 });
    }

    // Automated Grading Engine
    let calculatedScore = 0;
    const studentAnswers = answers && typeof answers === 'object' ? answers : {};

    for (const question of quiz.questions) {
      const studentSelectedIdx = studentAnswers[question.id];
      if (typeof studentSelectedIdx === 'number' && studentSelectedIdx === question.correctOption) {
        calculatedScore += question.marks;
      }
    }

    // Record Attempt
    const attempt = await prisma.quizAttempt.create({
      data: {
        quizId: quiz.id,
        studentId: session.id,
        answers: JSON.stringify(studentAnswers),
        score: calculatedScore,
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
