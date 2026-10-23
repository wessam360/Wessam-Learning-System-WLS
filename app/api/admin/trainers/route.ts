import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, hashPassword } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const trainers = await prisma.user.findMany({
      where: { role: 'TRAINER' },
      select: {
        id: true,
        name: true,
        email: true,
        phoneNumber: true,
        createdAt: true,
        trainerClasses: {
          include: {
            class: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: { name: 'asc' },
    });

    return NextResponse.json({ success: true, trainers });
  } catch (error) {
    console.error('Admin get trainers error:', error);
    return NextResponse.json({ error: 'Failed to fetch trainers.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const body = await req.json();
    const action = body.action ? String(body.action).toUpperCase() : '';

    if (action === 'CREATE') {
      const { name, email, password, phoneNumber, classId } = body;
      if (!name || !email || !password) {
        return NextResponse.json({ error: 'Name, email, and password are required.' }, { status: 400 });
      }

      const cleanEmail = email.toLowerCase().trim();
      const existing = await prisma.user.findUnique({ where: { email: cleanEmail } });
      if (existing) {
        return NextResponse.json({ error: 'A user with this email already exists.' }, { status: 409 });
      }

      const passwordHash = await hashPassword(password);
      const trainer = await prisma.user.create({
        data: {
          name: name.trim(),
          email: cleanEmail,
          phoneNumber: phoneNumber ? phoneNumber.trim() : null,
          passwordHash,
          role: 'TRAINER',
          trainerClasses: classId
            ? {
                create: { classId },
              }
            : undefined,
        },
      });

      return NextResponse.json({ success: true, trainer });
    } else if (action === 'ASSIGN') {
      const { trainerId, classId } = body;
      if (!trainerId || !classId) {
        return NextResponse.json({ error: 'Trainer ID and Class ID are required.' }, { status: 400 });
      }

      await prisma.classTrainer.upsert({
        where: {
          classId_trainerId: {
            classId,
            trainerId,
          },
        },
        update: {},
        create: {
          classId,
          trainerId,
        },
      });

      return NextResponse.json({ success: true, message: 'Trainer assigned to class.' });
    } else if (action === 'UNASSIGN') {
      const { trainerId, classId } = body;
      if (!trainerId || !classId) {
        return NextResponse.json({ error: 'Trainer ID and Class ID are required.' }, { status: 400 });
      }

      await prisma.classTrainer.deleteMany({
        where: {
          classId,
          trainerId,
        },
      });

      return NextResponse.json({ success: true, message: 'Trainer removed from class.' });
    } else if (action === 'DELETE') {
      const { trainerId } = body;
      if (!trainerId) {
        return NextResponse.json({ error: 'Trainer ID is required.' }, { status: 400 });
      }

      // Ensure target user is a trainer
      const targetUser = await prisma.user.findUnique({ where: { id: trainerId } });
      if (!targetUser || targetUser.role !== 'TRAINER') {
        return NextResponse.json({ error: 'Trainer not found or cannot be deleted.' }, { status: 404 });
      }

      // Delete class trainer associations
      await prisma.classTrainer.deleteMany({
        where: { trainerId },
      });

      // Delete trainer user record
      await prisma.user.delete({
        where: { id: trainerId },
      });

      return NextResponse.json({ success: true, message: 'Trainer deleted successfully.' });
    }

    return NextResponse.json({ error: 'Invalid action.' }, { status: 400 });
  } catch (error) {
    console.error('Admin trainer management error:', error);
    return NextResponse.json({ error: 'Trainer action failed.' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const trainerId = searchParams.get('trainerId');

    if (!trainerId) {
      return NextResponse.json({ error: 'Trainer ID parameter required.' }, { status: 400 });
    }

    const targetUser = await prisma.user.findUnique({ where: { id: trainerId } });
    if (!targetUser || targetUser.role !== 'TRAINER') {
      return NextResponse.json({ error: 'Trainer not found.' }, { status: 404 });
    }

    await prisma.classTrainer.deleteMany({
      where: { trainerId },
    });

    await prisma.user.delete({
      where: { id: trainerId },
    });

    return NextResponse.json({ success: true, message: 'Trainer deleted successfully.' });
  } catch (error) {
    console.error('Delete trainer error:', error);
    return NextResponse.json({ error: 'Failed to delete trainer.' }, { status: 500 });
  }
}
