import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const classes = await prisma.class.findMany({
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });
    return NextResponse.json({ success: true, classes });
  } catch (error) {
    console.error('Auth classes error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch classes.' },
      { status: 500 }
    );
  }
}