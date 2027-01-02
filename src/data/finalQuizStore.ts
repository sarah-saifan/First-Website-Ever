import {
  collection,
  getDocs,
  limit,
  query,
  Timestamp,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';

export const PRIVATE_SUBMISSIONS_COLLECTION = 'finalQuizSubmissions';
export const PUBLIC_LEADERBOARD_COLLECTION = 'finalQuizPublic';

export const UNIVERSITY_ID_PATTERN = /^[A-Z0-9_-]{3,40}$/;

export interface FinalQuizSubmissionRecord {
  universityId: string;
  fullName: string;
  score: number;
  maxScore: number;
  percentage: number;
  completionSeconds: number;
  attemptStatus: 'completed';
  publicEntryId: string;
  submittedAt: Date | null;
}

export interface FinalQuizPublicEntry {
  id: string;
  displayName: string;
  score: number;
  maxScore: number;
  percentage: number;
  completionSeconds: number;
  attemptStatus: 'completed';
  submittedAt: Date | null;
}

export interface GradedQuizSummary {
  score: number;
  maxScore: number;
  percentage: number;
  completionSeconds: number;
  attemptStatus: 'completed';
  submittedAt: Date | null;
}

export interface PublicQuizOption {
  id: string;
  labelZh?: string;
  labelPinyin?: string;
  labelEn?: string;
}

export interface PublicQuizQuestion {
  id: string;
  promptEn: string;
  promptZh?: string;
  promptPinyin?: string;
  audioZh?: string;
  options: PublicQuizOption[];
}

export async function fetchFinalQuizQuestions(): Promise<PublicQuizQuestion[]> {
  const res = await fetch('/api/quiz/questions');
  if (!res.ok) {
    throw new Error('Could not load Final Quiz questions right now.');
  }
  const payload = (await res.json()) as { questions?: PublicQuizQuestion[] };
  if (!Array.isArray(payload.questions) || payload.questions.length === 0) {
    throw new Error('No Final Quiz questions were returned by the server.');
  }
  return payload.questions;
}

export function sortPublicLeaderboardEntries(
  entries: FinalQuizPublicEntry[]
): FinalQuizPublicEntry[] {
  return [...entries].sort((a, b) => {
    if (b.percentage !== a.percentage) return b.percentage - a.percentage;
    if (a.completionSeconds !== b.completionSeconds) {
      return a.completionSeconds - b.completionSeconds;
    }
    const timeA = a.submittedAt ? a.submittedAt.getTime() : Number.MAX_SAFE_INTEGER;
    const timeB = b.submittedAt ? b.submittedAt.getTime() : Number.MAX_SAFE_INTEGER;
    return timeA - timeB;
  });
}

export function normalizeUniversityId(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, '');
}

export function validateStudentIdentity(
  fullName: string,
  universityIdRaw: string
): {
  valid: boolean;
  error?: string;
  normalizedName?: string;
  normalizedId?: string;
} {
  const normalizedName = fullName.trim().replace(/\s+/g, ' ');
  const normalizedId = normalizeUniversityId(universityIdRaw);

  if (normalizedName.length < 2 || normalizedName.length > 100) {
    return {
      valid: false,
      error: 'Please enter your full name (2–100 characters).',
    };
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

function toJsDate(value: unknown): Date | null {
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  return null;
}

export type StartQuizResult =
  | { ok: true; attemptToken: string }
  | { ok: false; code: 'invalid' | 'unavailable' | 'error'; message: string };

/**
 * Starts a server-tracked Final Quiz attempt so completion time is computed
 * authoritatively on the backend (never trusted from the browser).
 */
export async function startFinalQuizAttempt(params: {
  fullName: string;
  universityId: string;
}): Promise<StartQuizResult> {
  const check = validateStudentIdentity(params.fullName, params.universityId);
  if (!check.valid) {
    return { ok: false, code: 'invalid', message: check.error || 'Invalid student details.' };
  }

  try {
    const res = await fetch('/api/quiz/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: params.fullName,
        universityId: params.universityId,
      }),
    });

    const payload = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      attemptToken?: string;
      code?: string;
      error?: string;
    };

    if (!res.ok || !payload.attemptToken) {
      return {
        ok: false,
        code: res.status === 503 ? 'unavailable' : res.status === 400 ? 'invalid' : 'error',
        message: payload.error || 'Unable to start the Final Quiz right now. Please try again.',
      };
    }

    return { ok: true, attemptToken: payload.attemptToken };
  } catch {
    return {
      ok: false,
      code: 'error',
      message: 'Could not reach the quiz server. Please check your connection and try again.',
    };
  }
}

export type SubmitQuizResult =
  | { ok: true; result: GradedQuizSummary }
  | { ok: false; code: 'duplicate' | 'invalid' | 'unavailable' | 'error'; message: string };

/**
 * Submits student identity and raw answers ONLY to the trusted backend endpoint
 * (POST /api/quiz/submit). Score, percentage, completion time, duplicate prevention,
 * and atomic Firestore writes are all enforced exclusively server-side.
 */
export async function submitFinalQuizResult(params: {
  attemptToken: string;
  fullName: string;
  universityId: string;
  answers: Record<string, string>;
}): Promise<SubmitQuizResult> {
  const check = validateStudentIdentity(params.fullName, params.universityId);
  if (!check.valid) {
    return { ok: false, code: 'invalid', message: check.error || 'Invalid student details.' };
  }

  try {
    const res = await fetch('/api/quiz/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        attemptToken: params.attemptToken,
        fullName: params.fullName,
        universityId: params.universityId,
        answers: params.answers,
      }),
    });

    const payload = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      code?: string;
      error?: string;
      result?: {
        score: number;
        maxScore: number;
        percentage: number;
        completionSeconds: number;
        attemptStatus: 'completed';
        submittedAt: string | null;
      };
    };

    if (!res.ok || !payload.ok || !payload.result) {
      if (res.status === 409 || payload.code === 'duplicate') {
        return {
          ok: false,
          code: 'duplicate',
          message:
            payload.error ||
            'This University Student ID already has a recorded attempt. Your first submitted result is safely preserved and cannot be overwritten.',
        };
      }
      if (res.status === 503 || payload.code === 'service_unavailable') {
        return {
          ok: false,
          code: 'unavailable',
          message: payload.error || 'The quiz submission service is temporarily unavailable.',
        };
      }
      return {
        ok: false,
        code: res.status === 400 || res.status === 403 ? 'invalid' : 'error',
        message: payload.error || 'Could not save your quiz result right now. Please try again.',
      };
    }

    return {
      ok: true,
      result: {
        score: Number(payload.result.score),
        maxScore: Math.max(1, Number(payload.result.maxScore)),
        percentage: Number(payload.result.percentage),
        completionSeconds: Math.max(1, Number(payload.result.completionSeconds)),
        attemptStatus: 'completed',
        submittedAt: payload.result.submittedAt ? new Date(payload.result.submittedAt) : new Date(),
      },
    };
  } catch {
    return {
      ok: false,
      code: 'error',
      message: 'Could not save your quiz result right now. Please check your connection and try again.',
    };
  }
}

/**
 * Loads public, PII-free leaderboard entries (strictly no university IDs).
 */
export async function fetchPublicLeaderboard(maxEntries = 100): Promise<FinalQuizPublicEntry[]> {
  try {
    const q = query(
      collection(db, PUBLIC_LEADERBOARD_COLLECTION),
      where('attemptStatus', '==', 'completed'),
      limit(Math.min(100, Math.max(1, maxEntries)))
    );
    const snap = await getDocs(q);
    const rows: FinalQuizPublicEntry[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        displayName: String(data.displayName ?? ''),
        score: Number(data.score ?? 0),
        maxScore: Number(data.maxScore ?? 1),
        percentage: Number(data.percentage ?? 0),
        completionSeconds: Number(data.completionSeconds ?? 0),
        attemptStatus: 'completed',
        submittedAt: toJsDate(data.submittedAt),
      };
    });
    return sortPublicLeaderboardEntries(rows);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, PUBLIC_LEADERBOARD_COLLECTION);
  }
}

export class TeacherApiError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'TeacherApiError';
    this.status = status;
    this.code = code;
  }
}

/**
 * Loads private Teacher-only student quiz submissions via the protected server
 * endpoint using an active server-verified teacher session Bearer token.
 * Keeps Firestore security rules strictly closed to direct browser reads.
 */
export async function fetchTeacherSubmissions(
  sessionToken: string,
  maxEntries = 500
): Promise<FinalQuizSubmissionRecord[]> {
  const safeLimit = Math.min(1000, Math.max(1, Math.floor(maxEntries)));
  const res = await fetch(`/api/teacher/submissions?limit=${safeLimit}`, {
    headers: {
      Authorization: `Bearer ${sessionToken}`,
    },
  });

  const payload = (await res.json().catch(() => ({}))) as {
    submissions?: Array<{
      universityId: string;
      fullName: string;
      score: number;
      maxScore: number;
      percentage: number;
      completionSeconds: number;
      attemptStatus: 'completed';
      publicEntryId: string;
      submittedAt: string | null;
    }>;
    error?: string;
    code?: string;
  };

  if (!res.ok) {
    throw new TeacherApiError(
      payload.error || 'Could not load student submissions.',
      res.status,
      payload.code
    );
  }

  return (payload.submissions ?? []).map((row) => ({
    universityId: String(row.universityId ?? ''),
    fullName: String(row.fullName ?? ''),
    score: Number(row.score ?? 0),
    maxScore: Math.max(1, Number(row.maxScore ?? 1)),
    percentage: Number(row.percentage ?? 0),
    completionSeconds: Number(row.completionSeconds ?? 0),
    attemptStatus: 'completed',
    publicEntryId: String(row.publicEntryId ?? ''),
    submittedAt: row.submittedAt ? new Date(row.submittedAt) : null,
  }));
}

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatSubmissionDate(date: Date | null): string {
  if (!date) return '—';
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
