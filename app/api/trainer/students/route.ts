import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, hasRoleAccess, hashPassword } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const session = await getSession();
    if (!session || !hasRoleAccess(session.role, 'TRAINER')) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const classId = searchParams.get('classId');

    // For trainers, only show classes they're assigned to
    let allowedClassIds: string[] = [];
    if (session.role === 'TRAINER') {
      const assignments = await prisma.classTrainer.findMany({
        where: { trainerId: session.id },
        select: { classId: true },
      });
      allowedClassIds = assignments.map((a) => a.classId);
    }

    if (classId) {
      // Verify trainer has access to this class
      if (session.role === 'TRAINER' && !allowedClassIds.includes(classId)) {
        return NextResponse.json({ error: 'Not assigned to this class.' }, { status: 403 });
      }

      const classStudents = await prisma.classStudent.findMany({
        where: { classId },
        include: {
          student: {
            select: {
              id: true,
              name: true,
              email: true,
              phoneNumber: true,
              registrationId: true,
              createdAt: true,
              updatedAt: true,
            },
          },
          class: { select: { id: true, name: true } },
        },
        orderBy: { student: { name: 'asc' } },
      });

      const students = classStudents.map((cs) => ({
        ...cs.student,
        className: cs.class.name,
        classId: cs.class.id,
      }));

      return NextResponse.json({ success: true, students, classId });
    }

    // No classId specified — return students from all allowed classes
    const targetClassIds =
      session.role === 'TRAINER' ? allowedClassIds : undefined;

    const classStudents = await prisma.classStudent.findMany({
      where: targetClassIds ? { classId: { in: targetClassIds } } : undefined,
      include: {
        student: {
          select: {
            id: true,
            name: true,
            email: true,
            phoneNumber: true,
            registrationId: true,
            createdAt: true,
            updatedAt: true,
          },
        },
        class: { select: { id: true, name: true } },
      },
      orderBy: { student: { name: 'asc' } },
    });

    // Deduplicate students (a student may be in multiple classes)
    const studentMap = new Map();
    for (const cs of classStudents) {
      if (!studentMap.has(cs.student.id)) {
        studentMap.set(cs.student.id, {
          ...cs.student,
          classes: [],
        });
      }
      studentMap.get(cs.student.id).classes.push({
        id: cs.class.id,
        name: cs.class.name,
      });
    }

    const students = Array.from(studentMap.values());

    // Fetch allowed classes for filter dropdown
    const classes = await prisma.class.findMany({
      where: session.role === 'TRAINER' ? { id: { in: allowedClassIds } } : undefined,
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });

    return NextResponse.json({ success: true, students, classes });
  } catch (error) {
    console.error('Trainer students directory error:', error);
    return NextResponse.json({ error: 'Failed to fetch students.' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await getSession();
    if (!session || !hasRoleAccess(session.role, 'TRAINER')) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const studentId = searchParams.get('studentId');
    const classId = searchParams.get('classId');

    if (!studentId) {
      return NextResponse.json({ error: 'studentId is required.' }, { status: 400 });
    }

    // For trainers, verify the student is in one of their assigned classes
    if (session.role === 'TRAINER') {
      const assignment = await prisma.classStudent.findFirst({
        where: {
          studentId,
          class: { trainers: { some: { trainerId: session.id } } },
        },
      });
      if (!assignment) {
        return NextResponse.json(
          { error: 'You do not have access to this student.' },
          { status: 403 }
        );
      }
    }

    // If classId specified, only remove from that class (unenroll)
    if (classId) {
      await prisma.classStudent.deleteMany({
        where: { studentId, classId },
      });
      return NextResponse.json({ success: true, message: 'Student unenrolled from class.' });
    }

    // Otherwise, fully remove the student
    await prisma.classStudent.deleteMany({ where: { studentId } });
    await prisma.quizAttempt.deleteMany({ where: { studentId } });
    await prisma.assignmentSubmission.deleteMany({ where: { studentId } });
    await prisma.user.delete({ where: { id: studentId } });

    return NextResponse.json({ success: true, message: 'Student removed successfully.' });
  } catch (error: unknown) {
    console.error('Trainer delete student error:', error);
    const msg = error instanceof Error ? error.message : 'Failed to remove student.';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || !hasRoleAccess(session.role, 'TRAINER')) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const body = await req.json();
    const { name, email, registrationId, phoneNumber, password, classId } = body;

    if (!name || !email) {
      return NextResponse.json({ error: 'Name and email are required.' }, { status: 400 });
    }

    // For trainers, verify class access
    if (session.role === 'TRAINER' && classId) {
      const cls = await prisma.class.findFirst({
        where: { id: classId, trainers: { some: { trainerId: session.id } } },
      });
      if (!cls) {
        return NextResponse.json({ error: 'You do not have access to this class.' }, { status: 403 });
      }
    }

    const existing = await prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } });
    if (existing) {
      return NextResponse.json({ error: 'A user with this email already exists.' }, { status: 409 });
    }

    const student = await prisma.user.create({
      data: {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        registrationId: registrationId?.trim() || null,
        phoneNumber: phoneNumber?.trim() || null,
        passwordHash: await hashPassword(password || 'Student@123'),
        role: 'STUDENT',
      },
      select: { id: true, name: true, email: true, registrationId: true, phoneNumber: true },
    });

    if (classId) {
      await prisma.classStudent.create({
        data: { classId, studentId: student.id },
      });
    }

    return NextResponse.json({ success: true, student });
  } catch (error: unknown) {
    console.error('Trainer create student error:', error);
    const msg = error instanceof Error ? error.message : 'Failed to create student.';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
export async function PUT(req: Request) {
  try {

    const session = await getSession();
    if (!session || !hasRoleAccess(session.role, 'TRAINER')) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const body = await req.json();
    const { studentId, name, email, phoneNumber, registrationId, password, classId } = body;

    if (!studentId) {
      return NextResponse.json({ error: 'studentId is required.' }, { status: 400 });
    }

    // For trainers, verify the student is in one of their assigned classes
    if (session.role === 'TRAINER') {
      const assignment = await prisma.classStudent.findFirst({
        where: {
          studentId,
          class: { trainers: { some: { trainerId: session.id } } },
        },
      });
      if (!assignment) {
        return NextResponse.json(
          { error: 'You do not have access to this student.' },
          { status: 403 }
        );
      }
    }

    // If changing class, verify trainer has access to the new class
    if (classId !== undefined && classId && classId !== '__NO_CLASS__' && session.role === 'TRAINER') {
      const cls = await prisma.class.findFirst({
        where: { id: classId, trainers: { some: { trainerId: session.id } } },
      });
      if (!cls) {
        return NextResponse.json({ error: 'You do not have access to this class.' }, { status: 403 });
      }
    }

    const updateData: Record<string, unknown> = {};
    if (name !== undefined) updateData.name = name.trim();
    if (email !== undefined) updateData.email = email.trim().toLowerCase();
    if (phoneNumber !== undefined) updateData.phoneNumber = phoneNumber?.trim() || null;
    if (registrationId !== undefined) updateData.registrationId = registrationId?.trim() || null;
    if (password) updateData.passwordHash = await hashPassword(password);

    const updated = await prisma.user.update({
      where: { id: studentId },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        phoneNumber: true,
        registrationId: true,
        updatedAt: true,
      },
    });

    // Update class enrollment if classId provided
    if (classId !== undefined) {
      // Remove from trainer's accessible classes only (safety)
      await prisma.classStudent.deleteMany({
        where: {
          studentId,
          class: { trainers: { some: { trainerId: session.id } } },
        },
      });
      if (classId && classId !== '__NO_CLASS__') {
        await prisma.classStudent.upsert({
          where: { classId_studentId: { classId, studentId } },
          update: {},
          create: { classId, studentId },
        });
      }
    }

    return NextResponse.json({ success: true, student: updated });
  } catch (error: unknown) {
    console.error('Trainer update student error:', error);
    const msg = error instanceof Error ? error.message : 'Failed to update student.';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}