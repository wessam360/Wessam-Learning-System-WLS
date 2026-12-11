// Per-student deadline extension helpers for quizzes.
//
// A trainer can grant selected students a later deadline when enabling a
// retake (see QuizDeadlineExtension). The extension replaces the quiz-wide
// closingTime for that student only; every other student keeps the original
// closing time. The server is the time authority everywhere these helpers
// are used.

/** Effective closing time for a student: their extension if granted, else the quiz deadline. */
export function getEffectiveClosingTime(
  closingTime: Date | string,
  extensionDeadline?: Date | string | null
): Date {
  if (extensionDeadline) {
    const ext = new Date(extensionDeadline);
    if (!isNaN(ext.getTime())) return ext;
  }
  return new Date(closingTime);
}

/** Exam expiry for an attempt: start + durationMinutes, capped at the effective closing time. */
export function computeExpiresAt(
  startedAt: Date | string,
  durationMinutes: number | null | undefined,
  effectiveClosingTime: Date | string
): Date {
  const closeMs = new Date(effectiveClosingTime).getTime();
  if (!durationMinutes || durationMinutes <= 0) {
    return new Date(closeMs);
  }
  const durationEndMs = new Date(startedAt).getTime() + durationMinutes * 60 * 1000;
  return new Date(Math.min(durationEndMs, closeMs));
}

/** Parse an extended deadline supplied by the trainer; null when unparseable. */
export function parseExtendedDeadline(value: unknown): Date | null {
  if (value === null || value === undefined || value === '') return null;
  const date = new Date(value as string);
  return isNaN(date.getTime()) ? null : date;
}

/**
 * Validate a requested extension. It must be a real date in the future and
 * strictly after the quiz's original closing time (it is an extension, i.e.
 * an increase of the deadline). Returns an error message or null when valid.
 */
export function validateExtendedDeadline(
  deadline: Date | null,
  closingTime: Date | string,
  now: Date = new Date()
): string | null {
  if (!deadline || isNaN(deadline.getTime())) {
    return 'Please provide a valid extended deadline.';
  }
  const close = new Date(closingTime);
  if (deadline.getTime() <= close.getTime()) {
    return `Extended deadline must be after the original closing time (${close.toLocaleString()}).`;
  }
  if (deadline.getTime() <= now.getTime()) {
    return 'Extended deadline must be in the future.';
  }
  return null;
}

/** Grace window (ms) a submission may fall after the effective deadline. */
export function getLateGraceMs(allowLateSubmission: boolean | undefined, lateSubmissionMinutes: number | null | undefined): number {
  return allowLateSubmission ? (lateSubmissionMinutes || 0) * 60 * 1000 : 0;
}

/** True while `now` is at or before effectiveDeadline + late grace. */
export function isWithinSubmissionWindow(
  now: Date,
  effectiveClosingTime: Date | string,
  allowLateSubmission?: boolean,
  lateSubmissionMinutes?: number | null
): boolean {
  const deadlineMs = new Date(effectiveClosingTime).getTime();
  return now.getTime() <= deadlineMs + getLateGraceMs(allowLateSubmission, lateSubmissionMinutes);
}
