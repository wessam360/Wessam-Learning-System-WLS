import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    if (!session || (session.role !== 'ADMIN' && session.role !== 'TRAINER')) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { id } = await params;
    const classObj = await prisma.class.findUnique({
      where: { id },
      include: {
        trainers: {
          include: {
            trainer: { select: { id: true, name: true, email: true, phoneNumber: true } },
          },
        },
        students: {
          include: {
            student: { select: { id: true, name: true, registrationId: true, email: true, phoneNumber: true } },
          },
        },
        quizzes: {
          include: {
            _count: { select: { questions: true, attempts: true } },
          },
          orderBy: { openingTime: 'desc' },
        },
        assignments: {
          include: {
            _count: { select: { submissions: true } },
          },
          orderBy: { deadline: 'desc' },
        },
      },
    });

    if (!classObj) {
      return NextResponse.json({ error: 'Class not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, class: classObj });
  } catch (error) {
    console.error('Get class details error:', error);
    return NextResponse.json({ error: 'Failed to fetch class.' }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { id } = await params;
    await prisma.class.delete({ where: { id } });

    return NextResponse.json({ success: true, message: 'Class deleted successfully.' });
  } catch (error) {
    console.error('Delete class error:', error);
    return NextResponse.json({ error: 'Failed to delete class.' }, { status: 500 });
  }
}
