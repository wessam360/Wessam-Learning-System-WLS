import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, hashPassword } from '@/lib/auth';
import Papa from 'papaparse';

export const dynamic = 'force-dynamic';

interface StudentCsvRow {
  registration_id: string;
  student_name: string;
  phone_number: string;
  password: string;
  email?: string;
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized. Admin access required.' }, { status: 401 });
    }

    let csvContent = '';
    let classId = '';

    const contentType = req.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const body = await req.json();
      csvContent = body.csvContent;
      classId = body.classId;
    } else if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const file = formData.get('file') as File;
      classId = (formData.get('classId') as string) || '';
      if (file) {
        csvContent = await file.text();
      }
    }

    if (!classId) {
      return NextResponse.json({ error: 'Target Class ID is required.' }, { status: 400 });
    }

    if (!csvContent || !csvContent.trim()) {
      return NextResponse.json({ error: 'CSV content or file is required.' }, { status: 400 });
    }

    // Verify class exists
    const classExists = await prisma.class.findUnique({ where: { id: classId } });
    if (!classExists) {
      return NextResponse.json({ error: 'Selected class does not exist.' }, { status: 404 });
    }

    // Parse CSV
    const parsed = Papa.parse<StudentCsvRow>(csvContent.trim(), {
      header: true,
      skipEmptyLines: true,
      transformHeader: (header) => header.trim().toLowerCase().replace(/\s+/g, '_'),
    });

    if (parsed.errors.length > 0 && parsed.data.length === 0) {
      return NextResponse.json(
        { error: `CSV parsing failed: ${parsed.errors[0]?.message || 'Invalid CSV structure'}` },
        { status: 400 }
      );
    }

    const rows = parsed.data;

    // Validate header fields
    if (rows.length === 0) {
      return NextResponse.json({ error: 'CSV is empty.' }, { status: 400 });
    }

    const firstRow = rows[0];
    if (!('registration_id' in firstRow && 'student_name' in firstRow && 'password' in firstRow)) {
      return NextResponse.json(
        {
          error:
            'Compulsory CSV format mismatch. Required headers: registration_id, student_name, phone_number, password',
        },
        { status: 400 }
      );
    }

    interface PreparedStudent {
      registrationId: string;
      name: string;
      email: string;
      phoneNumber: string | null;
      passwordHash: string;
    }

    // Pre-hash passwords and prepare records
    const preparedRecords: PreparedStudent[] = [];
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const regId = (r.registration_id || '').trim();
      const name = (r.student_name || '').trim();
      const phone = (r.phone_number || '').trim();
      const rawPassword = (r.password || '').trim();

      if (!regId || !name || !rawPassword) {
        return NextResponse.json(
          { error: `Row ${i + 1} is missing compulsory fields (registration_id, student_name, or password).` },
          { status: 400 }
        );
      }

      const cleanEmail = r.email?.trim().toLowerCase() || `${regId.toLowerCase()}@wls.student`;
      const passwordHash = await hashPassword(rawPassword);

      preparedRecords.push({
        registrationId: regId,
        name,
        email: cleanEmail,
        phoneNumber: phone || null,
        passwordHash,
      });
    }

    // Execute within a database transaction block (BEGIN/COMMIT/ROLLBACK) to guarantee data integrity
    const importedCount = await prisma.$transaction(async (tx) => {
      let count = 0;
      for (const record of preparedRecords) {
        // Upsert user
        const student = await tx.user.upsert({
          where: { registrationId: record.registrationId },
          update: {
            name: record.name,
            phoneNumber: record.phoneNumber,
            passwordHash: record.passwordHash,
            role: 'STUDENT',
          },
          create: {
            registrationId: record.registrationId,
            name: record.name,
            email: record.email,
            phoneNumber: record.phoneNumber,
            passwordHash: record.passwordHash,
            role: 'STUDENT',
          },
        });

        // Enroll into class
        await tx.classStudent.upsert({
          where: {
            classId_studentId: {
              classId,
              studentId: student.id,
            },
          },
          update: {},
          create: {
            classId,
            studentId: student.id,
          },
        });

        count++;
      }
      return count;
    });

    return NextResponse.json({
      success: true,
      message: `Transaction committed: Successfully bulk-registered and enrolled ${importedCount} students into ${classExists.name}.`,
      count: importedCount,
    });
  } catch (error: unknown) {
    console.error('Bulk CSV ingestion error:', error);
    const msg = error instanceof Error ? error.message : 'Database transaction failed';
    return NextResponse.json(
      { error: `Bulk insertion aborted (Transaction Rolled Back): ${msg}` },
      { status: 500 }
    );
  }
}
