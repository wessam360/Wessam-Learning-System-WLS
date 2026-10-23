import ExcelJS from 'exceljs';

export interface ExportStudentRow {
  name: string;
  registrationId: string | null;
  email: string;
  quizScores: Record<string, number | null>; // quizId -> score
  assignmentScores: Record<string, number | null>; // assignmentId -> obtainedMarks
}

export interface ClassEvaluationReportData {
  className: string;
  trainerName: string;
  quizzes: Array<{ id: string; title: string; totalMarks: number }>;
  assignments: Array<{ id: string; title: string; totalMarks: number }>;
  students: ExportStudentRow[];
}

export async function generateClassEvaluationExcel(data: ClassEvaluationReportData): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Wessam Learning System (WLS)';
  workbook.lastModifiedBy = data.trainerName;
  workbook.created = new Date();

  const worksheet = workbook.addWorksheet('Class Performance Matrix', {
    views: [{ showGridLines: true }],
  });

  // Calculate total possible marks for the entire class
  const totalPossibleQuizMarks = data.quizzes.reduce((acc, q) => acc + (q.totalMarks || 0), 0);
  const totalPossibleAssignmentMarks = data.assignments.reduce((acc, a) => acc + (a.totalMarks || 0), 0);
  const totalMaxMarks = totalPossibleQuizMarks + totalPossibleAssignmentMarks;

  // Title Banner
  const totalColumns = 3 + data.quizzes.length + 1 + data.assignments.length + 1 + 4; // Info + Quizzes + QuizTot + Assignments + AssignTot + Totals
  const lastColLetter = getColumnLetter(Math.max(totalColumns, 8));

  worksheet.mergeCells(`A1:${lastColLetter}1`);
  const bannerCell = worksheet.getCell('A1');
  bannerCell.value = 'WESSAM LEARNING SYSTEM (WLS) - CONSOLIDATED CLASS EVALUATION REPORT';
  bannerCell.font = { name: 'Calibri', size: 16, bold: true, color: { argb: 'FFFFFF' } };
  bannerCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '000000' } };
  bannerCell.alignment = { horizontal: 'center', vertical: 'middle' };
  worksheet.getRow(1).height = 36;

  worksheet.mergeCells(`A2:${lastColLetter}2`);
  const subBannerCell = worksheet.getCell('A2');
  subBannerCell.value = `Class: ${data.className} | Trainer: ${data.trainerName} | Total Enrolled Students: ${data.students.length} | Generated: ${new Date().toLocaleDateString()}`;
  subBannerCell.font = { name: 'Calibri', size: 11, italic: true, color: { argb: '60A5FA' } };
  subBannerCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '0F172A' } };
  subBannerCell.alignment = { horizontal: 'center', vertical: 'middle' };
  worksheet.getRow(2).height = 24;

  worksheet.addRow([]); // Blank row

  // Table Headers
  const headers: string[] = ['Student Name', 'Registration ID', 'Email'];

  data.quizzes.forEach((q, idx) => {
    headers.push(`Quiz ${idx + 1}: ${q.title} (${q.totalMarks})`);
  });
  headers.push(`Quiz Total (${totalPossibleQuizMarks})`);

  data.assignments.forEach((a, idx) => {
    headers.push(`Assignment ${idx + 1}: ${a.title} (${a.totalMarks})`);
  });
  headers.push(`Assignment Total (${totalPossibleAssignmentMarks})`);

  headers.push('Total Marks Obtained');
  headers.push('Maximum Possible');
  headers.push('Overall %');
  headers.push('Final Grade');

  const headerRow = worksheet.addRow(headers);
  headerRow.height = 32;

  headerRow.eachCell((cell, colNumber) => {
    cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFF' } };
    
    // Different header colors for Quiz, Assignment and Summary sections
    const quizStart = 4;
    const quizEnd = quizStart + data.quizzes.length;
    const assignStart = quizEnd + 1;
    const assignEnd = assignStart + data.assignments.length;

    if (colNumber >= quizStart && colNumber <= quizEnd) {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '1D4ED8' } }; // Blue for Quizzes
    } else if (colNumber >= assignStart && colNumber <= assignEnd) {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '4338CA' } }; // Indigo for Assignments
    } else if (colNumber > assignEnd) {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '047857' } }; // Emerald for Totals
    } else {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '1E293B' } }; // Slate for Info
    }

    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: '94A3B8' } },
      left: { style: 'thin', color: { argb: '94A3B8' } },
      bottom: { style: 'medium', color: { argb: '0F172A' } },
      right: { style: 'thin', color: { argb: '94A3B8' } },
    };
  });

  // Populate Data Rows
  data.students.forEach((student, index) => {
    const rowValues: (string | number)[] = [
      student.name,
      student.registrationId || 'N/A',
      student.email,
    ];

    let studentQuizTotal = 0;
    data.quizzes.forEach((q) => {
      const score = student.quizScores[q.id];
      if (score !== null && score !== undefined) {
        rowValues.push(score);
        studentQuizTotal += score;
      } else {
        rowValues.push('-');
      }
    });
    rowValues.push(studentQuizTotal);

    let studentAssignmentTotal = 0;
    data.assignments.forEach((a) => {
      const score = student.assignmentScores[a.id];
      if (score !== null && score !== undefined) {
        rowValues.push(score);
        studentAssignmentTotal += score;
      } else {
        rowValues.push('-');
      }
    });
    rowValues.push(studentAssignmentTotal);

    const grandTotal = studentQuizTotal + studentAssignmentTotal;
    const percentage = totalMaxMarks > 0 ? (grandTotal / totalMaxMarks) * 100 : 0;
    
    // Grade calculation
    let grade = 'F';
    if (percentage >= 90) grade = 'A+';
    else if (percentage >= 80) grade = 'A';
    else if (percentage >= 70) grade = 'B';
    else if (percentage >= 60) grade = 'C';
    else if (percentage >= 50) grade = 'D';

    rowValues.push(grandTotal);
    rowValues.push(totalMaxMarks);
    rowValues.push(`${percentage.toFixed(1)}%`);
    rowValues.push(grade);

    const row = worksheet.addRow(rowValues);
    row.height = 24;

    const isEven = index % 2 === 0;
    const rowBgColor = isEven ? 'F8FAFC' : 'FFFFFF';

    row.eachCell((cell, colNumber) => {
      cell.font = { name: 'Calibri', size: 10 };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: rowBgColor } };
      cell.alignment = { vertical: 'middle' };

      // Left-align student name & email; center numbers and grades
      if (colNumber === 1 || colNumber === 3) {
        cell.alignment = { horizontal: 'left', vertical: 'middle' };
      } else {
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
      }

      // Highlight Percentage & Grade
      if (colNumber === headers.length - 1) {
        cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: percentage >= 50 ? '047857' : 'DC2626' } };
      }
      if (colNumber === headers.length) {
        cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: grade !== 'F' ? '047857' : 'DC2626' } };
      }

      cell.border = {
        top: { style: 'thin', color: { argb: 'E2E8F0' } },
        left: { style: 'thin', color: { argb: 'E2E8F0' } },
        bottom: { style: 'thin', color: { argb: 'E2E8F0' } },
        right: { style: 'thin', color: { argb: 'E2E8F0' } },
      };
    });
  });

  // Adjust column widths automatically
  worksheet.columns.forEach((column) => {
    let maxLength = 12;
    column.eachCell?.({ includeEmpty: true }, (cell) => {
      const val = cell.value ? cell.value.toString() : '';
      if (val.length > maxLength && val.length < 45) {
        maxLength = val.length;
      }
    });
    column.width = maxLength + 4;
  });

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}

function getColumnLetter(colNumber: number): string {
  let temp,
    letter = '';
  while (colNumber > 0) {
    temp = (colNumber - 1) % 26;
    letter = String.fromCharCode(temp + 65) + letter;
    colNumber = (colNumber - temp - 1) / 26;
  }
  return letter;
}
