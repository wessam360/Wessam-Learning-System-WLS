import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, hasRoleAccess } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// GET: Fetch submission status for an assignment
export async function GET(req: Request) {
  try {
    const session = await getSession();
    if (!session || !hasRoleAccess(session.role, 'TRAINER')) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const assignmentId = searchParams.get('assignmentId');

    if (!assignmentId) {
      return NextResponse.json({ error: 'assignmentId is required.' }, { status: 400 });
    }

    const submissions = await prisma.assignmentSubmission.findMany({
      where: { assignmentId },
      select: { studentId: true, obtainedMarks: true, feedback: true, submittedAt: true, fileUrl: true },
    });

    const submissionMap: Record<string, { obtainedMarks: number | null; feedback: string | null; submittedAt: string; fileUrl: string }> = {};
    for (const s of submissions) {
      submissionMap[s.studentId] = {
        obtainedMarks: s.obtainedMarks,
        feedback: s.feedback,
        submittedAt: s.submittedAt.toISOString(),
        fileUrl: s.fileUrl,
      };
    }

    return NextResponse.json({ success: true, submissions: submissionMap });
  } catch (error) {
    console.error('Get assignment submission status error:', error);
    return NextResponse.json({ error: 'Failed to fetch submission status.' }, { status: 500 });
  }
}

// POST: Enable retake for specific students (clear their submissions)
export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || !hasRoleAccess(session.role, 'TRAINER')) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const body = await req.json();
    const { assignmentId, studentIds } = body;

    if (!assignmentId || !Array.isArray(studentIds) || studentIds.length === 0) {
      return NextResponse.json({ error: 'assignmentId and studentIds are required.' }, { status: 400 });
    }

    const assignment = await prisma.assignment.findUnique({ where: { id: assignmentId } });
    if (!assignment) {
      return NextResponse.json({ error: 'Assignment not found.' }, { status: 404 });
    }

    if (session.role === 'TRAINER') {
      const classAssignment = await prisma.classTrainer.findUnique({
        where: { classId_trainerId: { classId: assignment.classId, trainerId: session.id } },
      });
      if (!classAssignment) {
        return NextResponse.json({ error: 'You are not assigned to this class.' }, { status: 403 });
      }
    }

    const deleted = await prisma.assignmentSubmission.deleteMany({
      where: { assignmentId, studentId: { in: studentIds } },
    });

    return NextResponse.json({
      success: true,
      message: `Retake enabled for ${studentIds.length} student(s). ${deleted.count} submission(s) cleared.`,
      deleted: deleted.count,
    });
  } catch (error) {
    console.error('Retake assignment error:', error);
    return NextResponse.json({ error: 'Failed to enable retake.' }, { status: 500 });
  }
}