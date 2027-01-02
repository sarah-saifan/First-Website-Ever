import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  computeServerCompletionSeconds,
  gradeFinalQuizAnswers,
  validateStudentIdentityServer,
} from './server/finalQuizAnswerKey';
import { PUBLIC_FINAL_QUIZ_QUESTIONS } from './server/finalQuizQuestions';
import { getAdminDb, isAdminCredentialPresent } from './server/firebaseAdmin';
import {
  checkOfficialUniversityId,
  isOfficialWhitelistConfigured,
} from './server/universityIdWhitelist';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const SESSION_TTL_MS = 1000 * 60 * 60 * 4; // 4 hours
const QUIZ_ATTEMPT_TTL_MS = 1000 * 60 * 60 * 4; // 4 hours

// In-memory claimed passcode hash (used only when TEACHER_PASSWORD env var is unset)
let claimedSalt: string | null = null;
let claimedHash: Buffer | null = null;

// In-memory active teacher session tokens (cleared on restart/logout)
const activeSessions = new Map<string, number>();

// In-memory server-tracked quiz start attempts (authoritative start timestamps)
interface ActiveQuizAttempt {
  normalizedId: string;
  normalizedName: string;
  startedAtMs: number;
  expiresAtMs: number;
}
const activeQuizAttempts = new Map<string, ActiveQuizAttempt>();

// Lightweight per-IP rate limiting for sensitive endpoints
const attemptBuckets = new Map<string, { count: number; resetAt: number }>();

function hashPasscode(passcode: string, saltHex: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(passcode, Buffer.from(saltHex, 'hex'), 32, (err, derivedKey) => {
      if (err) reject(err);
      else resolve(derivedKey);
    });
  });
}

function constantTimeEqualsString(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const hashB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function pruneExpiredSessions() {
  const now = Date.now();
  for (const [token, expiresAt] of activeSessions.entries()) {
    if (expiresAt <= now) activeSessions.delete(token);
  }
}

function pruneExpiredQuizAttempts() {
  const now = Date.now();
  for (const [token, entry] of activeQuizAttempts.entries()) {
    if (entry.expiresAtMs <= now) activeQuizAttempts.delete(token);
  }
}

function issueSessionToken(): { token: string; expiresAt: number } {
  pruneExpiredSessions();
  const token = crypto.randomBytes(32).toString('base64url');
  const expiresAt = Date.now() + SESSION_TTL_MS;
  activeSessions.set(token, expiresAt);
  return { token, expiresAt };
}

function extractBearerToken(req: express.Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}

function isRateLimited(bucketKey: string, maxRequests = 20, windowMs = 60_000): boolean {
  const now = Date.now();
  if (attemptBuckets.size > 500) {
    for (const [key, bucket] of attemptBuckets.entries()) {
      if (bucket.resetAt <= now) attemptBuckets.delete(key);
    }
  }
  const entry = attemptBuckets.get(bucketKey);
  if (!entry || entry.resetAt <= now) {
    attemptBuckets.set(bucketKey, { count: 1, resetAt: now + windowMs });
    return false;
  }
  entry.count += 1;
  return entry.count > maxRequests;
}

function isAlreadyExistsError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = (err as { code?: unknown }).code;
  const message = err instanceof Error ? err.message : String(err);
  return (
    code === 6 ||
    code === 'already-exists' ||
    code === 'ALREADY_EXISTS' ||
    message.includes('ALREADY_EXISTS') ||
    message.includes('already exists')
  );
}

function toIsoTimestamp(value: unknown): string | null {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (value instanceof Date) return value.toISOString();
  return null;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '16kb' }));

  const getEnvPasscode = (): string => (process.env.TEACHER_PASSWORD || '').trim();

  // =========================================================================
  // Final Quiz API (Server-side authoritative timing, grading & Admin writes)
  // =========================================================================

  // Public, answer-key-free Final Quiz questions endpoint
  app.get('/api/quiz/questions', (_req, res) => {
    res.json({ questions: PUBLIC_FINAL_QUIZ_QUESTIONS });
  });

  // Public boolean readiness flags only (never exposes IDs or secrets)
  app.get('/api/quiz/status', (_req, res) => {
    res.json({
      whitelistConfigured: isOfficialWhitelistConfigured(),
      adminDbConfigured: isAdminCredentialPresent(),
    });
  });

  // Start a timed Final Quiz attempt (records authoritative server start timestamp)
  app.post('/api/quiz/start', (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (isRateLimited(`quiz_start:${clientIp}`, 30, 60_000)) {
      res.status(429).json({
        ok: false,
        code: 'rate_limited',
        error: 'Too many requests. Please wait a minute and try again.',
      });
      return;
    }

    const identity = validateStudentIdentityServer(req.body?.fullName, req.body?.universityId);
    if (!identity.valid) {
      res.status(400).json({ ok: false, code: 'invalid', error: identity.error });
      return;
    }

    // Fail-closed official university ID whitelist check (never exposes list or IDs)
    const whitelistCheck = checkOfficialUniversityId(identity.normalizedId);
    if (!whitelistCheck.ok) {
      const status = whitelistCheck.code === 'whitelist_not_configured' ? 503 : 403;
      res.status(status).json({
        ok: false,
        code: whitelistCheck.code,
        error: whitelistCheck.message,
      });
      return;
    }

    if (!isAdminCredentialPresent()) {
      res.status(503).json({
        ok: false,
        code: 'service_unavailable',
        error:
          'Quiz submission service is not connected yet (FIREBASE_SERVICE_ACCOUNT is missing on the server). Please notify your teacher.',
      });
      return;
    }

    pruneExpiredQuizAttempts();
    const attemptToken = crypto.randomBytes(32).toString('base64url');
    const startedAtMs = Date.now();
    activeQuizAttempts.set(attemptToken, {
      normalizedId: identity.normalizedId,
      normalizedName: identity.normalizedName,
      startedAtMs,
      expiresAtMs: startedAtMs + QUIZ_ATTEMPT_TTL_MS,
    });

    res.status(201).json({ ok: true, attemptToken });
  });

  // Authoritative server-side Final Quiz grading & atomic Admin SDK persistence
  // Strictly ignores any client-submitted score, maxScore, percentage, or completionSeconds.
  app.post('/api/quiz/submit', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (isRateLimited(`quiz_submit:${clientIp}`, 20, 60_000)) {
      res.status(429).json({
        ok: false,
        code: 'rate_limited',
        error: 'Too many submission attempts. Please wait a minute and try again.',
      });
      return;
    }

    // Explicitly pick ONLY trusted-shape input fields (never read score/percentage/completionSeconds)
    const attemptToken = typeof req.body?.attemptToken === 'string' ? req.body.attemptToken.trim() : '';
    const identity = validateStudentIdentityServer(req.body?.fullName, req.body?.universityId);
    if (!identity.valid) {
      res.status(400).json({ ok: false, code: 'invalid', error: identity.error });
      return;
    }

    pruneExpiredQuizAttempts();
    const attempt = attemptToken ? activeQuizAttempts.get(attemptToken) : undefined;
    if (!attempt) {
      res.status(400).json({
        ok: false,
        code: 'invalid_attempt',
        error: 'Your quiz session is invalid or expired. Please start the Final Quiz again.',
      });
      return;
    }

    if (attempt.normalizedId !== identity.normalizedId) {
      res.status(403).json({
        ok: false,
        code: 'invalid_attempt',
        error: 'Student ID does not match the active quiz session.',
      });
      return;
    }

    // Re-verify against the official whitelist at submit time as defense-in-depth
    const whitelistCheck = checkOfficialUniversityId(attempt.normalizedId);
    if (!whitelistCheck.ok) {
      const status = whitelistCheck.code === 'whitelist_not_configured' ? 503 : 403;
      res.status(status).json({
        ok: false,
        code: whitelistCheck.code,
        error: whitelistCheck.message,
      });
      return;
    }

    // Grade strictly from the server-side authoritative answer key
    const graded = gradeFinalQuizAnswers(req.body?.answers);
    if (!graded.ok) {
      res.status(400).json({ ok: false, code: 'invalid', error: graded.error });
      return;
    }

    const adminResult = getAdminDb();
    if (!adminResult.ok) {
      res.status(503).json({
        ok: false,
        code: 'service_unavailable',
        error: adminResult.message,
      });
      return;
    }

    // Authoritative completion time computed exclusively on the server
    const completionSeconds = computeServerCompletionSeconds(attempt.startedAtMs);
    const publicEntryId = `pub_${crypto.randomUUID().replace(/-/g, '')}`;
    const privateRef = adminResult.db.collection('finalQuizSubmissions').doc(attempt.normalizedId);
    const publicRef = adminResult.db.collection('finalQuizPublic').doc(publicEntryId);

    try {
      // batch.create() atomically fails with ALREADY_EXISTS if doc already exists,
      // guaranteeing 1 attempt per normalized ID even under concurrent requests.
      const batch = adminResult.db.batch();
      batch.create(publicRef, {
        displayName: attempt.normalizedName,
        score: graded.score,
        maxScore: graded.maxScore,
        percentage: graded.percentage,
        completionSeconds,
        attemptStatus: 'completed',
        submittedAt: FieldValue.serverTimestamp(),
      });
      batch.create(privateRef, {
        universityId: attempt.normalizedId,
        fullName: attempt.normalizedName,
        score: graded.score,
        maxScore: graded.maxScore,
        percentage: graded.percentage,
        completionSeconds,
        attemptStatus: 'completed',
        publicEntryId,
        submittedAt: FieldValue.serverTimestamp(),
      });
      await batch.commit();

      activeQuizAttempts.delete(attemptToken);

      // Response deliberately excludes universityId
      res.status(201).json({
        ok: true,
        result: {
          score: graded.score,
          maxScore: graded.maxScore,
          percentage: graded.percentage,
          completionSeconds,
          attemptStatus: 'completed',
          submittedAt: new Date().toISOString(),
        },
      });
    } catch (err: unknown) {
      if (isAlreadyExistsError(err)) {
        activeQuizAttempts.delete(attemptToken);
        res.status(409).json({
          ok: false,
          code: 'duplicate',
          error:
            'This University Student ID already has a recorded attempt. Your first submitted result is safely preserved and cannot be overwritten.',
        });
        return;
      }

      const code = (err as { code?: unknown })?.code;
      if (code === 7 || code === 16 || String(err).includes('PERMISSION_DENIED')) {
        res.status(503).json({
          ok: false,
          code: 'service_unavailable',
          error:
            'The server Firebase credential does not have permission to save quiz results. Please verify IAM permissions on FIREBASE_SERVICE_ACCOUNT.',
        });
        return;
      }

      res.status(500).json({
        ok: false,
        code: 'error',
        error: 'Could not save your quiz result right now. Please try again.',
      });
    }
  });

  // =========================================================================
  // Teacher Panel API (Password-only auth + server-verified Bearer sessions)
  // =========================================================================

  // Report whether Teacher passcode is configured via env or first-run claim
  app.get('/api/teacher/status', (_req, res) => {
    const envSet = getEnvPasscode().length > 0;
    const source = envSet ? 'env' : claimedHash ? 'claimed' : 'unset';
    res.json({
      configured: source !== 'unset',
      source,
      adminDbConfigured: isAdminCredentialPresent(),
      whitelistConfigured: isOfficialWhitelistConfigured(),
    });
  });

  // One-time first-run claim (disabled when TEACHER_PASSWORD env var is set or already claimed)
  app.post('/api/teacher/setup', async (req, res) => {
    try {
      const clientIp = req.ip || 'unknown';
      if (isRateLimited(`teacher_setup:${clientIp}`, 20, 60_000)) {
        res.status(429).json({ error: 'Too many attempts. Please wait a minute and try again.' });
        return;
      }
      if (getEnvPasscode().length > 0) {
        res.status(409).json({
          error: 'Teacher password is already managed by server configuration (TEACHER_PASSWORD).',
        });
        return;
      }
      if (claimedHash !== null) {
        res.status(409).json({
          error: 'Teacher password has already been claimed. Please sign in with it.',
        });
        return;
      }

      const rawPassword = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
      if (rawPassword.length < 4 || rawPassword.length > 128) {
        res.status(400).json({ error: 'Password must be between 4 and 128 characters.' });
        return;
      }

      const saltHex = crypto.randomBytes(16).toString('hex');
      const derived = await hashPasscode(rawPassword, saltHex);
      claimedSalt = saltHex;
      claimedHash = derived;

      const { token, expiresAt } = issueSessionToken();
      res.status(201).json({ ok: true, token, expiresAt, source: 'claimed' });
    } catch {
      res.status(500).json({ error: 'Unable to configure teacher password right now.' });
    }
  });

  // Server-side password verification
  app.post('/api/teacher/verify', async (req, res) => {
    try {
      const clientIp = req.ip || 'unknown';
      if (isRateLimited(`teacher_verify:${clientIp}`, 20, 60_000)) {
        res.status(429).json({ error: 'Too many attempts. Please wait a minute and try again.' });
        return;
      }

      const candidate = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
      if (!candidate || candidate.length > 128) {
        res.status(400).json({ error: 'Please enter the teacher password.' });
        return;
      }

      const envPasscode = getEnvPasscode();
      let valid = false;

      if (envPasscode.length > 0) {
        valid = constantTimeEqualsString(candidate, envPasscode);
      } else if (claimedSalt && claimedHash) {
        const candidateHash = await hashPasscode(candidate, claimedSalt);
        valid = crypto.timingSafeEqual(candidateHash, claimedHash);
      } else {
        res.status(409).json({
          error: 'No teacher password is configured yet. Complete first-time setup first.',
        });
        return;
      }

      if (!valid) {
        res.status(401).json({ error: 'Incorrect password. Please try again.' });
        return;
      }

      const { token, expiresAt } = issueSessionToken();
      res.json({ ok: true, token, expiresAt });
    } catch {
      res.status(500).json({ error: 'Verification failed. Please try again.' });
    }
  });

  // Validate active Bearer session token
  app.get('/api/teacher/session', (req, res) => {
    pruneExpiredSessions();
    const token = extractBearerToken(req);
    const expiresAt = token ? activeSessions.get(token) : undefined;
    if (!token || !expiresAt) {
      res.status(401).json({ authenticated: false });
      return;
    }
    res.json({ authenticated: true, expiresAt });
  });

  // Logout & invalidate session token
  app.post('/api/teacher/logout', (req, res) => {
    const token = extractBearerToken(req);
    if (token) activeSessions.delete(token);
    res.json({ ok: true });
  });

  // Protected Teacher-Only student submissions reader (Firebase Admin SDK)
  app.get('/api/teacher/submissions', async (req, res) => {
    pruneExpiredSessions();
    const token = extractBearerToken(req);
    if (!token || !activeSessions.has(token)) {
      res.status(401).json({ error: 'Unauthorized. Please sign in with the teacher password.' });
      return;
    }

    const adminResult = getAdminDb();
    if (!adminResult.ok) {
      res.status(503).json({
        code: adminResult.code === 'missing' ? 'service_account_missing' : 'service_account_invalid',
        error: adminResult.message,
      });
      return;
    }

    try {
      const rawLimit = Number(req.query.limit ?? 500);
      const safeLimit = Number.isFinite(rawLimit)
        ? Math.min(1000, Math.max(1, Math.floor(rawLimit)))
        : 500;

      const snap = await adminResult.db
        .collection('finalQuizSubmissions')
        .orderBy('submittedAt', 'desc')
        .limit(safeLimit)
        .get();

      const submissions = snap.docs.map((doc) => {
        const data = doc.data();
        return {
          universityId: String(data.universityId ?? doc.id),
          fullName: String(data.fullName ?? ''),
          score: Number(data.score ?? 0),
          maxScore: Math.max(1, Number(data.maxScore ?? 1)),
          percentage: Number(data.percentage ?? 0),
          completionSeconds: Math.max(0, Number(data.completionSeconds ?? 0)),
          attemptStatus: 'completed' as const,
          publicEntryId: String(data.publicEntryId ?? ''),
          submittedAt: toIsoTimestamp(data.submittedAt),
        };
      });

      res.json({ submissions });
    } catch (err: unknown) {
      const code = (err as { code?: unknown })?.code;
      if (code === 7 || code === 16 || String(err).includes('PERMISSION_DENIED')) {
        res.status(503).json({
          code: 'service_account_denied',
          error:
            'The configured FIREBASE_SERVICE_ACCOUNT does not have Firestore read permission for this project. Grant it Cloud Datastore Viewer/User role in Google Cloud IAM.',
        });
        return;
      }
      res.status(500).json({ error: 'Unable to retrieve student submissions from Firestore.' });
    }
  });

  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

void startServer();
