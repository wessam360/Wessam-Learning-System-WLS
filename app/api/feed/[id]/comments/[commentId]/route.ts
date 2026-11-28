import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// PATCH: Edit a comment (author only)
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string; commentId: string }> }) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { commentId } = await params;
    const comment = await prisma.comment.findUnique({ where: { id: commentId } });

    if (!comment) {
      return NextResponse.json({ error: 'Comment not found.' }, { status: 404 });
    }

    if (comment.authorId !== session.id) {
      return NextResponse.json({ error: 'You can only edit your own comments.' }, { status: 403 });
    }

    const body = await req.json();
    const { content } = body;

    if (!content || !content.trim()) {
      return NextResponse.json({ error: 'Comment content is required.' }, { status: 400 });
    }

    if (content.trim().length > 1000) {
      return NextResponse.json({ error: 'Comment must be under 1000 characters.' }, { status: 400 });
    }

    const updated = await prisma.comment.update({
      where: { id: commentId },
      data: { content: content.trim() },
      include: {
        author: { select: { id: true, name: true, role: true, profilePhoto: true } },
      },
    });

    return NextResponse.json({ success: true, comment: updated });
  } catch (error) {
    console.error('Edit comment error:', error);
    return NextResponse.json({ error: 'Failed to edit comment.' }, { status: 500 });
  }
}

// DELETE: Delete a comment (author or admin/trainer)
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string; commentId: string }> }) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { commentId } = await params;
    const comment = await prisma.comment.findUnique({ where: { id: commentId } });

    if (!comment) {
      return NextResponse.json({ error: 'Comment not found.' }, { status: 404 });
    }

    if (comment.authorId !== session.id && session.role !== 'ADMIN' && session.role !== 'TRAINER') {
      return NextResponse.json({ error: 'You can only delete your own comments.' }, { status: 403 });
    }

    await prisma.comment.delete({ where: { id: commentId } });

    return NextResponse.json({ success: true, message: 'Comment deleted.' });
  } catch (error) {
    console.error('Delete comment error:', error);
    return NextResponse.json({ error: 'Failed to delete comment.' }, { status: 500 });
  }
}