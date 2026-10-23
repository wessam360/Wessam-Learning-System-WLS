import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.role !== 'STUDENT') {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    // Get student's enrolled class IDs
    const enrollments = await prisma.classStudent.findMany({
      where: { studentId: session.id },
      select: { classId: true },
    });

    const classIds = enrollments.map((e) => e.classId);

    const quizzes = await prisma.quiz.findMany({
      where: { classId: { in: classIds } },
      include: {
        class: { select: { id: true, name: true } },
        attempts: {
          where: { studentId: session.id },
          select: { id: true, score: true, submittedAt: true },
        },
        _count: { select: { questions: true } },
      },
      orderBy: { openingTime: 'desc' },
    });

    const now = new Date();

    const formatted = quizzes.map((q) => {
      const openDate = new Date(q.openingTime);
      const closeDate = new Date(q.closingTime);
      const attempt = q.attempts[0] || null;

      let status: 'UPCOMING' | 'ACTIVE' | 'CLOSED' = 'UPCOMING';
      if (now >= openDate && now <= closeDate) {
        status = 'ACTIVE';
      } else if (now > closeDate) {
        status = 'CLOSED';
      }

      return {
        id: q.id,
        title: q.title,
        class: q.class,
        openingTime: q.openingTime,
        closingTime: q.closingTime,
        totalMarks: q.totalMarks,
        questionCount: q._count.questions,
        status,
        hasAttempted: !!attempt,
        attemptScore: attempt ? attempt.score : null,
        attemptSubmittedAt: attempt ? attempt.submittedAt : null,
        canAttempt: status === 'ACTIVE' && !attempt,
        canReview: status === 'CLOSED' && !!attempt,
      };
    });

    return NextResponse.json({ success: true, quizzes: formatted });
  } catch (error) {
    console.error('Student get quizzes error:', error);
    return NextResponse.json({ error: 'Failed to fetch quizzes.' }, { status: 500 });
  }
}
