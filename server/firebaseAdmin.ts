import { applicationDefault, cert, getApps, initializeApp, ServiceAccount } from 'firebase-admin/app';
import { Firestore, getFirestore } from 'firebase-admin/firestore';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface FirebaseAppletConfig {
  projectId: string;
  firestoreDatabaseId?: string;
}

let cachedConfig: FirebaseAppletConfig | null = null;
let cachedDb: Firestore | null = null;
let cachedInitError: { code: 'missing' | 'invalid'; message: string } | null = null;

function loadAppletConfig(): FirebaseAppletConfig {
  if (cachedConfig) return cachedConfig;
  const cfgPath = path.resolve(__dirname, '..', 'firebase-applet-config.json');
  const raw = fs.readFileSync(cfgPath, 'utf8');
  cachedConfig = JSON.parse(raw) as FirebaseAppletConfig;
  return cachedConfig;
}

function parseServiceAccountFromEnv(): ServiceAccount | null {
  const inlineRaw = (process.env.FIREBASE_SERVICE_ACCOUNT || '').trim();
  if (!inlineRaw) return null;

  let jsonText = '';
  if (inlineRaw.startsWith('{')) {
    jsonText = inlineRaw;
  } else {
    try {
      jsonText = Buffer.from(inlineRaw, 'base64').toString('utf8');
    } catch {
      return null;
    }
  }

  try {
    const parsed = JSON.parse(jsonText) as Record<string, unknown>;
    const projectId = typeof parsed.project_id === 'string' ? parsed.project_id : undefined;
    const clientEmail = typeof parsed.client_email === 'string' ? parsed.client_email : undefined;
    const privateKey = typeof parsed.private_key === 'string' ? parsed.private_key : undefined;

    if (!clientEmail || !clientEmail.includes('@') || !privateKey || !privateKey.includes('PRIVATE KEY')) {
      return null;
    }

    return {
      projectId,
      clientEmail,
      privateKey: privateKey.replace(/\\n/g, '\n'),
    };
  } catch {
    return null;
  }
}

export type AdminDbResult =
  | { ok: true; db: Firestore }
  | { ok: false; code: 'missing' | 'invalid'; message: string };

/**
 * Lazily initializes Firebase Admin SDK using FIREBASE_SERVICE_ACCOUNT (raw JSON
 * or base64 JSON) or GOOGLE_APPLICATION_CREDENTIALS, targeting the configured
 * named Firestore database. Never logs or exposes credentials.
 */
export function getAdminDb(): AdminDbResult {
  if (cachedDb) return { ok: true, db: cachedDb };
  if (cachedInitError) return { ok: false, ...cachedInitError };

  const cfg = loadAppletConfig();
  const inlineEnvPresent = Boolean((process.env.FIREBASE_SERVICE_ACCOUNT || '').trim());
  const gacPath = (process.env.GOOGLE_APPLICATION_CREDENTIALS || '').trim();
  const gacPresent = Boolean(gacPath && fs.existsSync(gacPath));

  if (!inlineEnvPresent && !gacPresent) {
    return {
      ok: false,
      code: 'missing',
      message:
        'Server Firestore credential (FIREBASE_SERVICE_ACCOUNT) is not configured yet. Add your Firebase Service Account JSON in Settings → Secrets.',
    };
  }

  try {
    const appName = 'chinese-journey-admin';
    const existing = getApps().find((a) => a.name === appName);
    let app = existing;

    if (!app) {
      if (inlineEnvPresent) {
        const serviceAccount = parseServiceAccountFromEnv();
        if (!serviceAccount) {
          cachedInitError = {
            code: 'invalid',
            message:
              'FIREBASE_SERVICE_ACCOUNT is not valid service account JSON. Paste the complete JSON key from Firebase Console.',
          };
          return { ok: false, ...cachedInitError };
        }
        app = initializeApp(
          {
            credential: cert(serviceAccount),
            projectId: cfg.projectId,
          },
          appName
        );
      } else {
        app = initializeApp(
          {
            credential: applicationDefault(),
            projectId: cfg.projectId,
          },
          appName
        );
      }
    }

    const dbId = cfg.firestoreDatabaseId || '(default)';
    cachedDb = getFirestore(app, dbId);
    return { ok: true, db: cachedDb };
  } catch {
    cachedInitError = {
      code: 'invalid',
      message: 'Failed to initialize Firebase Admin SDK. Verify FIREBASE_SERVICE_ACCOUNT in Secrets.',
    };
    return { ok: false, ...cachedInitError };
  }
}

export function isAdminCredentialPresent(): boolean {
  const inlineEnvPresent = Boolean((process.env.FIREBASE_SERVICE_ACCOUNT || '').trim());
  const gacPath = (process.env.GOOGLE_APPLICATION_CREDENTIALS || '').trim();
  return inlineEnvPresent || Boolean(gacPath && fs.existsSync(gacPath));
}
