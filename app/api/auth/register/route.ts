import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hashPassword, signToken } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { name, email, password, phoneNumber, role, courseName, classId } = body;

    if (!name || !email || !password) {
      return NextResponse.json({ error: 'Name, email, and password are required.' }, { status: 400 });
    }

    const cleanEmail = email.toLowerCase().trim();

    const existingUser = await prisma.user.findUnique({ where: { email: cleanEmail } });

    if (existingUser) {
      return NextResponse.json({ error: 'An account with this email address already exists.' }, { status: 409 });
    }

    const passwordHash = await hashPassword(password);
    const isTrainer = role === 'TRAINER';

    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: cleanEmail,
        phoneNumber: phoneNumber ? phoneNumber.trim() : null,
        passwordHash,
        role: isTrainer ? 'TRAINER' : 'STUDENT',
      },
    });

    // Assign to an existing selected class (both STUDENT and TRAINER), or create a new class for a TRAINER via courseName.
    if (classId && classId !== '__NO_CLASS__') {
      if (isTrainer) {
        await prisma.classTrainer.upsert({
          where: { classId_trainerId: { classId, trainerId: user.id } },
          update: {},
          create: { classId, trainerId: user.id },
        });
      } else {
        await prisma.classStudent.upsert({
          where: { classId_studentId: { classId, studentId: user.id } },
          update: {},
          create: { classId, studentId: user.id },
        });
      }
    } else if (isTrainer && courseName) {
      await prisma.class.create({
        data: {
          name: courseName.trim(),
          description: `Course created during trainer registration: ${courseName.trim()}`,
          trainers: { create: { trainerId: user.id } },
        },
      });
    }

    const sessionPayload = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role as 'ADMIN' | 'TRAINER' | 'STUDENT',
      registrationId: user.registrationId,
    };

    const token = signToken(sessionPayload);

    const response = NextResponse.json({ success: true, user: sessionPayload });

    response.cookies.set('wls_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    });

    return response;
  } catch (error: unknown) {
    console.error('Registration error:', error);
    const msg = error instanceof Error ? error.message : 'Database error';
    return NextResponse.json(
      { error: `Registration failed: ${msg}` },
      { status: 500 }
    );
  }
}