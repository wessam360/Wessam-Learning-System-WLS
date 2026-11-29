import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, hasRoleAccess } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const session = await getSession();
    if (!session || !hasRoleAccess(session.role, 'TRAINER')) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const classId = searchParams.get('classId');

    let whereClause: any = {};
    if (session.role === 'TRAINER') {
      whereClause = {
        trainers: {
          some: { trainerId: session.id },
        },
      };
    }
    if (classId) {
      whereClause = { ...whereClause, id: classId };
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
