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

    const assignments = await prisma.assignment.findMany({
      where: { classId: { in: classIds } },
      include: {
        class: { select: { id: true, name: true } },
        submissions: {
          where: { studentId: session.id },
          select: {
            id: true,
            fileUrl: true,
            obtainedMarks: true,
            feedback: true,
            submittedAt: true,
          },
        },
      },
      orderBy: { deadline: 'desc' },
    });

    const now = new Date();
    const formatted = assignments.map((a) => {
      const submission = a.submissions[0] || null;
      const isPastDeadline = now > new Date(a.deadline);

      return {
        id: a.id,
        title: a.title,
        description: a.description,
        fileUrl: a.fileUrl,
        deadline: a.deadline,
        totalMarks: a.totalMarks,
        class: a.class,
        isPastDeadline,
        isSubmitted: !!submission,
        submission,
      };
    });

    return NextResponse.json({ success: true, assignments: formatted });
  } catch (error) {
    console.error('Student get assignments error:', error);
    return NextResponse.json({ error: 'Failed to fetch assignments.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'STUDENT') {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { assignmentId, fileUrl } = await req.json();

    if (!assignmentId || !fileUrl || !fileUrl.trim()) {
      return NextResponse.json({ error: 'assignmentId and fileUrl are required.' }, { status: 400 });
    }

    const assignment = await prisma.assignment.findUnique({
      where: { id: assignmentId },
      include: {
        class: {
          include: {
            students: { where: { studentId: session.id } },
          },
        },
      },
    });

    if (!assignment) {
      return NextResponse.json({ error: 'Assignment not found.' }, { status: 404 });
    }

    if (assignment.class.students.length === 0) {
      return NextResponse.json({ error: 'You are not enrolled in this class.' }, { status: 403 });
    }

    const submission = await prisma.assignmentSubmission.upsert({
      where: {
        assignmentId_studentId: {
          assignmentId,
          studentId: session.id,
        },
      },
      update: {
        fileUrl: fileUrl.trim(),
        submittedAt: new Date(),
      },
      create: {
        assignmentId,
        studentId: session.id,
        fileUrl: fileUrl.trim(),
      },
    });

    return NextResponse.json({ success: true, submission });
  } catch (error) {
    console.error('Submit assignment error:', error);
    return NextResponse.json({ error: 'Failed to submit assignment.' }, { status: 500 });
  }
}
