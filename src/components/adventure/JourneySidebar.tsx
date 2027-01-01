import React, { useState, useEffect } from 'react';
import {
  X,
  Compass,
  Check,
  Lock,
  Sparkles,
  ChevronRight,
  Maximize2,
  Award,
  BookOpen,
  Volume2,
} from 'lucide-react';
import {
  AdventureState,
  LessonId,
  getLessonCompletionSummary,
} from '../../data/adventureState';
import { GameScoresMap, loadGameScores } from '../../data/games';
import { LessonZoneId } from '../../data/lessonWorlds';
import { MainDestinationId } from '../../data/destinations';
import { playChime } from '../../utils/audio';
import { TravelerMascot } from './TravelerMascot';

type AppRoute = 'entrance' | 'map' | MainDestinationId;
type SidebarViewMode = 'realm' | 'academy' | 'lesson-5' | 'lesson-6';

interface JourneySidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  route: AppRoute;
  activeLessonId: LessonId | null;
  activeLessonZone: LessonZoneId;
  adventure: AdventureState;
  masteredVocab: string[];
  muted: boolean;
  onNavigate: (nextRoute: AppRoute) => void;
  onJumpLesson: (lessonId: LessonId, zone?: LessonZoneId) => void;
  onOpenFullMap: () => void;
}

interface LessonStageNode {
  id: LessonZoneId | 'treasure';
  labelZh: string;
  labelPinyin: string;
  labelEn: string;
  icon: string;
  desc: string;
}

const LESSON_STAGES: LessonStageNode[] = [
  {
    id: 'intro',
    labelZh: '课程大厅',
    labelPinyin: 'Kèchéng dàtīng',
    labelEn: 'Lesson Hub',
    icon: '⛩️',
    desc: 'Courtyard & Story',
  },
  {
    id: 'vocab',
    labelZh: '词汇探索',
    labelPinyin: 'Cíhuì tànsuǒ',
    labelEn: 'Vocabulary',
    icon: '📖',
    desc: 'Audio & Flashcards',
  },
  {
    id: 'dialogue',
    labelZh: '课文对话',
    labelPinyin: 'Kèwén duìhuà',
    labelEn: 'Dialogues',
    icon: '💬',
    desc: 'Interactive Teahouse',
  },
  {
    id: 'grammar',
    labelZh: '语法花园',
    labelPinyin: 'Yǔfǎ huāyuán',
    labelEn: 'Grammar',
    icon: '📐',
    desc: 'Visual Sentence Blocks',
  },
  {
    id: 'practice',
    labelZh: '演练挑战',
    labelPinyin: 'Yǎnliàn tiǎozhàn',
    labelEn: 'Practice',
    icon: '🎯',
    desc: 'Mini-Games & Quizzes',
  },
  {
    id: 'treasure',
    labelZh: '宝藏宝箱',
    labelPinyin: 'Bǎozàng bǎoxiāng',
    labelEn: 'Treasure Chest',
    icon: '🎁',
    desc: 'Mastery Reward',
  },
];

export const JourneySidebar: React.FC<JourneySidebarProps> = ({
  isOpen,
  onToggle,
  route,
  activeLessonId,
  activeLessonZone,
  adventure,
  masteredVocab,
  muted,
  onNavigate,
  onJumpLesson,
  onOpenFullMap,
}) => {
  // Determine contextual view based on current route and lesson
  const determineContextView = (): SidebarViewMode => {
    if (activeLessonId === 'lesson-5') return 'lesson-5';
    if (activeLessonId === 'lesson-6') return 'lesson-6';
    if (route === 'academy') return 'academy';
    return 'realm';
  };

  const [viewMode, setViewMode] = useState<SidebarViewMode>(determineContextView);

  // Sync viewMode whenever location changes
  useEffect(() => {
    setViewMode(determineContextView());
  }, [route, activeLessonId, activeLessonZone]);

  const scores: GameScoresMap = loadGameScores();
  const l5Summary = getLessonCompletionSummary('lesson-5', adventure.completedZones, masteredVocab, scores);
  const l6Summary = getLessonCompletionSummary('lesson-6', adventure.completedZones, masteredVocab, scores);
  const examUnlocked = l5Summary.isComplete && l6Summary.isComplete;

  const currentViewingLesson =
    viewMode === 'lesson-5' ? 'lesson-5' : viewMode === 'lesson-6' ? 'lesson-6' : null;

  // Completion check helper using true persistent data
  const isStageCompleted = (lessonId: LessonId, zoneId: LessonZoneId | 'treasure'): boolean => {
    if (zoneId === 'intro') return true;
    if (zoneId === 'treasure') {
      const summary = lessonId === 'lesson-5' ? l5Summary : l6Summary;
      return summary.isComplete;
    }
    return adventure.completedZones.includes(`${lessonId}:${zoneId}`);
  };

  const handleStageClick = (stageId: LessonZoneId | 'treasure') => {
    playChime('select', muted);
    if (!currentViewingLesson) return;

    if (stageId === 'treasure') {
      // If treasure is clicked, jump to practice or show congrats
      onJumpLesson(currentViewingLesson, 'practice');
    } else {
      onJumpLesson(currentViewingLesson, stageId);
    }
  };

  return (
    <>
      {/* 1. COLLAPSED STATE: Tactical Folded Map Floating Control */}
      {!isOpen && (
        <aside
          aria-label="Toggle Adventure Journey Map"
          className="fixed bottom-5 left-5 z-40 transition-all duration-300"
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

            {/* Map Label and Location Indicator */}
            <div className="flex flex-col items-start text-left">
              <div className="flex items-center gap-1.5">
                <span className="font-serif text-sm font-bold leading-none text-[#29231F]">
                  寻宝历险
                </span>
                <span className="text-[10px] font-semibold text-[#8F5B1F]">
                  Journey Map
                </span>
              </div>

              {/* Precise Current Location Tag */}
              <div className="mt-1 flex items-center gap-1 rounded bg-[#8F2028]/10 px-2 py-0.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[#8F2028] animate-pulse" />
                <span className="font-display text-[10px] font-bold text-[#8F2028] tracking-tight">
                  {activeLessonId === 'lesson-5'
                    ? `L5 · ${activeLessonZone.toUpperCase()}`
                    : activeLessonId === 'lesson-6'
                    ? `L6 · ${activeLessonZone.toUpperCase()}`
                    : route === 'academy'
                    ? 'Academy · 书院'
                    : route === 'training-world'
                    ? 'Training · 演练'
                    : route === 'adventure-gate'
                    ? 'Exam Gate · 终试'
                    : 'City Map · 城市'}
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

      {/* 2. EXPANDED STATE: Interactive Journey Sidebar Drawer */}
      {isOpen && (
        <>
          {/* Mobile Backdrop (click to collapse) */}
          <div
            className="fixed inset-0 z-40 bg-black/45 backdrop-blur-[2px] md:hidden animate-fade-in"
            onClick={onToggle}
            aria-hidden="true"
          />

          <aside
            aria-label="Learning Journey Companion Sidebar"
            className="fixed top-0 right-0 z-40 flex h-full w-[330px] sm:w-[370px] flex-col border-l-4 border-[#8F2028] bg-[#F2E5CB] shadow-[-14px_0_45px_rgba(0,0,0,0.65)] transition-transform duration-300 animate-slide-left"
            style={{
              backgroundImage: `
                radial-gradient(circle at 10% 10%, rgba(213, 163, 74, 0.25) 0%, transparent 40%),
                radial-gradient(circle at 90% 90%, rgba(143, 32, 40, 0.16) 0%, transparent 50%),
                linear-gradient(135deg, #FAF2E2 0%, #F2E5CB 45%, #E3D1AC 100%)
              `,
            }}
          >
            {/* Painted Backdrop Hill Accents */}
            <div
              className="pointer-events-none absolute inset-0 overflow-hidden opacity-20"
              aria-hidden="true"
            >
              <div className="absolute -left-10 top-20 h-40 w-64 rounded-full bg-[#52796F]/35 blur-xl" />
              <div className="absolute -right-10 bottom-24 h-48 w-64 rounded-full bg-[#3D5A80]/25 blur-xl" />
            </div>

            {/* Top Header Bar */}
            <div className="relative z-10 flex shrink-0 items-center justify-between border-b-2 border-[#8F2028]/25 bg-[#E6D4B2]/80 px-4 py-3 backdrop-blur-sm">
              <div className="flex items-center gap-2.5">
                <TravelerMascot size="xs" animated={true} />
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-serif text-base font-bold text-[#29231F]">
                      寻宝历险图
                    </span>
                    <span className="text-[10px] font-semibold text-[#8F5B1F]">
                      Journey Map
                    </span>
                  </div>
                  <p className="text-[9px] font-bold text-[#8F2028] tracking-wider uppercase">
                    Your Path to the Treasure
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {/* Full World Map Button */}
                <button
                  type="button"
                  onClick={() => {
                    playChime('select', muted);
                    onOpenFullMap();
                  }}
                  title="Open full panoramic world map"
                  aria-label="Open full panoramic world map"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#8F2028]/40 bg-[#FAF2E2] text-[#8F2028] shadow transition-colors hover:bg-[#8F2028] hover:text-[#FAF2E2]"
                >
                  <Maximize2 className="h-4 w-4" />
                </button>

                {/* Close / Collapse Button */}
                <button
                  type="button"
                  onClick={() => {
                    playChime('select', muted);
                    onToggle();
                  }}
                  aria-label="Collapse journey sidebar"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#8F2028]/40 bg-[#FAF2E2] text-[#8F2028] shadow transition-colors hover:bg-[#8F2028] hover:text-[#FAF2E2]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Quick Context Breadcrumb Switcher */}
            <div className="relative z-10 flex items-center gap-1 border-b border-[#8F2028]/20 bg-[#F4E9D5]/90 px-3 py-2 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => {
                  playChime('select', muted);
                  setViewMode('realm');
                }}
                className={`rounded-md px-2.5 py-1 transition-all ${
                  viewMode === 'realm'
                    ? 'bg-[#8F2028] text-[#F1E5CC] shadow'
                    : 'text-[#29231F] hover:bg-[#E6D4B2]'
                }`}
              >
                🗺️ Realm
              </button>
              <button
                type="button"
                onClick={() => {
                  playChime('select', muted);
                  setViewMode('academy');
                }}
                className={`rounded-md px-2.5 py-1 transition-all ${
                  viewMode === 'academy'
                    ? 'bg-[#8F2028] text-[#F1E5CC] shadow'
                    : 'text-[#29231F] hover:bg-[#E6D4B2]'
                }`}
              >
                🏫 Academy
              </button>
              <button
                type="button"
                onClick={() => {
                  playChime('select', muted);
                  setViewMode('lesson-5');
                }}
                className={`rounded-md px-2.5 py-1 transition-all ${
                  viewMode === 'lesson-5'
                    ? 'bg-[#8F2028] text-[#F1E5CC] shadow'
                    : 'text-[#29231F] hover:bg-[#E6D4B2]'
                }`}
              >
                📖 L5
              </button>
              <button
                type="button"
                onClick={() => {
                  playChime('select', muted);
                  setViewMode('lesson-6');
                }}
                className={`rounded-md px-2.5 py-1 transition-all ${
                  viewMode === 'lesson-6'
                    ? 'bg-[#8F2028] text-[#F1E5CC] shadow'
                    : 'text-[#29231F] hover:bg-[#E6D4B2]'
                }`}
              >
                🏮 L6
              </button>
            </div>

            {/* Scrollable Trail Body */}
            <div className="relative z-10 flex-1 overflow-y-auto px-4 py-4 space-y-6">
              {/* ======================================================== */}
              {/* CONTEXT A: INDIVIDUAL LESSON (Lesson 5 or Lesson 6 Trail) */}
              {/* ======================================================== */}
              {(viewMode === 'lesson-5' || viewMode === 'lesson-6') && (
                <div className="relative">
                  {/* Lesson Title Banner */}
                  <div className="mb-4 text-center">
                    <span className="font-serif text-lg font-bold text-[#29231F]">
                      {viewMode === 'lesson-5'
                        ? '第五课 · 今天我休息'
                        : '第六课 · 你的手机号是多少？'}
                    </span>
                    <p className="text-[11px] font-bold text-[#8F5B1F]">
                      {viewMode === 'lesson-5' ? 'Lesson 5 Journey' : 'Lesson 6 Journey'}
                    </p>
                  </div>

                  {/* Winding Adventure Route Container */}
                  <div className="relative pl-6 pr-2">
                    {/* Organic Winding SVG Walking Trail */}
                    <div
                      className="pointer-events-none absolute left-10 top-8 bottom-12 w-6 -translate-x-1/2"
                      aria-hidden="true"
                    >
                      <svg
                        className="h-full w-full"
                        viewBox="0 0 24 500"
                        preserveAspectRatio="none"
                      >
                        {/* Base stepping stone trail */}
                        <path
                          d="M 12 0 Q 22 70 12 125 T 12 250 T 12 375 T 12 500"
                          stroke="#C8B080"
                          strokeWidth="6"
                          strokeDasharray="4 6"
                          fill="none"
                        />
                        {/* Illuminated Golden Path for Completed Progress */}
                        <path
                          d="M 12 0 Q 22 70 12 125 T 12 250 T 12 375 T 12 500"
                          stroke="#D5A34A"
                          strokeWidth="3"
                          fill="none"
                          className="opacity-70"
                        />
                      </svg>
                    </div>

                    {/* Sequential Trail Stops */}
                    <div className="space-y-4 relative z-10">
                      {LESSON_STAGES.map((stage, idx) => {
                        const isCurrent =
                          activeLessonId === currentViewingLesson &&
                          activeLessonZone === stage.id;
                        const isCompleted = currentViewingLesson
                          ? isStageCompleted(currentViewingLesson, stage.id)
                          : false;

                        return (
                          <div
                            key={stage.id}
                            className="relative flex items-center gap-3"
                          >
                            {/* Stop Landmark Circle / Interactive Paver Stone */}
                            <button
                              type="button"
                              onClick={() => handleStageClick(stage.id)}
                              aria-label={`Jump to ${stage.labelEn} (${stage.labelZh})`}
                              className={`relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 transition-all duration-200 hover:scale-110 shadow-md ${
                                isCurrent
                                  ? 'border-[#8F2028] bg-[#FAF2E2] ring-4 ring-[#8F2028]/30 scale-105'
                                  : isCompleted
                                  ? 'border-[#D5A34A] bg-[#FAF2E2] text-[#8F2028]'
                                  : 'border-[#8F2028]/35 bg-[#E8DAC0] text-[#29231F]/70 hover:bg-white'
                              }`}
                            >
                              <span className="text-xl">{stage.icon}</span>

                              {/* Completed Seal Badge */}
                              {isCompleted && !isCurrent && (
                                <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#8F2028] text-[9px] font-bold text-[#F1E5CC] shadow">
                                  ✓
                                </span>
                              )}

                              {/* Exact Traveler Marker */}
                              {isCurrent && (
                                <div className="absolute -top-8 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
                                  <TravelerMascot
                                    size="xs"
                                    animated={true}
                                    showBubble={true}
                                    bubbleText="Here!"
                                  />
                                </div>
                              )}
                            </button>

                            {/* Destination Label and Description Button */}
                            <button
                              type="button"
                              onClick={() => handleStageClick(stage.id)}
                              className={`flex-1 rounded-xl border p-2.5 text-left transition-all hover:bg-white ${
                                isCurrent
                                  ? 'border-[#8F2028] bg-white shadow-md'
                                  : isCompleted
                                  ? 'border-[#D5A34A]/50 bg-[#FAF4E8]'
                                  : 'border-[#8F2028]/25 bg-[#EFE3C8]/70 hover:border-[#8F2028]'
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-serif text-sm font-bold text-[#29231F]">
                                  {stage.labelZh}
                                </span>
                                <span
                                  className={`text-[9px] font-bold uppercase tracking-wider ${
                                    isCurrent
                                      ? 'text-[#8F2028]'
                                      : isCompleted
                                      ? 'text-[#3B5249]'
                                      : 'text-[#8F5B1F]'
                                  }`}
                                >
                                  {isCurrent
                                    ? 'Active'
                                    : isCompleted
                                    ? 'Explored'
                                    : 'Upcoming'}
                                </span>
                              </div>
                              <p className="text-[11px] font-bold text-[#8F2028]">
                                {stage.labelEn}
                              </p>
                              <p className="mt-0.5 text-[10px] text-[#29231F]/70">
                                {stage.desc}
                              </p>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* ======================================================== */}
              {/* CONTEXT B: ACADEMY HUB (Lesson 5 & Lesson 6 Overview) */}
              {/* ======================================================== */}
              {viewMode === 'academy' && (
                <div className="space-y-4">
                  <div className="text-center">
                    <span className="font-serif text-lg font-bold text-[#29231F]">
                      书院双阁历险路
                    </span>
                    <p className="text-[11px] font-bold text-[#8F5B1F]">
                      Academy Courtyards &amp; Lanterns
                    </p>
                  </div>

                  {/* Lesson 5 Card */}
                  <div
                    className={`relative rounded-2xl border-2 p-4 transition-all ${
                      activeLessonId === 'lesson-5'
                        ? 'border-[#8F2028] bg-white shadow-lg ring-4 ring-[#8F2028]/20'
                        : 'border-[#8F2028]/40 bg-[#FAF2E2] hover:bg-white'
                    }`}
                  >
                    {activeLessonId === 'lesson-5' && (
                      <div className="absolute -top-3 right-4 z-10">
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
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#8F2028] bg-[#3B5249] text-xl font-bold text-[#E5C17B] shadow-inner">
                          五
                        </div>
                        <div>
                          <h4 className="font-serif text-base font-bold text-[#29231F]">
                            第五课 · 今天我休息
                          </h4>
                          <p className="text-xs font-bold text-[#3B5249]">
                            Lesson 5 · Sunlit Courtyard
                          </p>
                        </div>
                      </div>
                      <div className="mt-3 flex items-center justify-between text-xs font-bold text-[#8F2028]">
                        <span>{l5Summary.completedCount}/4 Stages Explored</span>
                        <span className="inline-flex items-center gap-1">
                          Enter Lesson <ChevronRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </button>
                  </div>

                  {/* Lesson 6 Card */}
                  <div
                    className={`relative rounded-2xl border-2 p-4 transition-all ${
                      activeLessonId === 'lesson-6'
                        ? 'border-[#8F2028] bg-white shadow-lg ring-4 ring-[#8F2028]/20'
                        : 'border-[#8F2028]/40 bg-[#FAF2E2] hover:bg-white'
                    }`}
                  >
                    {activeLessonId === 'lesson-6' && (
                      <div className="absolute -top-3 right-4 z-10">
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
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#8F2028] bg-[#8F2028] text-xl font-bold text-[#F1E5CC] shadow-inner">
                          六
                        </div>
                        <div>
                          <h4 className="font-serif text-base font-bold text-[#29231F]">
                            第六课 · 你的手机号是多少？
                          </h4>
                          <p className="text-xs font-bold text-[#8F2028]">
                            Lesson 6 · Lantern Street
                          </p>
                        </div>
                      </div>
                      <div className="mt-3 flex items-center justify-between text-xs font-bold text-[#8F2028]">
                        <span>{l6Summary.completedCount}/4 Stages Explored</span>
                        <span className="inline-flex items-center gap-1">
                          Enter Lesson <ChevronRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </button>
                  </div>
                </div>
              )}

              {/* ======================================================== */}
              {/* CONTEXT C: MAIN REALM (Academy, Training, Final Journey) */}
              {/* ======================================================== */}
              {viewMode === 'realm' && (
                <div className="space-y-4">
                  <div className="text-center">
                    <span className="font-serif text-lg font-bold text-[#29231F]">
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
                    className={`w-full rounded-2xl border-2 p-4 text-left transition-all ${
                      route === 'academy'
                        ? 'border-[#8F2028] bg-white shadow-lg ring-4 ring-[#8F2028]/20'
                        : 'border-[#8F2028]/40 bg-[#FAF2E2] hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#8F2028] bg-[#3B5249] text-2xl shadow-inner">
                        🏫
                      </div>
                      <div className="flex-1">
                        <h4 className="font-serif text-base font-bold text-[#29231F]">
                          中国书院
                        </h4>
                        <p className="text-xs font-bold text-[#3B5249]">
                          Chinese Academy
                        </p>
                        <p className="text-[10px] text-[#29231F]/70">
                          Lessons 5 &amp; 6 Modules
                        </p>
                      </div>
                    </div>
                  </button>

                  {/* 2. Training World */}
                  <button
                    type="button"
                    onClick={() => {
                      playChime('select', muted);
                      onNavigate('training-world');
                    }}
                    className={`w-full rounded-2xl border-2 p-4 text-left transition-all ${
                      route === 'training-world'
                        ? 'border-[#8F2028] bg-white shadow-lg ring-4 ring-[#8F2028]/20'
                        : 'border-[#8F2028]/40 bg-[#FAF2E2] hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#8F2028] bg-[#2E4A62] text-2xl shadow-inner">
                        🏮
                      </div>
                      <div className="flex-1">
                        <h4 className="font-serif text-base font-bold text-[#29231F]">
                          演练天地
                        </h4>
                        <p className="text-xs font-bold text-[#2E4A62]">
                          Training World
                        </p>
                        <p className="text-[10px] text-[#29231F]/70">
                          6 Signature Practice Games
                        </p>
                      </div>
                    </div>
                  </button>

                  {/* 3. Final China Journey */}
                  <button
                    type="button"
                    onClick={() => {
                      if (!examUnlocked) return;
                      playChime('select', muted);
                      onNavigate('adventure-gate');
                    }}
                    disabled={!examUnlocked}
                    className={`w-full rounded-2xl border-2 p-4 text-left transition-all ${
                      route === 'adventure-gate'
                        ? 'border-[#8F2028] bg-white shadow-lg ring-4 ring-[#8F2028]/20'
                        : !examUnlocked
                        ? 'cursor-not-allowed border-[#29231F]/20 bg-[#E8DEC7]/60 opacity-75'
                        : 'border-[#8F2028]/40 bg-[#FAF2E2] hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#8F2028] bg-[#8F2028] text-2xl shadow-inner">
                        {examUnlocked ? '🐉' : '🔒'}
                      </div>
                      <div className="flex-1">
                        <h4 className="font-serif text-base font-bold text-[#29231F]">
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
            <div className="relative z-10 flex shrink-0 items-center justify-between border-t-2 border-[#8F2028]/25 bg-[#E6D4B2]/80 px-4 py-3 backdrop-blur-sm">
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
                className="rounded-xl bg-[#8F2028] px-4 py-1.5 text-xs font-bold text-[#F1E5CC] shadow hover:bg-[#A92831] transition-transform hover:scale-105"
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
