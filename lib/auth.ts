import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';

const JWT_SECRET = process.env.JWT_SECRET || 'wls_super_secret_jwt_key_2026_wessam_learning_system_secure_786';

export interface UserSession {
  id: string;
  email: string;
  name: string;
  role: 'ADMIN' | 'TRAINER' | 'STUDENT';
  registrationId?: string | null;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
}

export async function verifyPassword(password: string, hashed: string): Promise<boolean> {
  return bcrypt.compare(password, hashed);
}

export function signToken(payload: UserSession): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

export function verifyToken(token: string): UserSession | null {
  try {
    return jwt.verify(token, JWT_SECRET) as UserSession;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<UserSession | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('wls_token')?.value;
    if (!token) return null;
    return verifyToken(token);
  } catch {
    return null;
  }
}

// Role hierarchy: ADMIN > TRAINER > STUDENT
// Higher roles can access lower role routes (up-to-down access allowed)
export const ROLE_HIERARCHY: Record<'ADMIN' | 'TRAINER' | 'STUDENT', number> = {
  ADMIN: 3,
  TRAINER: 2,
  STUDENT: 1,
};

/**
 * Check if user's role has access to a route requiring minimumRole
 * Returns true if userRole >= minimumRole in hierarchy
 */
export function hasRoleAccess(userRole: string, minimumRole: 'ADMIN' | 'TRAINER' | 'STUDENT'): boolean {
  const userLevel = ROLE_HIERARCHY[userRole as keyof typeof ROLE_HIERARCHY] ?? 0;
  const requiredLevel = ROLE_HIERARCHY[minimumRole];
  return userLevel >= requiredLevel;
}

/**
 * Ensures Master Admin exists in database according to environment variables.
 * Automatically bootstraps if no admin record is found.
 */
export async function ensureMasterAdmin() {
  try {
    const adminEmail = (process.env.ADMIN_EMAIL || 'wessamaftab@gmail.com').toLowerCase().trim();
    const adminPassword = process.env.ADMIN_PASSWORD || 'Sami@n78600';
    const adminName = process.env.ADMIN_NAME || 'Wessam Aftab (Master Admin)';

    const existingAdmin = await prisma.user.findFirst({
      where: { role: 'ADMIN' },
    });

    if (!existingAdmin) {
      const passwordHash = await hashPassword(adminPassword);
      await prisma.user.upsert({
        where: { email: adminEmail },
        update: {
          role: 'ADMIN',
          name: adminName,
          passwordHash,
        },
        create: {
          email: adminEmail,
          name: adminName,
          role: 'ADMIN',
          passwordHash,
        },
      });
      console.log('✅ Auto-bootstrapped Master Admin:', adminEmail);
    }
  } catch (error) {
    console.error('Master admin bootstrap check error:', error);
  }
}
