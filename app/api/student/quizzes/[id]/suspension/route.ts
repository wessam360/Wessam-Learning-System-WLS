import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// GET: Check suspension status for a quiz
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'STUDENT') {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { id } = await params;

    const suspension = await prisma.quizSuspension.findUnique({
      where: { quizId_studentId: { quizId: id, studentId: session.id } },
    });

    if (!suspension) {
      return NextResponse.json({ success: true, suspended: false, violationCount: 0, suspensionLevel: 0 });
    }

    const now = new Date();
    let isSuspended = false;
    if (suspension.suspensionLevel >= 3) {
      isSuspended = true; // permanent
    } else if (suspension.suspendedUntil && now < suspension.suspendedUntil) {
      isSuspended = true;
    }

    return NextResponse.json({
      success: true,
      suspended: isSuspended,
      violationCount: suspension.violationCount,
      suspensionLevel: suspension.suspensionLevel,
      suspendedUntil: suspension.suspendedUntil,
    });
  } catch (error) {
    console.error('Check suspension error:', error);
    return NextResponse.json({ error: 'Failed to check suspension.' }, { status: 500 });
  }
}

// POST: Report a tab switch violation
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'STUDENT') {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { id } = await params;

    const suspension = await prisma.quizSuspension.upsert({
      where: { quizId_studentId: { quizId: id, studentId: session.id } },
      create: { quizId: id, studentId: session.id, violationCount: 1, suspensionLevel: 0 },
      update: { violationCount: { increment: 1 } },
    });

    const totalViolations = suspension.violationCount;

    // First 2 violations: warning only
    if (totalViolations <= 2) {
      return NextResponse.json({
        success: true,
        suspended: false,
        violationCount: totalViolations,
        remainingWarnings: 2 - totalViolations,
        message: `Warning ${totalViolations}/2: Tab switch detected. ${2 - totalViolations} warning${2 - totalViolations !== 1 ? 's' : ''} remaining before suspension.`,
      });
    }

    // 3rd+ violation: suspend with doubling time (5, 10, 20, 40, ...)
    const suspensionNumber = totalViolations - 2; // 1st, 2nd, 3rd suspension...
    const durationMinutes = 5 * Math.pow(2, suspensionNumber - 1);
    const suspendedUntil = new Date(Date.now() + durationMinutes * 60 * 1000);

    await prisma.quizSuspension.update({
      where: { quizId_studentId: { quizId: id, studentId: session.id } },
      data: {
        suspensionLevel: suspensionNumber,
        suspendedUntil,
      },
    });

    return NextResponse.json({
      success: true,
      suspended: true,
      suspensionLevel: suspensionNumber,
      suspendedUntil,
      durationMinutes,
      message: `You have been suspended for ${durationMinutes} minutes due to tab switching (violation #${totalViolations}). The suspension time counts against your exam timer.`,
    });
  } catch (error) {
    console.error('Report violation error:', error);
    return NextResponse.json({ error: 'Failed to report violation.' }, { status: 500 });
  }
}