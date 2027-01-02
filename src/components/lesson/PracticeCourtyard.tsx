import React, { Suspense, lazy, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  Ear,
  Grid2x2,
  Layers,
  Map,
  Mic,
  Puzzle,
  Star,
  Timer,
} from 'lucide-react';
import {
  EXPLORE_SCENES,
  GameKind,
  GameScoresMap,
  LESSON_MISSIONS,
  LESSON_NARRATIVES,
  LISTENING_PROMPTS,
  REALISTIC_ASSETS,
  SENTENCE_PUZZLES,
  TIMED_CHALLENGES,
  isLessonGameScored,
  loadGameScores,
  saveGameScore,
} from '../../data/games';
import {
  PracticeMistake,
  countLessonGameStars,
} from '../../data/adventureState';
import { LessonWorldConfig } from '../../data/lessonWorlds';
import { playChime, stopSpeech } from '../../utils/audio';
import { ChineseText } from '../ChineseText';
import { SceneLoadingState } from '../SceneLoadingState';
import { GameActivityPreview } from '../games/GameActivityPreview';
import { StarRow } from '../games/StarRow';
import {
  HowToPlayButton,
  PRACTICE_GAME_INTROS,
  PracticeGameKindIntro,
} from '../games/PracticeGameIntro';
import { getResponsiveWebpSrcSet, handleImageLoadError } from '../../utils/imageAssets';
import { AcademyStageEmblem } from './AcademyStageJourney';
import { DynamicPracticeLab } from './DynamicPracticeLab';
import { TextbookActivitiesPanel } from './TextbookArchiveSection';

const DialogueRoleplayGame = lazy(() =>
  import('../games/DialogueRoleplayGame').then((m) => ({ default: m.DialogueRoleplayGame }))
);
const ExploreCollectGame = lazy(() =>
  import('../games/ExploreCollectGame').then((m) => ({ default: m.ExploreCollectGame }))
);
const InteractiveMissionsGame = lazy(() =>
  import('../games/InteractiveMissionsGame').then((m) => ({
    default: m.InteractiveMissionsGame,
  }))
);
const ListeningDetectiveGame = lazy(() =>
  import('../games/ListeningDetectiveGame').then((m) => ({ default: m.ListeningDetectiveGame }))
);
const MemoryChallengeGame = lazy(() =>
  import('../games/MemoryChallengeGame').then((m) => ({ default: m.MemoryChallengeGame }))
);
const SentenceBuilderGame = lazy(() =>
  import('../games/SentenceBuilderGame').then((m) => ({ default: m.SentenceBuilderGame }))
);
const TimedMissionGame = lazy(() =>
  import('../games/TimedMissionGame').then((m) => ({ default: m.TimedMissionGame }))
);
const WordMatchingGame = lazy(() =>
  import('../games/WordMatchingGame').then((m) => ({ default: m.WordMatchingGame }))
);

interface PracticeCourtyardProps {
  lesson: LessonWorldConfig;
  muted: boolean;
  initialGame?: GameKind | null;
  initialMissionIndex?: number;
  mistakeCount?: number;
  onMistake?: (mistake: Omit<PracticeMistake, 'id' | 'createdAt' | 'reviewed'>) => void;
  onOpenMistakes?: () => void;
  onScoreSaved?: () => void;
  onReturnIntro: () => void;
  onLaunch3DStory?: () => void;
}

interface GameCatalogItem {
  id: GameKind;
  zh: string;
  pinyin: string;
  en: string;
  mechanicTag: string;
  desc: string;
  scored: boolean;
  icon: React.FC<{ className?: string }>;
  accentClass: string;
  previewImage: (isL6: boolean) => string;
}

const GAME_CATALOG: GameCatalogItem[] = [
  {
    id: 'explore',
    zh: '探景寻词',
    pinyin: 'Tàn jǐng xún cí',
    en: 'Explore & Collect',
    mechanicTag: 'Vocabulary Discovery',
    desc: 'Explore the scene and find the Chinese words.',
    scored: isLessonGameScored('explore'),
    icon: Map,
    accentClass: 'from-[#8F2028]/85 via-[#8F2028]/45 to-[#10201E]/95',
    previewImage: (isL6) =>
      isL6
        ? REALISTIC_ASSETS.supermarketInterior
        : '/src/assets/images/lesson5_courtyard_day_1798734761288.webp',
  },
  {
    id: 'sentence-builder',
    zh: '拼句长廊',
    pinyin: 'Pīn jù cháng láng',
    en: 'Sentence Builder',
    mechanicTag: 'Sentence Building',
    desc: 'Put the Chinese words in the right order.',
    scored: isLessonGameScored('sentence-builder'),
    icon: Layers,
    accentClass: 'from-[#182D2B]/90 via-[#182D2B]/55 to-[#10201E]/95',
    previewImage: (isL6) =>
      isL6
        ? '/src/assets/images/lesson6_shopping_street_1798734760832.webp'
        : REALISTIC_ASSETS.calendarVeranda,
  },
  {
    id: 'listening',
    zh: '听音寻灯',
    pinyin: 'Tīng yīn xún dēng',
    en: 'Listening Detective',
    mechanicTag: 'Listening',
    desc: 'Listen and choose the correct word.',
    scored: isLessonGameScored('listening'),
    icon: Ear,
    accentClass: 'from-[#10201E]/85 via-[#182D2B]/65 to-[#0E1A18]/98',
    previewImage: () => REALISTIC_ASSETS.lanternSquareDusk,
  },
  {
    id: 'memory',
    zh: '记忆翻牌',
    pinyin: 'Jìyì fānpái',
    en: 'Memory Challenge',
    mechanicTag: 'Memory',
    desc: 'Remember the words and find their pairs.',
    scored: isLessonGameScored('memory'),
    icon: Grid2x2,
    accentClass: 'from-[#142523]/88 via-[#182D2B]/60 to-[#10201E]/96',
    previewImage: (isL6) =>
      isL6 ? REALISTIC_ASSETS.lanternSquareDusk : REALISTIC_ASSETS.kitchenInterior,
  },
  {
    id: 'roleplay',
    zh: '角色扮演',
    pinyin: 'Juésè bànyǎn',
    en: 'Dialogue Roleplay',
    mechanicTag: 'Conversation',
    desc: 'Talk with others in real-life situations.',
    scored: isLessonGameScored('roleplay'),
    icon: Mic,
    accentClass: 'from-[#29231F]/80 via-[#8F2028]/35 to-[#10201E]/96',
    previewImage: (isL6) =>
      isL6
        ? '/src/assets/images/lesson6_shopping_street_1798734760832.webp'
        : '/src/assets/images/lesson5_courtyard_day_1798734761288.webp',
  },
  {
    id: 'timed',
    zh: '限时急务',
    pinyin: 'Xiànshí jíwù',
    en: 'Timed Mission',
    mechanicTag: 'Speed & Recall',
    desc: 'Complete the tasks before time runs out.',
    scored: isLessonGameScored('timed'),
    icon: Timer,
    accentClass: 'from-[#B96842]/75 via-[#8F2028]/50 to-[#181512]/96',
    previewImage: (isL6) =>
      isL6 ? REALISTIC_ASSETS.supermarketInterior : REALISTIC_ASSETS.calendarVeranda,
  },
  {
    id: 'missions',
    zh: '实景任务',
    pinyin: 'Shíjǐng rènwu',
    en: 'Interactive Missions',
    mechanicTag: 'Real-Life Tasks',
    desc: 'Complete daily tasks with dates, shopping, and calls.',
    scored: isLessonGameScored('missions'),
    icon: Compass,
    accentClass: 'from-[#182D2B]/85 via-[#29231F]/55 to-[#10201E]/95',
    previewImage: (isL6) =>
      isL6 ? REALISTIC_ASSETS.supermarketInterior : REALISTIC_ASSETS.kitchenInterior,
  },
  {
    id: 'word-match',
    zh: '词义配对',
    pinyin: 'Cíyì pèiduì',
    en: 'Word Matching',
    mechanicTag: 'Vocabulary',
    desc: 'Match Chinese words with their meanings.',
    scored: isLessonGameScored('word-match'),
    icon: Puzzle,
    accentClass: 'from-[#29231F]/85 via-[#182D2B]/55 to-[#10201E]/95',
    previewImage: (isL6) =>
      isL6 ? REALISTIC_ASSETS.lanternSquareDusk : REALISTIC_ASSETS.kitchenInterior,
  },
];

export const PracticeCourtyard: React.FC<PracticeCourtyardProps> = ({
  lesson,
  muted,
  initialGame = null,
  initialMissionIndex = 0,
  mistakeCount = 0,
  onMistake,
  onOpenMistakes,
  onScoreSaved,
  onReturnIntro,
  onLaunch3DStory,
}) => {
  const isLesson6 = lesson.id === 'lesson-6';
  const accent: 'jade' | 'imperial' = isLesson6 ? 'imperial' : 'jade';
  const narrative = LESSON_NARRATIVES[lesson.id];

  const [activeGame, setActiveGame] = useState<GameKind | null>(initialGame);
  const [missionStartIdx, setMissionStartIdx] = useState(initialMissionIndex);
  const [scores, setScores] = useState<GameScoresMap>(() => loadGameScores());
  const [introDismissed, setIntroDismissed] = useState<Partial<Record<GameKind, boolean>>>({});
  const [showHelpOverlay, setShowHelpOverlay] = useState(false);

  useEffect(() => {
    setActiveGame(initialGame ?? null);
    setMissionStartIdx(initialMissionIndex ?? 0);
    setScores(loadGameScores());
    setShowHelpOverlay(false);
    stopSpeech();
  }, [lesson.id, initialGame, initialMissionIndex]);

  const gameKey = (kind: GameKind) => `${lesson.id}:${kind}`;

  const handleComplete = (kind: GameKind, score: number, maxScore: number) => {
    if (!isLessonGameScored(kind)) return;
    const next = saveGameScore(scores, gameKey(kind), score, maxScore);
    setScores(next);
    onScoreSaved?.();
  };

  const handleOpenGame = (kind: GameKind, mIdx = 0) => {
    stopSpeech();
    playChime('select', muted);
    setMissionStartIdx(mIdx);
    setShowHelpOverlay(false);
    setActiveGame(kind);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToHub = () => {
    stopSpeech();
    playChime('select', muted);
    setShowHelpOverlay(false);
    setActiveGame(null);
  };

  const lessonGameStats = countLessonGameStars(lesson.id, scores);
  const totalStars = lessonGameStats.stars;
  const maxStars = lessonGameStats.maxStars;
  const featuredGame = GAME_CATALOG[0];
  const gridGames = GAME_CATALOG.slice(1);

  const starsPct = maxStars > 0 ? Math.round((totalStars / maxStars) * 100) : 0;

  return (
    <div className="space-y-8">
      {/* Stage Hero Banner */}
      <div className="rounded-3xl border border-[#E5C17B]/45 bg-gradient-to-br from-[#6E1920]/94 via-[#45171A]/96 to-[#10201E]/98 p-6 shadow-2xl md:p-7">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <AcademyStageEmblem stage="practice" size="lg" />
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-[#E5C17B]">
                {isLesson6 ? 'Stage 5' : 'Stage 4'} · {lesson.numberLabel} · {narrative.chapterEn}
              </span>
              <ChineseText
                as="h2"
                zh={isLesson6 ? '夜市驿场' : '练习庭'}
                pinyin={isLesson6 ? 'Yèshì yìchǎng' : 'Liànxí tíng'}
                en="Practice Courtyard"
                size="xl"
                tone="light"
                align="left"
                zhClassName="text-3xl md:text-4xl leading-none"
                pinyinClassName="text-sm text-[#E5C17B] mt-1 font-medium"
                enClassName="font-display text-sm tracking-[0.06em] text-[#FAF4E8]/85 mt-0.5"
              />
            </div>
          </div>

          {/* Saved Stars Summary & Mistake Scroll Shortcut */}
          <div className="flex flex-wrap items-center gap-2.5">
            {!activeGame && onLaunch3DStory && (
              <button
                type="button"
                onClick={onLaunch3DStory}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#E5C17B] bg-[#8F2028] px-4 py-2 text-xs font-bold text-[#FAF4E8] shadow-md transition-colors hover:bg-[#A92831]"
              >
                <Compass className="h-4 w-4 text-[#E5C17B]" />
                <span>3D Street Mission</span>
              </button>
            )}

            {onOpenMistakes && (
              <button
                type="button"
                onClick={onOpenMistakes}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#E5C17B]/40 bg-[#10201E]/75 px-4 py-2 text-xs font-semibold text-[#E5C17B] transition-colors hover:border-[#E5C17B] hover:bg-[#8F2028] hover:text-[#FAF4E8]"
              >
                <ChineseText
                  zh="错题册"
                  pinyin="Cuòtí cè"
                  size="xs"
                  tone="inherit"
                  align="left"
                  zhClassName="text-xs leading-none"
                  pinyinClassName="text-[9px] opacity-85"
                />
                <span className="tabular-nums">({mistakeCount})</span>
              </button>
            )}

            <div className="flex items-center gap-3 rounded-2xl border border-[#E5C17B]/45 bg-[#10201E]/85 px-4 py-2.5">
              <Star className="h-4 w-4 fill-[#E5C17B] text-[#E5C17B]" aria-hidden="true" />
              <div className="tabular-nums">
                <p className="text-xs font-bold text-[#FAF4E8]">
                  {totalStars} / {maxStars} Practice Stars
                </p>
                <p className="text-[10px] text-[#E5C17B]/85">
                  {lessonGameStats.gamesPlayed}/{lessonGameStats.totalScoredGames} played · Separate from exam
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Visual Practice Progress Bar */}
        <div className="mt-5 flex flex-col gap-2 rounded-2xl border border-[#FAF4E8]/12 bg-[#10201E]/55 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-xs font-semibold text-[#FAF4E8]/90">
            Challenge Stars Earned in {lesson.numberLabel}
          </span>
          <div className="flex flex-1 items-center gap-3 sm:max-w-sm">
            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#FAF4E8]/15">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#D5A34A] to-[#C84B31] transition-[width] duration-500"
                style={{ width: `${starsPct}%` }}
              />
            </div>
            <span className="shrink-0 tabular-nums text-xs font-bold text-[#E5C17B]">
              {starsPct}%
            </span>
          </div>
        </div>
      </div>

      {/* Active Game or Visual Game Quarter Hub */}
      {activeGame ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5C17B]/30 bg-[#10201E]/75 px-4 py-3 backdrop-blur-sm">
            <button
              type="button"
              onClick={handleBackToHub}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#E5C17B]/50 bg-[#182D2B] px-4 py-2 text-xs font-bold text-[#FAF4E8] transition-colors hover:border-[#E5C17B] hover:bg-[#8F2028]"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#E5C17B]" />
              <span>Back to Practice Stations</span>
            </button>

            <div className="flex flex-wrap items-center gap-3">
              {(PRACTICE_GAME_INTROS[activeGame].hasNativeIntro || introDismissed[activeGame]) && (
                <HowToPlayButton onClick={() => setShowHelpOverlay(true)} />
              )}
              <div className="flex items-center gap-2 text-xs font-semibold text-[#E5C17B]">
                <span>Best:</span>
                <StarRow stars={scores[gameKey(activeGame)]?.stars ?? 0} size="sm" />
              </div>
            </div>
          </div>

          {showHelpOverlay && (
            <div className="rounded-3xl border border-[#E5C17B]/45 bg-[#10201E]/60 p-1">
              <PracticeGameKindIntro
                kind={activeGame}
                accent={accent}
                onStart={() => setShowHelpOverlay(false)}
              />
            </div>
          )}

          {!PRACTICE_GAME_INTROS[activeGame].hasNativeIntro && !introDismissed[activeGame] ? (
            <PracticeGameKindIntro
              kind={activeGame}
              accent={accent}
              onStart={() => {
                playChime('enter', muted);
                setIntroDismissed((prev) => ({ ...prev, [activeGame]: true }));
              }}
            />
          ) : (
            <div className={showHelpOverlay ? 'hidden' : 'block'}>
            <Suspense
              fallback={
                <SceneLoadingState
                  compact
                  zh="趣味演练"
                  pinyin="Qùwèi yǎnliàn"
                  en="Preparing activity…"
                />
              }
            >

          {activeGame === 'explore' && (
            <ExploreCollectGame
              scenes={EXPLORE_SCENES[lesson.id]}
              lessonId={lesson.id}
              accent={accent}
              muted={muted}
              onComplete={(s, m) => handleComplete('explore', s, m)}
              onMistake={onMistake}
            />
          )}

          {activeGame === 'sentence-builder' && (
            <SentenceBuilderGame
              puzzles={SENTENCE_PUZZLES[lesson.id]}
              lessonId={lesson.id}
              muted={muted}
              onComplete={(s, m) => handleComplete('sentence-builder', s, m)}
              onMistake={onMistake}
            />
          )}

          {activeGame === 'listening' && (
            <ListeningDetectiveGame
              prompts={LISTENING_PROMPTS[lesson.id]}
              lessonId={lesson.id}
              accent={accent}
              muted={muted}
              onComplete={(s, m) => handleComplete('listening', s, m)}
              onMistake={onMistake}
            />
          )}

          {activeGame === 'memory' && (
            <MemoryChallengeGame
              items={lesson.vocabulary}
              lessonId={lesson.id}
              accent={accent}
              muted={muted}
              onComplete={(s, m) => handleComplete('memory', s, m)}
              onMistake={onMistake}
            />
          )}

          {activeGame === 'roleplay' && (
            <DialogueRoleplayGame
              lesson={lesson}
              muted={muted}
              onComplete={(s, m) => handleComplete('roleplay', s, m)}
              onMistake={onMistake}
            />
          )}

          {activeGame === 'timed' && (
            <TimedMissionGame
              rounds={TIMED_CHALLENGES[lesson.id]}
              lessonId={lesson.id}
              accent={accent}
              muted={muted}
              onComplete={(s, m) => handleComplete('timed', s, m)}
              onMistake={onMistake}
            />
          )}

          {activeGame === 'missions' && (
            <InteractiveMissionsGame
              missions={LESSON_MISSIONS[lesson.id]}
              lessonId={lesson.id}
              startMissionIndex={missionStartIdx}
              accent={accent}
              muted={muted}
              onComplete={(s, m) => handleComplete('missions', s, m)}
              onMistake={onMistake}
            />
          )}

          {activeGame === 'word-match' && (
            <WordMatchingGame
              items={lesson.vocabulary}
              lessonId={lesson.id}
              accent={accent}
              muted={muted}
              onComplete={(s, m) => handleComplete('word-match', s, m)}
              onMistake={onMistake}
            />
          )}
            </Suspense>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Featured Full-Width Story Exploration Banner */}
          {(() => {
            const FeatIcon = featuredGame.icon;
            const entry = scores[gameKey(featuredGame.id)];
            return (
              <button
                type="button"
                onClick={() => handleOpenGame(featuredGame.id)}
                className="group relative flex w-full flex-col justify-end overflow-hidden rounded-3xl border-2 border-[#E5C17B]/65 bg-[#10201E] text-left shadow-2xl transition-all duration-200 hover:-translate-y-0.5 hover:border-[#E5C17B] md:min-h-[250px]"
              >
                <img
                  src={featuredGame.previewImage(isLesson6)}
                  srcSet={getResponsiveWebpSrcSet(featuredGame.previewImage(isLesson6))}
                  sizes="(max-width: 768px) 100vw, 1180px"
                  alt={featuredGame.en}
                  loading="lazy"
                  decoding="async"
                  onError={handleImageLoadError}
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 h-full w-full object-cover object-center opacity-70 transition-transform duration-700 group-hover:scale-105"
                />
                <div
                  className={`absolute inset-0 bg-gradient-to-r ${featuredGame.accentClass}`}
                  aria-hidden="true"
                />

                <div className="relative z-10 flex flex-col justify-between gap-6 p-7 md:flex-row md:items-end md:p-9">
                  <div className="max-w-xl space-y-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5C17B]/70 bg-[#10201E]/75 px-3 py-1 text-[11px] font-bold text-[#E5C17B]">
                        <FeatIcon className="h-3.5 w-3.5" />
                        Featured · {featuredGame.mechanicTag}
                      </span>
                      <StarRow stars={entry?.stars ?? 0} size="sm" />
                    </div>

                    <ChineseText
                      zh={featuredGame.zh}
                      pinyin={featuredGame.pinyin}
                      en={`${featuredGame.en} · ${narrative.chapterEn}`}
                      size="xl"
                      tone="light"
                      align="left"
                      zhClassName="text-3xl md:text-4xl leading-none"
                      pinyinClassName="text-sm text-[#E5C17B] mt-1 font-medium"
                      enClassName="font-display text-sm tracking-[0.04em] text-[#FAF4E8]/92 mt-1"
                    />

                    <p className="text-xs font-medium leading-relaxed text-[#FAF4E8]/92 md:text-sm">
                      {featuredGame.desc}
                    </p>
                  </div>

                  <div className="flex w-full flex-col gap-3 sm:w-auto sm:min-w-[240px] md:items-end">
                    <div className="w-full overflow-hidden rounded-2xl">
                      <GameActivityPreview kind={featuredGame.id} compact />
                    </div>
                    <span className="inline-flex min-h-[46px] shrink-0 items-center gap-2 self-start rounded-2xl border border-[#E5C17B] bg-[#8F2028] px-6 py-2.5 text-sm font-bold text-[#FAF4E8] shadow-lg transition-colors group-hover:bg-[#A92831] md:self-end">
                      <span>{entry ? 'Explore Again' : 'Explore Scene'}</span>
                      <ArrowRight className="h-4 w-4 text-[#E5C17B] transition-transform group-hover:translate-x-1" />
                    </span>
                  </div>
                </div>
              </button>
            );
          })()}

          {/* Distinct Scene-Backed Activity Stations */}
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {gridGames.map((game) => {
              const Icon = game.icon;
              const entry = scores[gameKey(game.id)];
              const earnedStars = entry?.stars ?? 0;

              return (
                <button
                  key={game.id}
                  type="button"
                  onClick={() => handleOpenGame(game.id)}
                  className="group relative flex min-h-[272px] flex-col justify-between overflow-hidden rounded-3xl border border-[#E5C17B]/40 bg-[#10201E] p-5 text-left shadow-xl transition-all duration-200 hover:-translate-y-1 hover:border-[#E5C17B] hover:shadow-[0_18px_36px_rgba(0,0,0,0.55),0_0_20px_rgba(213,163,74,0.2)]"
                >
                  <img
                    src={game.previewImage(isLesson6)}
                    srcSet={getResponsiveWebpSrcSet(game.previewImage(isLesson6))}
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 400px"
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                    onError={handleImageLoadError}
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 h-full w-full object-cover object-center opacity-30 transition-[transform,opacity] duration-300 group-hover:scale-105 group-hover:opacity-42"
                  />
                  <div
                    className={`absolute inset-0 bg-gradient-to-b ${game.accentClass}`}
                    aria-hidden="true"
                  />

                  <div className="relative z-10 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E5C17B]/55 bg-[#10201E]/85 text-[#E5C17B] transition-colors group-hover:bg-[#8F2028] group-hover:text-[#FAF4E8]">
                          <Icon className="h-4.5 w-4.5" />
                        </span>
                        <span className="text-[11px] font-bold text-[#E5C17B]">
                          {game.mechanicTag}
                        </span>
                      </div>

                      {game.scored ? (
                        <StarRow stars={earnedStars} size="sm" />
                      ) : (
                        <span className="rounded-lg border border-[#E5C17B]/45 bg-[#10201E]/75 px-2.5 py-0.5 text-[10px] font-semibold text-[#E5C17B]">
                          Self-Practice
                        </span>
                      )}
                    </div>

                    <ChineseText
                      zh={game.zh}
                      pinyin={game.pinyin}
                      en={game.en}
                      size="md"
                      tone="light"
                      align="left"
                      zhClassName="text-xl leading-none"
                      pinyinClassName="text-xs text-[#E5C17B] mt-1 font-medium"
                      enClassName="font-display text-sm font-bold tracking-[0.02em] text-[#FAF4E8] mt-0.5"
                    />

                    <div className="overflow-hidden rounded-xl">
                      <GameActivityPreview kind={game.id} compact />
                    </div>

                    <p className="text-xs leading-relaxed text-[#FAF4E8]/90">
                      {game.desc}
                    </p>
                  </div>

                  <div className="relative z-10 mt-4 flex items-center justify-between border-t border-[#FAF4E8]/15 pt-3 text-xs font-bold text-[#E5C17B]">
                    <span>
                      {entry
                        ? `Best ${entry.bestScore}/${entry.maxScore} · Play Again`
                        : 'Play Activity'}
                    </span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Curriculum-Aware Dynamic Exercise Studio */}
          <div className="pt-4">
            <DynamicPracticeLab
              lessonId={lesson.id}
              muted={muted}
              onMistake={onMistake}
            />
          </div>

          {/* Original Textbook Comprehensive Exercises & Classroom Activity */}
          <div className="pt-4">
            <TextbookActivitiesPanel lessonId={lesson.id} muted={muted} />
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={onReturnIntro}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl border border-[#E5C17B]/45 bg-[#10201E]/80 px-5 py-2.5 text-xs font-bold text-[#FAF4E8] transition-colors hover:border-[#E5C17B] hover:bg-[#182D2B]"
            >
              <span>Return to Lesson Entrance</span>
              <ArrowRight className="h-4 w-4 text-[#E5C17B]" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
