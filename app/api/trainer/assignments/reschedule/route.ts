import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, hasRoleAccess } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || !hasRoleAccess(session.role, 'TRAINER')) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const body = await req.json();
    const { assignmentId, deadline, totalMarks, title, description } = body;

    if (!assignmentId) {
      return NextResponse.json({ error: 'assignmentId is required.' }, { status: 400 });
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

    const updateData: Record<string, unknown> = {};

    if (title) updateData.title = title.trim();
    if (description !== undefined) updateData.description = description ? description.trim() : '';
    if (totalMarks !== undefined) updateData.totalMarks = Number(totalMarks) || assignment.totalMarks;

    if (deadline) {
      const deadlineDate = new Date(deadline);
      if (isNaN(deadlineDate.getTime())) {
        return NextResponse.json({ error: 'Invalid deadline format.' }, { status: 400 });
      }
      updateData.deadline = deadlineDate;
    }

    // If deadline changed, clear all submissions (retake)
    const clearSubmissions = !!deadline;

    const [updated] = await prisma.$transaction([
      prisma.assignment.update({
        where: { id: assignmentId },
        data: updateData,
      }),
      ...(clearSubmissions ? [prisma.assignmentSubmission.deleteMany({ where: { assignmentId } })] : []),
    ]);

    return NextResponse.json({
      success: true,
      message: clearSubmissions
        ? `Assignment rescheduled. All previous submissions cleared.`
        : `Assignment updated successfully.`,
      assignment: updated,
    });
  } catch (error) {
    console.error('Reschedule assignment error:', error);
    return NextResponse.json({ error: 'Failed to reschedule assignment.' }, { status: 500 });
  }
}