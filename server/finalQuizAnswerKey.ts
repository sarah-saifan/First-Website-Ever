/**
 * Authoritative server-side answer key and pure grading helpers for the Final Quiz
 * (Lessons 5 & 6 canonical 10-question exam).
 *
 * Lives outside /src so the backend grades strictly against trusted server data
 * and never trusts client-submitted scores, percentages, or completion times.
 */

export interface AuthoritativeQuizQuestionKey {
  id: string;
  correctOptionId: string;
  validOptionIds: readonly string[];
}

export const FINAL_QUIZ_ANSWER_KEY: readonly AuthoritativeQuizQuestionKey[] = [
  { id: 'ct-t1', correctOptionId: 'a', validOptionIds: ['a', 'b', 'c'] },
  { id: 'ct-t2', correctOptionId: 'b', validOptionIds: ['a', 'b', 'c'] },
  { id: 'ct-t3', correctOptionId: 'a', validOptionIds: ['a', 'b', 'c'] },
  { id: 'kt-t1', correctOptionId: 'a', validOptionIds: ['a', 'b', 'c'] },
  { id: 'kt-t2', correctOptionId: 'b', validOptionIds: ['a', 'b', 'c'] },
  { id: 'kt-t3', correctOptionId: 'a', validOptionIds: ['a', 'b', 'c'] },
  { id: 'mk-t1', correctOptionId: 'a', validOptionIds: ['a', 'b', 'c'] },
  { id: 'mk-t2', correctOptionId: 'b', validOptionIds: ['a', 'b', 'c'] },
  { id: 'mk-t3', correctOptionId: 'b', validOptionIds: ['a', 'b', 'c'] },
  { id: 'th-t1', correctOptionId: 'a', validOptionIds: ['a', 'b', 'c'] },
] as const;

export const UNIVERSITY_ID_PATTERN = /^[A-Z0-9_-]{3,40}$/;

export function normalizeUniversityId(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, '');
}

export function validateStudentIdentityServer(
  fullNameRaw: unknown,
  universityIdRaw: unknown
):
  | { valid: true; normalizedName: string; normalizedId: string }
  | { valid: false; error: string } {
  if (typeof fullNameRaw !== 'string' || typeof universityIdRaw !== 'string') {
    return { valid: false, error: 'Full name and university student ID are required.' };
  }

  const normalizedName = fullNameRaw.trim().replace(/\s+/g, ' ');
  const normalizedId = normalizeUniversityId(universityIdRaw);

  if (normalizedName.length < 2 || normalizedName.length > 100) {
    return { valid: false, error: 'Please enter your full name (2–100 characters).' };
  }

  if (!UNIVERSITY_ID_PATTERN.test(normalizedId)) {
    return {
      valid: false,
      error:
        'University ID must be 3–40 characters using letters, numbers, hyphens, or underscores.',
    };
  }

  return { valid: true, normalizedName, normalizedId };
}

export type GradeResult =
  | { ok: true; score: number; maxScore: number; percentage: number }
  | { ok: false; error: string };

/**
 * Validates that every required question has a valid option ID and computes the
 * authoritative score and percentage solely from the server-side answer key.
 */
export function gradeFinalQuizAnswers(answersRaw: unknown): GradeResult {
  if (!answersRaw || typeof answersRaw !== 'object' || Array.isArray(answersRaw)) {
    return { ok: false, error: 'Submitted answers must be provided as an object.' };
  }

  const submitted = answersRaw as Record<string, unknown>;
  let score = 0;

  for (const key of FINAL_QUIZ_ANSWER_KEY) {
    const choice = submitted[key.id];
    if (typeof choice !== 'string' || !key.validOptionIds.includes(choice)) {
      return {
        ok: false,
        error: 'Please answer all required quiz questions before submitting.',
      };
    }
    if (choice === key.correctOptionId) {
      score += 1;
    }
  }

  const maxScore = FINAL_QUIZ_ANSWER_KEY.length;
  const percentage = Math.round((score / maxScore) * 100);
  return { ok: true, score, maxScore, percentage };
}

export function computeServerCompletionSeconds(startedAtMs: number, nowMs = Date.now()): number {
  const rawSeconds = Math.round((nowMs - startedAtMs) / 1000);
  return Math.max(1, Math.min(14400, rawSeconds));
}
