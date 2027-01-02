import React, { Suspense, lazy, useEffect, useState } from 'react';
import { ArrowRight, Award, BookOpen, Check, Compass, RotateCcw, Star, Volume2 } from 'lucide-react';
import {
  AdventureState,
  LessonId,
  PracticeMistake,
  countLessonGameStars,
} from '../../data/adventureState';
import { ASSETS } from '../../data/curriculum';
import { MainDestinationId } from '../../data/destinations';
import { GameScoresMap, loadGameScores } from '../../data/gameRegistry';
import { LESSON_WORLDS, LessonWorldConfig, LessonZoneId } from '../../data/lessonWorlds';
import { playChime, speakMandarin } from '../../utils/audio';
import { getResponsiveWebpSrcSet, handleImageLoadError } from '../../utils/imageAssets';
import { AtmosphereOverlay } from '../AtmosphereOverlay';
import { ChineseText } from '../ChineseText';
import { LocationBreadcrumb } from '../LocationBreadcrumb';
import { SceneLoadingState } from '../SceneLoadingState';
import { TravelerMascot } from '../adventure/TravelerMascot';
import { AcademyLessonBadge, AcademyStageEmblem } from '../lesson/AcademyStageJourney';

const LessonWorld = lazy(() =>
  import('../lesson/LessonWorld').then((m) => ({ default: m.LessonWorld }))
);
const JourneyMapPanel = lazy(() =>
  import('../adventure/JourneyMapPanel').then((m) => ({ default: m.JourneyMapPanel }))
);
const RewardsPavilion = lazy(() =>
  import('../adventure/RewardsPavilion').then((m) => ({ default: m.RewardsPavilion }))
);
const MistakeReviewPanel = lazy(() =>
  import('../adventure/MistakeReviewPanel').then((m) => ({ default: m.MistakeReviewPanel }))
);

export type AcademyTab = 'lessons' | 'journey' | 'rewards' | 'mistakes';

interface ChineseAcademyProps {
  muted: boolean;
  adventure: AdventureState;
  initialTab?: AcademyTab;
  navigationNonce?: number;
  lessonJumpTarget?: { lessonId: LessonId; zone?: LessonZoneId; nonce: number } | null;
  onActiveLessonChange?: (lessonId: LessonId | null) => void;
  onActiveZoneChange?: (zone: LessonZoneId) => void;
  onReturnToCity: () => void;
  onNavigateDestination: (id: MainDestinationId) => void;
  onZoneComplete: (zoneKey: string) => void;
  onRecordMistake: (mistake: Omit<PracticeMistake, 'id' | 'createdAt' | 'reviewed'>) => void;
  onMarkMistakeReviewed: (mistakeId: string) => void;
  onClearReviewedMistakes: () => void;
  onClearAllMistakes: () => void;
  onOpenSettings: () => void;
  onScoreSaved: () => void;
  masteredVocab?: string[];
  onToggleMastered?: (vocabId: string) => void;
}

const VOCAB_STORAGE_KEY = 'zhongguo_zhilv_mastered_vocab_v1';

export const ChineseAcademy: React.FC<ChineseAcademyProps> = ({
  muted,
  adventure,
  initialTab = 'lessons',
  navigationNonce = 0,
  lessonJumpTarget,
  onActiveLessonChange,
  onActiveZoneChange,
  onReturnToCity,
  onNavigateDestination,
  onZoneComplete,
  onRecordMistake,
  onMarkMistakeReviewed,
  onClearReviewedMistakes,
  onClearAllMistakes,
  onOpenSettings,
  onScoreSaved,
  masteredVocab: controlledMasteredVocab,
  onToggleMastered: controlledOnToggleMastered,
}) => {
  const [activeTab, setActiveTab] = useState<AcademyTab>(initialTab);
  const [activeLessonId, setActiveLessonId] = useState<LessonId | null>(null);
  const [activeLessonZone, setActiveLessonZone] = useState<LessonZoneId>('intro');
  const [scores, setScores] = useState<GameScoresMap>(() => loadGameScores());

  const [localMasteredVocab, setLocalMasteredVocab] = useState<string[]>(() => {
    if (controlledMasteredVocab) return controlledMasteredVocab;
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem(VOCAB_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const masteredVocab = controlledMasteredVocab ?? localMasteredVocab;

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (lessonJumpTarget && lessonJumpTarget.nonce > 0) {
      setActiveLessonId(lessonJumpTarget.lessonId);
      setActiveLessonZone(lessonJumpTarget.zone || 'intro');
    }
  }, [lessonJumpTarget]);

  useEffect(() => {
    onActiveLessonChange?.(activeLessonId);
  }, [activeLessonId, onActiveLessonChange]);

  useEffect(() => {
    onActiveZoneChange?.(activeLessonZone);
  }, [activeLessonZone, onActiveZoneChange]);

  useEffect(() => {
    if (navigationNonce > 0) {
      setActiveLessonId(null);
      setActiveLessonZone('intro');
      setActiveTab(initialTab);
      setScores(loadGameScores());
    }
  }, [navigationNonce, initialTab]);

  useEffect(() => {
    if (controlledMasteredVocab) return;
    try {
      window.localStorage.setItem(VOCAB_STORAGE_KEY, JSON.stringify(localMasteredVocab));
    } catch {
      // Ignore storage errors
    }
  }, [controlledMasteredVocab, localMasteredVocab]);

  const handleToggleMastered = (vocabId: string) => {
    if (controlledOnToggleMastered) {
      controlledOnToggleMastered(vocabId);
      return;
    }
    setLocalMasteredVocab((prev) => {
      const next = prev.includes(vocabId)
        ? prev.filter((id) => id !== vocabId)
        : [...prev, vocabId];
      // Auto-complete vocab zone once half of the lesson's words are mastered
      if (vocabId.startsWith('l5-')) {
        const l5Count = next.filter((id) => id.startsWith('l5-')).length;
        if (l5Count >= 7) onZoneComplete('lesson-5:vocab');
      } else if (vocabId.startsWith('l6-')) {
        const l6Count = next.filter((id) => id.startsWith('l6-')).length;
        if (l6Count >= 8) onZoneComplete('lesson-6:vocab');
      }
      return next;
    });
  };

  const refreshScores = () => {
    setScores(loadGameScores());
    onScoreSaved();
  };

  const handleJumpLesson = (lessonId: LessonId, zone: LessonZoneId = 'intro') => {
    playChime('enter', muted);
    setActiveLessonId(lessonId);
    setActiveLessonZone(zone);
  };

  const unresolvedMistakes = adventure.mistakes.filter((m) => !m.reviewed).length;

  if (activeLessonId) {
    const lesson: LessonWorldConfig = LESSON_WORLDS[activeLessonId];
    return (
      <Suspense
        fallback={
          <SceneLoadingState
            zh={lesson.titleZh}
            pinyin={lesson.titlePinyin}
            en={`Entering ${lesson.numberLabel}…`}
          />
        }
      >
        <LessonWorld
          lesson={lesson}
          muted={muted}
          masteredVocab={masteredVocab}
          initialZone={activeLessonZone}
          completedZones={adventure.completedZones}
          mistakeCount={unresolvedMistakes}
          onToggleMastered={handleToggleMastered}
          onZoneComplete={onZoneComplete}
          onMistake={onRecordMistake}
          onOpenMistakes={() => {
            setActiveLessonId(null);
            setActiveTab('mistakes');
          }}
          onOpenSettings={onOpenSettings}
          onScoreSaved={refreshScores}
          onBackToAcademy={() => {
            playChime('select', muted);
            setActiveLessonId(null);
            setActiveLessonZone('intro');
            setScores(loadGameScores());
          }}
          onReturnToCity={onReturnToCity}
          onSwitchLesson={(id) => {
            playChime('select', muted);
            setActiveLessonId(id);
            setActiveLessonZone('intro');
          }}
          onZoneChange={(zone) => {
            setActiveLessonZone(zone);
          }}
        />
      </Suspense>
    );
  }

  const lessons: LessonWorldConfig[] = [
    LESSON_WORLDS['lesson-5'],
    LESSON_WORLDS['lesson-6'],
  ];

  const tabs: {
    id: AcademyTab;
    zh: string;
    pinyin: string;
    en: string;
    icon: React.FC<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'lessons', zh: '书院课程', pinyin: 'Shūyuàn kèchéng', en: 'Lessons', icon: BookOpen },
    { id: 'journey', zh: '学游图', pinyin: 'Xuéyóu tú', en: 'Journey Map', icon: Compass },
    { id: 'rewards', zh: '博古阁', pinyin: 'Bógǔ gé', en: 'Rewards', icon: Award },
    {
      id: 'mistakes',
      zh: '错题册',
      pinyin: 'Cuòtí cè',
      en: 'Mistakes',
      icon: RotateCcw,
      badge: unresolvedMistakes > 0 ? unresolvedMistakes : undefined,
    },
  ];

  return (
    <section
      className="animate-scene-arrive relative min-h-[calc(100vh-4rem)] w-full overflow-hidden bg-[#10201E]"
      aria-label="Chinese Academy — Learning Journey"
    >
      {/* Full-bleed scholar's courtyard backdrop */}
      <div className="absolute inset-0 bg-[#10201E]">
        <img
          src={ASSETS.courtyard}
          srcSet={getResponsiveWebpSrcSet(ASSETS.courtyard)}
          sizes="100vw"
          alt="A serene traditional Chinese scholar courtyard with a moon gate and lotus pond"
          referrerPolicy="no-referrer"
          decoding="async"
          onError={handleImageLoadError}
          className="h-full w-full object-cover object-center opacity-56"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(16, 32, 30, 0.72) 0%, rgba(16, 32, 30, 0.48) 44%, rgba(16, 32, 30, 0.94) 100%)',
          }}
          aria-hidden="true"
        />
      </div>

      <AtmosphereOverlay intensity="subtle" />

      <div className="relative z-10 mx-auto max-w-[1240px] px-5 pb-16 pt-7 md:px-10 md:pt-10">
        <LocationBreadcrumb
          currentZh="书院"
          currentPinyin="Shūyuàn"
          currentEn="Chinese Academy"
          onReturnToCity={onReturnToCity}
        />

        <div className="mt-7 space-y-8">
          <header className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex items-start gap-4 max-w-2xl">
              <div className="hidden sm:block pt-1">
                <TravelerMascot size="md" animated />
              </div>

              <div>
                <p className="text-xs font-semibold text-[#E5C17B]">
                  Learning Journey · New HSK Course 1
                </p>

                <div className="mt-2">
                  <ChineseText
                    as="h1"
                    zh="书院"
                    pinyin="Shūyuàn"
                    en="Chinese Academy"
                    size="xl"
                    tone="light"
                    align="left"
                    zhClassName="text-4xl md:text-6xl leading-none"
                    pinyinClassName="text-base md:text-lg text-[#E5C17B] mt-1.5"
                    enClassName="font-display text-lg md:text-2xl tracking-[0.08em] text-[#FAF4E8]/92 mt-1"
                  />
                </div>
              </div>
            </div>

            {/* In-world Academy Hall Navigation Tabs */}
            <nav
              aria-label="Academy halls"
              className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#E5C17B]/25 bg-[#10201E]/75 p-1.5 backdrop-blur-md"
            >
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      playChime('select', muted);
                      setActiveTab(tab.id);
                      if (tab.id === 'journey' || tab.id === 'rewards') {
                        setScores(loadGameScores());
                      }
                    }}
                    className={`inline-flex min-h-[46px] items-center gap-2.5 rounded-xl border px-4 py-2 text-left transition-all duration-200 ${
                      active
                        ? 'border-[#E5C17B] bg-[#8F2028] text-[#FAF4E8] shadow-md'
                        : 'border-transparent bg-transparent text-[#FAF4E8]/82 hover:border-[#E5C17B]/40 hover:bg-[#182D2B]/70'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0 text-[#E5C17B]" />
                    <ChineseText
                      zh={tab.zh}
                      pinyin={tab.pinyin}
                      en={tab.en}
                      size="xs"
                      tone="inherit"
                      align="left"
                      zhClassName="text-xs leading-none"
                      pinyinClassName="text-[9px] text-[#E5C17B] leading-tight"
                      enClassName="text-[11px] text-[#FAF4E8]/90 font-medium leading-tight"
                    />
                    {tab.badge !== undefined && (
                      <span className="ml-0.5 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#E5C17B] px-1.5 text-[10px] font-bold text-[#10201E] tabular-nums">
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </header>

          {/* TAB 1: Lessons */}
          {activeTab === 'lessons' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E5C17B]/30 bg-[#10201E]/75 px-5 py-3.5 backdrop-blur-sm">
                <p className="text-sm font-medium leading-relaxed text-[#FAF4E8]/90 md:text-[15px]">
                  Pick a destination to explore words, real conversations, sentence workshops, and practice challenges.
                </p>
                <span className="tabular-nums text-xs font-semibold text-[#E5C17B]">
                  2 Illustrated Lessons
                </span>
              </div>

              <div className="grid items-stretch gap-7 md:grid-cols-2">
                {lessons.map((lesson) => {
                  const isL6 = lesson.id === 'lesson-6';
                  const mastered = lesson.vocabulary.filter((v) =>
                    masteredVocab.includes(v.id)
                  ).length;
                  const completedStageCount = lesson.zones.filter((z) =>
                    adventure.completedZones.includes(`${lesson.id}:${z.id}`)
                  ).length;
                  const allStagesDone = completedStageCount === lesson.zones.length;
                  const hasStarted = completedStageCount > 0 || mastered > 0;
                  const stagePct = Math.round((completedStageCount / lesson.zones.length) * 100);
                  const vocabPct = Math.round((mastered / lesson.vocabulary.length) * 100);
                  const nextStage =
                    lesson.zones.find(
                      (z) => !adventure.completedZones.includes(`${lesson.id}:${z.id}`)
                    ) ?? lesson.zones[0];
                  const gameStats = countLessonGameStars(lesson.id, scores);

                  return (
                    <article
                      key={lesson.id}
                      className={`group flex flex-col overflow-hidden rounded-3xl border bg-[#FAF4E8] text-[#29231F] shadow-[0_24px_60px_-16px_rgba(0,0,0,0.65)] transition-all duration-300 hover:-translate-y-1 ${
                        allStagesDone
                          ? 'border-[#2D6A4F]/70 ring-2 ring-[#74C69D]/30'
                          : isL6
                          ? 'border-[#E5C17B]/85 hover:border-[#C84B31]'
                          : 'border-[#E5C17B]/85 hover:border-[#2D6A4F]'
                      }`}
                    >
                      {/* Illustrated Environment Header */}
                      <button
                        type="button"
                        onClick={() => handleJumpLesson(lesson.id, 'intro')}
                        className="relative h-64 w-full overflow-hidden bg-[#182D2B] text-left md:h-72"
                        aria-label={`Enter ${lesson.numberLabel}: ${lesson.titleEn}`}
                      >
                        <img
                          src={lesson.heroImage}
                          srcSet={getResponsiveWebpSrcSet(lesson.heroImage)}
                          sizes="(max-width: 768px) 100vw, 600px"
                          alt={lesson.heroAlt}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          decoding="async"
                          onError={handleImageLoadError}
                          className="h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
                        />
                        <div
                          className="pointer-events-none absolute inset-0"
                          style={{
                            background: isL6
                              ? 'linear-gradient(180deg, rgba(16,32,30,0.16) 0%, rgba(143,32,40,0.28) 54%, rgba(28,16,16,0.92) 100%)'
                              : 'linear-gradient(180deg, rgba(24,45,43,0.10) 0%, rgba(24,45,43,0.25) 54%, rgba(16,32,30,0.90) 100%)',
                          }}
                          aria-hidden="true"
                        />

                        {/* Top Corner Destination Emblem & Completion State */}
                        <div className="absolute left-5 right-5 top-4 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 rounded-2xl border border-[#E5C17B]/60 bg-[#10201E]/78 px-3 py-1.5 backdrop-blur-sm">
                            <AcademyLessonBadge lessonId={lesson.id} size="sm" />
                            <ChineseText
                              zh={lesson.numberZh}
                              pinyin={lesson.numberPinyin}
                              en={lesson.numberLabel}
                              size="xs"
                              tone="light"
                              align="left"
                              zhClassName="text-sm font-bold text-[#E5C17B] leading-none"
                              pinyinClassName="text-[10px] text-[#E5C17B]/90"
                              enClassName="text-[11px] font-semibold text-[#FAF4E8]"
                            />
                          </div>

                          {allStagesDone ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D8F3DC] bg-[#2D6A4F] px-3 py-1.5 text-xs font-bold text-[#FAF4E8] shadow-md">
                              <Check className="h-3.5 w-3.5 stroke-[3]" />
                              <span>Completed</span>
                            </span>
                          ) : (
                            <div className="rounded-xl border border-[#E5C17B]/45 bg-[#10201E]/72 px-3 py-1.5 text-right backdrop-blur-sm">
                              <ChineseText
                                zh={lesson.palette.timeMoodZh}
                                pinyin={lesson.palette.timeMoodPinyin}
                                size="xs"
                                tone="light"
                                align="right"
                                zhClassName="text-xs font-semibold text-[#FAF4E8] leading-none"
                                pinyinClassName="text-[10px] text-[#E5C17B]"
                              />
                            </div>
                          )}
                        </div>

                        {/* Bottom Scene Title */}
                        <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-3">
                          <ChineseText
                            as="h2"
                            zh={lesson.titleZh}
                            pinyin={lesson.titlePinyin}
                            en={lesson.titleEn}
                            size="lg"
                            tone="light"
                            align="left"
                            zhClassName="text-2xl md:text-[30px] leading-tight [text-shadow:0_2px_10px_rgba(0,0,0,0.85)]"
                            pinyinClassName="text-sm text-[#E5C17B] mt-1 font-medium"
                            enClassName="text-sm font-medium text-[#FAF4E8]/92 mt-0.5"
                          />
                          <div className="flex items-center gap-1 rounded-xl border border-[#E5C17B]/45 bg-[#10201E]/78 px-2.5 py-1.5 text-xs font-bold text-[#E5C17B] tabular-nums backdrop-blur-sm">
                            <Star className="h-3.5 w-3.5 fill-[#E5C17B] text-[#E5C17B]" aria-hidden="true" />
                            <span>
                              {gameStats.stars}/{gameStats.maxStars}
                            </span>
                          </div>
                        </div>
                      </button>

                      {/* Warm Parchment Card Body */}
                      <div className="flex flex-1 flex-col justify-between p-6 md:p-7">
                        <div className="space-y-5">
                          <div className="flex items-start justify-between gap-3">
                            <p className="text-sm leading-relaxed text-[#5A4735]">
                              {lesson.themeSubtitle}
                            </p>
                            <button
                              type="button"
                              onClick={() => speakMandarin(lesson.titleZh, muted)}
                              aria-label={`Listen to ${lesson.titleZh}`}
                              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-colors ${
                                isL6
                                  ? 'border-[#C84B31]/35 bg-[#FDF1EC] text-[#8F2028] hover:bg-[#8F2028] hover:text-[#FAF4E8]'
                                  : 'border-[#2D6A4F]/35 bg-[#E9F5EE] text-[#182D2B] hover:bg-[#2D6A4F] hover:text-[#FAF4E8]'
                              }`}
                            >
                              <Volume2 className="h-4 w-4" />
                            </button>
                          </div>

                          {/* Connected Stage Mini Adventure Trail */}
                          <div className="rounded-2xl border border-[#D5A34A]/35 bg-[#F4EAD5] p-3.5">
                            <div className="mb-2.5 flex items-center justify-between text-[11px] font-semibold text-[#5A4735]">
                              <span>{lesson.zones.length} Learning Stages</span>
                              <span className="tabular-nums text-[#8F2028]">
                                {completedStageCount}/{lesson.zones.length} Done
                              </span>
                            </div>
                            <div
                              className={`grid gap-2 ${
                                lesson.zones.length === 5
                                  ? 'grid-cols-3 sm:grid-cols-5'
                                  : 'grid-cols-2 sm:grid-cols-4'
                              }`}
                            >
                              {lesson.zones.map((z) => {
                                const done = adventure.completedZones.includes(
                                  `${lesson.id}:${z.id}`
                                );
                                return (
                                  <button
                                    key={z.id}
                                    type="button"
                                    onClick={() => handleJumpLesson(lesson.id, z.id)}
                                    className={`group/st flex flex-col items-center gap-1 rounded-xl border px-1 py-2 text-center transition-all hover:-translate-y-0.5 ${
                                      done
                                        ? 'border-[#2D6A4F]/45 bg-[#E6F4EC]'
                                        : 'border-[#D5A34A]/30 bg-[#FFFDF8] hover:border-[#8F2028]/55'
                                    }`}
                                  >
                                    <div className="relative">
                                      <AcademyStageEmblem stage={z.id} size="sm" />
                                      {done && (
                                        <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full border border-[#FAF4E8] bg-[#2D6A4F] text-[#FAF4E8]">
                                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                                        </span>
                                      )}
                                    </div>
                                    <span className="text-[10px] font-semibold leading-tight text-[#29231F]">
                                      {z.id === 'vocab'
                                        ? 'Vocab'
                                        : z.id === 'dialogue'
                                        ? 'Dialogue'
                                        : z.id === 'grammar'
                                        ? 'Grammar'
                                        : z.id === 'story-3d'
                                        ? '3D World'
                                        : 'Practice'}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {/* Visual Progress Bars */}
                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between text-xs font-medium text-[#5A4735]">
                              <span>Journey Progress</span>
                              <span className="tabular-nums font-bold text-[#29231F]">
                                {stagePct}%
                              </span>
                            </div>
                            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E5D7BC]">
                              <div
                                className="h-full rounded-full transition-[width] duration-500"
                                style={{
                                  width: `${Math.max(stagePct, hasStarted ? 6 : 0)}%`,
                                  background: isL6
                                    ? 'linear-gradient(90deg, #D5A34A 0%, #C84B31 100%)'
                                    : 'linear-gradient(90deg, #2D6A4F 0%, #D5A34A 100%)',
                                }}
                              />
                            </div>
                            <div className="flex items-center justify-between text-xs text-[#6B5A48] tabular-nums">
                              <span>
                                {mastered} / {lesson.vocabulary.length} words mastered
                              </span>
                              <span>{vocabPct}% lexicon</span>
                            </div>
                          </div>
                        </div>

                        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#D5A34A]/30 pt-5">
                          <button
                            type="button"
                            onClick={() => handleJumpLesson(lesson.id, nextStage.id)}
                            className="text-xs font-semibold text-[#5A4735] underline decoration-[#D5A34A]/70 underline-offset-4 transition-colors hover:text-[#8F2028]"
                          >
                            {allStagesDone
                              ? 'Review Stages'
                              : `Next: ${nextStage.english}`}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleJumpLesson(lesson.id, 'intro')}
                            className={`inline-flex min-h-[46px] shrink-0 items-center gap-2.5 whitespace-nowrap rounded-2xl px-6 py-3 text-sm font-bold text-[#FAF4E8] shadow-md transition-all hover:-translate-y-0.5 ${
                              isL6
                                ? 'bg-[#8F2028] hover:bg-[#A92831]'
                                : 'bg-[#2D6A4F] hover:bg-[#1E4F3A]'
                            }`}
                          >
                            <span>
                              {allStagesDone
                                ? `Review ${lesson.numberLabel}`
                                : hasStarted
                                ? `Continue ${lesson.numberLabel}`
                                : `Start ${lesson.numberLabel}`}
                            </span>
                            <ArrowRight className="h-4 w-4 text-[#E5C17B]" />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: Learning Journey Map */}
          {activeTab === 'journey' && (
            <Suspense
              fallback={
                <SceneLoadingState
                  compact
                  zh="学游图"
                  pinyin="Xuéyóu tú"
                  en="Opening Journey Map…"
                />
              }
            >
              <JourneyMapPanel
                adventure={adventure}
                masteredVocab={masteredVocab}
                scores={scores}
                onJumpLesson={handleJumpLesson}
                onOpenLanternSquare={() => onNavigateDestination('training-world')}
                onOpenAdventureGate={() => onNavigateDestination('adventure-gate')}
              />
            </Suspense>
          )}

          {/* TAB 3: Rewards & Achievements Pavilion */}
          {activeTab === 'rewards' && (
            <Suspense
              fallback={
                <SceneLoadingState
                  compact
                  zh="博古阁"
                  pinyin="Bógǔ gé"
                  en="Opening Rewards Pavilion…"
                />
              }
            >
              <RewardsPavilion
                completedZones={adventure.completedZones}
                masteredVocab={masteredVocab}
                scores={scores}
              />
            </Suspense>
          )}

          {/* TAB 4: Mistake Review Scroll */}
          {activeTab === 'mistakes' && (
            <Suspense
              fallback={
                <SceneLoadingState
                  compact
                  zh="错题册"
                  pinyin="Cuòtí cè"
                  en="Opening Mistake Scroll…"
                />
              }
            >
              <MistakeReviewPanel
                mistakes={adventure.mistakes}
                muted={muted}
                onMarkReviewed={onMarkMistakeReviewed}
                onClearReviewed={onClearReviewedMistakes}
                onClearAll={onClearAllMistakes}
              />
            </Suspense>
          )}
        </div>
      </div>
    </section>
  );
};
