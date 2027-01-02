import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Play,
  Star,
  X,
} from 'lucide-react';
import {
  PracticeMistake,
  computeLanternSquareStars,
} from '../../data/adventureState';
import {
  GameScoresMap,
  LANTERN_SQUARE_SCORE_KEYS,
  SENTENCE_PUZZLES,
  loadGameScores,
  saveGameScore,
} from '../../data/games';
import { LESSON_WORLDS } from '../../data/lessonWorlds';
import { TRAINING_WORLD_ASSETS } from '../../data/trainingWorldAssets';
import {
  clearTrainingSession,
  getActivityBestStars,
  loadTrainingWorldState,
  recordTrainingResult,
  saveTrainingWorldState,
  upsertTrainingSession,
} from '../../data/trainingWorldState';
import {
  SignatureActivityId,
  TrainingActivityId,
  TrainingDifficulty,
  TrainingScope,
  TrainingWorldSaveState,
} from '../../data/trainingWorldTypes';
import { playChime, stopSpeech } from '../../utils/audio';
import { handleImageLoadError } from '../../utils/imageAssets';
import { AtmosphereOverlay } from '../AtmosphereOverlay';
import { ChineseText } from '../ChineseText';
import { LocationBreadcrumb } from '../LocationBreadcrumb';
import { SceneLoadingState } from '../SceneLoadingState';
import { StarRow } from '../games/StarRow';
import { TrainingScopeControls } from '../training/shared/TrainingScopeControls';
import { AtelierLandingSection } from '../training/supporting/AtelierLandingSection';
import { ATELIER_BENCHES, AtelierId } from '../training/supporting/atelierConfig';

const MemoryChallengeGame = lazy(() =>
  import('../games/MemoryChallengeGame').then((m) => ({ default: m.MemoryChallengeGame }))
);
const SentenceBuilderGame = lazy(() =>
  import('../games/SentenceBuilderGame').then((m) => ({ default: m.SentenceBuilderGame }))
);
const BalloonChallenge = lazy(() =>
  import('../training/balloon/BalloonChallenge').then((m) => ({ default: m.BalloonChallenge }))
);
const MysteryBox = lazy(() =>
  import('../training/mysteryBox/MysteryBox').then((m) => ({ default: m.MysteryBox }))
);
const PhoneChatSimulation = lazy(() =>
  import('../training/phoneChat/PhoneChatSimulation').then((m) => ({
    default: m.PhoneChatSimulation,
  }))
);
const PuzzleMaster = lazy(() =>
  import('../training/puzzleMaster/PuzzleMaster').then((m) => ({ default: m.PuzzleMaster }))
);
const TimeTraveler = lazy(() =>
  import('../training/timeTraveler/TimeTraveler').then((m) => ({ default: m.TimeTraveler }))
);
const AtelierListeningBench = lazy(() =>
  import('../training/supporting/AtelierListeningBench').then((m) => ({
    default: m.AtelierListeningBench,
  }))
);
const AtelierVocabBench = lazy(() =>
  import('../training/supporting/AtelierVocabBench').then((m) => ({
    default: m.AtelierVocabBench,
  }))
);
const HanziWritingPad = lazy(() =>
  import('../training/supporting/HanziWritingPad').then((m) => ({ default: m.HanziWritingPad }))
);
const QuickPracticeBench = lazy(() =>
  import('../training/supporting/QuickPracticeBench').then((m) => ({
    default: m.QuickPracticeBench,
  }))
);

interface TrainingWorldProps {
  muted: boolean;
  activeActivity: TrainingActivityId | null;
  atelierScrollNonce?: number;
  onSelectActivity: (activityId: TrainingActivityId | null) => void;
  onReturnToCity: () => void;
  onMistake?: (mistake: Omit<PracticeMistake, 'id' | 'createdAt' | 'reviewed'>) => void;
  onScoreSaved?: () => void;
}

interface LandmarkConfig {
  id: SignatureActivityId;
  zh: string;
  pinyin: string;
  en: string;
  subtitle: string;
  description: string;
  sealChar: string;
  sealPinyin: string;
  mapX: number;
  mapY: number;
  previewImage: string;
  zoneLabel: string;
  availableText: string;
}

const WORLD_LANDMARKS: LandmarkConfig[] = [
  {
    id: 'balloon',
    zh: '气球挑战',
    pinyin: 'Qìqiú tiǎozhàn',
    en: 'Balloon Challenge',
    subtitle: 'Sky Terrace · Pop & Discover',
    description:
      'Pop floating silk balloons to answer Chinese word, listening, and grammar questions.',
    sealChar: '球',
    sealPinyin: 'qiú',
    mapX: 18,
    mapY: 25,
    previewImage: TRAINING_WORLD_ASSETS.balloonFestival,
    zoneLabel: '01 · Sky Terrace',
    availableText: 'Floating balloon challenges',
  },
  {
    id: 'time-traveler',
    zh: '时光旅人',
    pinyin: 'Shíguāng lǚrén',
    en: 'Time Traveler',
    subtitle: 'Celestial Observatory · 3 Eras',
    description:
      'Solve Chinese date and weekday puzzles across Past, Present, and Future.',
    sealChar: '时',
    sealPinyin: 'shí',
    mapX: 56,
    mapY: 24,
    previewImage: TRAINING_WORLD_ASSETS.timePortal,
    zoneLabel: '02 · Observatory Peak',
    availableText: 'Past, Present & Future calendar gates',
  },
  {
    id: 'puzzle-master',
    zh: '拼词大师',
    pinyin: 'Pīncí dàshī',
    en: 'Puzzle Master',
    subtitle: 'Woodcarver Workshop · Syntax Rail',
    description:
      'Build Chinese sentences on a wooden puzzle rail or play Classic Sentence Builder.',
    sealChar: '拼',
    sealPinyin: 'pīn',
    mapX: 17,
    mapY: 53,
    previewImage: TRAINING_WORLD_ASSETS.puzzleWorkshop,
    zoneLabel: '03 · Timber Workshop',
    availableText: 'Workshop rail + Classic Builder mode',
  },
  {
    id: 'mystery-box',
    zh: '锦囊百宝',
    pinyin: 'Jǐnnáng bǎibǎo',
    en: 'Mystery Box',
    subtitle: 'Imperial Treasure Hall · Sealed Coffers',
    description:
      'Open sealed treasure boxes to solve surprise Mandarin challenges.',
    sealChar: '宝',
    sealPinyin: 'bǎo',
    mapX: 84,
    mapY: 44,
    previewImage: TRAINING_WORLD_ASSETS.treasureHall,
    zoneLabel: '04 · Treasure Hall',
    availableText: '6 sealed coffers + Imperial Vault',
  },
  {
    id: 'phone-chat',
    zh: '手机对话',
    pinyin: 'Shǒujī duìhuà',
    en: 'Phone Chat Simulation',
    subtitle: 'Teahouse Bridge · Pinyin IME',
    description:
      'Chat with textbook characters using a smartphone and Pinyin-to-Hanzi keyboard.',
    sealChar: '信',
    sealPinyin: 'xìn',
    mapX: 59,
    mapY: 80,
    previewImage: TRAINING_WORLD_ASSETS.phoneBackdrop,
    zoneLabel: '05 · Teahouse Bridge',
    availableText: 'Active Pinyin → Hanzi messaging',
  },
];

type ActiveViewId = TrainingActivityId;

const ACTIVITY_TITLES: Record<ActiveViewId, { zh: string; pinyin: string; en: string }> = {
  balloon: { zh: '气球挑战', pinyin: 'Qìqiú tiǎozhàn', en: 'Balloon Challenge' },
  'time-traveler': { zh: '时光旅人', pinyin: 'Shíguāng lǚrén', en: 'Time Traveler' },
  'puzzle-master': { zh: '拼词大师', pinyin: 'Pīncí dàshī', en: 'Puzzle Master' },
  'mystery-box': { zh: '锦囊百宝', pinyin: 'Jǐnnáng bǎibǎo', en: 'Mystery Box' },
  'phone-chat': { zh: '手机对话', pinyin: 'Shǒujī duìhuà', en: 'Phone Chat Simulation' },
  vocab: { zh: '词义工坊', pinyin: 'Cíyì gōngfáng', en: 'Vocabulary Bench' },
  reading: { zh: '阅读工坊', pinyin: 'Yuèdú gōngfáng', en: 'Reading Bench' },
  listening: { zh: '听音工坊', pinyin: 'Tīngyīn gōngfáng', en: 'Listening Bench' },
  cloze: { zh: '组句补全', pinyin: 'Zǔjù bǔquán', en: 'Completion Bench' },
  grammar: { zh: '语法运用', pinyin: 'Yǔfǎ yùnyòng', en: 'Grammar Bench' },
  hanzi: { zh: '汉字书写', pinyin: 'Hànzì shūxiě', en: 'Hanzi Writing Pad' },
};

export const TrainingWorld: React.FC<TrainingWorldProps> = ({
  muted,
  activeActivity,
  atelierScrollNonce = 0,
  onSelectActivity,
  onReturnToCity,
  onMistake,
  onScoreSaved,
}) => {
  const [twState, setTwState] = useState<TrainingWorldSaveState>(() => loadTrainingWorldState());
  const [classicScores, setClassicScores] = useState<GameScoresMap>(() => loadGameScores());
  const [hoveredLandmark, setHoveredLandmark] = useState<SignatureActivityId | null>(null);
  const [focusedLandmark, setFocusedLandmark] = useState<SignatureActivityId | null>(null);
  const [prevActiveActivity, setPrevActiveActivity] = useState<ActiveViewId | null>(
    activeActivity
  );
  const [marketMode, setMarketMode] = useState<'match' | 'memory'>('match');
  const [puzzleMode, setPuzzleMode] = useState<'workshop' | 'classic'>('workshop');
  const atelierSectionRef = useRef<HTMLDivElement | null>(null);
  const lastAtelierScrollNonceRef = useRef(0);

  // Synchronously clear transient hub preview state whenever the active activity changes
  // (no delayed useEffect frame where a stale plaque could flash).
  if (prevActiveActivity !== activeActivity) {
    setPrevActiveActivity(activeActivity);
    if (hoveredLandmark !== null) setHoveredLandmark(null);
    if (focusedLandmark !== null) setFocusedLandmark(null);
  }

  const activeId = activeActivity;
  const scope = twState.lastScope;
  const difficulty = twState.lastDifficulty;
  const includeExtras = twState.includeOptionalExtras;

  useEffect(() => {
    if (
      !atelierScrollNonce ||
      atelierScrollNonce === lastAtelierScrollNonceRef.current ||
      activeId !== null
    ) {
      return;
    }
    lastAtelierScrollNonceRef.current = atelierScrollNonce;
    const rafId = window.requestAnimationFrame(() => {
      atelierSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [atelierScrollNonce, activeId]);

  const scopedLessons = useMemo(
    () => (scope === 'mixed' ? (['lesson-5', 'lesson-6'] as const) : ([scope] as const)),
    [scope]
  );

  const combinedSentences = useMemo(
    () => scopedLessons.flatMap((id) => SENTENCE_PUZZLES[id]),
    [scopedLessons]
  );
  const combinedVocab = useMemo(
    () => scopedLessons.flatMap((id) => LESSON_WORLDS[id].vocabulary),
    [scopedLessons]
  );

  const updateSettings = (
    patch: Partial<
      Pick<TrainingWorldSaveState, 'lastScope' | 'lastDifficulty' | 'includeOptionalExtras'>
    >
  ) => {
    setTwState((prev) => {
      const next: TrainingWorldSaveState = { ...prev, ...patch };
      saveTrainingWorldState(next);
      return next;
    });
  };

  const handleSaveSession = (
    activityId: TrainingActivityId,
    progressLabel: string,
    payload: unknown
  ) => {
    setTwState((prev) =>
      upsertTrainingSession(prev, {
        activityId,
        scope,
        difficulty,
        includeOptionalExtras: includeExtras,
        progressLabel,
        updatedAt: new Date().toISOString(),
        payload,
      })
    );
  };

  const handleComplete = (activityId: TrainingActivityId, score: number, maxScore: number) => {
    setTwState((prev) => {
      const cleared = clearTrainingSession(prev, activityId);
      return recordTrainingResult(cleared, activityId, scope, difficulty, score, maxScore);
    });
    onScoreSaved?.();
  };

  const handleSaveClassic = (key: string, score: number, maxScore: number) => {
    setClassicScores((prev) => saveGameScore(prev, key, score, maxScore));
    onScoreSaved?.();
  };

  const handleLaunch = (id: ActiveViewId) => {
    stopSpeech();
    playChime('enter', muted);
    setHoveredLandmark(null);
    setFocusedLandmark(null);
    onSelectActivity(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToHub = () => {
    stopSpeech();
    playChime('select', muted);
    setHoveredLandmark(null);
    setFocusedLandmark(null);
    onSelectActivity(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNextDifficulty = (next: TrainingDifficulty) => {
    updateSettings({ lastDifficulty: next });
  };

  const activeLandmarkId: SignatureActivityId | null = activeId
    ? null
    : hoveredLandmark ?? focusedLandmark;
  const activeLandmark = activeLandmarkId
    ? WORLD_LANDMARKS.find((l) => l.id === activeLandmarkId) ?? null
    : null;
  const classicStats = computeLanternSquareStars(classicScores);
  const signatureStars = WORLD_LANDMARKS.reduce(
    (sum, l) => sum + getActivityBestStars(twState.bestResults, l.id),
    0
  );
  const pausedSessions = Object.values(twState.sessions).filter(
    (s): s is NonNullable<typeof s> => Boolean(s && s.activityId in ACTIVITY_TITLES)
  );
  const activeMeta = activeId ? ACTIVITY_TITLES[activeId] : null;

  const getAtelierStars = (id: AtelierId): number => {
    if (id === 'listening') {
      return Math.max(
        getActivityBestStars(twState.bestResults, 'listening'),
        classicScores[LANTERN_SQUARE_SCORE_KEYS.lanternListening]?.stars ?? 0
      );
    }
    if (id === 'vocab') {
      return Math.max(
        getActivityBestStars(twState.bestResults, 'vocab'),
        classicScores[LANTERN_SQUARE_SCORE_KEYS.marketMatch]?.stars ?? 0,
        classicScores[LANTERN_SQUARE_SCORE_KEYS.marketMemory]?.stars ?? 0
      );
    }
    return getActivityBestStars(twState.bestResults, id);
  };

  const isAtelierView = Boolean(
    activeId && ATELIER_BENCHES.some((bench) => bench.id === activeId)
  );

  return (
    <section
      className="animate-scene-arrive relative min-h-[calc(100vh-4rem)] w-full overflow-x-hidden bg-[#10201E]"
      aria-label="Training World — Unified Practice & Game Sanctuary"
    >
      {activeId ? (
        /* Active Experience Stage */
        <div className="relative min-h-[calc(100vh-4rem)] bg-[#10201E]">
          <div className="mx-auto max-w-[1280px] space-y-5 px-4 pb-16 pt-6 md:px-8 md:pt-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <LocationBreadcrumb
                currentZh="演练天地"
                currentPinyin="Yǎnliàn Tiāndì"
                currentEn="Training World"
                onCurrentClick={handleBackToHub}
                subLocation={
                  activeMeta
                    ? {
                        zh: activeMeta.zh,
                        pinyin: activeMeta.pinyin,
                        en: activeMeta.en,
                        onBack: handleBackToHub,
                      }
                    : undefined
                }
                onReturnToCity={onReturnToCity}
              />

              <button
                type="button"
                onClick={handleBackToHub}
                className="inline-flex min-h-[40px] items-center gap-2 border border-[#D5A34A]/50 bg-[#182D2B]/90 px-4 py-2 text-xs font-medium text-[#F1E5CC] transition-colors hover:border-[#E5C17B] hover:bg-[#8F2028]"
              >
                <ArrowLeft className="h-3.5 w-3.5 text-[#E5C17B]" />
                <span>World Map</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <TrainingScopeControls
                compact
                scope={scope}
                difficulty={difficulty}
                includeExtras={includeExtras}
                onScopeChange={(s: TrainingScope) => updateSettings({ lastScope: s })}
                onDifficultyChange={(d: TrainingDifficulty) => updateSettings({ lastDifficulty: d })}
                onToggleExtras={(v: boolean) => updateSettings({ includeOptionalExtras: v })}
              />

              {activeId === 'puzzle-master' && (
                <div
                  className="inline-flex items-center gap-1 border border-[#D5A34A]/45 bg-[#10201E]/90 p-1"
                  role="tablist"
                  aria-label="Sentence activity mode"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={puzzleMode === 'workshop'}
                    onClick={() => setPuzzleMode('workshop')}
                    className={`min-h-[34px] px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                      puzzleMode === 'workshop'
                        ? 'bg-[#8F2028] text-[#F1E5CC]'
                        : 'text-[#E5C17B]/85 hover:text-[#F1E5CC]'
                    }`}
                  >
                    Workshop Rail
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={puzzleMode === 'classic'}
                    onClick={() => setPuzzleMode('classic')}
                    className={`min-h-[34px] px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                      puzzleMode === 'classic'
                        ? 'bg-[#8F2028] text-[#F1E5CC]'
                        : 'text-[#E5C17B]/85 hover:text-[#F1E5CC]'
                    }`}
                  >
                    Classic Builder
                  </button>
                </div>
              )}

              {activeId === 'vocab' && (
                <div
                  className="inline-flex items-center gap-1 rounded-xl border border-[#D5A34A]/45 bg-[#10201E]/90 p-1"
                  role="tablist"
                  aria-label="Vocabulary game mode"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={marketMode === 'match'}
                    onClick={() => setMarketMode('match')}
                    className={`min-h-[34px] rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                      marketMode === 'match'
                        ? 'bg-[#8F2028] text-[#F1E5CC]'
                        : 'text-[#E5C17B]/85 hover:text-[#F1E5CC]'
                    }`}
                  >
                    Match &amp; Cards
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={marketMode === 'memory'}
                    onClick={() => setMarketMode('memory')}
                    className={`min-h-[34px] rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                      marketMode === 'memory'
                        ? 'bg-[#8F2028] text-[#F1E5CC]'
                        : 'text-[#E5C17B]/85 hover:text-[#F1E5CC]'
                    }`}
                  >
                    Memory Flip
                  </button>
                </div>
              )}
            </div>

            {isAtelierView && (
              <div
                className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#D5A34A]/35 bg-[#182D2B]/70 px-3 py-2.5"
                aria-label="Switch Supporting Practice Atelier bench"
              >
                <span className="px-1 text-[11px] font-bold tracking-[0.06em] text-[#E5C17B] uppercase">
                  Benches:
                </span>
                {ATELIER_BENCHES.map((bench) => {
                  const isCurrent = activeId === bench.id;
                  return (
                    <button
                      key={bench.id}
                      type="button"
                      onClick={() => handleLaunch(bench.id)}
                      className={`min-h-[34px] rounded-xl px-3 py-1 text-xs font-bold transition-colors ${
                        isCurrent
                          ? 'bg-[#E5C17B] text-[#10201E] shadow-sm'
                          : 'bg-[#10201E]/80 text-[#F1E5CC]/85 hover:bg-[#8F2028] hover:text-white'
                      }`}
                    >
                      {bench.en.replace(' Bench', '').replace(' Pad', '')}
                    </button>
                  );
                })}
              </div>
            )}

            <Suspense
              fallback={
                <SceneLoadingState
                  compact
                  zh={activeMeta?.zh ?? '演练天地'}
                  pinyin={activeMeta?.pinyin ?? 'Yǎnliàn Tiāndì'}
                  en={`Loading ${activeMeta?.en ?? 'activity'}…`}
                />
              }
            >
            {activeId === 'balloon' && (
              <BalloonChallenge
                key={`balloon-${scope}-${difficulty}-${includeExtras}`}
                scope={scope}
                difficulty={difficulty}
                includeExtras={includeExtras}
                muted={muted}
                savedSession={twState.sessions.balloon as never}
                onSaveSession={(label, payload) => handleSaveSession('balloon', label, payload)}
                onComplete={(s, m) => handleComplete('balloon', s, m)}
                onBackToHub={handleBackToHub}
                onNextDifficulty={handleNextDifficulty}
              />
            )}

            {activeId === 'time-traveler' && (
              <TimeTraveler
                key={`time-${scope}-${difficulty}`}
                scope={scope}
                difficulty={difficulty}
                muted={muted}
                savedSession={twState.sessions['time-traveler'] as never}
                onSaveSession={(label, payload) =>
                  handleSaveSession('time-traveler', label, payload)
                }
                onComplete={(s, m) => handleComplete('time-traveler', s, m)}
                onBackToHub={handleBackToHub}
                onNextDifficulty={handleNextDifficulty}
              />
            )}

            {activeId === 'puzzle-master' &&
              (puzzleMode === 'workshop' ? (
                <PuzzleMaster
                  key={`puzzle-${scope}-${difficulty}`}
                  scope={scope}
                  difficulty={difficulty}
                  muted={muted}
                  savedSession={twState.sessions['puzzle-master'] as never}
                  onSaveSession={(label, payload) =>
                    handleSaveSession('puzzle-master', label, payload)
                  }
                  onComplete={(s, m) => handleComplete('puzzle-master', s, m)}
                  onBackToHub={handleBackToHub}
                  onNextDifficulty={handleNextDifficulty}
                />
              ) : (
                <SentenceBuilderGame
                  puzzles={combinedSentences}
                  muted={muted}
                  onComplete={(s, m) =>
                    handleSaveClassic(LANTERN_SQUARE_SCORE_KEYS.sentenceCourtyard, s, m)
                  }
                  onMistake={onMistake}
                />
              ))}

            {activeId === 'mystery-box' && (
              <MysteryBox
                key={`mystery-${scope}-${difficulty}-${includeExtras}`}
                scope={scope}
                difficulty={difficulty}
                includeExtras={includeExtras}
                muted={muted}
                savedSession={twState.sessions['mystery-box'] as never}
                onSaveSession={(label, payload) => handleSaveSession('mystery-box', label, payload)}
                onComplete={(s, m) => handleComplete('mystery-box', s, m)}
                onBackToHub={handleBackToHub}
                onNextDifficulty={handleNextDifficulty}
              />
            )}

            {activeId === 'phone-chat' && (
              <PhoneChatSimulation
                key={`chat-${scope}-${difficulty}`}
                scope={scope}
                difficulty={difficulty}
                muted={muted}
                savedSession={twState.sessions['phone-chat'] as never}
                onSaveSession={(label, payload) => handleSaveSession('phone-chat', label, payload)}
                onComplete={(s, m) => handleComplete('phone-chat', s, m)}
                onBackToHub={handleBackToHub}
                onNextDifficulty={handleNextDifficulty}
              />
            )}

            {activeId === 'listening' && (
              <AtelierListeningBench
                key={`atelier-listen-${scope}-${difficulty}-${includeExtras}`}
                scope={scope}
                difficulty={difficulty}
                includeExtras={includeExtras}
                muted={muted}
                savedSession={twState.sessions.listening as never}
                onSaveSession={(label, payload) => handleSaveSession('listening', label, payload)}
                onComplete={(s, m) => {
                  handleComplete('listening', s, m);
                  handleSaveClassic(LANTERN_SQUARE_SCORE_KEYS.lanternListening, s, m);
                }}
                onBackToHub={handleBackToHub}
                onNextDifficulty={handleNextDifficulty}
              />
            )}

            {activeId === 'vocab' &&
              (marketMode === 'match' ? (
                <AtelierVocabBench
                  key={`atelier-vocab-${scope}-${difficulty}-${includeExtras}`}
                  scope={scope}
                  difficulty={difficulty}
                  includeExtras={includeExtras}
                  muted={muted}
                  savedSession={twState.sessions.vocab as never}
                  onSaveSession={(label, payload) => handleSaveSession('vocab', label, payload)}
                  onComplete={(s, m) => {
                    handleComplete('vocab', s, m);
                    handleSaveClassic(LANTERN_SQUARE_SCORE_KEYS.marketMatch, s, m);
                  }}
                  onBackToHub={handleBackToHub}
                  onNextDifficulty={handleNextDifficulty}
                />
              ) : (
                <MemoryChallengeGame
                  key={`classic-mem-${scope}`}
                  items={combinedVocab}
                  accent="imperial"
                  muted={muted}
                  onComplete={(s, m) => {
                    handleComplete('vocab', s, m);
                    handleSaveClassic(LANTERN_SQUARE_SCORE_KEYS.marketMemory, s, m);
                  }}
                  onMistake={onMistake}
                />
              ))}

            {activeId === 'hanzi' && (
              <HanziWritingPad
                key={`atelier-hanzi-${scope}-${difficulty}`}
                scope={scope}
                difficulty={difficulty}
                muted={muted}
                savedSession={twState.sessions.hanzi as never}
                onSaveSession={(label, payload) => handleSaveSession('hanzi', label, payload)}
                onComplete={(s, m) => handleComplete('hanzi', s, m)}
                onBackToHub={handleBackToHub}
                onNextDifficulty={handleNextDifficulty}
              />
            )}

            {(activeId === 'reading' || activeId === 'cloze' || activeId === 'grammar') && (
              <QuickPracticeBench
                key={`atelier-qp-${activeId}-${scope}-${difficulty}-${includeExtras}`}
                mode={activeId}
                scope={scope}
                difficulty={difficulty}
                includeExtras={includeExtras}
                muted={muted}
                savedSession={twState.sessions[activeId] as never}
                onSaveSession={(label, payload) => handleSaveSession(activeId, label, payload)}
                onComplete={(s, m) => handleComplete(activeId, s, m)}
                onBackToHub={handleBackToHub}
                onNextDifficulty={handleNextDifficulty}
              />
            )}
            </Suspense>
          </div>
        </div>
      ) : (
        /* Unified Illustrated World Map Hub */
        <>
          {/* Hero Panoramic Interactive Map (Desktop Full-Stage) */}
          <div className="relative w-full overflow-hidden bg-[#10201E]">
            {/* Desktop Interactive Landmark Map */}
            <div
              className="relative hidden w-full lg:block lg:min-h-[680px] xl:min-h-[760px]"
              onClick={(e) => {
                if (e.target === e.currentTarget) {
                  setHoveredLandmark(null);
                  setFocusedLandmark(null);
                }
              }}
            >
              <img
                src={TRAINING_WORLD_ASSETS.worldPanorama}
                alt="Hand-painted panoramic Chinese training sanctuary featuring six interactive destinations connected by stone pathways and an arched bridge"
                referrerPolicy="no-referrer"
                decoding="async"
                onError={handleImageLoadError}
                onClick={() => {
                  setHoveredLandmark(null);
                  setFocusedLandmark(null);
                }}
                className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-700"
                style={{
                  transform: hoveredLandmark ? 'scale(1.018)' : 'scale(1)',
                }}
              />

              {/* Subtle twilight vignette so overlaid UI remains effortlessly readable */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(16,32,30,0.68) 0%, rgba(16,32,30,0.12) 26%, rgba(16,32,30,0.10) 64%, rgba(16,32,30,0.92) 100%)',
                }}
              />

              <AtmosphereOverlay intensity="subtle" />

              {/* Top Bar Overlay: Breadcrumb + Title + Total Stars */}
              <div className="relative z-20 mx-auto flex max-w-[1400px] items-start justify-between gap-6 px-8 pt-6">
                <div className="space-y-2.5">
                  <LocationBreadcrumb
                    currentZh="演练天地"
                    currentPinyin="Yǎnliàn Tiāndì"
                    currentEn="Training World"
                    onReturnToCity={onReturnToCity}
                  />
                  <div className="flex items-end gap-4">
                    <ChineseText
                      as="h1"
                      zh="演练天地"
                      pinyin="Yǎnliàn Tiāndì"
                      size="xl"
                      tone="light"
                      align="left"
                      zhClassName="text-4xl leading-none drop-shadow-[0_4px_14px_rgba(0,0,0,0.65)]"
                      pinyinClassName="text-sm text-[#E5C17B] mt-1"
                    />
                    <span className="pb-1 font-display text-lg tracking-[0.14em] text-[#F1E5CC]/92 drop-shadow">
                      Training World
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-4 border border-[#D5A34A]/45 bg-[#10201E]/78 px-4 py-2.5 backdrop-blur-md">
                  <Star className="h-4 w-4 fill-[#E5C17B] text-[#E5C17B]" aria-hidden="true" />
                  <div className="text-right tabular-nums">
                    <p className="text-xs font-semibold text-[#F1E5CC]">
                      {signatureStars + classicStats.stars} Training Stars
                    </p>
                    <p className="text-[11px] text-[#E5C17B]/85">
                      5 games · 6 skill benches
                    </p>
                  </div>
                </div>
              </div>

              {/* Painted Landmark Radial Emphasis Glows */}
              {WORLD_LANDMARKS.map((landmark) => {
                const isLit = activeLandmarkId === landmark.id;
                return (
                  <div
                    key={`halo-${landmark.id}`}
                    aria-hidden="true"
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-500"
                    style={{
                      left: `${landmark.mapX}%`,
                      top: `${landmark.mapY}%`,
                      width: '20%',
                      height: '28%',
                      background:
                        'radial-gradient(ellipse at center, rgba(229,193,123,0.42) 0%, rgba(213,163,74,0.16) 46%, transparent 74%)',
                      opacity: isLit ? 1 : 0,
                      mixBlendMode: 'screen',
                    }}
                  />
                );
              })}

              {/* 6 Interactive Architectural Landmark Pins */}
              {WORLD_LANDMARKS.map((landmark, idx) => {
                const isActive = activeLandmarkId === landmark.id;
                const stars = getActivityBestStars(twState.bestResults, landmark.id);
                const resume = twState.sessions[landmark.id]?.progressLabel;

                return (
                  <button
                    key={landmark.id}
                    type="button"
                    onMouseEnter={() => {
                      setHoveredLandmark(landmark.id);
                      setFocusedLandmark(landmark.id);
                    }}
                    onMouseLeave={() => setHoveredLandmark(null)}
                    onFocus={() => setFocusedLandmark(landmark.id)}
                    onClick={() => handleLaunch(landmark.id)}
                    style={{
                      left: `${landmark.mapX}%`,
                      top: `${landmark.mapY}%`,
                    }}
                    aria-label={`Enter ${landmark.en} (${landmark.zh}, ${landmark.pinyin})`}
                    className={`group absolute z-20 -translate-x-1/2 -translate-y-1/2 transition-transform duration-300 focus:outline-none ${
                      isActive ? 'z-30 scale-105' : 'hover:scale-105'
                    }`}
                  >
                    <div
                      className="animate-float-lantern flex flex-col items-center"
                      style={{ animationDelay: `${idx * 0.55}s` }}
                    >
                      <div
                        className={`flex items-center gap-2.5 border px-3 py-2 backdrop-blur-md transition-all duration-200 ${
                          isActive
                            ? 'border-[#E5C17B] bg-[#10201E]/95 shadow-[0_12px_28px_rgba(0,0,0,0.72),0_0_24px_rgba(229,193,123,0.4)]'
                            : 'border-[#D5A34A]/60 bg-[#10201E]/82 group-hover:border-[#E5C17B] group-hover:bg-[#10201E]/94'
                        }`}
                      >
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center border transition-colors ${
                            isActive
                              ? 'border-[#E5C17B] bg-[#8F2028] text-[#F1E5CC]'
                              : 'border-[#D5A34A]/60 bg-[#182D2B] text-[#E5C17B]'
                          }`}
                        >
                          <ChineseText
                            zh={landmark.sealChar}
                            pinyin={landmark.sealPinyin}
                            size="seal"
                            tone="inherit"
                            align="center"
                            zhClassName="text-sm leading-none"
                            pinyinClassName="text-[8px] text-[#E5C17B] mt-0.5"
                          />
                        </span>
                        <div className="text-left">
                          <span className="block font-display text-[11px] font-semibold tracking-[0.06em] text-[#F1E5CC] whitespace-nowrap">
                            {landmark.en}
                          </span>
                          <ChineseText
                            zh={landmark.zh}
                            pinyin={landmark.pinyin}
                            size="xs"
                            tone="light"
                            align="left"
                            className="mt-0.5"
                            zhClassName="text-xs leading-none whitespace-nowrap"
                            pinyinClassName="text-[9px] text-[#E5C17B]/90 leading-tight whitespace-nowrap"
                          />
                          {(stars > 0 || resume) && (
                            <span className="mt-0.5 block text-[9px] font-medium text-[#E5C17B] whitespace-nowrap">
                              {resume ? 'In progress' : `${stars}/3 stars`}
                            </span>
                          )}
                        </div>
                      </div>
                      <span
                        aria-hidden="true"
                        className={`h-3.5 w-px ${isActive ? 'bg-[#E5C17B]' : 'bg-[#D5A34A]/70'}`}
                      />
                      <span
                        aria-hidden="true"
                        className={`h-2.5 w-2.5 rotate-45 border ${
                          isActive
                            ? 'border-[#F1E5CC] bg-[#E5C17B] shadow-[0_0_12px_rgba(229,193,123,0.9)]'
                            : 'border-[#D5A34A] bg-[#8F2028]'
                        }`}
                      />
                    </div>
                  </button>
                );
              })}

              {/* Anchored Bottom Lacquer Destination Plaque — only shown when a landmark is hovered or focused */}
              {activeLandmark && (
                <div className="absolute inset-x-0 bottom-0 z-20 mx-auto max-w-[1400px] px-8 pb-7">
                  <div className="lacquer-surface imperial-shadow relative grid items-center gap-6 border border-[#D5A34A]/45 p-5 pr-12 backdrop-blur-md grid-cols-[200px_1fr_auto]">
                    <button
                      type="button"
                      onClick={() => {
                        setHoveredLandmark(null);
                        setFocusedLandmark(null);
                      }}
                      aria-label="Close landmark preview"
                      className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center border border-[#D5A34A]/35 bg-[#10201E]/75 text-[#E5C17B] transition-colors hover:border-[#E5C17B] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>

                    <div className="relative h-28 overflow-hidden border border-[#D5A34A]/40 bg-[#10201E]">
                      <img
                        src={activeLandmark.previewImage}
                        alt={activeLandmark.en}
                        referrerPolicy="no-referrer"
                        decoding="async"
                        onError={handleImageLoadError}
                        className="h-full w-full object-cover transition-transform duration-500"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent"
                      />
                      <span className="absolute bottom-2 left-2.5 text-[10px] font-semibold text-[#E5C17B]">
                        {activeLandmark.zoneLabel}
                      </span>
                    </div>

                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#E5C17B]/90">
                        <span>{activeLandmark.subtitle}</span>
                        {twState.sessions[activeLandmark.id] && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[#E5C17B]">
                              Saved: {twState.sessions[activeLandmark.id]?.progressLabel}
                            </span>
                          </>
                        )}
                      </div>

                      <div className="flex flex-wrap items-baseline gap-4">
                        <ChineseText
                          as="h2"
                          zh={activeLandmark.zh}
                          pinyin={activeLandmark.pinyin}
                          size="lg"
                          tone="light"
                          align="left"
                          zhClassName="text-2xl leading-none"
                          pinyinClassName="text-xs text-[#E5C17B] mt-1"
                        />
                        <span className="font-display text-lg font-semibold tracking-[0.06em] text-[#F1E5CC]">
                          {activeLandmark.en}
                        </span>
                        <StarRow
                          stars={getActivityBestStars(twState.bestResults, activeLandmark.id)}
                          size="sm"
                        />
                      </div>

                      <p className="max-w-2xl text-xs leading-relaxed text-[#F1E5CC]/84 md:text-sm">
                        {activeLandmark.description}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleLaunch(activeLandmark.id)}
                      className="group inline-flex min-h-[48px] shrink-0 items-center gap-2.5 border border-[#E5C17B]/85 bg-[#8F2028] px-6 py-3 text-xs font-semibold tracking-[0.14em] text-[#F1E5CC] transition-colors hover:bg-[#A92831] whitespace-nowrap"
                    >
                      <Play className="h-3.5 w-3.5 fill-current text-[#E5C17B]" />
                      <span>
                        {twState.sessions[activeLandmark.id] ? 'Resume' : 'Enter'} {activeLandmark.en}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-[#E5C17B] transition-transform group-hover:translate-x-0.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Mobile & Tablet Illustrated World Experience (Dedicated Touch Layout) */}
            <div className="relative lg:hidden">
              <div className="relative h-64 overflow-hidden sm:h-72">
                <img
                  src={TRAINING_WORLD_ASSETS.worldPanorama}
                  alt="Panoramic Chinese training sanctuary"
                  referrerPolicy="no-referrer"
                  decoding="async"
                  onError={handleImageLoadError}
                  className="h-full w-full object-cover object-center"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-b from-[#10201E]/70 via-[#10201E]/25 to-[#10201E]"
                />
                <div className="absolute inset-x-0 top-0 px-4 pt-5 sm:px-6">
                  <LocationBreadcrumb
                    currentZh="演练天地"
                    currentPinyin="Yǎnliàn Tiāndì"
                    currentEn="Training World"
                    onReturnToCity={onReturnToCity}
                  />
                </div>
                <div className="absolute inset-x-0 bottom-4 px-4 sm:px-6">
                  <ChineseText
                    as="h1"
                    zh="演练天地"
                    pinyin="Yǎnliàn Tiāndì"
                    en="Training World · One Unified Sanctuary"
                    size="lg"
                    tone="light"
                    align="left"
                    zhClassName="text-3xl leading-none"
                    pinyinClassName="text-sm text-[#E5C17B] mt-1"
                    enClassName="text-xs text-[#F1E5CC]/85 mt-1"
                  />
                </div>
              </div>

              <div className="grid gap-4 px-4 pb-6 pt-2 sm:grid-cols-2 sm:px-6">
                {WORLD_LANDMARKS.map((landmark) => {
                  const stars = getActivityBestStars(twState.bestResults, landmark.id);
                  const resume = twState.sessions[landmark.id]?.progressLabel;
                  return (
                    <button
                      key={landmark.id}
                      type="button"
                      onClick={() => handleLaunch(landmark.id)}
                      className="group overflow-hidden border border-[#D5A34A]/45 bg-[#10201E] text-left transition-colors hover:border-[#E5C17B]"
                    >
                      <div className="relative h-36 overflow-hidden bg-[#182D2B]">
                        <img
                          src={landmark.previewImage}
                          alt={landmark.en}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          decoding="async"
                          onError={handleImageLoadError}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 bg-gradient-to-t from-[#10201E] via-black/25 to-transparent"
                        />
                        <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between gap-2">
                          <ChineseText
                            zh={landmark.zh}
                            pinyin={landmark.pinyin}
                            size="sm"
                            tone="light"
                            align="left"
                          />
                          <StarRow stars={stars} size="sm" />
                        </div>
                      </div>
                      <div className="space-y-2 p-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-sm font-semibold text-[#F1E5CC]">
                            {landmark.en}
                          </span>
                          <span className="text-[11px] font-medium text-[#E5C17B]">
                            {resume ? 'Resume' : 'Enter →'}
                          </span>
                        </div>
                        <p className="text-xs leading-relaxed text-[#F1E5CC]/78">
                          {landmark.subtitle}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Below the Map: Global Curriculum Controls + Saved Session + Supporting Practice Atelier */}
          <div className="mx-auto max-w-[1320px] space-y-8 px-4 pb-16 pt-8 md:px-8">
            <TrainingScopeControls
              scope={scope}
              difficulty={difficulty}
              includeExtras={includeExtras}
              onScopeChange={(s: TrainingScope) => updateSettings({ lastScope: s })}
              onDifficultyChange={(d: TrainingDifficulty) => updateSettings({ lastDifficulty: d })}
              onToggleExtras={(v: boolean) => updateSettings({ includeOptionalExtras: v })}
            />

            {pausedSessions.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-4 border border-[#D5A34A]/55 bg-[#182D2B]/75 px-5 py-3.5">
                <p className="text-xs text-[#F1E5CC] md:text-sm">
                  <strong className="text-[#E5C17B]">Continue where you left off:</strong>{' '}
                  {ACTIVITY_TITLES[pausedSessions[0]!.activityId].en} —{' '}
                  <span className="text-[#F1E5CC]/80">{pausedSessions[0]!.progressLabel}</span>
                </p>
                <button
                  type="button"
                  onClick={() => handleLaunch(pausedSessions[0]!.activityId)}
                  className="inline-flex min-h-[40px] items-center gap-2 bg-[#8F2028] px-4 py-2 text-xs font-semibold text-[#F1E5CC] hover:bg-[#A92831] whitespace-nowrap"
                >
                  <Play className="h-3.5 w-3.5 fill-current text-[#E5C17B]" />
                  <span>Resume Session</span>
                </button>
              </div>
            )}

            {/* Supporting Practice Atelier — Playful Illustrated Learning Workshop */}
            <div
              id="supporting-practice-atelier"
              ref={atelierSectionRef}
              className="scroll-mt-20 border-t border-[#D5A34A]/25 pt-8"
            >
              <AtelierLandingSection
                getBenchStars={getAtelierStars}
                hasBenchSession={(id) => Boolean(twState.sessions[id])}
                onLaunchBench={(id) => handleLaunch(id)}
              />
            </div>
          </div>
        </>
      )}
    </section>
  );
};
