import type { Cell } from 'exceljs';
import {
  FinalQuizSubmissionRecord,
  formatDuration,
  formatSubmissionDate,
} from '../data/finalQuizStore';

function safeExcelText(value: string): string {
  const trimmed = value ?? '';
  if (/^[=+\-@\t\r]/.test(trimmed)) {
    return `'${trimmed}`;
  }
  return trimmed;
}

export async function downloadStudentResultsExcel(
  rows: FinalQuizSubmissionRecord[]
): Promise<void> {
  const excelMod = await import('exceljs');
  const ExcelJS = 'default' in excelMod
    ? (excelMod as unknown as { default: typeof excelMod }).default
    : excelMod;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Chinese Journey Teacher Panel';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Student Results', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });

  sheet.columns = [
    { header: '#', key: 'rank', width: 6 },
    { header: 'Student Full Name', key: 'fullName', width: 28 },
    { header: 'University Student ID', key: 'universityId', width: 24 },
    { header: 'Quiz Score', key: 'score', width: 12 },
    { header: 'Max Score', key: 'maxScore', width: 12 },
    { header: 'Percentage (%)', key: 'percentage', width: 16 },
    { header: 'Completion Time', key: 'completionTime', width: 18 },
    { header: 'Submission Date', key: 'submittedAt', width: 26 },
    { header: 'Attempt Status', key: 'attemptStatus', width: 16 },
  ];

  // Style imperial jade & gold header row
  const headerRow = sheet.getRow(1);
  headerRow.height = 28;
  headerRow.eachCell((cell: Cell) => {
    cell.font = { bold: true, color: { argb: 'FFFAF4E8' }, size: 11 };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF182D2B' },
    };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
    cell.border = {
      bottom: { style: 'medium', color: { argb: 'FFD5A34A' } },
      right: { style: 'thin', color: { argb: 'FF2E4B47' } },
    };
  });

  rows.forEach((row, idx) => {
    const added = sheet.addRow({
      rank: idx + 1,
      fullName: safeExcelText(row.fullName),
      universityId: safeExcelText(row.universityId),
      score: row.score,
      maxScore: row.maxScore,
      percentage: row.percentage,
      completionTime: formatDuration(row.completionSeconds),
      submittedAt: formatSubmissionDate(row.submittedAt),
      attemptStatus: row.attemptStatus === 'completed' ? 'Completed' : row.attemptStatus,
    });
    added.height = 22;
    const isAlt = idx % 2 === 1;
    added.eachCell((cell: Cell, colNumber: number) => {
      if (isAlt) {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFF8F2E6' },
        };
      }
      cell.alignment = {
        vertical: 'middle',
        horizontal: colNumber === 2 || colNumber === 3 || colNumber === 8 ? 'left' : 'center',
      };
      cell.border = {
        bottom: { style: 'thin', color: { argb: 'FFE5D8BE' } },
      };
    });
  });

  // Enable AutoFilter on header row
  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: 9 },
  };

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const dateStamp = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `chinese-journey-student-results-${dateStamp}.xlsx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
