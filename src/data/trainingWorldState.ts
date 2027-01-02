import { GameScoresMap, LANTERN_SQUARE_SCORE_KEYS } from './games';
import {
  SavedActivitySession,
  SignatureActivityId,
  TrainingActivityId,
  TrainingBestResult,
  TrainingDifficulty,
  TrainingScope,
  TrainingWorldSaveState,
} from './trainingWorldTypes';

export const TRAINING_WORLD_STORAGE_KEY = 'zhongguo_zhilv_training_world_v1';

export type TrainingJourneyLocationId = SignatureActivityId | 'atelier';
export type TrainingActivityStatus = 'not-started' | 'in-progress' | 'completed';

export interface TrainingJourneyLocation {
  id: TrainingJourneyLocationId;
  zh: string;
  pinyin: string;
  en: string;
  shortLabel: string;
  zoneLabel: string;
  accentBg: string;
  accentText: string;
  /** Percentage coordinates on the illustrated Training World treasure-map canvas (desktop) */
  mapX: number;
  mapY: number;
}

export interface TrainingActivityProgress {
  status: TrainingActivityStatus;
  bestStars: number;
  hasActiveSession: boolean;
  meta: string;
  trackingLimited: boolean;
}

export const TRAINING_JOURNEY_LOCATIONS: TrainingJourneyLocation[] = [
  {
    id: 'balloon',
    zh: '气球挑战',
    pinyin: 'Qìqiú tiǎozhàn',
    en: 'Balloon Challenge',
    shortLabel: 'Balloon',
    zoneLabel: 'Sky Terrace',
    accentBg: 'bg-[#A9382C]',
    accentText: 'text-[#8F2028]',
    mapX: 18,
    mapY: 22,
  },
  {
    id: 'time-traveler',
    zh: '时光旅人',
    pinyin: 'Shíguāng lǚrén',
    en: 'Time Traveler',
    shortLabel: 'Time',
    zoneLabel: 'Observatory',
    accentBg: 'bg-[#2E4A62]',
    accentText: 'text-[#2E4A62]',
    mapX: 50,
    mapY: 18,
  },
  {
    id: 'mystery-box',
    zh: '锦囊百宝',
    pinyin: 'Jǐnnáng bǎibǎo',
    en: 'Mystery Box',
    shortLabel: 'Mystery',
    zoneLabel: 'Treasure Hall',
    accentBg: 'bg-[#8F5B1F]',
    accentText: 'text-[#8F5B1F]',
    mapX: 82,
    mapY: 24,
  },
  {
    id: 'puzzle-master',
    zh: '拼词大师',
    pinyin: 'Pīncí dàshī',
    en: 'Puzzle Master',
    shortLabel: 'Puzzle',
    zoneLabel: 'Wood Workshop',
    accentBg: 'bg-[#6F4327]',
    accentText: 'text-[#6F4327]',
    mapX: 18,
    mapY: 68,
  },
  {
    id: 'phone-chat',
    zh: '手机对话',
    pinyin: 'Shǒujī duìhuà',
    en: 'Phone Chat Simulation',
    shortLabel: 'Chat',
    zoneLabel: 'Message Bridge',
    accentBg: 'bg-[#3B5249]',
    accentText: 'text-[#3B5249]',
    mapX: 50,
    mapY: 76,
  },
  {
    id: 'atelier',
    zh: '辅修工坊',
    pinyin: 'Fǔxiū gōngfáng',
    en: 'Supporting Practice Atelier',
    shortLabel: 'Atelier',
    zoneLabel: 'Learning Workshop',
    accentBg: 'bg-[#4E5E42]',
    accentText: 'text-[#3B5249]',
    mapX: 82,
    mapY: 68,
  },
];

const VALID_SCOPES: TrainingScope[] = ['lesson-5', 'lesson-6', 'mixed'];
const VALID_DIFFICULTIES: TrainingDifficulty[] = ['easy', 'standard', 'challenge'];

export const DEFAULT_TRAINING_WORLD_STATE: TrainingWorldSaveState = {
  version: 1,
  lastScope: 'mixed',
  lastDifficulty: 'standard',
  includeOptionalExtras: false,
  bestResults: {},
  sessions: {},
};

export function loadTrainingWorldState(): TrainingWorldSaveState {
  if (typeof window === 'undefined') return DEFAULT_TRAINING_WORLD_STATE;
  try {
    const raw = window.localStorage.getItem(TRAINING_WORLD_STORAGE_KEY);
    if (!raw) return DEFAULT_TRAINING_WORLD_STATE;
    const parsed = JSON.parse(raw) as Partial<TrainingWorldSaveState>;
    const lastScope = VALID_SCOPES.includes(parsed.lastScope as TrainingScope)
      ? (parsed.lastScope as TrainingScope)
      : 'mixed';
    const lastDifficulty = VALID_DIFFICULTIES.includes(
      parsed.lastDifficulty as TrainingDifficulty
    )
      ? (parsed.lastDifficulty as TrainingDifficulty)
      : 'standard';

    const rawBestResults =
      parsed.bestResults && typeof parsed.bestResults === 'object'
        ? parsed.bestResults
        : {};
    const sanitizedBestResults: Partial<Record<string, TrainingBestResult>> = {};
    for (const [key, val] of Object.entries(rawBestResults)) {
      if (!key.startsWith('acting-studio:')) {
        sanitizedBestResults[key] = val;
      }
    }

    const rawSessions =
      parsed.sessions && typeof parsed.sessions === 'object'
        ? (parsed.sessions as Record<string, SavedActivitySession | undefined>)
        : {};
    const sanitizedSessions: TrainingWorldSaveState['sessions'] = {};
    for (const [key, val] of Object.entries(rawSessions)) {
      if (key !== 'acting-studio' && val) {
        sanitizedSessions[key as TrainingActivityId] = val;
      }
    }

    return {
      version: 1,
      lastScope,
      lastDifficulty,
      includeOptionalExtras: Boolean(parsed.includeOptionalExtras),
      bestResults: sanitizedBestResults,
      sessions: sanitizedSessions,
    };
  } catch {
    return DEFAULT_TRAINING_WORLD_STATE;
  }
}

export function saveTrainingWorldState(state: TrainingWorldSaveState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(TRAINING_WORLD_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function makeBestResultKey(
  activityId: TrainingActivityId,
  scope: TrainingScope,
  difficulty: TrainingDifficulty
): string {
  return `${activityId}:${scope}:${difficulty}`;
}

export function recordTrainingResult(
  state: TrainingWorldSaveState,
  activityId: TrainingActivityId,
  scope: TrainingScope,
  difficulty: TrainingDifficulty,
  score: number,
  maxScore: number
): TrainingWorldSaveState {
  const safeMax = Math.max(1, maxScore);
  const ratio = score / safeMax;
  const stars = ratio >= 0.85 ? 3 : ratio >= 0.6 ? 2 : ratio > 0 ? 1 : 0;
  const key = makeBestResultKey(activityId, scope, difficulty);
  const prev = state.bestResults[key];
  const shouldReplace =
    !prev || score > prev.score || (score === prev.score && stars >= prev.stars);

  const next: TrainingWorldSaveState = {
    ...state,
    bestResults: shouldReplace
      ? {
          ...state.bestResults,
          [key]: {
            score,
            maxScore: safeMax,
            stars,
            completedAt: new Date().toISOString(),
            scope,
            difficulty,
          },
        }
      : state.bestResults,
  };
  saveTrainingWorldState(next);
  return next;
}

export function upsertTrainingSession<T = unknown>(
  state: TrainingWorldSaveState,
  session: SavedActivitySession<T>
): TrainingWorldSaveState {
  const next: TrainingWorldSaveState = {
    ...state,
    sessions: {
      ...state.sessions,
      [session.activityId]: session,
    },
  };
  saveTrainingWorldState(next);
  return next;
}

export function clearTrainingSession(
  state: TrainingWorldSaveState,
  activityId: TrainingActivityId
): TrainingWorldSaveState {
  const nextSessions = { ...state.sessions };
  delete nextSessions[activityId];
  const next: TrainingWorldSaveState = {
    ...state,
    sessions: nextSessions,
  };
  saveTrainingWorldState(next);
  return next;
}

export function getActivityBestStars(
  bestResults: Partial<Record<string, TrainingBestResult>>,
  activityId: TrainingActivityId
): number {
  let maxStars = 0;
  for (const [key, value] of Object.entries(bestResults)) {
    if (key.startsWith(`${activityId}:`) && value && value.stars > maxStars) {
      maxStars = value.stars;
    }
  }
  return maxStars;
}

function hasGenuineInProgressSession(
  activityId: SignatureActivityId,
  session?: SavedActivitySession
): boolean {
  if (!session || !session.payload || typeof session.payload !== 'object') return false;
  const p = session.payload as Record<string, unknown>;
  switch (activityId) {
    case 'balloon':
      return Boolean(p.started || (Array.isArray(p.poppedIds) && p.poppedIds.length > 0));
    case 'time-traveler':
      return Boolean(
        p.started ||
          (typeof p.idx === 'number' && p.idx > 0) ||
          (Array.isArray(p.review) && p.review.length > 0)
      );
    case 'puzzle-master':
      return Boolean(
        p.started ||
          (typeof p.idx === 'number' && p.idx > 0) ||
          (Array.isArray(p.review) && p.review.length > 0)
      );
    case 'mystery-box':
      return Boolean(p.started || (Array.isArray(p.openedIds) && p.openedIds.length > 0));
    case 'phone-chat':
      return Boolean(
        p.phase === 'chat' || (Array.isArray(p.messages) && p.messages.length > 0)
      );
  }
}

export function getTrainingActivityProgress(
  locationId: TrainingJourneyLocationId,
  twState: TrainingWorldSaveState,
  scores: GameScoresMap
): TrainingActivityProgress {
  if (locationId === 'atelier') {
    const listeningStars = Math.max(
      getActivityBestStars(twState.bestResults, 'listening'),
      scores[LANTERN_SQUARE_SCORE_KEYS.lanternListening]?.stars ?? 0
    );
    const vocabStars = Math.max(
      getActivityBestStars(twState.bestResults, 'vocab'),
      scores[LANTERN_SQUARE_SCORE_KEYS.marketMatch]?.stars ?? 0,
      scores[LANTERN_SQUARE_SCORE_KEYS.marketMemory]?.stars ?? 0
    );
    const readingStars = getActivityBestStars(twState.bestResults, 'reading');
    const clozeStars = getActivityBestStars(twState.bestResults, 'cloze');
    const grammarStars = getActivityBestStars(twState.bestResults, 'grammar');
    const hanziStars = getActivityBestStars(twState.bestResults, 'hanzi');

    const benchStars = [
      vocabStars,
      listeningStars,
      readingStars,
      clozeStars,
      grammarStars,
      hanziStars,
    ];
    const completedCount = benchStars.filter((s) => s > 0).length;
    const bestStars = Math.max(0, ...benchStars);
    const atelierSessionIds: TrainingActivityId[] = [
      'vocab',
      'listening',
      'reading',
      'cloze',
      'grammar',
      'hanzi',
    ];
    const hasActiveSession = atelierSessionIds.some((id) => Boolean(twState.sessions[id]));

    if (completedCount === 6) {
      return {
        status: 'completed',
        bestStars,
        hasActiveSession,
        meta: '6/6 benches completed',
        trackingLimited: false,
      };
    }

    if (completedCount > 0 || hasActiveSession) {
      return {
        status: 'in-progress',
        bestStars,
        hasActiveSession,
        meta: `${completedCount}/6 benches completed`,
        trackingLimited: false,
      };
    }

    return {
      status: 'not-started',
      bestStars: 0,
      hasActiveSession: false,
      meta: '6 playful benches',
      trackingLimited: false,
    };
  }

  const hasSavedCompletion = Object.entries(twState.bestResults).some(
    ([key, val]) => key.startsWith(`${locationId}:`) && Boolean(val && val.maxScore > 0)
  );
  const bestStars = getActivityBestStars(twState.bestResults, locationId);
  const session = twState.sessions[locationId];
  const hasActiveSession = hasGenuineInProgressSession(locationId, session);

  if (hasSavedCompletion) {
    return {
      status: 'completed',
      bestStars,
      hasActiveSession,
      meta: bestStars > 0 ? `⭐ ${bestStars}/3 best` : 'Completed',
      trackingLimited: false,
    };
  }

  if (hasActiveSession) {
    return {
      status: 'in-progress',
      bestStars: 0,
      hasActiveSession: true,
      meta: session?.progressLabel || 'In progress',
      trackingLimited: false,
    };
  }

  return {
    status: 'not-started',
    bestStars: 0,
    hasActiveSession: false,
    meta: 'Ready to play',
    trackingLimited: false,
  };
}

export function getTrainingWorldSummary(
  twState: TrainingWorldSaveState,
  scores: GameScoresMap
) {
  const byId = {} as Record<TrainingJourneyLocationId, TrainingActivityProgress>;
  let completedSignatureCount = 0;
  let inProgressCount = 0;
  let signatureStars = 0;

  for (const loc of TRAINING_JOURNEY_LOCATIONS) {
    const progress = getTrainingActivityProgress(loc.id, twState, scores);
    byId[loc.id] = progress;
    if (loc.id !== 'atelier') {
      if (progress.status === 'completed') completedSignatureCount += 1;
      signatureStars += progress.bestStars;
    }
    if (progress.status === 'in-progress') inProgressCount += 1;
  }

  return {
    byId,
    completedSignatureCount,
    totalSignatureCount: 5,
    inProgressCount,
    signatureStars,
  };
}
