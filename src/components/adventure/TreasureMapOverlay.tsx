import React, { useState, useEffect } from 'react';
import { X, Lock, Check, Sparkles, Compass, ArrowLeft } from 'lucide-react';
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
type MapViewTab = 'realm' | 'academy' | 'lesson-5' | 'lesson-6';

interface TreasureMapOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  route: AppRoute;
  activeLessonId?: LessonId | null;
  activeLessonZone?: LessonZoneId;
  adventure: AdventureState;
  masteredVocab: string[];
  muted: boolean;
  onNavigate: (nextRoute: AppRoute) => void;
  onJumpLesson: (lessonId: LessonId, zone?: LessonZoneId) => void;
}

export const TreasureMapOverlay: React.FC<TreasureMapOverlayProps> = ({
  isOpen,
  onClose,
  route,
  activeLessonId = null,
  activeLessonZone = 'intro',
  adventure,
  masteredVocab,
  muted,
  onNavigate,
  onJumpLesson,
}) => {
  // Determine initial view based on where the user currently is
  const getInitialView = (): MapViewTab => {
    if (activeLessonId === 'lesson-5') return 'lesson-5';
    if (activeLessonId === 'lesson-6') return 'lesson-6';
    if (route === 'academy') return 'academy';
    return 'realm';
  };

  const [activeView, setActiveView] = useState<MapViewTab>(getInitialView);

  // Sync active view whenever overlay opens or route changes
  useEffect(() => {
    if (isOpen) {
      setActiveView(getInitialView());
    }
  }, [isOpen, route, activeLessonId]);

  if (!isOpen) return null;

  const scores: GameScoresMap = loadGameScores();
  const l5Summary = getLessonCompletionSummary('lesson-5', adventure.completedZones, masteredVocab, scores);
  const l6Summary = getLessonCompletionSummary('lesson-6', adventure.completedZones, masteredVocab, scores);

  const l5Complete = l5Summary.isComplete;
  const l6Complete = l6Summary.isComplete;
  const examUnlocked = l5Complete && l6Complete;

  const handleClose = () => {
    playChime('select', muted);
    onClose();
  };

  const handleSwitchTab = (tab: MapViewTab) => {
    playChime('select', muted);
    setActiveView(tab);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-3 py-4 md:px-6 md:py-8 backdrop-blur-md animate-scene-arrive"
      role="dialog"
      aria-modal="true"
      aria-label="Adventure Treasure Map"
    >
      {/* Antique Illustrated Parchment Map */}
      <div
        className="relative flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border-4 border-[#8F2028] bg-[#EFE3C8] shadow-[0_25px_70px_rgba(0,0,0,0.85)]"
        style={{
          backgroundImage: `
            radial-gradient(circle at 15% 15%, rgba(213, 163, 74, 0.22) 0%, transparent 45%),
            radial-gradient(circle at 85% 85%, rgba(143, 32, 40, 0.16) 0%, transparent 50%),
            linear-gradient(135deg, #F5EBD7 0%, #EFE3C8 45%, #E2D2B0 100%)
          `,
        }}
      >
        {/* Soft Background Environmental Details (Painted Hills, Mist, River Curve) */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-25" aria-hidden="true">
          {/* Rolling green hills */}
          <div className="absolute -left-12 -top-10 h-44 w-80 rounded-full bg-[#52796F]/30 blur-2xl" />
          <div className="absolute -right-16 -bottom-10 h-52 w-96 rounded-full bg-[#3D5A80]/25 blur-2xl" />
          {/* Gentle winding river */}
          <svg className="absolute inset-0 h-full w-full stroke-[#4A7C59]/40 stroke-[24] fill-none blur-[1px]" viewBox="0 0 1000 650">
            <path d="M 0 160 Q 280 320 520 220 T 1000 480" />
          </svg>
        </div>

        {/* Vintage Top Navigation & Header Bar */}
        <div className="relative z-10 flex shrink-0 items-center justify-between border-b-2 border-[#8F2028]/25 bg-[#DFCEAA]/70 px-4 py-3 md:px-8 md:py-4 backdrop-blur-sm">
          {/* Title with Traveler Mascot */}
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#8F2028] bg-[#F7EFE1] shadow-inner text-xl">
              🐼
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-serif text-xl md:text-2xl font-bold tracking-wide text-[#29231F]">
                  寻宝图
                </span>
                <span className="text-xs font-semibold text-[#8F5B1F]">
                  Xúnbǎo tú
                </span>
              </div>
              <p className="text-[11px] font-bold tracking-wider text-[#8F2028] uppercase">
                Adventure Treasure Map
              </p>
            </div>
          </div>

          {/* View Selection Tabs (Friendly Breadcrumbs) */}
          <div className="hidden sm:flex items-center gap-1.5 rounded-xl border border-[#8F2028]/30 bg-[#F4EADA] p-1 shadow-inner">
            <button
              type="button"
              onClick={() => handleSwitchTab('realm')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                activeView === 'realm'
                  ? 'bg-[#8F2028] text-[#F1E5CC] shadow'
                  : 'text-[#29231F] hover:bg-[#E2D2B0]'
              }`}
            >
              🗺️ Main Journey
            </button>
            <button
              type="button"
              onClick={() => handleSwitchTab('academy')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                activeView === 'academy'
                  ? 'bg-[#8F2028] text-[#F1E5CC] shadow'
                  : 'text-[#29231F] hover:bg-[#E2D2B0]'
              }`}
            >
              🏫 Chinese Academy
            </button>
            <button
              type="button"
              onClick={() => handleSwitchTab('lesson-5')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                activeView === 'lesson-5'
                  ? 'bg-[#8F2028] text-[#F1E5CC] shadow'
                  : 'text-[#29231F] hover:bg-[#E2D2B0]'
              }`}
            >
              📖 Lesson 5
            </button>
            <button
              type="button"
              onClick={() => handleSwitchTab('lesson-6')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                activeView === 'lesson-6'
                  ? 'bg-[#8F2028] text-[#F1E5CC] shadow'
                  : 'text-[#29231F] hover:bg-[#E2D2B0]'
              }`}
            >
              🏮 Lesson 6
            </button>
          </div>

          {/* Close Button */}
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close treasure map"
            className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#8F2028] bg-[#F1E5CC] text-[#8F2028] shadow-md transition-all hover:bg-[#8F2028] hover:text-[#F1E5CC]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mobile View Switcher (Visible on small screens) */}
        <div className="relative z-10 flex border-b border-[#8F2028]/20 bg-[#F4EADA] p-1.5 sm:hidden">
          <button
            type="button"
            onClick={() => handleSwitchTab('realm')}
            className={`flex-1 rounded py-1 text-[11px] font-bold ${
              activeView === 'realm' ? 'bg-[#8F2028] text-[#F1E5CC]' : 'text-[#29231F]'
            }`}
          >
            🗺️ Realm
          </button>
          <button
            type="button"
            onClick={() => handleSwitchTab('academy')}
            className={`flex-1 rounded py-1 text-[11px] font-bold ${
              activeView === 'academy' ? 'bg-[#8F2028] text-[#F1E5CC]' : 'text-[#29231F]'
            }`}
          >
            🏫 Academy
          </button>
          <button
            type="button"
            onClick={() => handleSwitchTab('lesson-5')}
            className={`flex-1 rounded py-1 text-[11px] font-bold ${
              activeView === 'lesson-5' ? 'bg-[#8F2028] text-[#F1E5CC]' : 'text-[#29231F]'
            }`}
          >
            📖 L5
          </button>
          <button
            type="button"
            onClick={() => handleSwitchTab('lesson-6')}
            className={`flex-1 rounded py-1 text-[11px] font-bold ${
              activeView === 'lesson-6' ? 'bg-[#8F2028] text-[#F1E5CC]' : 'text-[#29231F]'
            }`}
          >
            🏮 L6
          </button>
        </div>

        {/* Scrollable Map Body */}
        <div className="relative z-10 flex-1 overflow-y-auto p-4 md:p-8">
          {/* ======================================================== */}
          {/* VIEW 1: MAIN GRAND JOURNEY (Chinese Academy, Training World, Final Journey) */}
          {/* ======================================================== */}
          {activeView === 'realm' && (
            <div className="relative mx-auto max-w-4xl py-2">
              {/* Dotted Adventure Path between Destinations */}
              <div className="pointer-events-none absolute inset-x-8 top-1/2 hidden -translate-y-12 md:block" aria-hidden="true">
                <svg className="h-20 w-full stroke-[#8F2028]/50 stroke-[5] stroke-dasharray-8 fill-none" viewBox="0 0 800 80" preserveAspectRatio="none">
                  <path d="M 120 40 Q 400 -10 680 40" />
                </svg>
              </div>

              <div className="grid gap-6 md:grid-cols-3 relative z-10">
                {/* Destination 1: Chinese Academy */}
                <button
                  type="button"
                  onClick={() => {
                    playChime('select', muted);
                    onNavigate('academy');
                    onClose();
                  }}
                  className={`group relative flex flex-col items-center rounded-2xl border-3 p-5 text-center shadow-lg transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl ${
                    route === 'academy'
                      ? 'border-[#8F2028] bg-white ring-4 ring-[#8F2028]/25 scale-[1.02]'
                      : 'border-[#8F2028]/45 bg-[#F9F4E8] hover:border-[#8F2028] hover:bg-white'
                  }`}
                >
                  {/* Traveler Pin */}
                  {route === 'academy' && (
                    <div className="absolute -top-3.5 flex items-center gap-1 rounded-full bg-[#8F2028] px-3 py-0.5 text-[11px] font-bold text-[#F1E5CC] shadow-md animate-bounce">
                      <span>🐼</span>
                      <span>You Are Here</span>
                    </div>
                  )}

                  {/* Illustrated Pagoda Landmark */}
                  <div className="relative flex h-24 w-24 items-center justify-center rounded-2xl border-2 border-[#8F2028] bg-[#3B5249] shadow-inner">
                    <svg className="h-16 w-16 text-[#F1E5CC]" viewBox="0 0 64 64" fill="currentColor">
                      {/* Stylized Pagoda */}
                      <path d="M32 6 L44 18 L20 18 Z" fill="#D5A34A" />
                      <rect x="26" y="18" width="12" height="6" fill="#8F2028" />
                      <path d="M32 22 L52 34 L12 34 Z" fill="#D5A34A" />
                      <rect x="22" y="34" width="20" height="10" fill="#8F2028" />
                      <path d="M32 40 L58 52 L6 52 Z" fill="#D5A34A" />
                      <rect x="18" y="52" width="28" height="10" fill="#2E4A62" />
                      <rect x="28" y="54" width="8" height="8" fill="#F1E5CC" />
                    </svg>
                    <span className="absolute -bottom-2 rounded-full bg-[#D5A34A] px-2 py-0.5 text-[10px] font-extrabold text-[#10201E] shadow">
                      Lessons 5 &amp; 6
                    </span>
                  </div>

                  {/* Concise Labels */}
                  <div className="mt-4 space-y-1">
                    <h3 className="font-serif text-2xl font-bold text-[#29231F]">
                      中国书院
                    </h3>
                    <p className="text-sm font-bold text-[#8F2028]">
                      Chinese Academy
                    </p>
                  </div>

                  <div className="mt-4 flex w-full items-center justify-center gap-2">
                    <span className="rounded-lg bg-[#3B5249] px-4 py-2 text-xs font-bold text-[#F1E5CC] transition-transform group-hover:scale-105 shadow">
                      Enter Academy
                    </span>
                  </div>
                </button>

                {/* Destination 2: Training World */}
                <button
                  type="button"
                  onClick={() => {
                    playChime('select', muted);
                    onNavigate('training-world');
                    onClose();
                  }}
                  className={`group relative flex flex-col items-center rounded-2xl border-3 p-5 text-center shadow-lg transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl ${
                    route === 'training-world'
                      ? 'border-[#8F2028] bg-white ring-4 ring-[#8F2028]/25 scale-[1.02]'
                      : 'border-[#8F2028]/45 bg-[#F9F4E8] hover:border-[#8F2028] hover:bg-white'
                  }`}
                >
                  {/* Traveler Pin */}
                  {route === 'training-world' && (
                    <div className="absolute -top-3.5 flex items-center gap-1 rounded-full bg-[#8F2028] px-3 py-0.5 text-[11px] font-bold text-[#F1E5CC] shadow-md animate-bounce">
                      <span>🐼</span>
                      <span>You Are Here</span>
                    </div>
                  )}

                  {/* Illustrated Training Garden Landmark */}
                  <div className="relative flex h-24 w-24 items-center justify-center rounded-2xl border-2 border-[#8F2028] bg-[#2E4A62] shadow-inner">
                    <svg className="h-16 w-16 text-[#F1E5CC]" viewBox="0 0 64 64" fill="currentColor">
                      {/* Training Pavilion & Bamboo */}
                      <circle cx="32" cy="32" r="22" fill="#D5A34A" opacity="0.4" />
                      <path d="M18 16 L46 16 L32 28 Z" fill="#D5A34A" />
                      <rect x="22" y="28" width="20" height="26" fill="#8F2028" />
                      <circle cx="32" cy="40" r="6" fill="#F1E5CC" />
                      {/* Crossed weapons/scroll */}
                      <line x1="14" y1="50" x2="50" y2="20" stroke="#F1E5CC" strokeWidth="3" />
                      <line x1="14" y1="20" x2="50" y2="50" stroke="#F1E5CC" strokeWidth="3" />
                    </svg>
                    <span className="absolute -bottom-2 rounded-full bg-[#D5A34A] px-2 py-0.5 text-[10px] font-extrabold text-[#10201E] shadow">
                      6 Mini-Games
                    </span>
                  </div>

                  {/* Concise Labels */}
                  <div className="mt-4 space-y-1">
                    <h3 className="font-serif text-2xl font-bold text-[#29231F]">
                      演练天地
                    </h3>
                    <p className="text-sm font-bold text-[#2E4A62]">
                      Training World
                    </p>
                  </div>

                  <div className="mt-4 flex w-full items-center justify-center gap-2">
                    <span className="rounded-lg bg-[#2E4A62] px-4 py-2 text-xs font-bold text-[#F1E5CC] transition-transform group-hover:scale-105 shadow">
                      Enter Training
                    </span>
                  </div>
                </button>

                {/* Destination 3: Final Journey */}
                <button
                  type="button"
                  onClick={() => {
                    if (!examUnlocked) return;
                    playChime('select', muted);
                    onNavigate('adventure-gate');
                    onClose();
                  }}
                  disabled={!examUnlocked}
                  className={`group relative flex flex-col items-center rounded-2xl border-3 p-5 text-center shadow-lg transition-all duration-300 ${
                    !examUnlocked
                      ? 'cursor-not-allowed border-[#29231F]/20 bg-[#E8DEC7]/60 opacity-80'
                      : route === 'adventure-gate'
                      ? 'border-[#8F2028] bg-white ring-4 ring-[#8F2028]/25 scale-[1.02]'
                      : 'border-[#8F2028]/45 bg-[#F9F4E8] hover:-translate-y-1.5 hover:border-[#8F2028] hover:bg-white hover:shadow-2xl'
                  }`}
                >
                  {/* Traveler Pin */}
                  {route === 'adventure-gate' && (
                    <div className="absolute -top-3.5 flex items-center gap-1 rounded-full bg-[#8F2028] px-3 py-0.5 text-[11px] font-bold text-[#F1E5CC] shadow-md animate-bounce">
                      <span>🐼</span>
                      <span>You Are Here</span>
                    </div>
                  )}

                  {/* Illustrated Imperial Dragon Gate */}
                  <div className={`relative flex h-24 w-24 items-center justify-center rounded-2xl border-2 ${
                    !examUnlocked
                      ? 'border-[#29231F]/30 bg-[#29231F]/20 text-[#29231F]/50'
                      : 'border-[#8F2028] bg-[#8F2028] text-[#F1E5CC] shadow-inner'
                  }`}>
                    {examUnlocked ? (
                      <svg className="h-16 w-16 text-[#F1E5CC]" viewBox="0 0 64 64" fill="currentColor">
                        {/* Imperial Arch & Dragon Crest */}
                        <path d="M12 18 L52 18 L32 6 Z" fill="#D5A34A" />
                        <rect x="16" y="18" width="32" height="38" fill="#8F2028" />
                        <path d="M24 56 L24 34 Q32 30 40 34 L40 56 Z" fill="#D5A34A" />
                        <circle cx="32" cy="24" r="3" fill="#F1E5CC" />
                      </svg>
                    ) : (
                      <Lock className="h-10 w-10 text-[#29231F]/50" />
                    )}
                    <span className="absolute -bottom-2 rounded-full bg-[#8F2028] px-2 py-0.5 text-[10px] font-extrabold text-[#F1E5CC] shadow">
                      {examUnlocked ? 'Unlocked' : 'Locked'}
                    </span>
                  </div>

                  {/* Concise Labels */}
                  <div className="mt-4 space-y-1">
                    <h3 className="font-serif text-2xl font-bold text-[#29231F]">
                      冒险之门
                    </h3>
                    <p className="text-sm font-bold text-[#8F2028]">
                      Final Journey
                    </p>
                  </div>

                  <div className="mt-4 flex w-full items-center justify-center gap-2">
                    <span className={`rounded-lg px-4 py-2 text-xs font-bold shadow ${
                      !examUnlocked
                        ? 'bg-[#29231F]/30 text-[#29231F]/70'
                        : 'bg-[#8F2028] text-[#F1E5CC] group-hover:scale-105'
                    }`}>
                      {examUnlocked ? 'Enter Final Exam' : 'Requires Lessons 5 & 6'}
                    </span>
                  </div>
                </button>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* VIEW 2: CHINESE ACADEMY (Lesson 5 & Lesson 6) */}
          {/* ======================================================== */}
          {activeView === 'academy' && (
            <div className="mx-auto max-w-4xl space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-serif text-2xl md:text-3xl font-bold text-[#29231F]">
                    中国书院 · Chinese Academy
                  </h3>
                  <p className="text-xs font-bold text-[#8F5B1F]">
                    Click Lesson 5 or Lesson 6 to enter
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleSwitchTab('realm')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#8F2028]/40 bg-[#F4EADA] px-3 py-1.5 text-xs font-bold text-[#8F2028] hover:bg-white"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Back to Realm</span>
                </button>
              </div>

              {/* Lesson 5 and Lesson 6 Large Illustrated Adventure Cards */}
              <div className="grid gap-6 md:grid-cols-2">
                {/* Lesson 5 Card */}
                <div
                  className={`group relative flex flex-col rounded-2xl border-3 bg-[#FBF7EE] p-6 shadow-xl transition-all duration-300 hover:-translate-y-1 hover:border-[#8F2028] hover:shadow-2xl ${
                    activeLessonId === 'lesson-5'
                      ? 'border-[#8F2028] ring-4 ring-[#8F2028]/25'
                      : 'border-[#8F2028]/40'
                  }`}
                >
                  {activeLessonId === 'lesson-5' && (
                    <div className="absolute -top-3.5 left-6 flex items-center gap-1 rounded-full bg-[#8F2028] px-3 py-0.5 text-[11px] font-bold text-[#F1E5CC] shadow-md animate-bounce">
                      <span>🐼</span>
                      <span>You Are Here</span>
                    </div>
                  )}

                  {/* Primary Card Click Area: Jumps into Lesson 5 */}
                  <button
                    type="button"
                    onClick={() => {
                      playChime('enter', muted);
                      onJumpLesson('lesson-5', 'intro');
                      onClose();
                    }}
                    className="flex flex-col items-center text-center w-full"
                  >
                    {/* Illustrated Courtyard Landmark */}
                    <div className="relative flex h-24 w-24 items-center justify-center rounded-2xl border-2 border-[#8F2028] bg-[#3B5249] shadow-inner transition-transform group-hover:scale-105">
                      <svg className="h-16 w-16 text-[#F1E5CC]" viewBox="0 0 64 64" fill="currentColor">
                        {/* Sun & Courtyard Table */}
                        <circle cx="50" cy="16" r="8" fill="#E5C17B" />
                        <path d="M12 28 L52 28 L32 14 Z" fill="#D5A34A" />
                        <rect x="20" y="28" width="24" height="28" fill="#8F2028" />
                        {/* Courtyard teacup */}
                        <circle cx="32" cy="44" r="5" fill="#F1E5CC" />
                      </svg>
                      <span className="absolute -bottom-2 rounded-full bg-[#E5C17B] px-2.5 py-0.5 font-display text-xs font-black text-[#10201E] shadow">
                        五
                      </span>
                    </div>

                    <div className="mt-4 space-y-1">
                      <h4 className="font-serif text-2xl font-bold text-[#29231F]">
                        第五课 · 今天我休息
                      </h4>
                      <p className="text-sm font-bold text-[#3B5249]">
                        Lesson 5
                      </p>
                    </div>

                    <span className="mt-4 inline-flex items-center gap-1 rounded-xl bg-[#3B5249] px-6 py-2.5 text-xs font-bold text-[#F1E5CC] shadow-md transition-transform hover:scale-105">
                      <Sparkles className="h-4 w-4 text-[#E5C17B]" />
                      <span>Enter Lesson 5</span>
                    </span>
                  </button>

                  {/* 4 Quick-Jump Stage Buttons */}
                  <div className="mt-5 border-t border-[#8F2028]/20 pt-4">
                    <p className="mb-2 text-center text-[10px] font-bold uppercase tracking-wider text-[#8F5B1F]">
                      Direct Jump to Stages
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          playChime('select', muted);
                          onJumpLesson('lesson-5', 'vocab');
                          onClose();
                        }}
                        className="rounded-lg border border-[#8F2028]/30 bg-white p-2 text-center text-xs font-bold text-[#29231F] hover:bg-[#8F2028] hover:text-[#F1E5CC] transition-colors"
                      >
                        📖 Vocabulary
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          playChime('select', muted);
                          onJumpLesson('lesson-5', 'dialogue');
                          onClose();
                        }}
                        className="rounded-lg border border-[#8F2028]/30 bg-white p-2 text-center text-xs font-bold text-[#29231F] hover:bg-[#8F2028] hover:text-[#F1E5CC] transition-colors"
                      >
                        💬 Dialogues
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          playChime('select', muted);
                          onJumpLesson('lesson-5', 'grammar');
                          onClose();
                        }}
                        className="rounded-lg border border-[#8F2028]/30 bg-white p-2 text-center text-xs font-bold text-[#29231F] hover:bg-[#8F2028] hover:text-[#F1E5CC] transition-colors"
                      >
                        📐 Grammar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          playChime('select', muted);
                          onJumpLesson('lesson-5', 'practice');
                          onClose();
                        }}
                        className="rounded-lg border border-[#8F2028]/30 bg-white p-2 text-center text-xs font-bold text-[#29231F] hover:bg-[#8F2028] hover:text-[#F1E5CC] transition-colors"
                      >
                        🎯 Practice
                      </button>
                    </div>
                  </div>
                </div>

                {/* Lesson 6 Card */}
                <div
                  className={`group relative flex flex-col rounded-2xl border-3 bg-[#FBF7EE] p-6 shadow-xl transition-all duration-300 hover:-translate-y-1 hover:border-[#8F2028] hover:shadow-2xl ${
                    activeLessonId === 'lesson-6'
                      ? 'border-[#8F2028] ring-4 ring-[#8F2028]/25'
                      : 'border-[#8F2028]/40'
                  }`}
                >
                  {activeLessonId === 'lesson-6' && (
                    <div className="absolute -top-3.5 left-6 flex items-center gap-1 rounded-full bg-[#8F2028] px-3 py-0.5 text-[11px] font-bold text-[#F1E5CC] shadow-md animate-bounce">
                      <span>🐼</span>
                      <span>You Are Here</span>
                    </div>
                  )}

                  {/* Primary Card Click Area: Jumps into Lesson 6 */}
                  <button
                    type="button"
                    onClick={() => {
                      playChime('enter', muted);
                      onJumpLesson('lesson-6', 'intro');
                      onClose();
                    }}
                    className="flex flex-col items-center text-center w-full"
                  >
                    {/* Illustrated Lantern Street Landmark */}
                    <div className="relative flex h-24 w-24 items-center justify-center rounded-2xl border-2 border-[#8F2028] bg-[#8F2028] shadow-inner transition-transform group-hover:scale-105">
                      <svg className="h-16 w-16 text-[#F1E5CC]" viewBox="0 0 64 64" fill="currentColor">
                        {/* Moon & Lanterns */}
                        <circle cx="16" cy="14" r="6" fill="#F1E5CC" />
                        <path d="M14 26 L50 26 L32 14 Z" fill="#D5A34A" />
                        <rect x="22" y="26" width="20" height="28" fill="#2E4A62" />
                        {/* Glowing red lanterns */}
                        <circle cx="18" cy="36" r="6" fill="#A92831" />
                        <circle cx="46" cy="36" r="6" fill="#A92831" />
                        <line x1="18" y1="26" x2="18" y2="30" stroke="#F1E5CC" strokeWidth="2" />
                        <line x1="46" y1="26" x2="46" y2="30" stroke="#F1E5CC" strokeWidth="2" />
                      </svg>
                      <span className="absolute -bottom-2 rounded-full bg-[#E5C17B] px-2.5 py-0.5 font-display text-xs font-black text-[#10201E] shadow">
                        六
                      </span>
                    </div>

                    <div className="mt-4 space-y-1">
                      <h4 className="font-serif text-2xl font-bold text-[#29231F]">
                        第六课 · 你的手机号是多少？
                      </h4>
                      <p className="text-sm font-bold text-[#8F2028]">
                        Lesson 6
                      </p>
                    </div>

                    <span className="mt-4 inline-flex items-center gap-1 rounded-xl bg-[#8F2028] px-6 py-2.5 text-xs font-bold text-[#F1E5CC] shadow-md transition-transform hover:scale-105">
                      <Sparkles className="h-4 w-4 text-[#E5C17B]" />
                      <span>Enter Lesson 6</span>
                    </span>
                  </button>

                  {/* 4 Quick-Jump Stage Buttons */}
                  <div className="mt-5 border-t border-[#8F2028]/20 pt-4">
                    <p className="mb-2 text-center text-[10px] font-bold uppercase tracking-wider text-[#8F5B1F]">
                      Direct Jump to Stages
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          playChime('select', muted);
                          onJumpLesson('lesson-6', 'vocab');
                          onClose();
                        }}
                        className="rounded-lg border border-[#8F2028]/30 bg-white p-2 text-center text-xs font-bold text-[#29231F] hover:bg-[#8F2028] hover:text-[#F1E5CC] transition-colors"
                      >
                        📖 Vocabulary
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          playChime('select', muted);
                          onJumpLesson('lesson-6', 'dialogue');
                          onClose();
                        }}
                        className="rounded-lg border border-[#8F2028]/30 bg-white p-2 text-center text-xs font-bold text-[#29231F] hover:bg-[#8F2028] hover:text-[#F1E5CC] transition-colors"
                      >
                        💬 Dialogues
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          playChime('select', muted);
                          onJumpLesson('lesson-6', 'grammar');
                          onClose();
                        }}
                        className="rounded-lg border border-[#8F2028]/30 bg-white p-2 text-center text-xs font-bold text-[#29231F] hover:bg-[#8F2028] hover:text-[#F1E5CC] transition-colors"
                      >
                        📐 Grammar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          playChime('select', muted);
                          onJumpLesson('lesson-6', 'practice');
                          onClose();
                        }}
                        className="rounded-lg border border-[#8F2028]/30 bg-white p-2 text-center text-xs font-bold text-[#29231F] hover:bg-[#8F2028] hover:text-[#F1E5CC] transition-colors"
                      >
                        🎯 Practice
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* VIEW 3: INDIVIDUAL LESSON (4 Stages: Vocabulary, Dialogues, Grammar, Practice) */}
          {/* ======================================================== */}
          {(activeView === 'lesson-5' || activeView === 'lesson-6') && (
            <div className="mx-auto max-w-4xl space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-serif text-2xl md:text-3xl font-bold text-[#29231F]">
                    {activeView === 'lesson-5' ? '第五课 · Lesson 5' : '第六课 · Lesson 6'}
                  </h3>
                  <p className="text-xs font-bold text-[#8F5B1F]">
                    {activeView === 'lesson-5' ? '今天我休息' : '你的手机号是多少？'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSwitchTab('academy')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#8F2028]/40 bg-[#F4EADA] px-3 py-1.5 text-xs font-bold text-[#8F2028] hover:bg-white"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Back to Academy</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playChime('enter', muted);
                      onJumpLesson(activeView, 'intro');
                      onClose();
                    }}
                    className="rounded-lg bg-[#8F2028] px-3.5 py-1.5 text-xs font-bold text-[#F1E5CC] shadow hover:bg-[#A92831]"
                  >
                    Open Hub
                  </button>
                </div>
              </div>

              {/* 4 Big Illustrated Stage Cards */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {/* Stage 1: Vocabulary */}
                <button
                  type="button"
                  onClick={() => {
                    playChime('select', muted);
                    onJumpLesson(activeView, 'vocab');
                    onClose();
                  }}
                  className={`group relative flex flex-col items-center rounded-2xl border-2 bg-white p-5 text-center shadow-lg transition-all duration-300 hover:-translate-y-1 hover:border-[#8F2028] hover:shadow-xl ${
                    activeLessonId === activeView && activeLessonZone === 'vocab'
                      ? 'border-[#8F2028] ring-4 ring-[#8F2028]/25 scale-[1.02]'
                      : 'border-[#8F2028]/40'
                  }`}
                >
                  {activeLessonId === activeView && activeLessonZone === 'vocab' && (
                    <div className="absolute -top-7 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
                      <TravelerMascot size="xs" animated={true} showBubble={true} bubbleText="Here!" />
                    </div>
                  )}
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#8F2028] bg-[#3B5249] text-2xl text-[#F1E5CC] shadow-inner transition-transform group-hover:scale-105">
                    📖
                  </div>
                  <h4 className="mt-4 font-serif text-xl font-bold text-[#29231F]">
                    词汇
                  </h4>
                  <p className="text-xs font-bold text-[#3B5249]">
                    Vocabulary
                  </p>
                  <span className="mt-4 rounded-lg bg-[#3B5249]/15 px-3 py-1 text-xs font-bold text-[#3B5249] group-hover:bg-[#3B5249] group-hover:text-[#F1E5CC] transition-colors">
                    Explore Words
                  </span>
                </button>

                {/* Stage 2: Dialogues */}
                <button
                  type="button"
                  onClick={() => {
                    playChime('select', muted);
                    onJumpLesson(activeView, 'dialogue');
                    onClose();
                  }}
                  className={`group relative flex flex-col items-center rounded-2xl border-2 bg-white p-5 text-center shadow-lg transition-all duration-300 hover:-translate-y-1 hover:border-[#8F2028] hover:shadow-xl ${
                    activeLessonId === activeView && activeLessonZone === 'dialogue'
                      ? 'border-[#8F2028] ring-4 ring-[#8F2028]/25 scale-[1.02]'
                      : 'border-[#8F2028]/40'
                  }`}
                >
                  {activeLessonId === activeView && activeLessonZone === 'dialogue' && (
                    <div className="absolute -top-7 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
                      <TravelerMascot size="xs" animated={true} showBubble={true} bubbleText="Here!" />
                    </div>
                  )}
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#8F2028] bg-[#2E4A62] text-2xl text-[#F1E5CC] shadow-inner transition-transform group-hover:scale-105">
                    💬
                  </div>
                  <h4 className="mt-4 font-serif text-xl font-bold text-[#29231F]">
                    对话
                  </h4>
                  <p className="text-xs font-bold text-[#2E4A62]">
                    Dialogues
                  </p>
                  <span className="mt-4 rounded-lg bg-[#2E4A62]/15 px-3 py-1 text-xs font-bold text-[#2E4A62] group-hover:bg-[#2E4A62] group-hover:text-[#F1E5CC] transition-colors">
                    Practice Talks
                  </span>
                </button>

                {/* Stage 3: Grammar */}
                <button
                  type="button"
                  onClick={() => {
                    playChime('select', muted);
                    onJumpLesson(activeView, 'grammar');
                    onClose();
                  }}
                  className={`group relative flex flex-col items-center rounded-2xl border-2 bg-white p-5 text-center shadow-lg transition-all duration-300 hover:-translate-y-1 hover:border-[#8F2028] hover:shadow-xl ${
                    activeLessonId === activeView && activeLessonZone === 'grammar'
                      ? 'border-[#8F2028] ring-4 ring-[#8F2028]/25 scale-[1.02]'
                      : 'border-[#8F2028]/40'
                  }`}
                >
                  {activeLessonId === activeView && activeLessonZone === 'grammar' && (
                    <div className="absolute -top-7 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
                      <TravelerMascot size="xs" animated={true} showBubble={true} bubbleText="Here!" />
                    </div>
                  )}
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#8F2028] bg-[#8F5B1F] text-2xl text-[#F1E5CC] shadow-inner transition-transform group-hover:scale-105">
                    📐
                  </div>
                  <h4 className="mt-4 font-serif text-xl font-bold text-[#29231F]">
                    语法
                  </h4>
                  <p className="text-xs font-bold text-[#8F5B1F]">
                    Grammar
                  </p>
                  <span className="mt-4 rounded-lg bg-[#8F5B1F]/15 px-3 py-1 text-xs font-bold text-[#8F5B1F] group-hover:bg-[#8F5B1F] group-hover:text-[#F1E5CC] transition-colors">
                    Master Rules
                  </span>
                </button>

                {/* Stage 4: Practice */}
                <button
                  type="button"
                  onClick={() => {
                    playChime('select', muted);
                    onJumpLesson(activeView, 'practice');
                    onClose();
                  }}
                  className={`group relative flex flex-col items-center rounded-2xl border-2 bg-white p-5 text-center shadow-lg transition-all duration-300 hover:-translate-y-1 hover:border-[#8F2028] hover:shadow-xl ${
                    activeLessonId === activeView && activeLessonZone === 'practice'
                      ? 'border-[#8F2028] ring-4 ring-[#8F2028]/25 scale-[1.02]'
                      : 'border-[#8F2028]/40'
                  }`}
                >
                  {activeLessonId === activeView && activeLessonZone === 'practice' && (
                    <div className="absolute -top-7 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
                      <TravelerMascot size="xs" animated={true} showBubble={true} bubbleText="Here!" />
                    </div>
                  )}
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#8F2028] bg-[#8F2028] text-2xl text-[#F1E5CC] shadow-inner transition-transform group-hover:scale-105">
                    🎯
                  </div>
                  <h4 className="mt-4 font-serif text-xl font-bold text-[#29231F]">
                    练习
                  </h4>
                  <p className="text-xs font-bold text-[#8F2028]">
                    Practice
                  </p>
                  <span className="mt-4 rounded-lg bg-[#8F2028]/15 px-3 py-1 text-xs font-bold text-[#8F2028] group-hover:bg-[#8F2028] group-hover:text-[#F1E5CC] transition-colors">
                    Play Games
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Bar: Quick Return to City Map and Close */}
        <div className="relative z-10 flex shrink-0 items-center justify-between border-t-2 border-[#8F2028]/25 bg-[#DFCEAA]/70 px-4 py-3 md:px-8 md:py-3.5 backdrop-blur-sm">
          <button
            type="button"
            onClick={() => {
              playChime('select', muted);
              onNavigate('map');
              onClose();
            }}
            className="inline-flex items-center gap-2 text-xs font-bold text-[#8F2028] hover:underline"
          >
            <Compass className="h-4 w-4" />
            <span>Return to City Map</span>
          </button>

          <button
            type="button"
            onClick={handleClose}
            className="rounded-xl bg-[#8F2028] px-6 py-2 text-xs font-bold text-[#F1E5CC] shadow-md hover:bg-[#A92831] transition-transform hover:scale-105"
          >
            Close Map
          </button>
        </div>
      </div>
    </div>
  );
};
