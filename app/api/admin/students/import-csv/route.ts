import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, hashPassword } from '@/lib/auth';
import Papa from 'papaparse';
import ExcelJS from 'exceljs';

export const dynamic = 'force-dynamic';

interface StudentRow {
  registrationId: string;
  name: string;
  phone: string;
  password: string;
  email?: string;
}

/** Parse an Excel (.xlsx/.xls) buffer into StudentRow array */
async function parseExcel(buffer: ArrayBuffer): Promise<StudentRow[]> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);
  const sheet = workbook.worksheets[0];
  if (!sheet) throw new Error('Excel file has no worksheets.');

  // Read header row (row 1)
  const headerRow = sheet.getRow(1);
  const headers: string[] = [];
  headerRow.eachCell((cell) => {
    headers.push(String(cell.value ?? '').trim().toLowerCase().replace(/\s+/g, '_'));
  });

  const regIdx    = headers.indexOf('registration_id') + 1;
  const nameIdx   = headers.indexOf('student_name')    + 1;
  const phoneIdx  = headers.indexOf('phone_number')    + 1;
  const passIdx   = headers.indexOf('password')        + 1;
  const emailIdx  = headers.indexOf('email')           + 1;

  if (!regIdx || !nameIdx || !passIdx) {
    throw new Error(
      'Excel header mismatch. Required columns: registration_id, student_name, phone_number, password'
    );
  }

  const rows: StudentRow[] = [];
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return; // skip header
    const regId = String(row.getCell(regIdx).value ?? '').trim();
    const name  = String(row.getCell(nameIdx).value  ?? '').trim();
    const phone = phoneIdx ? String(row.getCell(phoneIdx).value ?? '').trim() : '';
    const pass  = String(row.getCell(passIdx).value  ?? '').trim();
    const email = emailIdx ? String(row.getCell(emailIdx).value ?? '').trim() : '';
    if (!regId && !name) return; // skip blank rows
    rows.push({ registrationId: regId, name, phone, password: pass, email });
  });

  return rows;
}

/** Parse CSV text into StudentRow array */
function parseCsv(csvText: string): StudentRow[] {
  const parsed = Papa.parse<Record<string, string>>(csvText.trim(), {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim().toLowerCase().replace(/\s+/g, '_'),
  });

  if (parsed.errors.length > 0 && parsed.data.length === 0) {
    throw new Error(`CSV parsing failed: ${parsed.errors[0]?.message || 'Invalid CSV structure'}`);
  }

  const firstRow = parsed.data[0] ?? {};
  if (!('registration_id' in firstRow && 'student_name' in firstRow && 'password' in firstRow)) {
    throw new Error(
      'CSV header mismatch. Required: registration_id, student_name, phone_number, password'
    );
  }

  return parsed.data.map((r) => ({
    registrationId: (r['registration_id'] ?? '').trim(),
    name:           (r['student_name']    ?? '').trim(),
    phone:          (r['phone_number']    ?? '').trim(),
    password:       (r['password']        ?? '').trim(),
    email:          (r['email']           ?? '').trim(),
  }));
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized. Admin access required.' }, { status: 401 });
    }

    let rows: StudentRow[] = [];
    let classId = '';

    const contentType = req.headers.get('content-type') || '';

    if (contentType.includes('application/json')) {
      // Paste mode: { classId, csvContent }
      const body = await req.json();
      classId = body.classId || '';
      const csvText = (body.csvContent || body.csvData || '').trim();
      if (!csvText) {
        return NextResponse.json({ error: 'CSV content is required.' }, { status: 400 });
      }
      rows = parseCsv(csvText);

    } else if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const file = formData.get('file') as File | null;
      classId = (formData.get('classId') as string) || '';

      if (!file) {
        return NextResponse.json({ error: 'No file was uploaded.' }, { status: 400 });
      }

      const fileName = file.name.toLowerCase();

      if (fileName.endsWith('.xlsx') || fileName.endsWith('.xls')) {
        // Excel mode
        const arrayBuffer = await file.arrayBuffer();
        rows = await parseExcel(arrayBuffer);
      } else {
        // CSV file mode
        const text = await file.text();
        rows = parseCsv(text);
      }
    } else {
      return NextResponse.json(
        { error: 'Unsupported content type. Use JSON (paste) or multipart/form-data (file upload).' },
        { status: 415 }
      );
    }

    if (!classId) {
      return NextResponse.json({ error: 'Target Class ID is required.' }, { status: 400 });
    }

    if (rows.length === 0) {
      return NextResponse.json({ error: 'No student rows found in the uploaded data.' }, { status: 400 });
    }

    // Verify class exists
    const classExists = await prisma.class.findUnique({ where: { id: classId } });
    if (!classExists) {
      return NextResponse.json({ error: 'Selected class does not exist.' }, { status: 404 });
    }

    // Validate each row and pre-hash passwords
    interface PreparedStudent {
      registrationId: string;
      name: string;
      email: string;
      phoneNumber: string | null;
      passwordHash: string;
    }

    const prepared: PreparedStudent[] = [];
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (!r.registrationId || !r.name || !r.password) {
        return NextResponse.json(
          { error: `Row ${i + 2} is missing required fields (registration_id, student_name, or password).` },
          { status: 400 }
        );
      }
      const email = r.email || `${r.registrationId.toLowerCase()}@wls.student`;
      const passwordHash = await hashPassword(r.password);
      prepared.push({
        registrationId: r.registrationId,
        name: r.name,
        email,
        phoneNumber: r.phone || null,
        passwordHash,
      });
    }

    // Atomic transaction: upsert students + enroll into class
    const importedCount = await prisma.$transaction(async (tx) => {
      let count = 0;
      for (const record of prepared) {
        const student = await tx.user.upsert({
          where: { registrationId: record.registrationId },
          update: { name: record.name, phoneNumber: record.phoneNumber, passwordHash: record.passwordHash, role: 'STUDENT' },
          create: {
            registrationId: record.registrationId,
            name: record.name,
            email: record.email,
            phoneNumber: record.phoneNumber,
            passwordHash: record.passwordHash,
            role: 'STUDENT',
          },
        });
        await tx.classStudent.upsert({
          where: { classId_studentId: { classId, studentId: student.id } },
          update: {},
          create: { classId, studentId: student.id },
        });
        count++;
      }
      return count;
    });

    return NextResponse.json({
      success: true,
      message: `Transaction committed: ${importedCount} students registered and enrolled into "${classExists.name}".`,
      count: importedCount,
    });
  } catch (error: unknown) {
    console.error('Bulk ingestion error:', error);
    const msg = error instanceof Error ? error.message : 'Database transaction failed';
    return NextResponse.json(
      { error: `Bulk insertion aborted (Transaction Rolled Back): ${msg}` },
      { status: 500 }
    );
  }
}
