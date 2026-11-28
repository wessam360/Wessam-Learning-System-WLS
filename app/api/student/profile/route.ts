import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, hashPassword, verifyPassword } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// GET: Fetch profile
export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.id },
      select: {
        id: true,
        name: true,
        email: true,
        registrationId: true,
        phoneNumber: true,
        bio: true,
        profilePhoto: true,
        role: true,
        createdAt: true,
      },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, profile: user });
  } catch (error) {
    console.error('Get profile error:', error);
    return NextResponse.json({ error: 'Failed to fetch profile.' }, { status: 500 });
  }
}

// PATCH: Update profile (bio, email, phone, profilePhoto, password)
export async function PATCH(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const body = await req.json();
    const { bio, email, phoneNumber, profilePhoto, currentPassword, newPassword } = body;

    const user = await prisma.user.findUnique({
      where: { id: session.id },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }

    const updateData: Record<string, unknown> = {};

    // Update bio
    if (bio !== undefined) {
      updateData.bio = bio?.trim() || null;
    }

    // Update email
    if (email !== undefined && email !== user.email) {
      const trimmedEmail = email.trim().toLowerCase();
      if (!trimmedEmail || !trimmedEmail.includes('@')) {
        return NextResponse.json({ error: 'Invalid email address.' }, { status: 400 });
      }
      // Check if email is already taken
      const existing = await prisma.user.findUnique({ where: { email: trimmedEmail } });
      if (existing && existing.id !== session.id) {
        return NextResponse.json({ error: 'Email is already in use.' }, { status: 400 });
      }
      updateData.email = trimmedEmail;
    }

    // Update phone number
    if (phoneNumber !== undefined) {
      updateData.phoneNumber = phoneNumber?.trim() || null;
    }

    // Update profile photo (base64 or URL)
    if (profilePhoto !== undefined) {
      updateData.profilePhoto = profilePhoto || null;
    }

    // Change password
    if (newPassword) {
      if (!currentPassword) {
        return NextResponse.json({ error: 'Current password is required to change password.' }, { status: 400 });
      }

      const isValid = await verifyPassword(currentPassword, user.passwordHash);
      if (!isValid) {
        return NextResponse.json({ error: 'Current password is incorrect.' }, { status: 400 });
      }

      if (newPassword.length < 6) {
        return NextResponse.json({ error: 'New password must be at least 6 characters.' }, { status: 400 });
      }

      updateData.passwordHash = await hashPassword(newPassword);
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: 'No changes provided.' }, { status: 400 });
    }

    const updated = await prisma.user.update({
      where: { id: session.id },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        registrationId: true,
        phoneNumber: true,
        bio: true,
        profilePhoto: true,
        role: true,
      },
    });

    return NextResponse.json({ success: true, profile: updated, message: 'Profile updated successfully.' });
  } catch (error) {
    console.error('Update profile error:', error);
    return NextResponse.json({ error: 'Failed to update profile.' }, { status: 500 });
  }
}