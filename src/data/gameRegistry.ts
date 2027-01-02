export type GameKind =
  | 'explore'
  | 'sentence-builder'
  | 'listening'
  | 'memory'
  | 'roleplay'
  | 'timed'
  | 'missions'
  | 'word-match';

export interface LessonGameRegistryEntry {
  id: GameKind;
  scored: boolean;
  practiceOnly: boolean;
  availablePerLesson: boolean;
  availableInSquare: boolean;
  maxStars: number;
}

/**
 * Shared canonical registry for all 8 mini-games across Lesson 5 and Lesson 6.
 * All 8 mini-games are scored (max 3 stars each; Roleplay also offers Study and Voice Self-Practice modes).
 */
export const LESSON_GAME_REGISTRY: readonly LessonGameRegistryEntry[] = [
  {
    id: 'explore',
    scored: true,
    practiceOnly: false,
    availablePerLesson: true,
    availableInSquare: false,
    maxStars: 3,
  },
  {
    id: 'sentence-builder',
    scored: true,
    practiceOnly: false,
    availablePerLesson: true,
    availableInSquare: true,
    maxStars: 3,
  },
  {
    id: 'listening',
    scored: true,
    practiceOnly: false,
    availablePerLesson: true,
    availableInSquare: true,
    maxStars: 3,
  },
  {
    id: 'memory',
    scored: true,
    practiceOnly: false,
    availablePerLesson: true,
    availableInSquare: true,
    maxStars: 3,
  },
  {
    id: 'roleplay',
    scored: true,
    practiceOnly: false,
    availablePerLesson: true,
    availableInSquare: false,
    maxStars: 3,
  },
  {
    id: 'timed',
    scored: true,
    practiceOnly: false,
    availablePerLesson: true,
    availableInSquare: false,
    maxStars: 3,
  },
  {
    id: 'missions',
    scored: true,
    practiceOnly: false,
    availablePerLesson: true,
    availableInSquare: false,
    maxStars: 3,
  },
  {
    id: 'word-match',
    scored: true,
    practiceOnly: false,
    availablePerLesson: true,
    availableInSquare: true,
    maxStars: 3,
  },
] as const;

export const SCORED_LESSON_GAME_KINDS: readonly GameKind[] = LESSON_GAME_REGISTRY.filter(
  (g) => g.scored && g.availablePerLesson
).map((g) => g.id);

export const PRACTICE_ONLY_LESSON_GAME_KINDS: readonly GameKind[] =
  LESSON_GAME_REGISTRY.filter((g) => g.practiceOnly && g.availablePerLesson).map(
    (g) => g.id
  );

export const TOTAL_LESSON_GAMES_COUNT = LESSON_GAME_REGISTRY.filter(
  (g) => g.availablePerLesson
).length;

export const SCORED_LESSON_GAMES_COUNT = SCORED_LESSON_GAME_KINDS.length;

export const MAX_LESSON_PRACTICE_STARS = LESSON_GAME_REGISTRY.reduce(
  (sum, g) => sum + (g.scored && g.availablePerLesson ? g.maxStars : 0),
  0
);

export const LANTERN_SQUARE_SCORE_KEYS = {
  lanternListening: 'square:lantern-listening',
  sentenceCourtyard: 'square:sentence-courtyard',
  marketMatch: 'square:market-match:match',
  marketMemory: 'square:market-match:memory',
} as const;

export const LANTERN_SQUARE_PAVILION_COUNT = 3;
export const MAX_LANTERN_SQUARE_STARS = LANTERN_SQUARE_PAVILION_COUNT * 3;
export const MAX_TOTAL_PRACTICE_STARS =
  MAX_LESSON_PRACTICE_STARS * 2 + MAX_LANTERN_SQUARE_STARS;

export function isLessonGameScored(kind: GameKind): boolean {
  return Boolean(LESSON_GAME_REGISTRY.find((g) => g.id === kind)?.scored);
}

export function isValidScoredGameKey(gameKey: string): boolean {
  if (
    gameKey === LANTERN_SQUARE_SCORE_KEYS.lanternListening ||
    gameKey === LANTERN_SQUARE_SCORE_KEYS.sentenceCourtyard ||
    gameKey === LANTERN_SQUARE_SCORE_KEYS.marketMatch ||
    gameKey === LANTERN_SQUARE_SCORE_KEYS.marketMemory
  ) {
    return true;
  }
  const [lessonPart, kindPart] = gameKey.split(':');
  return (
    (lessonPart === 'lesson-5' || lessonPart === 'lesson-6') &&
    SCORED_LESSON_GAME_KINDS.includes(kindPart as GameKind)
  );
}

export interface GameScoreEntry {
  bestScore: number;
  maxScore: number;
  stars: number; // 0..3
  completedAt: string;
}

export type GameScoresMap = Record<string, GameScoreEntry>;

export const GAME_SCORES_KEY = 'zhongguo_zhilv_game_scores_v1';

export function computeStars(score: number, maxScore: number): number {
  if (maxScore <= 0) return 0;
  const ratio = score / maxScore;
  if (ratio >= 0.9) return 3;
  if (ratio >= 0.65) return 2;
  if (ratio > 0) return 1;
  return 0;
}

export function loadGameScores(): GameScoresMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(GAME_SCORES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, Partial<GameScoreEntry>>;
    if (!parsed || typeof parsed !== 'object') return {};
    const clean: GameScoresMap = {};
    for (const [key, entry] of Object.entries(parsed)) {
      if (
        isValidScoredGameKey(key) &&
        entry &&
        typeof entry.bestScore === 'number' &&
        typeof entry.maxScore === 'number' &&
        entry.maxScore > 0
      ) {
        const clamped = Math.max(0, Math.min(entry.maxScore, entry.bestScore));
        clean[key] = {
          bestScore: clamped,
          maxScore: entry.maxScore,
          stars:
            typeof entry.stars === 'number'
              ? Math.max(0, Math.min(3, entry.stars))
              : computeStars(clamped, entry.maxScore),
          completedAt:
            typeof entry.completedAt === 'string'
              ? entry.completedAt
              : new Date().toISOString(),
        };
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveGameScore(
  scores: GameScoresMap,
  gameKey: string,
  score: number,
  maxScore: number
): GameScoresMap {
  if (
    !isValidScoredGameKey(gameKey) ||
    !Number.isFinite(score) ||
    !Number.isFinite(maxScore) ||
    maxScore <= 0
  ) {
    return scores;
  }

  const clampedScore = Math.max(0, Math.min(maxScore, score));
  const stars = computeStars(clampedScore, maxScore);
  const existing = scores[gameKey];
  const existingRatio =
    existing && existing.maxScore > 0 ? existing.bestScore / existing.maxScore : -1;
  const nextRatio = clampedScore / maxScore;

  const keepExisting =
    Boolean(existing) &&
    (existing!.stars > stars ||
      (existing!.stars === stars && existingRatio >= nextRatio));

  const nextEntry: GameScoreEntry = keepExisting
    ? existing!
    : {
        bestScore: clampedScore,
        maxScore,
        stars,
        completedAt: new Date().toISOString(),
      };
  const next = { ...scores, [gameKey]: nextEntry };
  try {
    window.localStorage.setItem(GAME_SCORES_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}
