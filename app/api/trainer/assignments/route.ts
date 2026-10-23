import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const session = await getSession();
    if (!session || (session.role !== 'TRAINER' && session.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const classId = searchParams.get('classId');

    if (!classId) {
      return NextResponse.json({ error: 'classId is required.' }, { status: 400 });
    }

    const assignments = await prisma.assignment.findMany({
      where: { classId },
      include: {
        submissions: {
          include: {
            student: { select: { id: true, name: true, registrationId: true, email: true } },
          },
          orderBy: { submittedAt: 'desc' },
        },
        _count: {
          select: { submissions: true },
        },
      },
      orderBy: { deadline: 'desc' },
    });

    return NextResponse.json({ success: true, assignments });
  } catch (error) {
    console.error('Trainer get assignments error:', error);
    return NextResponse.json({ error: 'Failed to fetch assignments.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || (session.role !== 'TRAINER' && session.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const body = await req.json();
    const { classId, title, description, fileUrl, deadline, totalMarks } = body;

    if (!classId || !title || !deadline) {
      return NextResponse.json({ error: 'classId, title, and deadline are required.' }, { status: 400 });
    }

    const deadlineDate = new Date(deadline);
    if (isNaN(deadlineDate.getTime())) {
      return NextResponse.json({ error: 'Invalid deadline format.' }, { status: 400 });
    }

    const assignment = await prisma.assignment.create({
      data: {
        classId,
        title: title.trim(),
        description: description ? description.trim() : '',
        fileUrl: fileUrl ? fileUrl.trim() : null,
        deadline: deadlineDate,
        totalMarks: Number(totalMarks) || 100,
      },
    });

    return NextResponse.json({ success: true, assignment });
  } catch (error) {
    console.error('Trainer create assignment error:', error);
    return NextResponse.json({ error: 'Failed to create assignment.' }, { status: 500 });
  }
}
