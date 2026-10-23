import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyPassword, signToken, ensureMasterAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    // Ensure master admin exists in database on startup/login attempt
    await ensureMasterAdmin();

    const body = await req.json();
    const identifier = (body.identifier || body.email || '').trim();
    const password = body.password || '';

    if (!identifier || !password) {
      return NextResponse.json(
        { error: 'Email / Registration ID and password are required.' },
        { status: 400 }
      );
    }

    // Lookup user by either email or registrationId
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: identifier.toLowerCase() },
          { registrationId: identifier },
          { registrationId: identifier.toUpperCase() },
        ],
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: 'Invalid credentials. User record not found.' },
        { status: 401 }
      );
    }

    const isValid = await verifyPassword(password, user.passwordHash);
    if (!isValid) {
      return NextResponse.json(
        { error: 'Invalid email or password.' },
        { status: 401 }
      );
    }

    const sessionPayload = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role as 'ADMIN' | 'TRAINER' | 'STUDENT',
      registrationId: user.registrationId,
    };

    const token = signToken(sessionPayload);

    const response = NextResponse.json({
      success: true,
      user: sessionPayload,
    });

    response.cookies.set('wls_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: '/',
    });

    return response;
  } catch (error: unknown) {
    console.error('Login error:', error);
    const msg = error instanceof Error ? error.message : 'Database error';
    return NextResponse.json(
      { error: `Authentication failed: ${msg}` },
      { status: 500 }
    );
  }
}
