import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'STUDENT') {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { id } = await params;

    const attempt = await prisma.quizAttempt.findUnique({
      where: { quizId_studentId: { quizId: id, studentId: session.id } },
    });

    if (!attempt || attempt.submittedAt !== null) {
      return NextResponse.json({ error: 'No active exam session.' }, { status: 400 });
    }

    const newSeed = (attempt.shuffleSeed ?? 0) + 1;

    await prisma.quizAttempt.update({
      where: { id: attempt.id },
      data: { shuffleSeed: newSeed },
    });

    return NextResponse.json({ success: true, shuffleSeed: newSeed });
  } catch (error) {
    console.error('Reshuffle error:', error);
    return NextResponse.json({ error: 'Failed to reshuffle.' }, { status: 500 });
  }
}