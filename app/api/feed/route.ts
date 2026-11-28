import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, hasRoleAccess } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// GET: List posts (optionally filtered by classId)
export async function GET(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const classId = searchParams.get('classId');
    const limit = Math.min(Number(searchParams.get('limit')) || 20, 50);
    const cursor = searchParams.get('cursor');

    const where: Record<string, unknown> = {};

    // Students can only see posts from their enrolled classes or global posts (no classes)
    if (session.role === 'STUDENT') {
      const enrollments = await prisma.classStudent.findMany({
        where: { studentId: session.id },
        select: { classId: true },
      });
      const enrolledClassIds = enrollments.map((e) => e.classId);

      if (classId) {
        // Filter by specific class (must be enrolled)
        if (!enrolledClassIds.includes(classId)) {
          return NextResponse.json({ error: 'Not enrolled in this class.' }, { status: 403 });
        }
        where.classes = { some: { classId } };
      } else {
        // Show posts that have no classes OR have at least one enrolled class
        where.OR = [
          { classes: { none: {} } },
          { classes: { some: { classId: { in: enrolledClassIds } } } },
        ];
      }
    } else if (session.role === 'TRAINER') {
      const assignments = await prisma.classTrainer.findMany({
        where: { trainerId: session.id },
        select: { classId: true },
      });
      const assignedClassIds = assignments.map((a) => a.classId);

      if (classId) {
        if (!assignedClassIds.includes(classId)) {
          return NextResponse.json({ error: 'Not assigned to this class.' }, { status: 403 });
        }
        where.classes = { some: { classId } };
      } else {
        where.OR = [
          { classes: { none: {} } },
          { classes: { some: { classId: { in: assignedClassIds } } } },
        ];
      }
    } else {
      // Admin sees all
      if (classId) {
        where.classes = { some: { classId } };
      }
    }

    const posts = await prisma.post.findMany({
      where,
      include: {
        author: { select: { id: true, name: true, role: true, profilePhoto: true } },
        classes: { include: { class: { select: { id: true, name: true } } } },
        _count: { select: { comments: true, likes: true } },
        likes: { where: { userId: session.id }, select: { id: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });

    const nextCursor = posts.length === limit ? posts[posts.length - 1].id : null;

    return NextResponse.json({
      success: true,
      posts: posts.map((p) => ({
        id: p.id,
        content: p.content,
        author: p.author,
        classes: p.classes.map((pc) => pc.class),
        createdAt: p.createdAt,
        commentCount: p._count.comments,
        likeCount: p._count.likes,
        likedByMe: p.likes.length > 0,
      })),
      nextCursor,
    });
  } catch (error) {
    console.error('Get feed error:', error);
    return NextResponse.json({ error: 'Failed to fetch feed.' }, { status: 500 });
  }
}

// POST: Create a new post
export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const body = await req.json();
    const { content, classIds } = body;

    if (!content || !content.trim()) {
      return NextResponse.json({ error: 'Post content is required.' }, { status: 400 });
    }

    if (content.trim().length > 2000) {
      return NextResponse.json({ error: 'Post content must be under 2000 characters.' }, { status: 400 });
    }

    // Validate classIds if provided
    const selectedClassIds: string[] = Array.isArray(classIds) ? classIds : (classIds ? [classIds] : []);

    if (selectedClassIds.length > 0) {
      if (session.role === 'STUDENT') {
        for (const cid of selectedClassIds) {
          const enrollment = await prisma.classStudent.findUnique({
            where: { classId_studentId: { classId: cid, studentId: session.id } },
          });
          if (!enrollment) {
            return NextResponse.json({ error: 'You are not enrolled in one of the selected classes.' }, { status: 403 });
          }
        }
      } else if (session.role === 'TRAINER') {
        for (const cid of selectedClassIds) {
          const assignment = await prisma.classTrainer.findUnique({
            where: { classId_trainerId: { classId: cid, trainerId: session.id } },
          });
          if (!assignment) {
            return NextResponse.json({ error: 'You are not assigned to one of the selected classes.' }, { status: 403 });
          }
        }
      }
    }

    const post = await prisma.post.create({
      data: {
        authorId: session.id,
        content: content.trim(),
        classes: {
          create: selectedClassIds.map((cid) => ({ classId: cid })),
        },
      },
      include: {
        author: { select: { id: true, name: true, role: true, profilePhoto: true } },
        classes: { include: { class: { select: { id: true, name: true } } } },
      },
    });

    return NextResponse.json({
      success: true,
      post: {
        id: post.id,
        content: post.content,
        author: post.author,
        classes: post.classes.map((pc) => pc.class),
        createdAt: post.createdAt,
        commentCount: 0,
        likeCount: 0,
        likedByMe: false,
      },
    });
  } catch (error) {
    console.error('Create post error:', error);
    return NextResponse.json({ error: 'Failed to create post.' }, { status: 500 });
  }
}