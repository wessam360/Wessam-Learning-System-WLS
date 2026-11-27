import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import ExcelJS from 'exceljs';
import Papa from 'papaparse';

export const dynamic = 'force-dynamic';

interface ParsedQuestion {
  questionText: string;
  options: string[];
  correctOption: number;
  marks: number;
}

/**
 * Safely extract string value from an ExcelJS cell (handles plain values, richText, formulas).
 */
function cellToString(value: ExcelJS.CellValue): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return String(value).trim();
  }
  if (typeof value === 'object') {
    if ('richText' in value && Array.isArray(value.richText)) {
      return value.richText.map((part) => part.text || '').join('').trim();
    }
    if ('result' in value && value.result !== undefined && value.result !== null) {
      return String(value.result).trim();
    }
    if ('text' in value && typeof value.text === 'string') {
      return value.text.trim();
    }
  }
  return String(value).trim();
}

/**
 * Resolve correct option index (0-3) from letter ("A"-"D"), number ("1"-"4"), or exact option text.
 */
function resolveCorrectOption(raw: string, options: string[]): number {
  const cleaned = raw.trim();
  if (!cleaned) return 0;

  const upper = cleaned.toUpperCase();
  if (upper === 'A' || upper === '1' || upper === 'OPTION A') return 0;
  if (upper === 'B' || upper === '2' || upper === 'OPTION B') return 1;
  if (upper === 'C' || upper === '3' || upper === 'OPTION C') return 2;
  if (upper === 'D' || upper === '4' || upper === 'OPTION D') return 3;

  // Fallback: match against option text
  const textIdx = options.findIndex((opt) => opt.trim().toLowerCase() === cleaned.toLowerCase());
  if (textIdx !== -1) return textIdx;

  return -1;
}

/**
 * Find first matching column name from a list of aliases.
 */
function pickField(row: Record<string, string>, aliases: string[]): string {
  for (const key of aliases) {
    if (key in row && row[key] !== '') {
      return row[key];
    }
  }
  return '';
}

function normalizeRowsToQuestions(rawRows: Record<string, string>[]): ParsedQuestion[] {
  const questions: ParsedQuestion[] = [];

  for (let i = 0; i < rawRows.length; i++) {
    const r = rawRows[i];
    const rowNum = i + 2;

    const qText = pickField(r, ['question', 'question_text', 'q', 'prompt']);
    const optA = pickField(r, ['option_a', 'a', 'opt_a', 'option_1', 'option1']);
    const optB = pickField(r, ['option_b', 'b', 'opt_b', 'option_2', 'option2']);
    const optC = pickField(r, ['option_c', 'c', 'opt_c', 'option_3', 'option3']);
    const optD = pickField(r, ['option_d', 'd', 'opt_d', 'option_4', 'option4']);
    const ansRaw = pickField(r, ['correct_option', 'correct', 'answer', 'ans', 'key', 'correct_answer']);
    const marksRaw = pickField(r, ['marks', 'points', 'score']);

    // Skip completely empty rows
    if (!qText && !optA && !optB && !optC && !optD) continue;

    if (!qText) {
      throw new Error(`Row ${rowNum}: Missing question text.`);
    }

    const options = [optA, optB, optC, optD].filter((o) => o.length > 0);
    if (options.length < 2) {
      throw new Error(`Row ${rowNum}: At least 2 options (option_a, option_b) are required.`);
    }

    const correctIdx = ansRaw ? resolveCorrectOption(ansRaw, options) : 0;
    if (correctIdx < 0 || correctIdx >= options.length) {
      throw new Error(
        `Row ${rowNum}: Invalid correct_option "${ansRaw}". Use A, B, C, D (or 1-${options.length}) matching available options.`
      );
    }

    const marks = marksRaw ? Math.max(1, Number(marksRaw) || 1) : 1;

    questions.push({
      questionText: qText,
      options,
      correctOption: correctIdx,
      marks,
    });
  }

  return questions;
}

/**
 * GET /api/trainer/quizzes/parse-excel
 * Downloads a styled sample .xlsx MCQ template with Guidelines sheet.
 */
export async function GET() {
  try {
    const session = await getSession();
    if (!session || (session.role !== 'TRAINER' && session.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Wessam Learning System (WLS)';

    // Sheet 1: MCQ Questions
    const sheet = workbook.addWorksheet('MCQ_Questions');
    sheet.columns = [
      { header: 'question', key: 'question', width: 48 },
      { header: 'option_a', key: 'option_a', width: 28 },
      { header: 'option_b', key: 'option_b', width: 28 },
      { header: 'option_c', key: 'option_c', width: 28 },
      { header: 'option_d', key: 'option_d', width: 28 },
      { header: 'correct_option', key: 'correct_option', width: 16 },
      { header: 'marks', key: 'marks', width: 10 },
    ];

    const headerRow = sheet.getRow(1);
    headerRow.eachCell((cell) => {
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF2563EB' },
      };
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
    });
    headerRow.height = 24;

    sheet.addRow({
      question: 'What does ACID stand for in relational databases?',
      option_a: 'Atomicity, Consistency, Isolation, Durability',
      option_b: 'Automated Code Integration Deployment',
      option_c: 'Advanced Cloud Infrastructure Design',
      option_d: 'Asynchronous Cache Index Directory',
      correct_option: 'A',
      marks: 1,
    });

    sheet.addRow({
      question: 'Which SQL command is used to undo an uncommitted transaction?',
      option_a: 'COMMIT',
      option_b: 'ROLLBACK',
      option_c: 'SELECT',
      option_d: 'TRUNCATE',
      correct_option: 'B',
      marks: 1,
    });

    sheet.addRow({
      question: 'What is the average time complexity of binary search?',
      option_a: 'O(n)',
      option_b: 'O(n^2)',
      option_c: 'O(log n)',
      option_d: 'O(1)',
      correct_option: 'C',
      marks: 2,
    });

    // Sheet 2: Guidelines
    const guide = workbook.addWorksheet('Guidelines');
    guide.columns = [
      { header: 'Field / Rule', key: 'field', width: 26 },
      { header: 'Details & Accepted Format', key: 'details', width: 72 },
    ];
    const guideHeader = guide.getRow(1);
    guideHeader.eachCell((cell) => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    });

    const guidelines = [
      ['question (Required)', 'The MCQ question prompt. Also accepts header "question_text".'],
      ['option_a, option_b (Required)', 'At least 2 options are required per question.'],
      ['option_c, option_d (Optional)', 'Leave blank if a question only has 2 or 3 options (e.g. True/False).'],
      ['correct_option (Required)', 'Enter A, B, C, or D (or 1, 2, 3, 4), OR the exact text of the correct option.'],
      ['marks (Optional)', 'Numeric marks for that question. Defaults to 1 if left empty.'],
      ['Bulk Questions', 'Upload any number of questions. You can optionally draw a random subset per student in the quiz builder.'],
      ['File Formats', 'Save as .xlsx (Excel Workbook) or .csv (UTF-8) before uploading.'],
    ];
    guidelines.forEach(([field, details]) => guide.addRow({ field, details }));

    const buffer = await workbook.xlsx.writeBuffer();

    return new Response(new Uint8Array(buffer), {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': 'attachment; filename="WLS_MCQ_Template.xlsx"',
      },
    });
  } catch (error) {
    console.error('MCQ template download error:', error);
    return NextResponse.json({ error: 'Failed to generate MCQ Excel template.' }, { status: 500 });
  }
}

/**
 * POST /api/trainer/quizzes/parse-excel
 * Parses an uploaded .xlsx or .csv file into structured ParsedQuestion[] for preview & editing.
 */
export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || (session.role !== 'TRAINER' && session.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No Excel or CSV file uploaded.' }, { status: 400 });
    }

    const fileName = file.name.toLowerCase();
    let rawRows: Record<string, string>[] = [];

    if (fileName.endsWith('.xlsx')) {
      const arrayBuffer = await file.arrayBuffer();
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(arrayBuffer);

      const sheet = workbook.worksheets[0];
      if (!sheet) {
        return NextResponse.json({ error: 'Excel file contains no worksheets.' }, { status: 400 });
      }

      const headerMap = new Map<number, string>();
      const headerRow = sheet.getRow(1);
      headerRow.eachCell((cell, colNumber) => {
        const key = cellToString(cell.value).toLowerCase().replace(/[\s-]+/g, '_');
        if (key) headerMap.set(colNumber, key);
      });

      if (headerMap.size === 0) {
        return NextResponse.json({ error: 'Header row (Row 1) is empty in the Excel sheet.' }, { status: 400 });
      }

      sheet.eachRow((row, rowNumber) => {
        if (rowNumber === 1) return;
        const record: Record<string, string> = {};
        headerMap.forEach((key, colNumber) => {
          record[key] = cellToString(row.getCell(colNumber).value);
        });
        rawRows.push(record);
      });
    } else if (fileName.endsWith('.csv')) {
      const csvText = await file.text();
      const parsed = Papa.parse<Record<string, string>>(csvText.trim(), {
        header: true,
        skipEmptyLines: true,
        transformHeader: (h) => h.trim().toLowerCase().replace(/[\s-]+/g, '_'),
      });
      if (parsed.errors.length > 0 && parsed.data.length === 0) {
        return NextResponse.json(
          { error: `CSV parsing failed: ${parsed.errors[0]?.message || 'Invalid CSV'}` },
          { status: 400 }
        );
      }
      rawRows = parsed.data;
    } else {
      return NextResponse.json(
        { error: 'Unsupported file format. Please upload an .xlsx Excel file or .csv file.' },
        { status: 400 }
      );
    }

    const questions = normalizeRowsToQuestions(rawRows);
    if (questions.length === 0) {
      return NextResponse.json(
        {
          error:
            'No valid MCQ rows found. Ensure Row 1 has headers: question, option_a, option_b, option_c, option_d, correct_option',
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      questions,
      count: questions.length,
    });
  } catch (error: unknown) {
    console.error('Excel MCQ parse error:', error);
    const msg = error instanceof Error ? error.message : 'Failed to parse Excel MCQ file.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
