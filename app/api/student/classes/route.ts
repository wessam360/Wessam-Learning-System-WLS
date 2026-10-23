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

    const enrollments = await prisma.classStudent.findMany({
      where: { studentId: session.id },
      include: {
        class: {
          include: {
            trainers: {
              include: {
                trainer: { select: { id: true, name: true, email: true } },
              },
            },
            _count: {
              select: {
                quizzes: true,
                assignments: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const classes = enrollments.map((e) => e.class);
    return NextResponse.json({ success: true, classes });
  } catch (error) {
    console.error('Student get classes error:', error);
    return NextResponse.json({ error: 'Failed to fetch enrolled classes.' }, { status: 500 });
  }
}
