import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// PATCH: Edit a post (author only)
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { id } = await params;
    const post = await prisma.post.findUnique({ where: { id } });

    if (!post) {
      return NextResponse.json({ error: 'Post not found.' }, { status: 404 });
    }

    if (post.authorId !== session.id) {
      return NextResponse.json({ error: 'You can only edit your own posts.' }, { status: 403 });
    }

    const body = await req.json();
    const { content } = body;

    if (!content || !content.trim()) {
      return NextResponse.json({ error: 'Post content is required.' }, { status: 400 });
    }

    if (content.trim().length > 2000) {
      return NextResponse.json({ error: 'Post content must be under 2000 characters.' }, { status: 400 });
    }

    const updated = await prisma.post.update({
      where: { id },
      data: { content: content.trim() },
      include: {
        author: { select: { id: true, name: true, role: true, profilePhoto: true } },
        classes: { include: { class: { select: { id: true, name: true } } } },
        _count: { select: { comments: true, likes: true } },
      },
    });

    return NextResponse.json({
      success: true,
      post: {
        id: updated.id,
        content: updated.content,
        author: updated.author,
        classes: updated.classes.map((pc) => pc.class),
        createdAt: updated.createdAt,
        updatedAt: updated.updatedAt,
        commentCount: updated._count.comments,
        likeCount: updated._count.likes,
      },
    });
  } catch (error) {
    console.error('Edit post error:', error);
    return NextResponse.json({ error: 'Failed to edit post.' }, { status: 500 });
  }
}

// DELETE: Delete a post (author or admin/trainer)
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { id } = await params;
    const post = await prisma.post.findUnique({ where: { id } });

    if (!post) {
      return NextResponse.json({ error: 'Post not found.' }, { status: 404 });
    }

    // Allow author, admin, or trainer to delete
    if (post.authorId !== session.id && session.role !== 'ADMIN' && session.role !== 'TRAINER') {
      return NextResponse.json({ error: 'You can only delete your own posts.' }, { status: 403 });
    }

    // Trainers can only delete posts from their assigned classes or their own
    if (session.role === 'TRAINER' && post.authorId !== session.id) {
      // Check if trainer is assigned to any of the post's classes
      const postClasses = await prisma.postClass.findMany({
        where: { postId: id },
        select: { classId: true },
      });
      if (postClasses.length === 0) {
        return NextResponse.json({ error: 'You can only delete posts from your assigned classes.' }, { status: 403 });
      }
      const hasAccess = await Promise.all(
        postClasses.map(async (pc) => {
          const assignment = await prisma.classTrainer.findUnique({
            where: { classId_trainerId: { classId: pc.classId, trainerId: session.id } },
          });
          return !!assignment;
        })
      );
      if (!hasAccess.some(Boolean)) {
        return NextResponse.json({ error: 'You can only delete posts from your assigned classes.' }, { status: 403 });
      }
    }

    await prisma.post.delete({ where: { id } });

    return NextResponse.json({ success: true, message: 'Post deleted.' });
  } catch (error) {
    console.error('Delete post error:', error);
    return NextResponse.json({ error: 'Failed to delete post.' }, { status: 500 });
  }
}