import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, hasRoleAccess } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// GET: Fetch student attempt/suspension status for a quiz
export async function GET(req: Request) {
  try {
    const session = await getSession();
    if (!session || !hasRoleAccess(session.role, 'TRAINER')) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const quizId = searchParams.get('quizId');

    if (!quizId) {
      return NextResponse.json({ error: 'quizId is required.' }, { status: 400 });
    }

    const quiz = await prisma.quiz.findUnique({ where: { id: quizId } });
    if (!quiz) {
      return NextResponse.json({ error: 'Quiz not found.' }, { status: 404 });
    }

    if (session.role === 'TRAINER') {
      const assignment = await prisma.classTrainer.findUnique({
        where: { classId_trainerId: { classId: quiz.classId, trainerId: session.id } },
      });
      if (!assignment) {
        return NextResponse.json({ error: 'Not assigned to this class.' }, { status: 403 });
      }
    }

    const attempts = await prisma.quizAttempt.findMany({
      where: { quizId },
      select: { studentId: true, score: true, submittedAt: true, startedAt: true },
    });

    const suspensions = await prisma.quizSuspension.findMany({
      where: { quizId },
      select: { studentId: true, violationCount: true, suspensionLevel: true, suspendedUntil: true },
    });

    const attemptMap: Record<string, { score: number; submittedAt: string | null; startedAt: string }> = {};
    for (const a of attempts) {
      attemptMap[a.studentId] = {
        score: a.score,
        submittedAt: a.submittedAt?.toISOString() || null,
        startedAt: a.startedAt.toISOString(),
      };
    }

    const suspensionMap: Record<string, { violationCount: number; suspensionLevel: number; suspendedUntil: string | null }> = {};
    for (const s of suspensions) {
      suspensionMap[s.studentId] = {
        violationCount: s.violationCount,
        suspensionLevel: s.suspensionLevel,
        suspendedUntil: s.suspendedUntil?.toISOString() || null,
      };
    }

    return NextResponse.json({
      success: true,
      attempts: attemptMap,
      suspensions: suspensionMap,
    });
  } catch (error) {
    console.error('Get quiz student status error:', error);
    return NextResponse.json({ error: 'Failed to fetch student status.' }, { status: 500 });
  }
}

// POST: Enable retake for specific students
export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || !hasRoleAccess(session.role, 'TRAINER')) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const body = await req.json();
    const { quizId, studentIds } = body;

    if (!quizId || !Array.isArray(studentIds) || studentIds.length === 0) {
      return NextResponse.json({ error: 'quizId and studentIds are required.' }, { status: 400 });
    }

    const quiz = await prisma.quiz.findUnique({ where: { id: quizId } });
    if (!quiz) {
      return NextResponse.json({ error: 'Quiz not found.' }, { status: 404 });
    }

    if (session.role === 'TRAINER') {
      const assignment = await prisma.classTrainer.findUnique({
        where: { classId_trainerId: { classId: quiz.classId, trainerId: session.id } },
      });
      if (!assignment) {
        return NextResponse.json({ error: 'You are not assigned to this class.' }, { status: 403 });
      }
    }

    const [deletedAttempts, deletedSuspensions] = await prisma.$transaction([
      prisma.quizAttempt.deleteMany({
        where: { quizId, studentId: { in: studentIds } },
      }),
      prisma.quizSuspension.deleteMany({
        where: { quizId, studentId: { in: studentIds } },
      }),
    ]);

    return NextResponse.json({
      success: true,
      message: `Retake enabled for ${studentIds.length} student(s). ${deletedAttempts.count} attempt(s) and ${deletedSuspensions.count} suspension(s) cleared.`,
      deletedAttempts: deletedAttempts.count,
      deletedSuspensions: deletedSuspensions.count,
    });
  } catch (error) {
    console.error('Retake quiz error:', error);
    return NextResponse.json({ error: 'Failed to enable retake.' }, { status: 500 });
  }
}