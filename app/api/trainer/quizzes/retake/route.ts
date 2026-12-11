import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, hasRoleAccess } from '@/lib/auth';
import { parseExtendedDeadline, validateExtendedDeadline } from '@/lib/quiz-deadline';

export const dynamic = 'force-dynamic';

// GET: Fetch student attempt/suspension/deadline-extension status for a quiz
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

    const extensions = await prisma.quizDeadlineExtension.findMany({
      where: { quizId },
      select: { studentId: true, extendedDeadline: true },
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

    const extensionMap: Record<string, { extendedDeadline: string }> = {};
    for (const e of extensions) {
      extensionMap[e.studentId] = {
        extendedDeadline: e.extendedDeadline.toISOString(),
      };
    }

    return NextResponse.json({
      success: true,
      attempts: attemptMap,
      suspensions: suspensionMap,
      extensions: extensionMap,
      quiz: { openingTime: quiz.openingTime.toISOString(), closingTime: quiz.closingTime.toISOString() },
    });
  } catch (error) {
    console.error('Get quiz student status error:', error);
    return NextResponse.json({ error: 'Failed to fetch student status.' }, { status: 500 });
  }
}

// POST: Enable retake for specific students, optionally with an extended
// per-student deadline (extendedDeadline ISO string). When an extended
// deadline is supplied it replaces the quiz closingTime for the selected
// students only, so they can start/submit after the original deadline.
// When omitted, any previously granted extension for those students is cleared.
export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || !hasRoleAccess(session.role, 'TRAINER')) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const body = await req.json();
    const { quizId, extendedDeadline } = body;
    const rawStudentIds: unknown[] = Array.isArray(body.studentIds) ? body.studentIds : [];
    const studentIds: string[] = [...new Set(rawStudentIds.filter((id): id is string => typeof id === 'string' && id.length > 0))];

    if (!quizId || studentIds.length === 0) {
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

    // Selected students must be enrolled in the quiz's class.
    const enrollments = await prisma.classStudent.findMany({
      where: { classId: quiz.classId, studentId: { in: studentIds } },
      select: { studentId: true },
    });
    if (enrollments.length !== studentIds.length) {
      return NextResponse.json({ error: 'One or more selected students are not enrolled in this class.' }, { status: 400 });
    }

    // Optional per-student deadline extension.
    let newExtendedDeadline: Date | null = null;
    if (extendedDeadline !== undefined && extendedDeadline !== null && extendedDeadline !== '') {
      newExtendedDeadline = parseExtendedDeadline(extendedDeadline);
      const validationError = validateExtendedDeadline(newExtendedDeadline, quiz.closingTime);
      if (validationError) {
        return NextResponse.json({ error: validationError }, { status: 400 });
      }
    }

    const operations: any[] = [
      prisma.quizAttempt.deleteMany({
        where: { quizId, studentId: { in: studentIds } },
      }),
      prisma.quizSuspension.deleteMany({
        where: { quizId, studentId: { in: studentIds } },
      }),
    ];

    if (newExtendedDeadline) {
      for (const studentId of studentIds) {
        operations.push(
          prisma.quizDeadlineExtension.upsert({
            where: { quizId_studentId: { quizId, studentId } },
            create: { quizId, studentId, extendedDeadline: newExtendedDeadline, grantedById: session.id },
            update: { extendedDeadline: newExtendedDeadline, grantedById: session.id },
          })
        );
      }
    } else {
      // No extension requested: clear any stale extension so the original deadline applies.
      operations.push(
        prisma.quizDeadlineExtension.deleteMany({
          where: { quizId, studentId: { in: studentIds } },
        })
      );
    }

    const results = await prisma.$transaction(operations);
    const deletedAttempts = results[0] as { count: number };
    const deletedSuspensions = results[1] as { count: number };

    return NextResponse.json({
      success: true,
      message: newExtendedDeadline
        ? `Retake enabled for ${studentIds.length} student(s) with extended deadline until ${newExtendedDeadline.toLocaleString()}. ${deletedAttempts.count} attempt(s) and ${deletedSuspensions.count} suspension(s) cleared.`
        : `Retake enabled for ${studentIds.length} student(s). ${deletedAttempts.count} attempt(s) and ${deletedSuspensions.count} suspension(s) cleared.`,
      deletedAttempts: deletedAttempts.count,
      deletedSuspensions: deletedSuspensions.count,
      extendedDeadline: newExtendedDeadline ? newExtendedDeadline.toISOString() : null,
      extendedCount: newExtendedDeadline ? studentIds.length : 0,
    });
  } catch (error) {
    console.error('Retake quiz error:', error);
    return NextResponse.json({ error: 'Failed to enable retake.' }, { status: 500 });
  }
}