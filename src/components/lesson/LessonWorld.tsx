import React, { Suspense, forwardRef, lazy, useEffect, useImperativeHandle, useRef, useState } from 'react';
import {
  ArrowLeft,
  CalendarDays,
  Compass,
  Flame,
  Map,
  Settings,
  ShoppingBag,
  Utensils,
  Volume2,
} from 'lucide-react';
import { PracticeMistake } from '../../data/adventureState';
import { GameKind, LESSON_NARRATIVES } from '../../data/games';
import { LessonWorldConfig, LessonZoneId } from '../../data/lessonWorlds';
import { playChime, speakMandarin, stopSpeech } from '../../utils/audio';
import { getResponsiveWebpSrcSet, handleImageLoadError } from '../../utils/imageAssets';
import { AtmosphereOverlay } from '../AtmosphereOverlay';
import { AnnotatedProse } from '../AnnotatedProse';
import { ChineseText } from '../ChineseText';
import { LocationBreadcrumb } from '../LocationBreadcrumb';
import { SceneLoadingState } from '../SceneLoadingState';
import { AcademyLessonBadge, AcademyStageJourney } from './AcademyStageJourney';
import { LanternChallengeModal } from './LanternChallengeModal';

const Lesson6World3D = lazy(() =>
  import('../adventure3d/Lesson6World3D').then((m) => ({ default: m.Lesson6World3D }))
);
const DialoguePavilion = lazy(() =>
  import('./DialoguePavilion').then((m) => ({ default: m.DialoguePavilion }))
);
const GrammarGarden = lazy(() =>
  import('./GrammarGarden').then((m) => ({ default: m.GrammarGarden }))
);
const PracticeCourtyard = lazy(() =>
  import('./PracticeCourtyard').then((m) => ({ default: m.PracticeCourtyard }))
);
const VocabularyHouse = lazy(() =>
  import('./VocabularyHouse').then((m) => ({ default: m.VocabularyHouse }))
);

interface LessonWorldProps {
  lesson: LessonWorldConfig;
  muted: boolean;
  masteredVocab: string[];
  initialZone?: LessonZoneId;
  completedZones?: string[];
  mistakeCount?: number;
  onToggleMastered: (vocabId: string) => void;
  onZoneComplete?: (zoneKey: string) => void;
  onMistake?: (mistake: Omit<PracticeMistake, 'id' | 'createdAt' | 'reviewed'>) => void;
  onOpenMistakes?: () => void;
  onOpenSettings?: () => void;
  onScoreSaved?: () => void;
  onBackToAcademy: () => void;
  onReturnToCity: () => void;
  onSwitchLesson: (id: 'lesson-5' | 'lesson-6') => void;
  onZoneChange?: (zone: LessonZoneId) => void;
}

type TooltipSide = 'left' | 'right' | 'top' | 'bottom';

interface StagePosition {
  x: number;
  y: number;
  tooltipSide: TooltipSide;
}

const TOOLTIP_POSITION_CLASS: Record<TooltipSide, string> = {
  left: 'right-full top-1/2 mr-2.5 -translate-y-1/2',
  right: 'left-full top-1/2 ml-2.5 -translate-y-1/2',
  top: 'bottom-full left-1/2 mb-2.5 -translate-x-1/2',
  bottom: 'top-full left-1/2 mt-2.5 -translate-x-1/2',
};

const STAGE_ZONE_POSITIONS: {
  'lesson-5': Record<Exclude<LessonZoneId, 'intro' | 'story-3d'>, StagePosition>;
  'lesson-6': Record<Exclude<LessonZoneId, 'intro'>, StagePosition>;
} = {
  'lesson-5': {
    vocab: { x: 18, y: 28, tooltipSide: 'right' },
    dialogue: { x: 42, y: 56, tooltipSide: 'right' },
    grammar: { x: 16, y: 74, tooltipSide: 'right' },
    practice: { x: 82, y: 74, tooltipSide: 'left' },
  },
  'lesson-6': {
    vocab: { x: 16, y: 38, tooltipSide: 'right' },
    dialogue: { x: 48, y: 54, tooltipSide: 'top' },
    grammar: { x: 76, y: 24, tooltipSide: 'left' },
    'story-3d': { x: 68, y: 48, tooltipSide: 'left' },
    practice: { x: 84, y: 72, tooltipSide: 'left' },
  },
};

interface InteractiveProp {
  id: string;
  zh: string;
  pinyin: string;
  en: string;
  hint: string;
  x: number;
  y: number;
  tooltipSide: TooltipSide;
  icon: React.FC<{ className?: string }>;
  action: 'lantern' | 'mission';
  missionIndex?: number;
}

const LESSON_PROPS: Record<'lesson-5' | 'lesson-6', InteractiveProp[]> = {
  'lesson-5': [
    {
      id: 'l5-calendar',
      zh: '日历卷轴',
      pinyin: 'Rìlì juànzhóu',
      en: 'Calendar Scroll',
      hint: 'Click to open the Date Challenge',
      x: 84,
      y: 40,
      tooltipSide: 'left',
      icon: CalendarDays,
      action: 'mission',
      missionIndex: 0,
    },
    {
      id: 'l5-kitchen-table',
      zh: '厨房餐桌',
      pinyin: 'Chúfáng cānzhuō',
      en: 'Kitchen Table',
      hint: 'Start the Noodles & Dumplings Activity',
      x: 46,
      y: 84,
      tooltipSide: 'top',
      icon: Utensils,
      action: 'mission',
      missionIndex: 2,
    },
    {
      id: 'l5-lantern',
      zh: '庭院红灯',
      pinyin: 'Tíngyuàn hóngdēng',
      en: 'Courtyard Lantern',
      hint: 'Reveal a Vocabulary Challenge',
      x: 56,
      y: 18,
      tooltipSide: 'bottom',
      icon: Flame,
      action: 'lantern',
    },
  ],
  'lesson-6': [
    {
      id: 'l6-supermarket',
      zh: '超市入口',
      pinyin: 'Chāoshì rùkǒu',
      en: 'Supermarket Doorway',
      hint: 'Enter the Shopping Mission',
      x: 18,
      y: 78,
      tooltipSide: 'right',
      icon: ShoppingBag,
      action: 'mission',
      missionIndex: 0,
    },
    {
      id: 'l6-food-stall',
      zh: '夜市食摊',
      pinyin: 'Yèshì shítān',
      en: 'Food Stall Table',
      hint: 'Start the Dinner Ordering Activity',
      x: 50,
      y: 84,
      tooltipSide: 'top',
      icon: Utensils,
      action: 'mission',
      missionIndex: 2,
    },
    {
      id: 'l6-lantern',
      zh: '街灯谜语',
      pinyin: 'Jiēdēng míyǔ',
      en: 'Glowing Lantern',
      hint: 'Reveal a Vocabulary Challenge',
      x: 42,
      y: 18,
      tooltipSide: 'bottom',
      icon: Flame,
      action: 'lantern',
    },
  ],
};

interface ZoneTaglineHandle {
  setZoneId: (id: LessonZoneId | null) => void;
}

const ZoneTagline = React.memo(
  forwardRef<ZoneTaglineHandle, { zones: LessonWorldConfig['zones'] }>(
    ({ zones }, ref) => {
      const [activeId, setActiveId] = useState<LessonZoneId | null>(null);
      useImperativeHandle(ref, () => ({ setZoneId: setActiveId }), []);
      const meta =
        activeId && activeId !== 'intro'
          ? zones.find((z) => z.id === activeId) || null
          : null;
      return (
        <p
          aria-live="polite"
          className={`hidden min-h-[26px] text-right text-xs tracking-wide text-[#E5C17B] transition-opacity duration-150 lg:block ${
            meta ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
          style={{ textShadow: '0 2px 8px rgba(0,0,0,0.85)' }}
        >
          {meta ? <AnnotatedProse text={meta.tagline} tone="light" /> : '\u00A0'}
        </p>
      );
    }
  )
);
ZoneTagline.displayName = 'ZoneTagline';

export const LessonWorld: React.FC<LessonWorldProps> = ({
  lesson,
  muted,
  masteredVocab,
  initialZone = 'intro',
  completedZones = [],
  mistakeCount = 0,
  onToggleMastered,
  onZoneComplete,
  onMistake,
  onOpenMistakes,
  onOpenSettings,
  onScoreSaved,
  onBackToAcademy,
  onReturnToCity,
  onSwitchLesson,
  onZoneChange,
}) => {
  const [zone, setZone] = useState<LessonZoneId>(initialZone);
  const taglineRef = useRef<ZoneTaglineHandle | null>(null);
  const [practiceLaunch, setPracticeLaunch] = useState<{
    game: GameKind | null;
    missionIndex: number;
  }>({ game: null, missionIndex: 0 });
  const [showLanternModal, setShowLanternModal] = useState(false);
  const [l6StoryActive, setL6StoryActive] = useState(false);

  useEffect(() => {
    const targetZone = initialZone ?? 'intro';
    setZone(targetZone);
    taglineRef.current?.setZoneId(null);
    setPracticeLaunch({ game: null, missionIndex: 0 });
    setShowLanternModal(false);
    setL6StoryActive(false);
    stopSpeech();
    onZoneChange?.(targetZone);
  }, [lesson.id, initialZone, onZoneChange]);

  const enterZone = (
    nextZone: LessonZoneId,
    options?: { game?: GameKind | null; missionIndex?: number }
  ) => {
    stopSpeech();
    playChime('select', muted);
    if (nextZone === 'practice') {
      setPracticeLaunch({
        game: options?.game ?? null,
        missionIndex: options?.missionIndex ?? 0,
      });
    }
    setZone(nextZone);
    onZoneChange?.(nextZone);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePropClick = (prop: InteractiveProp) => {
    if (prop.action === 'lantern') {
      playChime('select', muted);
      setShowLanternModal(true);
    } else {
      enterZone('practice', {
        game: 'missions',
        missionIndex: prop.missionIndex ?? 0,
      });
    }
  };

  const isLesson6 = lesson.id === 'lesson-6';
  const activeZoneMeta =
    zone !== 'intro' ? lesson.zones.find((z) => z.id === zone) || null : null;

  const backdropUrl = activeZoneMeta ? activeZoneMeta.bgImage : lesson.heroImage;

  const interactiveProps = LESSON_PROPS[lesson.id];
  const zonePositions = STAGE_ZONE_POSITIONS[lesson.id];
  const narrative = LESSON_NARRATIVES[lesson.id];
  const guideChar = lesson.characters[1];

  if (isLesson6 && (l6StoryActive || zone === 'story-3d')) {
    return (
      <Suspense
        fallback={
          <SceneLoadingState
            zh="华灯夜市 · 三维世界"
            pinyin="Huádēng yèshì · sānwéi shìjiè"
            en="Loading 3D street experience…"
          />
        }
      >
        <Lesson6World3D
          muted={muted}
          onOpenClassicZone={(nextZone) => {
            setL6StoryActive(false);
            enterZone(nextZone);
          }}
          onZoneComplete={onZoneComplete}
          onBackToAcademy={onBackToAcademy}
          onOpenSettings={onOpenSettings}
        />
      </Suspense>
    );
  }

  return (
    <section
      className="animate-scene-arrive relative min-h-[calc(100vh-4rem)] w-full overflow-hidden bg-[#10201E]"
      aria-label={`${lesson.numberLabel}: ${lesson.titleEn}`}
    >
      {/* Environmental Background Scene */}
      <div
        className="absolute inset-0 bg-[#10201E]"
        style={{ contain: 'layout paint', transform: 'translateZ(0)' }}
      >
        <img
          src={backdropUrl}
          srcSet={getResponsiveWebpSrcSet(backdropUrl)}
          sizes="100vw"
          alt={lesson.heroAlt}
          referrerPolicy="no-referrer"
          decoding="async"
          onError={handleImageLoadError}
          className={`h-full w-full object-cover object-center transition-[opacity,transform] duration-700 ${
            zone === 'intro' ? 'opacity-92 scale-100' : 'opacity-44 scale-[1.03]'
          }`}
        />

        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-500"
          style={{
            background:
              zone === 'intro'
                ? lesson.palette.overlayGradient
                : 'linear-gradient(180deg, rgba(16, 32, 30, 0.80) 0%, rgba(16, 32, 30, 0.62) 48%, rgba(16, 32, 30, 0.92) 100%)',
          }}
          aria-hidden="true"
        />
      </div>

      {zone === 'intro' && <AtmosphereOverlay intensity={isLesson6 ? 'rich' : 'subtle'} />}

      {/* Top Navigation & Breadcrumb */}
      <div className="relative z-20 mx-auto max-w-[1280px] px-5 pt-6 md:px-10 md:pt-8">
        <LocationBreadcrumb
          currentZh="书院"
          currentPinyin="Shūyuàn"
          currentEn="Chinese Academy"
          onCurrentClick={onBackToAcademy}
          midLocation={
            activeZoneMeta
              ? {
                  zh: lesson.numberZh,
                  pinyin: lesson.numberPinyin,
                  en: lesson.numberLabel,
                  onClick: () => enterZone('intro'),
                }
              : undefined
          }
          subLocation={
            activeZoneMeta
              ? {
                  zh: activeZoneMeta.hanzi,
                  pinyin: activeZoneMeta.pinyin,
                  en: activeZoneMeta.english,
                }
              : {
                  zh: lesson.numberZh,
                  pinyin: lesson.numberPinyin,
                  en: lesson.numberLabel,
                  onBack: onBackToAcademy,
                }
          }
          onReturnToCity={onReturnToCity}
        />

        {/* Quick Lesson Return Strip */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {zone !== 'intro' ? (
              <button
                type="button"
                onClick={() => enterZone('intro')}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#E5C17B]/45 bg-[#10201E]/85 px-4 py-2 text-xs font-semibold text-[#FAF4E8] backdrop-blur-sm transition-all hover:border-[#E5C17B] hover:bg-[#8F2028]"
              >
                <ArrowLeft className="h-3.5 w-3.5 text-[#E5C17B]" />
                <span>Lesson Entrance</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onBackToAcademy}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#E5C17B]/40 bg-[#10201E]/82 px-4 py-2 text-xs font-semibold text-[#FAF4E8] backdrop-blur-sm transition-all hover:border-[#E5C17B] hover:bg-[#182D2B]"
              >
                <ArrowLeft className="h-3.5 w-3.5 text-[#E5C17B]" />
                <span>All Academy Lessons</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isLesson6 && (
              <button
                type="button"
                onClick={() => {
                  stopSpeech();
                  playChime('enter', muted);
                  setL6StoryActive(true);
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E5C17B] bg-[#8F2028] px-4 py-2 text-xs font-bold text-[#FAF4E8] shadow-md transition-colors hover:bg-[#A92831]"
              >
                <Map className="h-3.5 w-3.5 text-[#E5C17B]" />
                <span>Play 3D Story Street</span>
              </button>
            )}
            {onOpenSettings && (
              <button
                type="button"
                onClick={onOpenSettings}
                aria-label="Open sound settings"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E5C17B]/35 bg-[#10201E]/82 px-3.5 py-2 text-xs font-semibold text-[#E5C17B] backdrop-blur-sm transition-colors hover:border-[#E5C17B] hover:text-[#FAF4E8]"
              >
                <Settings className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sound</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onSwitchLesson(isLesson6 ? 'lesson-5' : 'lesson-6')}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#E5C17B]/35 bg-[#10201E]/82 px-3.5 py-2 text-xs font-semibold text-[#E5C17B] backdrop-blur-sm transition-colors hover:border-[#E5C17B] hover:text-[#FAF4E8]"
            >
              <Compass className="h-3.5 w-3.5" />
              <span>Switch to {isLesson6 ? 'Lesson 5' : 'Lesson 6'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* A. LESSON INTRODUCTION — Full Illustrated Scene + Interactive Objects & Hotspots */}
      {zone === 'intro' ? (
        <div className="relative z-10 mx-auto flex min-h-[calc(100vh-11.5rem)] max-w-[1280px] flex-col justify-between px-5 pb-8 pt-6 md:px-10">
          {/* 2-Column Stage: Protected Left Story Panel + Dedicated Right Hotspot Stage */}
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(360px,460px)_1fr] lg:items-center">
            {/* Protected Left Story Column — floating markers never enter this area */}
            <header className="relative z-20 min-w-0 rounded-3xl border border-[#E5C17B]/35 bg-[#10201E]/68 p-5 shadow-2xl backdrop-blur-md md:p-7">
              <div className="flex flex-wrap items-center gap-3 text-xs text-[#E5C17B]">
                <AcademyLessonBadge lessonId={lesson.id} size="sm" />
                <div className="flex flex-wrap items-center gap-2">
                  <ChineseText
                    zh={lesson.palette.timeMoodZh}
                    pinyin={lesson.palette.timeMoodPinyin}
                    size="xs"
                    tone="light"
                    align="left"
                    zhClassName="text-xs font-semibold text-[#E5C17B]"
                    pinyinClassName="text-[10px] text-[#E5C17B]/85"
                  />
                  <span aria-hidden="true" className="text-[#FAF4E8]/40">·</span>
                  <span className="font-semibold text-[#FAF4E8]/90">
                    {lesson.numberLabel}
                  </span>
                </div>
              </div>

              <div className="mt-4 flex items-start gap-3.5">
                <ChineseText
                  as="h1"
                  zh={lesson.titleZh}
                  pinyin={lesson.titlePinyin}
                  en={lesson.titleEn}
                  size="xl"
                  tone="light"
                  align="left"
                  zhClassName="text-3xl md:text-5xl leading-[1.1]"
                  zhStyle={{ textShadow: '0 4px 16px rgba(0,0,0,0.75)' }}
                  pinyinClassName="text-base md:text-lg text-[#E5C17B] mt-2 font-medium"
                  enClassName="font-display text-base md:text-xl tracking-[0.04em] text-[#FAF4E8]/92 mt-1"
                />
                <button
                  type="button"
                  onClick={() => speakMandarin(lesson.titleZh, muted)}
                  aria-label={`Play pronunciation for ${lesson.titleZh}`}
                  className="mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#E5C17B]/65 bg-[#10201E]/85 text-[#E5C17B] shadow-md transition-all hover:scale-105 hover:bg-[#8F2028] hover:text-[#FAF4E8]"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-3.5 text-sm leading-relaxed text-[#FAF4E8]/90 md:text-[15px]">
                {lesson.themeSubtitle}
              </p>

              {/* Story Mission Greeting Card */}
              <div className="mt-5 flex flex-col gap-4 rounded-2xl border border-[#E5C17B]/40 bg-[#FAF4E8] p-4 text-[#29231F] shadow-lg sm:flex-row sm:items-center">
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full border-2 border-[#D5A34A] bg-[#182D2B] shadow-sm">
                  <img
                    src={guideChar.portraitUrl}
                    alt={guideChar.en}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    decoding="async"
                    onError={handleImageLoadError}
                    className="h-full w-full object-cover object-top"
                  />
                </div>

                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#8F2028]">
                    <span>{narrative.chapterEn}</span>
                    <span aria-hidden="true" className="text-[#29231F]/30">·</span>
                    <ChineseText
                      zh={narrative.chapterZh}
                      pinyin={narrative.chapterPinyin}
                      size="xs"
                      tone="dark"
                      align="left"
                      zhClassName="text-xs font-bold leading-none text-[#182D2B]"
                      pinyinClassName="text-[9px] text-[#8F5B1F]"
                    />
                  </div>
                  <p className="text-xs leading-relaxed text-[#5A4735]">
                    {narrative.hookEn}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => enterZone('practice', { game: 'explore' })}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#8F2028] px-4 py-1.5 text-xs font-bold text-[#FAF4E8] shadow-sm transition-colors hover:bg-[#A92831]"
                    >
                      <Map className="h-3.5 w-3.5 text-[#E5C17B]" />
                      <span>Explore Scene</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => speakMandarin(narrative.guideLineZh, muted)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#D5A34A]/55 bg-[#F4EAD5] px-3.5 py-1.5 text-xs font-semibold text-[#29231F] transition-colors hover:border-[#8F2028] hover:text-[#8F2028]"
                    >
                      <Volume2 className="h-3.5 w-3.5 text-[#8F2028]" />
                      <span>Hear Host</span>
                    </button>
                  </div>
                </div>
              </div>
            </header>

            {/* Dedicated Right Illustrated Hotspot Stage (Desktop only — zero overlap with left panel or bottom dock) */}
            <div
              className="relative hidden h-[400px] w-full lg:block xl:h-[440px]"
              aria-label="Interactive scene markers"
            >
              {/* Pavilion Zone Seal Pins */}
              {lesson.zones.map((z) => {
                const pos = (zonePositions as Record<string, StagePosition>)[z.id];
                if (!pos) return null;
                return (
                  <button
                    key={z.id}
                    type="button"
                    onMouseEnter={() => taglineRef.current?.setZoneId(z.id)}
                    onMouseLeave={() => taglineRef.current?.setZoneId(null)}
                    onFocus={() => taglineRef.current?.setZoneId(z.id)}
                    onBlur={() => taglineRef.current?.setZoneId(null)}
                    onClick={() => enterZone(z.id)}
                    style={{
                      left: `${pos.x}%`,
                      top: `${pos.y}%`,
                    }}
                    aria-label={`Enter ${z.english} (${z.hanzi}, ${z.pinyin})`}
                    className="group absolute z-10 -translate-x-1/2 -translate-y-1/2 hover:z-30 focus-visible:z-30"
                  >
                    {/* Static soft radial glow */}
                    <span
                      className="pointer-events-none absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-55 transition-opacity duration-150 group-hover:opacity-95 group-focus-visible:opacity-95"
                      style={{
                        background: `radial-gradient(circle, ${lesson.palette.glowColor} 0%, transparent 70%)`,
                      }}
                      aria-hidden="true"
                    />
                    {/* Compact Rounded Seal Pin */}
                    <span
                      className={`relative flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-[#E5C17B]/90 ${lesson.palette.badgeBg} text-[#E5C17B] shadow-lg transition-all duration-150 group-hover:scale-105 group-hover:border-[#FAF4E8] group-hover:bg-[#8F2028] group-hover:text-[#FAF4E8]`}
                    >
                      <ChineseText
                        zh={z.sealChar}
                        pinyin={z.sealPinyin}
                        size="seal"
                        tone="inherit"
                        align="center"
                        zhClassName="text-lg leading-none"
                        pinyinClassName="text-[8px] leading-none text-[#E5C17B] mt-0.5"
                      />
                    </span>
                    {/* Collision-aware inward hover/focus tooltip */}
                    <span
                      className={`pointer-events-none absolute z-30 w-max max-w-[210px] rounded-xl border border-[#E5C17B]/85 bg-[#10201E]/95 px-3 py-2 text-left opacity-0 shadow-xl transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100 ${TOOLTIP_POSITION_CLASS[pos.tooltipSide]}`}
                    >
                      <ChineseText
                        zh={z.hanzi}
                        pinyin={z.pinyin}
                        en={z.english}
                        size="xs"
                        tone="light"
                        align="left"
                        zhClassName="text-sm whitespace-nowrap leading-none"
                        pinyinClassName="text-[10px] text-[#E5C17B] whitespace-nowrap mt-0.5"
                        enClassName="text-[10px] text-[#FAF4E8]/85 whitespace-nowrap mt-0.5"
                      />
                    </span>
                  </button>
                );
              })}

              {/* Interactive Environmental Prop Pins */}
              {interactiveProps.map((prop) => {
                const Icon = prop.icon;
                return (
                  <button
                    key={prop.id}
                    type="button"
                    onClick={() => handlePropClick(prop)}
                    style={{
                      left: `${prop.x}%`,
                      top: `${prop.y}%`,
                    }}
                    aria-label={`${prop.en} (${prop.zh}, ${prop.pinyin}): ${prop.hint}`}
                    className="group absolute z-10 -translate-x-1/2 -translate-y-1/2 hover:z-30 focus-visible:z-30"
                  >
                    {/* Static subtle amber halo */}
                    <span
                      className="pointer-events-none absolute left-1/2 top-1/2 h-20 w-20 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-55 transition-opacity duration-150 group-hover:opacity-95 group-focus-visible:opacity-95"
                      style={{
                        background:
                          'radial-gradient(circle, rgba(213,163,74,0.42) 0%, transparent 70%)',
                      }}
                      aria-hidden="true"
                    />
                    {/* Compact Stationary Crimson Disc Pin */}
                    <span className="relative flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#E5C17B]/85 bg-[#8F2028]/95 text-[#F1E5CC] transition-colors duration-150 group-hover:border-[#F1E5CC] group-hover:bg-[#A92831] group-focus-visible:border-[#F1E5CC]">
                      <Icon className="h-4.5 w-4.5 text-[#E5C17B]" />
                    </span>
                    {/* Collision-aware inward hover/focus tooltip */}
                    <span
                      className={`pointer-events-none absolute z-30 w-max max-w-[220px] rounded-xl border border-[#E5C17B]/85 bg-[#8F2028]/95 px-3 py-2 text-left opacity-0 shadow-xl transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100 ${TOOLTIP_POSITION_CLASS[prop.tooltipSide]}`}
                    >
                      <ChineseText
                        zh={prop.zh}
                        pinyin={prop.pinyin}
                        en={prop.en}
                        size="xs"
                        tone="light"
                        align="left"
                        zhClassName="text-xs whitespace-nowrap leading-none"
                        pinyinClassName="text-[9px] text-[#E5C17B] whitespace-nowrap mt-0.5"
                        enClassName="text-[9px] text-[#F1E5CC]/90 whitespace-nowrap mt-0.5"
                      />
                      <span className="mt-1 block border-t border-[#E5C17B]/25 pt-1 text-[9px] text-[#F1E5CC]/78">
                        {prop.hint}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bottom Strip: Touch Quick Objects + Fixed-Height Tagline + Connected 4-Stage Journey */}
          <div className="relative z-20 mt-8 space-y-3 lg:mt-4">
            {/* Quick Environmental Activities (always visible on tablet/mobile screens) */}
            <div className="flex flex-wrap items-center gap-2.5 lg:hidden">
              {interactiveProps.map((prop) => {
                const Icon = prop.icon;
                return (
                  <button
                    key={prop.id}
                    type="button"
                    onClick={() => handlePropClick(prop)}
                    className="inline-flex min-h-[44px] items-center gap-2.5 rounded-2xl border border-[#E5C17B]/65 bg-[#8F2028]/94 px-4 py-2 text-left text-[#FAF4E8] shadow-md transition-colors hover:bg-[#A92831]"
                  >
                    <Icon className="h-4 w-4 shrink-0 text-[#E5C17B]" />
                    <ChineseText
                      zh={prop.zh}
                      pinyin={prop.pinyin}
                      en={prop.en}
                      size="xs"
                      tone="light"
                      align="left"
                      zhClassName="text-xs leading-none"
                      pinyinClassName="text-[9px] text-[#E5C17B]"
                      enClassName="text-[9px] text-[#FAF4E8]/85"
                    />
                  </button>
                );
              })}
            </div>

            <ZoneTagline ref={taglineRef} zones={lesson.zones} />

            <AcademyStageJourney
              lesson={lesson}
              currentZone={zone}
              completedZones={completedZones}
              onSelectZone={(zId) => enterZone(zId)}
              onHoverZone={(zId) => taglineRef.current?.setZoneId(zId)}
              variant="full"
            />
          </div>
        </div>
      ) : (
        /* B–E. Active Learning Destination inside the Lesson */
        <div className="relative z-10 mx-auto max-w-[1180px] space-y-7 px-5 pb-16 pt-6 md:px-10">
          {/* Persistent Compact Stage Adventure Trail */}
          <AcademyStageJourney
            lesson={lesson}
            currentZone={zone}
            completedZones={completedZones}
            onSelectZone={(zId) => enterZone(zId)}
            variant="compact"
          />

          {zone === 'vocab' && (
            <Suspense
              fallback={
                <SceneLoadingState
                  compact
                  zh="词汇屋"
                  pinyin="Cíhuì wū"
                  en="Opening Vocabulary Pavilion…"
                />
              }
            >
              <VocabularyHouse
                lesson={lesson}
                muted={muted}
                masteredVocab={masteredVocab}
                isCompleted={completedZones.includes(`${lesson.id}:vocab`)}
                onZoneComplete={() => onZoneComplete?.(`${lesson.id}:vocab`)}
                onToggleMastered={onToggleMastered}
                onGoDialogue={() => enterZone('dialogue')}
              />
            </Suspense>
          )}

          {zone === 'dialogue' && (
            <Suspense
              fallback={
                <SceneLoadingState
                  compact
                  zh="对话亭"
                  pinyin="Duìhuà tíng"
                  en="Opening Dialogue Pavilion…"
                />
              }
            >
              <DialoguePavilion
                lesson={lesson}
                muted={muted}
                onZoneComplete={() => onZoneComplete?.(`${lesson.id}:dialogue`)}
                onMistake={onMistake}
                onGoGrammar={() => enterZone('grammar')}
              />
            </Suspense>
          )}

          {zone === 'grammar' && (
            <Suspense
              fallback={
                <SceneLoadingState
                  compact
                  zh="语法园"
                  pinyin="Yǔfǎ yuán"
                  en="Opening Grammar Garden…"
                />
              }
            >
              <GrammarGarden
                lesson={lesson}
                muted={muted}
                isCompleted={completedZones.includes(`${lesson.id}:grammar`)}
                onZoneComplete={() => onZoneComplete?.(`${lesson.id}:grammar`)}
                onGoPractice={() => enterZone(isLesson6 ? 'story-3d' : 'practice')}
                nextLabelEn={isLesson6 ? 'Next: 3D Experience' : 'Next: Practice'}
                nextLabelZh={isLesson6 ? '立体街景' : '练习庭'}
                nextLabelPinyin={isLesson6 ? 'Lìtǐ jiējǐng' : 'Liànxí tíng'}
              />
            </Suspense>
          )}

          {zone === 'practice' && (
            <Suspense
              fallback={
                <SceneLoadingState
                  compact
                  zh="练习庭"
                  pinyin="Liànxí tíng"
                  en="Opening Practice Courtyard…"
                />
              }
            >
              <PracticeCourtyard
                lesson={lesson}
                muted={muted}
                initialGame={practiceLaunch.game}
                initialMissionIndex={practiceLaunch.missionIndex}
                mistakeCount={mistakeCount}
                onMistake={onMistake}
                onOpenMistakes={onOpenMistakes}
                onScoreSaved={() => {
                  onScoreSaved?.();
                  onZoneComplete?.(`${lesson.id}:practice`);
                }}
                onReturnIntro={() => enterZone('intro')}
                onLaunch3DStory={
                  isLesson6
                    ? () => {
                        stopSpeech();
                        playChime('enter', muted);
                        setL6StoryActive(true);
                      }
                    : undefined
                }
              />
            </Suspense>
          )}

          {/* Connected Bottom Adventure Switcher */}
          <div className="pt-6">
            <AcademyStageJourney
              lesson={lesson}
              currentZone={zone}
              completedZones={completedZones}
              onSelectZone={(zId) => enterZone(zId)}
              variant="compact"
            />
          </div>
        </div>
      )}

      {/* Interactive Lantern Vocabulary Challenge Modal */}
      {showLanternModal && (
        <LanternChallengeModal
          items={lesson.vocabulary}
          lessonTitleZh={lesson.titleZh}
          lessonTitlePinyin={lesson.titlePinyin}
          accent={isLesson6 ? 'imperial' : 'jade'}
          muted={muted}
          onClose={() => setShowLanternModal(false)}
        />
      )}
    </section>
  );
};
