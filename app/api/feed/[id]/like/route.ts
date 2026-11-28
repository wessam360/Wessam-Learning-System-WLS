import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// POST: Toggle like on a post
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { id } = await params;

    const existing = await prisma.postLike.findUnique({
      where: { postId_userId: { postId: id, userId: session.id } },
    });

    if (existing) {
      await prisma.postLike.delete({ where: { id: existing.id } });
      return NextResponse.json({ success: true, liked: false });
    }

    await prisma.postLike.create({
      data: { postId: id, userId: session.id },
    });

    return NextResponse.json({ success: true, liked: true });
  } catch (error) {
    console.error('Toggle like error:', error);
    return NextResponse.json({ error: 'Failed to toggle like.' }, { status: 500 });
  }
}