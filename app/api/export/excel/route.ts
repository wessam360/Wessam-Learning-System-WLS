import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { generateClassEvaluationExcel, ExportStudentRow } from '@/lib/export-excel';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const session = await getSession();
    if (!session || (session.role !== 'TRAINER' && session.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const classId = searchParams.get('classId');

    if (!classId) {
      return NextResponse.json({ error: 'classId is required.' }, { status: 400 });
    }

    // Role verification: If TRAINER, ensure assigned to this class
    if (session.role === 'TRAINER') {
      const assignment = await prisma.classTrainer.findUnique({
        where: {
          classId_trainerId: {
            classId,
            trainerId: session.id,
          },
        },
      });

      if (!assignment) {
        return NextResponse.json(
          { error: 'You are not assigned as an instructor to this class.' },
          { status: 403 }
        );
      }
    }

    // Fetch class info
    const classObj = await prisma.class.findUnique({
      where: { id: classId },
      include: {
        trainers: {
          include: {
            trainer: { select: { name: true } },
          },
        },
        quizzes: {
          orderBy: { openingTime: 'asc' },
          select: { id: true, title: true, totalMarks: true },
        },
        assignments: {
          orderBy: { deadline: 'asc' },
          select: { id: true, title: true, totalMarks: true },
        },
        students: {
          include: {
            student: {
              select: {
                id: true,
                name: true,
                registrationId: true,
                email: true,
                quizAttempts: true,
                assignmentSubmissions: true,
              },
            },
          },
          orderBy: { student: { name: 'asc' } },
        },
      },
    });

    if (!classObj) {
      return NextResponse.json({ error: 'Class not found.' }, { status: 404 });
    }

    const trainerName =
      classObj.trainers.map((t) => t.trainer.name).join(', ') || session.name;

    const studentRows: ExportStudentRow[] = classObj.students.map((cs) => {
      const student = cs.student;

      const quizScores: Record<string, number | null> = {};
      student.quizAttempts.forEach((attempt) => {
        if (attempt.submittedAt) {
          quizScores[attempt.quizId] = attempt.score;
        }
      });

      const assignmentScores: Record<string, number | null> = {};
      student.assignmentSubmissions.forEach((sub) => {
        assignmentScores[sub.assignmentId] = sub.obtainedMarks;
      });

      return {
        name: student.name,
        registrationId: student.registrationId,
        email: student.email,
        quizScores,
        assignmentScores,
      };
    });

    const excelBuffer = await generateClassEvaluationExcel({
      className: classObj.name,
      trainerName,
      quizzes: classObj.quizzes,
      assignments: classObj.assignments,
      students: studentRows,
    });

    const safeName = classObj.name.replace(/[^a-zA-Z0-9-]/g, '_');
    const filename = `WLS_Class_${safeName}_Consolidated_Results.xlsx`;

    return new Response(new Uint8Array(excelBuffer), {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Content-Length': excelBuffer.length.toString(),
      },
    });
  } catch (error) {
    console.error('Class evaluation Excel export error:', error);
    return NextResponse.json(
      { error: 'Failed to generate consolidated class evaluation sheet.' },
      { status: 500 }
    );
  }
}
