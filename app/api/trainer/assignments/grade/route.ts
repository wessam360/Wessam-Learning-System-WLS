import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || (session.role !== 'TRAINER' && session.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { submissionId, obtainedMarks, feedback } = await req.json();

    if (!submissionId || obtainedMarks === undefined || obtainedMarks === null) {
      return NextResponse.json(
        { error: 'submissionId and obtainedMarks are required.' },
        { status: 400 }
      );
    }

    const marksNum = Number(obtainedMarks);
    if (isNaN(marksNum) || marksNum < 0) {
      return NextResponse.json({ error: 'obtainedMarks must be a non-negative number.' }, { status: 400 });
    }

    const updated = await prisma.assignmentSubmission.update({
      where: { id: submissionId },
      data: {
        obtainedMarks: marksNum,
        feedback: feedback ? feedback.trim() : null,
      },
    });

    return NextResponse.json({ success: true, submission: updated });
  } catch (error) {
    console.error('Grade assignment error:', error);
    return NextResponse.json({ error: 'Failed to record assignment grade.' }, { status: 500 });
  }
}
