import React from 'react';
import {
  X,
  Compass,
  Check,
  ChevronRight,
  Maximize2,
} from 'lucide-react';
import {
  AdventureState,
  LessonId,
  getLessonCompletionSummary,
} from '../../data/adventureState';
import { GameScoresMap } from '../../data/games';
import { LessonZoneId } from '../../data/lessonWorlds';
import { MainDestinationId } from '../../data/destinations';
import {
  TRAINING_JOURNEY_LOCATIONS,
  TrainingJourneyLocationId,
  getTrainingWorldSummary,
} from '../../data/trainingWorldState';
import { TrainingWorldSaveState } from '../../data/trainingWorldTypes';
import { playChime } from '../../utils/audio';
import { TrainingLandmarkIcon } from './TrainingLandmarkIcon';
import { TravelerMascot } from './TravelerMascot';

type AppRoute = 'entrance' | 'map' | MainDestinationId;
export type MapViewMode = 'realm' | 'academy' | 'training-world' | 'lesson-5' | 'lesson-6';

interface JourneySidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  route: AppRoute;
  activeLessonId: LessonId | null;
  activeLessonZone: LessonZoneId;
  activeTrainingActivity: TrainingJourneyLocationId | null;
  activeView: MapViewMode;
  onChangeView: (view: MapViewMode) => void;
  adventure: AdventureState;
  masteredVocab: string[];
  scores: GameScoresMap;
  trainingState: TrainingWorldSaveState;
  totalStars: number;
  totalXP: number;
  muted: boolean;
  onNavigate: (nextRoute: AppRoute) => void;
  onJumpLesson: (lessonId: LessonId, zone?: LessonZoneId) => void;
  onJumpTrainingActivity: (activityId: TrainingJourneyLocationId) => void;
  onOpenFullMap: () => void;
}

interface LessonStageNode {
  id: Exclude<LessonZoneId, 'intro'>;
  labelZh: string;
  labelEn: string;
  icon: string;
  desc: string;
}

const L5_STAGES: LessonStageNode[] = [
  {
    id: 'vocab',
    labelZh: '词汇探索',
    labelEn: 'Vocabulary',
    icon: '📖',
    desc: 'Audio & Flashcards',
  },
  {
    id: 'dialogue',
    labelZh: '课文对话',
    labelEn: 'Dialogues',
    icon: '💬',
    desc: 'Texts & Roleplay',
  },
  {
    id: 'grammar',
    labelZh: '语法花园',
    labelEn: 'Grammar',
    icon: '📐',
    desc: 'Sentence Patterns',
  },
  {
    id: 'practice',
    labelZh: '演练挑战',
    labelEn: 'Practice',
    icon: '🎯',
    desc: 'Mini-Games & Quizzes',
  },
];

const L6_STAGES: LessonStageNode[] = [
  L5_STAGES[0],
  L5_STAGES[1],
  L5_STAGES[2],
  {
    id: 'story-3d',
    labelZh: '立体街景',
    labelEn: '3D Experience',
    icon: '🧊',
    desc: 'Interactive 3D Street',
  },
  L5_STAGES[3],
];

export const JourneySidebar: React.FC<JourneySidebarProps> = ({
  isOpen,
  onToggle,
  route,
  activeLessonId,
  activeLessonZone,
  activeTrainingActivity,
  activeView,
  onChangeView,
  adventure,
  masteredVocab,
  scores,
  trainingState,
  totalStars,
  totalXP,
  muted,
  onNavigate,
  onJumpLesson,
  onJumpTrainingActivity,
  onOpenFullMap,
}) => {
  const l5Summary = getLessonCompletionSummary(
    'lesson-5',
    adventure.completedZones,
    masteredVocab,
    scores
  );
  const l6Summary = getLessonCompletionSummary(
    'lesson-6',
    adventure.completedZones,
    masteredVocab,
    scores
  );
  const twSummary = getTrainingWorldSummary(trainingState, scores);
  const activeTrainingMeta = activeTrainingActivity
    ? TRAINING_JOURNEY_LOCATIONS.find((l) => l.id === activeTrainingActivity) ?? null
    : null;
  const examUnlocked = l5Summary.isComplete && l6Summary.isComplete;

  const currentViewingLesson: LessonId | null =
    activeView === 'lesson-5' ? 'lesson-5' : activeView === 'lesson-6' ? 'lesson-6' : null;
  const viewingSummary =
    currentViewingLesson === 'lesson-5'
      ? l5Summary
      : currentViewingLesson === 'lesson-6'
      ? l6Summary
      : null;

  const isStageCompleted = (
    lessonId: LessonId,
    stageId: Exclude<LessonZoneId, 'intro'>
  ): boolean => {
    const summary = lessonId === 'lesson-5' ? l5Summary : l6Summary;
    switch (stageId) {
      case 'vocab':
        return summary.vocabDone;
      case 'dialogue':
        return summary.dialogueDone;
      case 'grammar':
        return summary.grammarDone;
      case 'story-3d':
        return Boolean(summary.story3dDone);
      case 'practice':
        return summary.practiceDone;
    }
  };

  const viewingStages =
    currentViewingLesson === 'lesson-6' ? L6_STAGES : L5_STAGES;
  const totalViewingStages = viewingSummary
    ? viewingSummary.totalCorePavilions
    : viewingStages.length;
  const completedStagesCount = viewingSummary ? viewingSummary.completedCount : 0;

  return (
    <>
      {/* 1. COLLAPSED STATE: Tactical Folded Map Floating Control */}
      {!isOpen && (
        <aside
          aria-label="Toggle Adventure Journey Map"
          className="fixed bottom-4 left-4 z-40 transition-all duration-300 sm:bottom-5 sm:left-5"
        >
          <button
            type="button"
            onClick={() => {
              playChime('select', muted);
              onToggle();
            }}
            aria-label="Open interactive learning journey companion map"
            className="group relative flex items-center gap-3 overflow-hidden rounded-2xl border-2 border-[#8F2028] bg-[#EFE3C8] px-3.5 py-2.5 shadow-[0_12px_32px_rgba(0,0,0,0.65)] transition-all duration-200 hover:-translate-y-1 hover:border-[#D5A34A] hover:shadow-[0_16px_40px_rgba(213,163,74,0.35)]"
            style={{
              backgroundImage:
                'linear-gradient(135deg, #F7EFE1 0%, #EFE3C8 40%, #DECBA2 100%)',
            }}
          >
            {/* Parchment Fold Crease Simulation */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-12 w-[1px] bg-[#B0996E]/50 shadow-[1px_0_2px_rgba(255,255,255,0.4)]"
            />

            {/* Mascot Avatar with Straw Hat */}
            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#8F2028]/80 bg-[#F5ECDB] shadow-inner transition-transform group-hover:scale-105">
              <TravelerMascot size="xs" animated={true} />
            </div>

            {/* Map Label, Location Indicator & Mini Rewards */}
            <div className="flex flex-col items-start text-left">
              <div className="flex items-center gap-1.5">
                <span className="font-serif text-sm font-bold leading-none text-[#29231F]">
                  寻宝历险
                </span>
                <span className="text-[10px] font-semibold text-[#8F5B1F]">
                  Journey Map
                </span>
              </div>

              <div className="mt-1 flex items-center gap-1.5">
                <div className="flex items-center gap-1 rounded bg-[#8F2028]/10 px-2 py-0.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#8F2028] animate-pulse" />
                  <span className="font-display text-[10px] font-bold text-[#8F2028] tracking-tight">
                    {activeLessonId === 'lesson-5'
                      ? `L5 · ${activeLessonZone.toUpperCase()}`
                      : activeLessonId === 'lesson-6'
                      ? `L6 · ${activeLessonZone.toUpperCase()}`
                      : route === 'academy'
                      ? 'Academy · 书院'
                      : route === 'training-world'
                      ? activeTrainingMeta
                        ? `TW · ${activeTrainingMeta.shortLabel}`
                        : 'Training · 演练'
                      : route === 'adventure-gate'
                      ? 'Exam Gate · 终试'
                      : 'City Map · 城市'}
                  </span>
                </div>
                <span className="tabular-nums text-[10px] font-bold text-[#7A5214]">
                  ⭐ {totalStars}
                </span>
              </div>
            </div>

            {/* Corner Decorative Ribbon */}
            <div
              aria-hidden="true"
              className="absolute -right-6 -top-6 h-12 w-12 rotate-45 bg-[#D5A34A]/25"
            />
          </button>
        </aside>
      )}

      {/* 2. EXPANDED STATE: Compact Right Side Panel (Desktop) / Bottom Sheet (Mobile) */}
      {isOpen && (
        <>
          {/* Mobile Backdrop (click to collapse) */}
          <div
            className="fixed inset-0 z-30 bg-black/45 backdrop-blur-[2px] md:hidden animate-fade-in"
            onClick={onToggle}
            aria-hidden="true"
          />

          <aside
            aria-label="Learning Journey Companion Sidebar"
            className="fixed inset-x-0 bottom-0 z-40 flex h-[64vh] max-h-[540px] flex-col rounded-t-3xl border-t-4 border-[#8F2028] bg-[#F2E5CB] shadow-[0_-14px_45px_rgba(0,0,0,0.65)] animate-slide-up md:inset-x-auto md:top-16 md:bottom-0 md:right-0 md:h-[calc(100vh-4rem)] md:max-h-none md:w-[320px] xl:w-[340px] md:rounded-none md:border-t-0 md:border-l-4 md:shadow-[-10px_0_32px_rgba(0,0,0,0.45)] md:animate-slide-left"
            style={{
              backgroundImage: `
                radial-gradient(circle at 10% 10%, rgba(213, 163, 74, 0.25) 0%, transparent 40%),
                radial-gradient(circle at 90% 90%, rgba(143, 32, 40, 0.16) 0%, transparent 50%),
                linear-gradient(135deg, #FAF2E2 0%, #F2E5CB 45%, #E3D1AC 100%)
              `,
            }}
          >
            {/* Mobile Sheet Drag Handle */}
            <div className="relative z-10 flex shrink-0 justify-center pt-2 md:hidden" aria-hidden="true">
              <span className="h-1 w-10 rounded-full bg-[#8F2028]/30" />
            </div>

            {/* Painted Backdrop Hill Accents */}
            <div
              className="pointer-events-none absolute inset-0 overflow-hidden opacity-20"
              aria-hidden="true"
            >
              <div className="absolute -left-10 top-20 h-40 w-64 rounded-full bg-[#52796F]/35 blur-xl" />
              <div className="absolute -right-10 bottom-24 h-48 w-64 rounded-full bg-[#3D5A80]/25 blur-xl" />
            </div>

            {/* Top Header Bar */}
            <div className="relative z-10 flex shrink-0 items-center justify-between gap-2 border-b-2 border-[#8F2028]/20 bg-[#E6D4B2]/80 px-3.5 py-2.5 backdrop-blur-sm">
              <div className="flex min-w-0 items-center gap-2">
                <TravelerMascot size="xs" animated={true} />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate font-serif text-sm font-bold text-[#29231F]">
                      寻宝历险图
                    </span>
                    <span className="hidden text-[10px] font-semibold text-[#8F5B1F] sm:inline">
                      Journey Map
                    </span>
                  </div>
                </div>
              </div>

              {/* Prominent Expand Map + Collapse Controls */}
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    playChime('select', muted);
                    onOpenFullMap();
                  }}
                  aria-label="Expand full illustrated treasure map"
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#8F2028] bg-[#8F2028] px-2.5 text-[11px] font-bold text-[#F1E5CC] shadow-sm transition-all hover:bg-[#A92831]"
                >
                  <Maximize2 className="h-3.5 w-3.5 text-[#E5C17B]" />
                  <span>Expand Map</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playChime('select', muted);
                    onToggle();
                  }}
                  aria-label="Collapse journey sidebar"
                  title="Collapse sidebar"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#8F2028]/40 bg-[#FAF2E2] text-[#8F2028] shadow-sm transition-colors hover:bg-[#8F2028] hover:text-[#FAF2E2]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Compact Live Rewards Bar (Stars & XP from single source of truth) */}
            <div
              className="relative z-10 flex shrink-0 items-center justify-between gap-2 border-b border-[#8F2028]/15 bg-[#EFE2C6]/90 px-3.5 py-2"
              aria-label="Current rewards"
            >
              <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#D5A34A]/60 bg-[#FAF4E8] px-2.5 py-1 shadow-sm">
                <span aria-hidden="true" className="text-sm leading-none">⭐</span>
                <span className="tabular-nums text-xs font-extrabold text-[#29231F]">
                  {totalStars}
                </span>
                <span className="text-[10px] font-bold text-[#8F5B1F]">
                  {totalStars === 1 ? 'Star' : 'Stars'}
                </span>
              </div>

              <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#D5A34A]/60 bg-[#FAF4E8] px-2.5 py-1 shadow-sm">
                <span aria-hidden="true" className="text-sm leading-none">✨</span>
                <span className="tabular-nums text-xs font-extrabold text-[#29231F]">
                  {totalXP}
                </span>
                <span className="text-[10px] font-bold text-[#8F5B1F]">XP</span>
              </div>
            </div>

            {/* Quick Context Breadcrumb Switcher */}
            <div className="relative z-10 flex shrink-0 items-center gap-1 border-b border-[#8F2028]/20 bg-[#F4E9D5]/90 px-2.5 py-1.5 text-[10px] font-bold">
              {(
                [
                  { id: 'realm', label: 'Realm' },
                  { id: 'academy', label: 'Academy' },
                  { id: 'training-world', label: 'Training' },
                  { id: 'lesson-5', label: 'L5' },
                  { id: 'lesson-6', label: 'L6' },
                ] as { id: MapViewMode; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    playChime('select', muted);
                    onChangeView(tab.id);
                  }}
                  className={`flex-1 rounded-md px-1.5 py-1 text-center whitespace-nowrap transition-all ${
                    activeView === tab.id
                      ? 'bg-[#8F2028] text-[#F1E5CC] shadow'
                      : 'text-[#29231F] hover:bg-[#E6D4B2]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Scrollable Trail Body */}
            <div className="adventure-scroll relative z-10 flex-1 overflow-y-auto px-3.5 py-3.5">
              {/* ======================================================== */}
              {/* CONTEXT A: INDIVIDUAL LESSON (All 4 Core Stages Always Visible) */}
              {/* ======================================================== */}
              {(activeView === 'lesson-5' || activeView === 'lesson-6') && currentViewingLesson && viewingSummary && (
                <div className="relative">
                  {/* Lesson Title Header + Progress + Quick Hub Link */}
                  <div className="mb-2 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="block truncate font-serif text-base font-bold text-[#29231F]">
                        {activeView === 'lesson-5'
                          ? '第五课 · 今天我休息'
                          : '第六课 · 你的手机号是多少？'}
                      </span>
                      <div className="mt-0.5 flex items-center gap-2 text-[10px] font-bold">
                        <span className="text-[#8F5B1F]">
                          {activeView === 'lesson-5' ? 'Lesson 5' : 'Lesson 6'}
                        </span>
                        <span className="text-[#8F2028]/40">·</span>
                        <span
                          className={`tabular-nums ${
                            viewingSummary.isComplete ? 'text-[#2D6A4F]' : 'text-[#8F2028]'
                          }`}
                        >
                          {completedStagesCount}/{totalViewingStages} Complete
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        playChime('enter', muted);
                        onJumpLesson(currentViewingLesson, 'intro');
                      }}
                      className={`shrink-0 rounded-md border px-2 py-1 text-[10px] font-bold transition-colors ${
                        activeLessonId === currentViewingLesson && activeLessonZone === 'intro'
                          ? 'border-[#8F2028] bg-[#8F2028] text-[#F1E5CC]'
                          : 'border-[#8F2028]/35 bg-[#FAF4E8] text-[#8F2028] hover:bg-white'
                      }`}
                    >
                      Hub
                    </button>
                  </div>

                  {/* Winding Adventure Route Container — extra top padding keeps panda bubble visible */}
                  <div className="relative pt-7 pl-2 pr-1">
                    {/* Organic Winding SVG Walking Trail */}
                    <div
                      className="pointer-events-none absolute left-[31px] top-12 bottom-10 w-6 -translate-x-1/2"
                      aria-hidden="true"
                    >
                      <svg
                        className="h-full w-full"
                        viewBox="0 0 24 300"
                        preserveAspectRatio="none"
                      >
                        {/* Base stepping stone trail */}
                        <path
                          d="M 12 0 Q 20 50 12 100 T 12 200 T 12 300"
                          stroke="#C8B080"
                          strokeWidth="6"
                          strokeDasharray="4 6"
                          fill="none"
                        />
                        {/* Illuminated progress trail proportional to completed stages */}
                        <path
                          d="M 12 0 Q 20 50 12 100 T 12 200 T 12 300"
                          stroke={viewingSummary.isComplete ? '#2D6A4F' : '#D5A34A'}
                          strokeWidth="3"
                          fill="none"
                          pathLength={totalViewingStages}
                          strokeDasharray={`${Math.max(0, completedStagesCount)} ${totalViewingStages}`}
                          className="transition-all duration-500"
                        />
                      </svg>
                    </div>

                    {/* Sequential Core Learning Stages — Always Visible */}
                    <div className="relative z-10 space-y-3">
                      {viewingStages.map((stage) => {
                        const isCurrent =
                          activeLessonId === currentViewingLesson &&
                          activeLessonZone === stage.id;
                        const isCompleted = isStageCompleted(currentViewingLesson, stage.id);

                        return (
                          <div
                            key={stage.id}
                            className="relative flex items-center gap-2.5"
                          >
                            {/* Stop Landmark Circle */}
                            <button
                              type="button"
                              onClick={() => {
                                playChime('select', muted);
                                onJumpLesson(currentViewingLesson, stage.id);
                              }}
                              aria-label={`Jump to ${stage.labelEn} (${stage.labelZh})${
                                isCompleted ? ' — Completed' : isCurrent ? ' — Current' : ' — Upcoming'
                              }`}
                              className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 transition-all duration-200 hover:scale-105 shadow-sm ${
                                isCurrent
                                  ? 'border-[#8F2028] bg-[#FAF2E2] ring-4 ring-[#8F2028]/25 scale-105'
                                  : isCompleted
                                  ? 'border-[#2D6A4F] bg-[#EDF6F1] text-[#2D6A4F]'
                                  : 'border-[#8F2028]/30 bg-[#E8DAC0] text-[#29231F]/70 hover:bg-white'
                              }`}
                            >
                              <span className="text-lg">{stage.icon}</span>

                              {/* Completed Green Checkmark Seal — always visible when complete */}
                              {isCompleted && (
                                <span
                                  className={`absolute -right-1.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#FAF2E2] bg-[#2D6A4F] text-white shadow ${
                                    isCurrent ? '-bottom-1.5' : '-top-1.5'
                                  }`}
                                  title={`${stage.labelEn} Complete`}
                                >
                                  <Check className="h-3 w-3 stroke-[3]" />
                                </span>
                              )}

                              {/* Panda Traveler Marker on Current Stage */}
                              {isCurrent && (
                                <div className="pointer-events-none absolute -top-9 left-1/2 z-20 -translate-x-1/2">
                                  <TravelerMascot
                                    size="xs"
                                    animated={true}
                                    showBubble={true}
                                    bubbleText="Here!"
                                  />
                                </div>
                              )}
                            </button>

                            {/* Stage Label & Status Card */}
                            <button
                              type="button"
                              onClick={() => {
                                playChime('select', muted);
                                onJumpLesson(currentViewingLesson, stage.id);
                              }}
                              className={`flex-1 rounded-xl border px-3 py-2 text-left transition-all hover:bg-white ${
                                isCurrent
                                  ? 'border-[#8F2028] bg-white shadow-md'
                                  : isCompleted
                                  ? 'border-[#2D6A4F]/50 bg-[#F3FAF6]'
                                  : 'border-[#8F2028]/25 bg-[#EFE3C8]/75 hover:border-[#8F2028]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1.5">
                                <span className="font-serif text-sm font-bold leading-tight text-[#29231F]">
                                  {stage.labelEn}
                                </span>
                                <span
                                  className={`inline-flex shrink-0 items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                                    isCompleted
                                      ? 'bg-[#2D6A4F]/15 text-[#2D6A4F]'
                                      : isCurrent
                                      ? 'bg-[#8F2028]/12 text-[#8F2028]'
                                      : 'bg-[#8F5B1F]/10 text-[#8F5B1F]'
                                  }`}
                                >
                                  {isCompleted ? (
                                    <>
                                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                                      <span>Complete</span>
                                    </>
                                  ) : isCurrent ? (
                                    <span>Current</span>
                                  ) : (
                                    <span>Upcoming</span>
                                  )}
                                </span>
                              </div>
                              <div className="mt-0.5 flex items-center justify-between gap-2 text-[10px]">
                                <span className="font-medium text-[#8F2028]">
                                  {stage.labelZh}
                                </span>
                                <span className="truncate text-[#29231F]/65">
                                  {isCompleted && isCurrent ? 'Current · ' : ''}
                                  {stage.id === 'vocab'
                                    ? `${viewingSummary.vocabMastered}/${viewingSummary.vocabTotal} words`
                                    : stage.id === 'practice'
                                    ? `⭐ ${viewingSummary.gameStats.stars}/${viewingSummary.gameStats.maxStars}`
                                    : stage.desc}
                                </span>
                              </div>
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    {/* Compact Treasure Chest Capstone */}
                    <div
                      className={`mt-3.5 flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-colors ${
                        viewingSummary.isComplete
                          ? 'border-[#D5A34A] bg-[#FAF4E8] shadow-sm'
                          : 'border-dashed border-[#8F2028]/30 bg-[#E8DAC0]/50'
                      }`}
                    >
                      <span className="text-lg leading-none" aria-hidden="true">
                        {viewingSummary.isComplete ? '🏆' : '🎁'}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-bold text-[#29231F]">
                          {viewingSummary.isComplete
                            ? 'Lesson Seal Unlocked!'
                            : 'Lesson Treasure Chest'}
                        </p>
                        <p className="text-[10px] text-[#8F5B1F]">
                          {viewingSummary.isComplete
                            ? `All ${totalViewingStages} stages completed`
                            : `Complete ${totalViewingStages - completedStagesCount} more ${
                                totalViewingStages - completedStagesCount === 1 ? 'stage' : 'stages'
                              }`}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ======================================================== */}
              {/* CONTEXT B: ACADEMY HUB (Lesson 5 & Lesson 6 Overview) */}
              {/* ======================================================== */}
              {activeView === 'academy' && (
                <div className="space-y-3.5">
                  <div className="text-center">
                    <span className="font-serif text-base font-bold text-[#29231F]">
                      书院双阁历险路
                    </span>
                    <p className="text-[11px] font-bold text-[#8F5B1F]">
                      Academy Courtyards &amp; Lanterns
                    </p>
                  </div>

                  {/* Lesson 5 Card */}
                  <div
                    className={`relative rounded-2xl border-2 p-3.5 transition-all ${
                      activeLessonId === 'lesson-5'
                        ? 'border-[#8F2028] bg-white shadow-lg ring-4 ring-[#8F2028]/20'
                        : l5Summary.isComplete
                        ? 'border-[#2D6A4F]/60 bg-[#F3FAF6]'
                        : 'border-[#8F2028]/40 bg-[#FAF2E2] hover:bg-white'
                    }`}
                  >
                    {activeLessonId === 'lesson-5' && (
                      <div className="pointer-events-none absolute -top-3 right-3 z-10">
                        <TravelerMascot
                          size="xs"
                          animated={true}
                          showBubble={true}
                          bubbleText="Here!"
                        />
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        playChime('enter', muted);
                        onJumpLesson('lesson-5', 'intro');
                      }}
                      className="w-full text-left"
                    >
                      <div className="flex items-center gap-3">
                        <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#8F2028] bg-[#3B5249] text-lg font-bold text-[#E5C17B] shadow-inner">
                          五
                          {l5Summary.isComplete && (
                            <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#2D6A4F] text-white shadow">
                              <Check className="h-2.5 w-2.5 stroke-[3]" />
                            </span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <h4 className="truncate font-serif text-sm font-bold text-[#29231F]">
                            第五课 · 今天我休息
                          </h4>
                          <p className="text-[11px] font-bold text-[#3B5249]">
                            Lesson 5 · Sunlit Courtyard
                          </p>
                        </div>
                      </div>
                      <div className="mt-2.5 flex items-center justify-between text-[11px] font-bold">
                        <span
                          className={
                            l5Summary.isComplete ? 'text-[#2D6A4F]' : 'text-[#8F2028]'
                          }
                        >
                          {l5Summary.completedCount}/{l5Summary.totalCorePavilions} Stages Complete
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-[#8F2028]">
                          Enter <ChevronRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </button>
                  </div>

                  {/* Lesson 6 Card */}
                  <div
                    className={`relative rounded-2xl border-2 p-3.5 transition-all ${
                      activeLessonId === 'lesson-6'
                        ? 'border-[#8F2028] bg-white shadow-lg ring-4 ring-[#8F2028]/20'
                        : l6Summary.isComplete
                        ? 'border-[#2D6A4F]/60 bg-[#F3FAF6]'
                        : 'border-[#8F2028]/40 bg-[#FAF2E2] hover:bg-white'
                    }`}
                  >
                    {activeLessonId === 'lesson-6' && (
                      <div className="pointer-events-none absolute -top-3 right-3 z-10">
                        <TravelerMascot
                          size="xs"
                          animated={true}
                          showBubble={true}
                          bubbleText="Here!"
                        />
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        playChime('enter', muted);
                        onJumpLesson('lesson-6', 'intro');
                      }}
                      className="w-full text-left"
                    >
                      <div className="flex items-center gap-3">
                        <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#8F2028] bg-[#8F2028] text-lg font-bold text-[#F1E5CC] shadow-inner">
                          六
                          {l6Summary.isComplete && (
                            <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#2D6A4F] text-white shadow">
                              <Check className="h-2.5 w-2.5 stroke-[3]" />
                            </span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <h4 className="truncate font-serif text-sm font-bold text-[#29231F]">
                            第六课 · 你的手机号是多少？
                          </h4>
                          <p className="text-[11px] font-bold text-[#8F2028]">
                            Lesson 6 · Lantern Street
                          </p>
                        </div>
                      </div>
                      <div className="mt-2.5 flex items-center justify-between text-[11px] font-bold">
                        <span
                          className={
                            l6Summary.isComplete ? 'text-[#2D6A4F]' : 'text-[#8F2028]'
                          }
                        >
                          {l6Summary.completedCount}/{l6Summary.totalCorePavilions} Stages Complete
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-[#8F2028]">
                          Enter <ChevronRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </button>
                  </div>
                </div>
              )}

              {/* ======================================================== */}
              {/* CONTEXT D: TRAINING WORLD (6 Discoverable Locations) */}
              {/* ======================================================== */}
              {activeView === 'training-world' && (
                <div className="relative">
                  <div className="mb-2 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="block truncate font-serif text-base font-bold text-[#29231F]">
                        演练天地 · Training World
                      </span>
                      <div className="mt-0.5 flex items-center gap-2 text-[10px] font-bold">
                        <span className="text-[#2E4A62]">6 Locations</span>
                        <span className="text-[#8F2028]/40">·</span>
                        <span
                          className={`tabular-nums ${
                            twSummary.completedSignatureCount === twSummary.totalSignatureCount
                              ? 'text-[#2D6A4F]'
                              : 'text-[#8F2028]'
                          }`}
                        >
                          {twSummary.completedSignatureCount}/{twSummary.totalSignatureCount} Games Done
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        playChime('enter', muted);
                        onNavigate('training-world');
                      }}
                      className={`shrink-0 rounded-md border px-2 py-1 text-[10px] font-bold transition-colors ${
                        route === 'training-world' && !activeTrainingActivity
                          ? 'border-[#8F2028] bg-[#8F2028] text-[#F1E5CC]'
                          : 'border-[#8F2028]/35 bg-[#FAF4E8] text-[#8F2028] hover:bg-white'
                      }`}
                    >
                      Hub
                    </button>
                  </div>

                  {/* Winding Trail Connecting All 6 Training World Destinations */}
                  <div className="relative pt-6 pl-1.5 pr-0.5">
                    <div
                      className="pointer-events-none absolute left-[28px] top-10 bottom-8 w-4 -translate-x-1/2"
                      aria-hidden="true"
                    >
                      <svg className="h-full w-full" viewBox="0 0 16 420" preserveAspectRatio="none">
                        <path
                          d="M 8 0 Q 14 60 8 120 T 8 240 T 8 360 T 8 420"
                          stroke="#C8B080"
                          strokeWidth="4"
                          strokeDasharray="4 6"
                          fill="none"
                        />
                      </svg>
                    </div>

                    <div className="relative z-10 space-y-2.5">
                      {TRAINING_JOURNEY_LOCATIONS.map((loc) => {
                        const progress = twSummary.byId[loc.id];
                        const isCurrent =
                          route === 'training-world' && activeTrainingActivity === loc.id;
                        const isCompleted = progress.status === 'completed';
                        const isInProgress = progress.status === 'in-progress';

                        return (
                          <div key={loc.id} className="relative flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                playChime('select', muted);
                                onJumpTrainingActivity(loc.id);
                              }}
                              aria-label={`Open ${loc.en} (${loc.zh}) — ${
                                isCompleted
                                  ? 'Completed'
                                  : isInProgress
                                  ? 'In progress'
                                  : 'Not started'
                              }`}
                              className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 p-1 transition-all duration-200 hover:scale-105 shadow-sm ${
                                loc.accentBg
                              } ${
                                isCurrent
                                  ? 'border-[#8F2028] ring-4 ring-[#8F2028]/25 scale-105'
                                  : isCompleted
                                  ? 'border-[#2D6A4F]'
                                  : isInProgress
                                  ? 'border-[#D5A34A]'
                                  : 'border-[#8F2028]/35'
                              }`}
                            >
                              <TrainingLandmarkIcon id={loc.id} className="h-full w-full" />

                              {isCompleted && (
                                <span
                                  className={`absolute -right-1.5 flex h-4 w-4 items-center justify-center rounded-full border-2 border-[#FAF2E2] bg-[#2D6A4F] text-white shadow ${
                                    isCurrent ? '-bottom-1.5' : '-top-1.5'
                                  }`}
                                >
                                  <Check className="h-2.5 w-2.5 stroke-[3]" />
                                </span>
                              )}

                              {!isCompleted && isInProgress && (
                                <span
                                  className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-[#FAF2E2] bg-[#D5A34A] shadow"
                                  aria-hidden="true"
                                />
                              )}

                              {isCurrent && (
                                <div className="pointer-events-none absolute -top-9 left-1/2 z-20 -translate-x-1/2">
                                  <TravelerMascot
                                    size="xs"
                                    animated={true}
                                    showBubble={true}
                                    bubbleText="Here!"
                                  />
                                </div>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                playChime('select', muted);
                                onJumpTrainingActivity(loc.id);
                              }}
                              className={`flex-1 min-w-0 rounded-xl border px-2.5 py-2 text-left transition-all hover:bg-white ${
                                isCurrent
                                  ? 'border-[#8F2028] bg-white shadow-md'
                                  : isCompleted
                                  ? 'border-[#2D6A4F]/50 bg-[#F3FAF6]'
                                  : isInProgress
                                  ? 'border-[#D5A34A]/65 bg-[#FFF9ED]'
                                  : 'border-[#8F2028]/25 bg-[#EFE3C8]/75 hover:border-[#8F2028]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="truncate font-serif text-[13px] font-bold leading-tight text-[#29231F]">
                                  {loc.en}
                                </span>
                                <span
                                  className={`inline-flex shrink-0 items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider ${
                                    isCompleted
                                      ? 'bg-[#2D6A4F]/15 text-[#2D6A4F]'
                                      : isInProgress
                                      ? 'bg-[#D5A34A]/25 text-[#8F5B1F]'
                                      : 'bg-[#8F5B1F]/10 text-[#6F5230]'
                                  }`}
                                >
                                  {isCompleted ? (
                                    <>
                                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                                      <span>Done</span>
                                    </>
                                  ) : isInProgress ? (
                                    <span>Active</span>
                                  ) : (
                                    <span>New</span>
                                  )}
                                </span>
                              </div>
                              <div className="mt-0.5 flex items-center justify-between gap-1.5 text-[10px]">
                                <span className={`truncate font-medium ${loc.accentText}`}>
                                  {loc.zh}
                                </span>
                                <span className="shrink-0 text-[9px] font-semibold text-[#29231F]/65 tabular-nums">
                                  {progress.meta}
                                </span>
                              </div>
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    <p className="mt-3 rounded-lg border border-dashed border-[#8F5B1F]/35 bg-[#FAF4E8]/80 px-2.5 py-2 text-[9px] leading-relaxed text-[#5C4426]">
                      Progress saves automatically.
                    </p>
                  </div>
                </div>
              )}

              {/* ======================================================== */}
              {/* CONTEXT C: MAIN REALM (Academy, Training, Final Journey) */}
              {/* ======================================================== */}
              {activeView === 'realm' && (
                <div className="space-y-3">
                  <div className="text-center">
                    <span className="font-serif text-base font-bold text-[#29231F]">
                      中国之旅三大境界
                    </span>
                    <p className="text-[11px] font-bold text-[#8F5B1F]">
                      Main Mandarin Realm
                    </p>
                  </div>

                  {/* 1. Chinese Academy */}
                  <button
                    type="button"
                    onClick={() => {
                      playChime('select', muted);
                      onNavigate('academy');
                    }}
                    className={`w-full rounded-2xl border-2 p-3.5 text-left transition-all ${
                      route === 'academy'
                        ? 'border-[#8F2028] bg-white shadow-lg ring-4 ring-[#8F2028]/20'
                        : 'border-[#8F2028]/40 bg-[#FAF2E2] hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#8F2028] bg-[#3B5249] text-xl shadow-inner">
                        🏫
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="font-serif text-sm font-bold text-[#29231F]">
                          中国书院
                        </h4>
                        <p className="text-xs font-bold text-[#3B5249]">
                          Chinese Academy
                        </p>
                        <p className="text-[10px] text-[#29231F]/70">
                          L5: {l5Summary.completedCount}/{l5Summary.totalCorePavilions} · L6: {l6Summary.completedCount}/{l6Summary.totalCorePavilions} Complete
                        </p>
                      </div>
                    </div>
                  </button>

                  {/* 2. Training World */}
                  <div
                    className={`w-full rounded-2xl border-2 p-3.5 transition-all ${
                      route === 'training-world'
                        ? 'border-[#8F2028] bg-white shadow-lg ring-4 ring-[#8F2028]/20'
                        : 'border-[#8F2028]/40 bg-[#FAF2E2] hover:bg-white'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        playChime('select', muted);
                        onNavigate('training-world');
                      }}
                      className="flex w-full items-center gap-3 text-left"
                    >
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#8F2028] bg-[#2E4A62] text-xl shadow-inner">
                        🏮
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="font-serif text-sm font-bold text-[#29231F]">
                          演练天地
                        </h4>
                        <p className="text-xs font-bold text-[#2E4A62]">
                          Training World
                        </p>
                        <p className="text-[10px] text-[#29231F]/70 tabular-nums">
                          {twSummary.completedSignatureCount}/5 Games Complete · + Atelier
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playChime('select', muted);
                        onChangeView('training-world');
                      }}
                      className="mt-2.5 inline-flex w-full items-center justify-between rounded-lg border border-[#2E4A62]/30 bg-[#2E4A62]/8 px-2.5 py-1.5 text-[10px] font-bold text-[#2E4A62] transition-colors hover:bg-[#2E4A62] hover:text-[#F1E5CC]"
                    >
                      <span>View 6 Activities</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* 3. Final China Journey */}
                  <button
                    type="button"
                    onClick={() => {
                      if (!examUnlocked) return;
                      playChime('select', muted);
                      onNavigate('adventure-gate');
                    }}
                    disabled={!examUnlocked}
                    className={`w-full rounded-2xl border-2 p-3.5 text-left transition-all ${
                      route === 'adventure-gate'
                        ? 'border-[#8F2028] bg-white shadow-lg ring-4 ring-[#8F2028]/20'
                        : !examUnlocked
                        ? 'cursor-not-allowed border-[#29231F]/20 bg-[#E8DEC7]/60 opacity-75'
                        : 'border-[#8F2028]/40 bg-[#FAF2E2] hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#8F2028] bg-[#8F2028] text-xl shadow-inner">
                        {examUnlocked ? '🐉' : '🔒'}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="font-serif text-sm font-bold text-[#29231F]">
                          冒险之门
                        </h4>
                        <p className="text-xs font-bold text-[#8F2028]">
                          Final China Journey
                        </p>
                        <p className="text-[10px] text-[#29231F]/70">
                          {examUnlocked ? 'Exam Unlocked!' : 'Requires L5 & L6 Complete'}
                        </p>
                      </div>
                    </div>
                  </button>
                </div>
              )}
            </div>

            {/* Bottom Footer Bar */}
            <div className="relative z-10 flex shrink-0 items-center justify-between border-t-2 border-[#8F2028]/20 bg-[#E6D4B2]/80 px-3.5 py-2.5 backdrop-blur-sm">
              <button
                type="button"
                onClick={() => {
                  playChime('select', muted);
                  onNavigate('map');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#8F2028] hover:underline"
              >
                <Compass className="h-4 w-4" />
                <span>Return to City</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playChime('select', muted);
                  onToggle();
                }}
                className="rounded-xl bg-[#8F2028] px-3.5 py-1.5 text-xs font-bold text-[#F1E5CC] shadow hover:bg-[#A92831] transition-transform hover:scale-105"
              >
                Collapse
              </button>
            </div>
          </aside>
        </>
      )}
    </>
  );
};
