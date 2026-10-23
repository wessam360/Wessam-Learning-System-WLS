import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const classes = await prisma.class.findMany({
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
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ success: true, classes });
  } catch (error) {
    console.error('Admin get classes error:', error);
    return NextResponse.json({ error: 'Failed to fetch classes.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { name, description, trainerIds } = await req.json();
    if (!name || !name.trim()) {
      return NextResponse.json({ error: 'Class name is required.' }, { status: 400 });
    }

    const newClass = await prisma.class.create({
      data: {
        name: name.trim(),
        description: description ? description.trim() : null,
        trainers: Array.isArray(trainerIds) && trainerIds.length > 0 ? {
          create: trainerIds.map((trainerId: string) => ({
            trainerId,
          })),
        } : undefined,
      },
      include: {
        trainers: {
          include: {
            trainer: { select: { id: true, name: true, email: true } },
          },
        },
      },
    });

    return NextResponse.json({ success: true, class: newClass });
  } catch (error) {
    console.error('Admin create class error:', error);
    return NextResponse.json({ error: 'Failed to create class.' }, { status: 500 });
  }
}
