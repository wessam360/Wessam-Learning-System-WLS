import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getSession();
    if (!session || (session.role !== 'TRAINER' && session.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    let whereClause = {};
    if (session.role === 'TRAINER') {
      whereClause = {
        trainers: {
          some: { trainerId: session.id },
        },
      };
    }

    const classes = await prisma.class.findMany({
      where: whereClause,
      include: {
        trainers: {
          include: {
            trainer: { select: { id: true, name: true, email: true } },
          },
        },
        _count: {
          select: {
            students: true,
            quizzes: true,
            assignments: true,
          },
        },
        students: {
          include: {
            student: {
              select: { id: true, name: true, email: true, registrationId: true, phoneNumber: true },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ success: true, classes });
  } catch (error) {
    console.error('Trainer get classes error:', error);
    return NextResponse.json({ error: 'Failed to fetch assigned classes.' }, { status: 500 });
  }
}
