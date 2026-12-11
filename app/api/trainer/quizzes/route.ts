import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, hasRoleAccess } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const session = await getSession();
    if (!session || !hasRoleAccess(session.role, 'TRAINER')) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const classId = searchParams.get('classId');

    if (!classId) {
      return NextResponse.json({ error: 'classId is required.' }, { status: 400 });
    }

    const quizzes = await prisma.quiz.findMany({
      where: { classId },
      include: {
        questions: {
          select: {
            id: true,
            questionText: true,
            options: true,
            correctOption: true,
            marks: true,
          },
        },
        attempts: {
          include: {
            student: { select: { id: true, name: true, registrationId: true } },
          },
          orderBy: { score: 'desc' },
        },
        _count: {
          select: {
            questions: true,
            attempts: true,
          },
        },
      },
      orderBy: { openingTime: 'desc' },
    });

    return NextResponse.json({ success: true, quizzes });
  } catch (error) {
    console.error('Trainer get quizzes error:', error);
    return NextResponse.json({ error: 'Failed to fetch quizzes.' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await getSession();
    if (!session || !hasRoleAccess(session.role, 'TRAINER')) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const body = await req.json();
    const { quizId, openingTime, closingTime, durationMinutes, suspensionEnabled, suspensionMinutes, allowLateSubmission, lateSubmissionMinutes, isActive, questions, questionsPerStudent, totalMarks } = body;

    if (!quizId) {
      return NextResponse.json({ error: 'quizId is required.' }, { status: 400 });
    }

    const quiz = await prisma.quiz.findUnique({ where: { id: quizId }, include: { questions: true, attempts: { where: { submittedAt: null } } } });
    if (!quiz) {
      return NextResponse.json({ error: 'Quiz not found.' }, { status: 404 });
    }

    const updateData: Record<string, unknown> = {};

    if (openingTime) {
      const openDate = new Date(openingTime);
      if (isNaN(openDate.getTime())) {
        return NextResponse.json({ error: 'Invalid opening datetime.' }, { status: 400 });
      }
      updateData.openingTime = openDate;
    }

    if (closingTime) {
      const closeDate = new Date(closingTime);
      if (isNaN(closeDate.getTime())) {
        return NextResponse.json({ error: 'Invalid closing datetime.' }, { status: 400 });
      }
      updateData.closingTime = closeDate;
    }

    if (updateData.openingTime && updateData.closingTime) {
      if ((updateData.closingTime as Date) <= (updateData.openingTime as Date)) {
        return NextResponse.json({ error: 'Closing time must be after opening time.' }, { status: 400 });
      }
    } else if (updateData.openingTime && !updateData.closingTime) {
      if ((updateData.openingTime as Date) >= quiz.closingTime) {
        return NextResponse.json({ error: 'New opening time must be before current closing time.' }, { status: 400 });
      }
    } else if (!updateData.openingTime && updateData.closingTime) {
      if ((updateData.closingTime as Date) <= quiz.openingTime) {
        return NextResponse.json({ error: 'New closing time must be after current opening time.' }, { status: 400 });
      }
    }

    if (durationMinutes !== undefined) {
      const parsed = durationMinutes === null || durationMinutes === '' ? null : Number(durationMinutes);
      if (parsed !== null && (isNaN(parsed) || parsed < 1)) {
        return NextResponse.json({ error: 'Duration must be at least 1 minute or null.' }, { status: 400 });
      }
      updateData.durationMinutes = parsed;
    }

    if (suspensionEnabled !== undefined) {
      updateData.suspensionEnabled = Boolean(suspensionEnabled);
    }

    if (suspensionMinutes !== undefined) {
      const parsed = suspensionMinutes === null || suspensionMinutes === '' ? null : Number(suspensionMinutes);
      if (parsed !== null && (isNaN(parsed) || parsed < 1)) {
        return NextResponse.json({ error: 'Suspension minutes must be at least 1.' }, { status: 400 });
      }
      if (parsed !== null) updateData.suspensionMinutes = parsed;
    }

    if (allowLateSubmission !== undefined) {
      updateData.allowLateSubmission = Boolean(allowLateSubmission);
    }

    if (lateSubmissionMinutes !== undefined) {
      const parsed = lateSubmissionMinutes === null || lateSubmissionMinutes === '' ? 0 : Number(lateSubmissionMinutes);
      if (isNaN(parsed) || parsed < 0) {
        return NextResponse.json({ error: 'Late submission minutes must be 0 or greater.' }, { status: 400 });
      }
      updateData.lateSubmissionMinutes = parsed;
    }

    // Manual activate/deactivate toggle
    if (isActive !== undefined) {
      updateData.isActive = Boolean(isActive);
    }

    // Change questions: replace all questions, recalc totalMarks, clear attempts
    if (Array.isArray(questions) && questions.length > 0) {
      const formattedQuestions = questions.map((q: any) => {
        const optionsArray = Array.isArray(q.options) ? q.options : ['Option A', 'Option B', 'Option C', 'Option D'];
        const correctIdx = typeof q.correctOption === 'number' ? q.correctOption : 0;
        return {
          questionText: q.questionText || 'Question text',
          options: JSON.stringify(optionsArray),
          correctOption: correctIdx,
          marks: Number(q.marks) || 1,
        };
      });

      const parsedPerStudent =
        questionsPerStudent !== undefined && questionsPerStudent !== null && questionsPerStudent !== ''
          ? Number(questionsPerStudent)
          : null;

      const poolMarks = formattedQuestions.reduce((sum: number, q: any) => sum + q.marks, 0);
      const calculatedTotalMarks = totalMarks
        ? Number(totalMarks)
        : parsedPerStudent && parsedPerStudent < formattedQuestions.length
        ? Math.round((poolMarks / formattedQuestions.length) * parsedPerStudent * 100) / 100
        : poolMarks;

      updateData.totalMarks = calculatedTotalMarks;
      if (questionsPerStudent !== undefined) {
        updateData.questionsPerStudent =
          parsedPerStudent !== null && parsedPerStudent < formattedQuestions.length ? parsedPerStudent : null;
      }

      // Replace questions
      await prisma.question.deleteMany({ where: { quizId } });
      await prisma.question.createMany({
        data: formattedQuestions.map((q: any) => ({ ...q, quizId })),
      });

      // Clear attempts since questions changed
      await prisma.quizAttempt.deleteMany({ where: { quizId } });
      // Per-student deadline extensions belonged to the old question set.
      await prisma.quizDeadlineExtension.deleteMany({ where: { quizId } });
    }

    const timesChanged = Boolean(updateData.openingTime || updateData.closingTime);

    // When deactivating, auto-submit all in-progress attempts
    if (isActive === false && quiz.attempts && quiz.attempts.length > 0) {
      const now = new Date();
      for (const attempt of quiz.attempts) {
        if (attempt.submittedAt) continue;
        // grade
        let score = 0;
        const savedAnswers = (() => { try { return JSON.parse(attempt.answers || '{}'); } catch { return {}; } })();
        for (const q of quiz.questions) {
          let opts: string[] = [];
          try { opts = JSON.parse(q.options); } catch { opts = ['A','B','C','D']; }
          const correctText = opts[q.correctOption];
          if (savedAnswers[q.id] === correctText) score += q.marks;
        }
        await prisma.quizAttempt.update({
          where: { id: attempt.id },
          data: { answers: JSON.stringify(savedAnswers), score, submittedAt: now },
        });
      }
    }

    const updatedQuiz = await prisma.quiz.update({
      where: { id: quizId },
      data: updateData,
      include: { questions: true, _count: { select: { questions: true, attempts: true } } },
    });

    // Reschedule: delete all old attempts only when times changed
    if (timesChanged) {
      await prisma.quizAttempt.deleteMany({ where: { quizId } });
      // Extensions were granted against the old schedule; the new times apply to everyone.
      await prisma.quizDeadlineExtension.deleteMany({ where: { quizId } });
    }

    return NextResponse.json({
      success: true,
      message: timesChanged
        ? 'Quiz rescheduled. All previous student attempts and marks have been cleared.'
        : isActive === false
        ? 'Quiz deactivated. All in-progress attempts have been submitted.'
        : isActive === true
        ? 'Quiz activated.'
        : 'Quiz updated successfully.',
      quiz: updatedQuiz,
    });
  } catch (error) {
    console.error('Reschedule quiz error:', error);
    return NextResponse.json({ error: 'Failed to reschedule quiz.' }, { status: 500 });
  }
}
export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || !hasRoleAccess(session.role, 'TRAINER')) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const body = await req.json();
    const { classId, title, openingTime, closingTime, totalMarks, questions, questionsPerStudent, durationMinutes, suspensionEnabled, suspensionMinutes, allowLateSubmission, lateSubmissionMinutes } = body;

    if (!classId || !title || !openingTime || !closingTime || !Array.isArray(questions)) {
      return NextResponse.json(
        { error: 'classId, title, openingTime, closingTime, and questions array are required.' },
        { status: 400 }
      );
    }

    const openDate = new Date(openingTime);
    const closeDate = new Date(closingTime);

    if (isNaN(openDate.getTime()) || isNaN(closeDate.getTime())) {
      return NextResponse.json({ error: 'Invalid opening or closing datetime.' }, { status: 400 });
    }

    if (closeDate <= openDate) {
      return NextResponse.json({ error: 'Closing time must be after opening time.' }, { status: 400 });
    }

    if (questions.length === 0) {
      return NextResponse.json({ error: 'Quiz must contain at least 1 question.' }, { status: 400 });
    }

    const parsedPerStudent =
      questionsPerStudent !== undefined && questionsPerStudent !== null && questionsPerStudent !== ''
        ? Number(questionsPerStudent)
        : null;

    if (parsedPerStudent !== null && (isNaN(parsedPerStudent) || parsedPerStudent < 1)) {
      return NextResponse.json({ error: 'Questions per student must be at least 1.' }, { status: 400 });
    }

    if (parsedPerStudent !== null && parsedPerStudent > questions.length) {
      return NextResponse.json(
        { error: `Cannot select ${parsedPerStudent} questions when only ${questions.length} questions were provided.` },
        { status: 400 }
      );
    }

    const effectivePerStudent =
      parsedPerStudent !== null && parsedPerStudent < questions.length ? parsedPerStudent : null;

const parsedDuration =
      durationMinutes !== undefined && durationMinutes !== null && durationMinutes !== ''
        ? Number(durationMinutes)
        : null;

    if (parsedDuration !== null && (isNaN(parsedDuration) || parsedDuration < 1)) {
      return NextResponse.json({ error: 'Duration (minutes) must be at least 1.' }, { status: 400 });
    }

    const parsedSuspensionEnabled = suspensionEnabled === undefined ? true : Boolean(suspensionEnabled);
    const parsedSuspensionMinutes =
      suspensionMinutes !== undefined && suspensionMinutes !== null && suspensionMinutes !== ''
        ? Number(suspensionMinutes)
        : 5;
    if (isNaN(parsedSuspensionMinutes) || parsedSuspensionMinutes < 1) {
      return NextResponse.json({ error: 'Suspension minutes must be at least 1.' }, { status: 400 });
    }

    const parsedAllowLate = allowLateSubmission === undefined ? false : Boolean(allowLateSubmission);
    const parsedLateMinutes =
      lateSubmissionMinutes !== undefined && lateSubmissionMinutes !== null && lateSubmissionMinutes !== ''
        ? Number(lateSubmissionMinutes)
        : 0;
    if (isNaN(parsedLateMinutes) || parsedLateMinutes < 0) {
      return NextResponse.json({ error: 'Late submission minutes must be 0 or greater.' }, { status: 400 });
    }

    // Prepare questions
    const formattedQuestions = questions.map((q: any) => {
      const optionsArray = Array.isArray(q.options) ? q.options : ['Option A', 'Option B', 'Option C', 'Option D'];
      const correctIdx = typeof q.correctOption === 'number' ? q.correctOption : 0;
      return {
        questionText: q.questionText || 'Question text',
        options: JSON.stringify(optionsArray),
        correctOption: correctIdx,
        marks: Number(q.marks) || 1,
      };
    });

    const poolMarks = formattedQuestions.reduce((sum, q) => sum + q.marks, 0);
    const calculatedTotalMarks = totalMarks
      ? Number(totalMarks)
      : effectivePerStudent
      ? Math.round((poolMarks / formattedQuestions.length) * effectivePerStudent * 100) / 100
      : poolMarks;

    const quiz = await prisma.quiz.create({
      data: {
        classId,
        title: title.trim(),
        openingTime: openDate,
        closingTime: closeDate,
        totalMarks: calculatedTotalMarks,
        questionsPerStudent: effectivePerStudent,
        durationMinutes: parsedDuration,
        suspensionEnabled: parsedSuspensionEnabled,
        suspensionMinutes: parsedSuspensionMinutes,
        allowLateSubmission: parsedAllowLate,
        lateSubmissionMinutes: parsedLateMinutes,
        questions: {
          create: formattedQuestions,
        },
      },
      include: {
        questions: true,
      },
    });

    return NextResponse.json({ success: true, quiz });
  } catch (error) {
    console.error('Trainer create quiz error:', error);
    return NextResponse.json({ error: 'Failed to create quiz.' }, { status: 500 });
  }
}
