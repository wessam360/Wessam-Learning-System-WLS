import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding for Wessam Learning System (WLS)...');

  const adminEmail = (process.env.ADMIN_EMAIL || 'wessamaftab@gmail.com').toLowerCase().trim();
  const adminPassword = process.env.ADMIN_PASSWORD || 'Sami@n78600';
  const adminName = process.env.ADMIN_NAME || 'Wessam Aftab (Master Admin)';

  const salt = await bcrypt.genSalt(10);
  const adminPasswordHash = await bcrypt.hash(adminPassword, salt);
  const trainerPasswordHash = await bcrypt.hash('TrainerPass123!', salt);
  const studentPasswordHash = await bcrypt.hash('student123', salt);

  // 1. Seed Master Admin
  const adminUser = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      name: adminName,
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
    },
    create: {
      email: adminEmail,
      name: adminName,
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
    },
  });
  console.log('✅ Master Admin initialized:', adminUser.email);

  // 2. Seed Lead Trainer
  const trainer = await prisma.user.upsert({
    where: { email: 'wessam.trainer@wls.edu' },
    update: {},
    create: {
      name: 'Prof. Wessam Aftab',
      email: 'wessam.trainer@wls.edu',
      phoneNumber: '+923001234567',
      passwordHash: trainerPasswordHash,
      role: 'TRAINER',
    },
  });
  console.log('✅ Lead Trainer created:', trainer.email);

  // 3. Seed Academic Classes
  const class1 = await prisma.class.upsert({
    where: { id: 'class-ai-batch-2026' },
    update: {},
    create: {
      id: 'class-ai-batch-2026',
      name: 'AI & Cloud Architecture (Batch 2026)',
      description: 'Enterprise AI Agent Systems, Cloud Orchestration, and Next.js 14+ Microservices.',
    },
  });

  const class2 = await prisma.class.upsert({
    where: { id: 'class-fs-batch-2026' },
    update: {},
    create: {
      id: 'class-fs-batch-2026',
      name: 'Full-Stack Enterprise Engineering (Batch 2026)',
      description: 'Distributed database architectures, PostgreSQL transaction scaling, and REST/GraphQL APIs.',
    },
  });

  // Assign Trainer to both classes
  await prisma.classTrainer.upsert({
    where: { classId_trainerId: { classId: class1.id, trainerId: trainer.id } },
    update: {},
    create: { classId: class1.id, trainerId: trainer.id },
  });

  await prisma.classTrainer.upsert({
    where: { classId_trainerId: { classId: class2.id, trainerId: trainer.id } },
    update: {},
    create: { classId: class2.id, trainerId: trainer.id },
  });
  console.log('✅ Academic Classes & Trainer Assignments created.');

  // 4. Seed Students
  const student1 = await prisma.user.upsert({
    where: { registrationId: 'REG-1001' },
    update: {},
    create: {
      registrationId: 'REG-1001',
      name: 'Muhammad Hamza',
      email: 'reg-1001@wls.student',
      phoneNumber: '+923001234567',
      passwordHash: studentPasswordHash,
      role: 'STUDENT',
    },
  });

  const student2 = await prisma.user.upsert({
    where: { registrationId: 'REG-1002' },
    update: {},
    create: {
      registrationId: 'REG-1002',
      name: 'Ayesha Khan',
      email: 'reg-1002@wls.student',
      phoneNumber: '+923007654321',
      passwordHash: studentPasswordHash,
      role: 'STUDENT',
    },
  });

  const student3 = await prisma.user.upsert({
    where: { registrationId: 'REG-1003' },
    update: {},
    create: {
      registrationId: 'REG-1003',
      name: 'Bilal Ahmed',
      email: 'reg-1003@wls.student',
      phoneNumber: '+923009988776',
      passwordHash: studentPasswordHash,
      role: 'STUDENT',
    },
  });

  // Enroll Students in Class 1
  for (const s of [student1, student2, student3]) {
    await prisma.classStudent.upsert({
      where: { classId_studentId: { classId: class1.id, studentId: s.id } },
      update: {},
      create: { classId: class1.id, studentId: s.id },
    });
  }
  console.log('✅ Sample Students created and enrolled in Class.');

  // 5. Seed Quizzes
  const now = new Date();
  const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  // Active Quiz (Ongoing exam)
  const activeQuiz = await prisma.quiz.upsert({
    where: { id: 'quiz-nextjs-arch' },
    update: {},
    create: {
      id: 'quiz-nextjs-arch',
      classId: class1.id,
      title: 'Next.js 14+ App Router & Server Architecture Exam',
      openingTime: twoHoursAgo,
      closingTime: tomorrow,
      totalMarks: 4,
      questions: {
        create: [
          {
            questionText: 'Which Next.js directive marks an API route or page as dynamically rendered on every request?',
            options: JSON.stringify([
              "export const dynamic = 'force-dynamic';",
              "export const render = 'server';",
              "export const ssr = true;",
              "'use client';",
            ]),
            correctOption: 0,
            marks: 1,
          },
          {
            questionText: 'What HTTP-only security flag prevents client-side JavaScript from accessing session JWT cookies?',
            options: JSON.stringify(['Secure', 'HttpOnly', 'SameSite=Lax', 'Cache-Control']),
            correctOption: 1,
            marks: 1,
          },
          {
            questionText: 'Which Prisma method guarantees atomic execution with automatic rollback upon failure?',
            options: JSON.stringify(['prisma.$connect()', 'prisma.$executeRaw()', 'prisma.$transaction()', 'prisma.$batch()']),
            correctOption: 2,
            marks: 1,
          },
          {
            questionText: 'How are questions represented in the WLS Automated Quiz Engine?',
            options: JSON.stringify([
              'Plain text only without options',
              'JSON-structured Multiple Choice Questions (MCQs) with options array and correct answer',
              'Binary BLOB data',
              'Markdown checklists',
            ]),
            correctOption: 1,
            marks: 1,
          },
        ],
      },
    },
  });

  // Closed Quiz (Completed for post-deadline review testing)
  const threeDaysAgo = new Date(now.getTime() - 72 * 60 * 60 * 1000);
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  const closedQuiz = await prisma.quiz.upsert({
    where: { id: 'quiz-postgres-db' },
    update: {},
    create: {
      id: 'quiz-postgres-db',
      classId: class1.id,
      title: 'PostgreSQL Relational Design & Indexing Checkpoint',
      openingTime: threeDaysAgo,
      closingTime: yesterday,
      totalMarks: 2,
      questions: {
        create: [
          {
            questionText: 'Which SQL command executes transactional commits in PostgreSQL?',
            options: JSON.stringify(['SAVE', 'COMMIT', 'PUSH', 'APPLY']),
            correctOption: 1,
            marks: 1,
          },
          {
            questionText: 'What is the default isolation level in PostgreSQL?',
            options: JSON.stringify(['Read Uncommitted', 'Read Committed', 'Repeatable Read', 'Serializable']),
            correctOption: 1,
            marks: 1,
          },
        ],
      },
    },
    include: { questions: true },
  });

  // Seed sample attempts for closed quiz
  await prisma.quizAttempt.upsert({
    where: { quizId_studentId: { quizId: closedQuiz.id, studentId: student1.id } },
    update: {},
    create: {
      quizId: closedQuiz.id,
      studentId: student1.id,
      score: 2,
      answers: JSON.stringify({
        [closedQuiz.questions[0].id]: 1,
        [closedQuiz.questions[1].id]: 1,
      }),
    },
  });

  await prisma.quizAttempt.upsert({
    where: { quizId_studentId: { quizId: closedQuiz.id, studentId: student2.id } },
    update: {},
    create: {
      quizId: closedQuiz.id,
      studentId: student2.id,
      score: 1,
      answers: JSON.stringify({
        [closedQuiz.questions[0].id]: 1,
        [closedQuiz.questions[1].id]: 0,
      }),
    },
  });
  console.log('✅ Active & Closed Quizzes with student attempts created.');

  // 6. Seed Assignment
  const inFiveDays = new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000);
  const assignment = await prisma.assignment.upsert({
    where: { id: 'assign-enterprise-lms' },
    update: {},
    create: {
      id: 'assign-enterprise-lms',
      classId: class1.id,
      title: 'Enterprise LMS Microservices Architecture Blueprint',
      description:
        'Submit a detailed technical report covering database schema design, RBAC middleware, automated quiz engines, and Excel evaluation sheet exports.',
      fileUrl: 'https://github.com/wessam360/Wessam-Learning-System-WLS',
      deadline: inFiveDays,
      totalMarks: 100,
    },
  });

  // Seed student submission
  await prisma.assignmentSubmission.upsert({
    where: { assignmentId_studentId: { assignmentId: assignment.id, studentId: student1.id } },
    update: {},
    create: {
      assignmentId: assignment.id,
      studentId: student1.id,
      fileUrl: 'https://github.com/m-hamza/lms-blueprint',
      obtainedMarks: 95,
      feedback: 'Outstanding architecture overview, comprehensive transactional design, and clear diagrams.',
    },
  });
  console.log('✅ Class Assignment & Sample Submission seeded.');

  console.log('🎉 WLS Database Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
