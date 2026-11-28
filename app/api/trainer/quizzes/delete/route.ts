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
    const { quizId } = body;

    if (!quizId) {
      return NextResponse.json({ error: 'quizId is required.' }, { status: 400 });
    }

    const quiz = await prisma.quiz.findUnique({ where: { id: quizId } });
    if (!quiz) {
      return NextResponse.json({ error: 'Quiz not found.' }, { status: 404 });
    }

    if (session.role === 'TRAINER') {
      const assignment = await prisma.classTrainer.findUnique({
        where: { classId_trainerId: { classId: quiz.classId, trainerId: session.id } },
      });
      if (!assignment) {
        return NextResponse.json({ error: 'You are not assigned to this class.' }, { status: 403 });
      }
    }

    await prisma.quiz.delete({ where: { id: quizId } });

    return NextResponse.json({
      success: true,
      message: `Quiz "${quiz.title}" and all related data deleted successfully.`,
    });
  } catch (error) {
    console.error('Delete quiz error:', error);
    return NextResponse.json({ error: 'Failed to delete quiz.' }, { status: 500 });
  }
}