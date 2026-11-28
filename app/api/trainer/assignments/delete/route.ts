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
    const { assignmentId } = body;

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

    await prisma.assignment.delete({ where: { id: assignmentId } });

    return NextResponse.json({
      success: true,
      message: `Assignment "${assignment.title}" and all submissions deleted successfully.`,
    });
  } catch (error) {
    console.error('Delete assignment error:', error);
    return NextResponse.json({ error: 'Failed to delete assignment.' }, { status: 500 });
  }
}