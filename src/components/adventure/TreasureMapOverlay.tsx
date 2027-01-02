import React from 'react';
import { X, Lock, Check, Sparkles, Compass, ArrowLeft } from 'lucide-react';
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

import { MapViewMode } from './JourneySidebar';

type AppRoute = 'entrance' | 'map' | MainDestinationId;
type MapViewTab = MapViewMode;

interface TreasureMapOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  route: AppRoute;
  activeLessonId?: LessonId | null;
  activeLessonZone?: LessonZoneId;
  activeTrainingActivity?: TrainingJourneyLocationId | null;
  activeView: MapViewTab;
  onChangeView: (view: MapViewTab) => void;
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
}

export const TreasureMapOverlay: React.FC<TreasureMapOverlayProps> = ({
  isOpen,
  onClose,
  route,
  activeLessonId = null,
  activeLessonZone = 'intro',
  activeTrainingActivity = null,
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
}) => {
  if (!isOpen) return null;

  const l5Summary = getLessonCompletionSummary('lesson-5', adventure.completedZones, masteredVocab, scores);
  const l6Summary = getLessonCompletionSummary('lesson-6', adventure.completedZones, masteredVocab, scores);
  const twSummary = getTrainingWorldSummary(trainingState, scores);

  const l5Complete = l5Summary.isComplete;
  const l6Complete = l6Summary.isComplete;
  const examUnlocked = l5Complete && l6Complete;

  const handleClose = () => {
    playChime('select', muted);
    onClose();
  };

  const handleSwitchTab = (tab: MapViewTab) => {
    playChime('select', muted);
    onChangeView(tab);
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
              className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition-all ${
                activeView === 'academy'
                  ? 'bg-[#8F2028] text-[#F1E5CC] shadow'
                  : 'text-[#29231F] hover:bg-[#E2D2B0]'
              }`}
            >
              🏫 Academy
            </button>
            <button
              type="button"
              onClick={() => handleSwitchTab('training-world')}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition-all ${
                activeView === 'training-world'
                  ? 'bg-[#8F2028] text-[#F1E5CC] shadow'
                  : 'text-[#29231F] hover:bg-[#E2D2B0]'
              }`}
            >
              🏮 Training
            </button>
            <button
              type="button"
              onClick={() => handleSwitchTab('lesson-5')}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition-all ${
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
              className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition-all ${
                activeView === 'lesson-6'
                  ? 'bg-[#8F2028] text-[#F1E5CC] shadow'
                  : 'text-[#29231F] hover:bg-[#E2D2B0]'
              }`}
            >
              🏮 Lesson 6
            </button>
          </div>

          {/* Live Rewards + Close Button */}
          <div className="flex shrink-0 items-center gap-2">
            <div
              className="hidden sm:flex items-center gap-1.5"
              aria-label="Current rewards"
            >
              <div className="inline-flex items-center gap-1 rounded-lg border border-[#D5A34A]/65 bg-[#FAF4E8] px-2.5 py-1 shadow-sm">
                <span aria-hidden="true" className="text-xs leading-none">⭐</span>
                <span className="tabular-nums text-xs font-extrabold text-[#29231F]">
                  {totalStars}
                </span>
                <span className="hidden lg:inline text-[10px] font-bold text-[#8F5B1F]">
                  {totalStars === 1 ? 'Star' : 'Stars'}
                </span>
              </div>
              <div className="inline-flex items-center gap-1 rounded-lg border border-[#D5A34A]/65 bg-[#FAF4E8] px-2.5 py-1 shadow-sm">
                <span aria-hidden="true" className="text-xs leading-none">✨</span>
                <span className="tabular-nums text-xs font-extrabold text-[#29231F]">
                  {totalXP}
                </span>
                <span className="text-[10px] font-bold text-[#8F5B1F]">XP</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleClose}
              aria-label="Close treasure map and return to sidebar"
              className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#8F2028] bg-[#F1E5CC] text-[#8F2028] shadow-md transition-all hover:bg-[#8F2028] hover:text-[#F1E5CC]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Mobile Live Rewards Strip */}
        <div
          className="relative z-10 flex items-center justify-center gap-3 border-b border-[#8F2028]/15 bg-[#EFE2C6] px-3 py-1.5 sm:hidden"
          aria-label="Current rewards"
        >
          <span className="inline-flex items-center gap-1 rounded-md border border-[#D5A34A]/60 bg-[#FAF4E8] px-2 py-0.5 text-[11px] font-extrabold text-[#29231F] tabular-nums">
            <span aria-hidden="true">⭐</span> {totalStars} {totalStars === 1 ? 'Star' : 'Stars'}
          </span>
          <span className="inline-flex items-center gap-1 rounded-md border border-[#D5A34A]/60 bg-[#FAF4E8] px-2 py-0.5 text-[11px] font-extrabold text-[#29231F] tabular-nums">
            <span aria-hidden="true">✨</span> {totalXP} XP
          </span>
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
            Academy
          </button>
          <button
            type="button"
            onClick={() => handleSwitchTab('training-world')}
            className={`flex-1 rounded py-1 text-[11px] font-bold ${
              activeView === 'training-world' ? 'bg-[#8F2028] text-[#F1E5CC]' : 'text-[#29231F]'
            }`}
          >
            Training
          </button>
          <button
            type="button"
            onClick={() => handleSwitchTab('lesson-5')}
            className={`flex-1 rounded py-1 text-[11px] font-bold ${
              activeView === 'lesson-5' ? 'bg-[#8F2028] text-[#F1E5CC]' : 'text-[#29231F]'
            }`}
          >
            L5
          </button>
          <button
            type="button"
            onClick={() => handleSwitchTab('lesson-6')}
            className={`flex-1 rounded py-1 text-[11px] font-bold ${
              activeView === 'lesson-6' ? 'bg-[#8F2028] text-[#F1E5CC]' : 'text-[#29231F]'
            }`}
          >
            L6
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
                <div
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

                  <button
                    type="button"
                    onClick={() => {
                      playChime('select', muted);
                      handleSwitchTab('training-world');
                    }}
                    className="flex flex-col items-center w-full"
                  >
                    {/* Illustrated Training Garden Landmark */}
                    <div className="relative flex h-24 w-24 items-center justify-center rounded-2xl border-2 border-[#8F2028] bg-[#2E4A62] shadow-inner">
                      <svg className="h-16 w-16 text-[#F1E5CC]" viewBox="0 0 64 64" fill="currentColor">
                        {/* Training Pavilion & Bamboo */}
                        <circle cx="32" cy="32" r="22" fill="#D5A34A" opacity="0.4" />
                        <path d="M18 16 L46 16 L32 28 Z" fill="#D5A34A" />
                        <rect x="22" y="28" width="20" height="26" fill="#8F2028" />
                        <circle cx="32" cy="40" r="6" fill="#F1E5CC" />
                        <line x1="14" y1="50" x2="50" y2="20" stroke="#F1E5CC" strokeWidth="3" />
                        <line x1="14" y1="20" x2="50" y2="50" stroke="#F1E5CC" strokeWidth="3" />
                      </svg>
                      <span className="absolute -bottom-2 rounded-full bg-[#D5A34A] px-2 py-0.5 text-[10px] font-extrabold text-[#10201E] shadow whitespace-nowrap">
                        6 Locations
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
                      <p className="text-[11px] font-semibold text-[#8F5B1F] tabular-nums">
                        {twSummary.completedSignatureCount}/5 Games Complete · + Atelier
                      </p>
                    </div>
                  </button>

                  <div className="mt-3 flex w-full items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        playChime('select', muted);
                        handleSwitchTab('training-world');
                      }}
                      className="rounded-lg bg-[#2E4A62] px-3.5 py-2 text-xs font-bold text-[#F1E5CC] transition-transform hover:scale-105 shadow"
                    >
                      Explore 6 Stops
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playChime('enter', muted);
                        onNavigate('training-world');
                        onClose();
                      }}
                      className="rounded-lg border border-[#2E4A62]/40 bg-white px-3 py-2 text-xs font-bold text-[#2E4A62] hover:border-[#2E4A62]"
                    >
                      Open Hub
                    </button>
                  </div>
                </div>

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
                    <div className="mb-2 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
                      <span className="text-[#8F5B1F]">Jump to Stage</span>
                      <span className={l5Complete ? 'text-[#2D6A4F]' : 'text-[#8F2028]'}>
                        {l5Summary.completedCount}/{l5Summary.totalCorePavilions} Complete
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          { id: 'vocab', icon: '📖', label: 'Vocabulary', done: l5Summary.vocabDone },
                          { id: 'dialogue', icon: '💬', label: 'Dialogues', done: l5Summary.dialogueDone },
                          { id: 'grammar', icon: '📐', label: 'Grammar', done: l5Summary.grammarDone },
                          { id: 'practice', icon: '🎯', label: 'Practice', done: l5Summary.practiceDone },
                        ] as const
                      ).map((stage) => (
                        <button
                          key={stage.id}
                          type="button"
                          onClick={() => {
                            playChime('select', muted);
                            onJumpLesson('lesson-5', stage.id);
                            onClose();
                          }}
                          className={`flex items-center justify-between gap-1 rounded-lg border p-2 text-xs font-bold transition-colors ${
                            stage.done
                              ? 'border-[#2D6A4F]/60 bg-[#EDF6F1] text-[#1E4D38] hover:bg-[#2D6A4F] hover:text-white'
                              : 'border-[#8F2028]/30 bg-white text-[#29231F] hover:bg-[#8F2028] hover:text-[#F1E5CC]'
                          }`}
                        >
                          <span>{stage.icon} {stage.label}</span>
                          {stage.done && (
                            <Check className="h-3.5 w-3.5 shrink-0 text-[#2D6A4F] stroke-[3]" />
                          )}
                        </button>
                      ))}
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
                    <div className="mb-2 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
                      <span className="text-[#8F5B1F]">Jump to Stage</span>
                      <span className={l6Complete ? 'text-[#2D6A4F]' : 'text-[#8F2028]'}>
                        {l6Summary.completedCount}/{l6Summary.totalCorePavilions} Complete
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          { id: 'vocab', icon: '📖', label: 'Vocabulary', done: l6Summary.vocabDone },
                          { id: 'dialogue', icon: '💬', label: 'Dialogues', done: l6Summary.dialogueDone },
                          { id: 'grammar', icon: '📐', label: 'Grammar', done: l6Summary.grammarDone },
                          { id: 'story-3d', icon: '🧊', label: '3D Experience', done: Boolean(l6Summary.story3dDone) },
                          { id: 'practice', icon: '🎯', label: 'Practice', done: l6Summary.practiceDone },
                        ] as const
                      ).map((stage) => (
                        <button
                          key={stage.id}
                          type="button"
                          onClick={() => {
                            playChime('select', muted);
                            onJumpLesson('lesson-6', stage.id);
                            onClose();
                          }}
                          className={`flex items-center justify-between gap-1 rounded-lg border p-2 text-xs font-bold transition-colors ${
                            stage.done
                              ? 'border-[#2D6A4F]/60 bg-[#EDF6F1] text-[#1E4D38] hover:bg-[#2D6A4F] hover:text-white'
                              : 'border-[#8F2028]/30 bg-white text-[#29231F] hover:bg-[#8F2028] hover:text-[#F1E5CC]'
                          }`}
                        >
                          <span>{stage.icon} {stage.label}</span>
                          {stage.done && (
                            <Check className="h-3.5 w-3.5 shrink-0 text-[#2D6A4F] stroke-[3]" />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* VIEW 4: TRAINING WORLD REGION (7 Illustrated Landmarks) */}
          {/* ======================================================== */}
          {activeView === 'training-world' && (
            <div className="mx-auto max-w-4xl space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="font-serif text-2xl md:text-3xl font-bold text-[#29231F]">
                      演练天地 · Training World
                    </h3>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums ${
                        twSummary.completedSignatureCount === twSummary.totalSignatureCount
                          ? 'bg-[#2D6A4F]/15 text-[#2D6A4F]'
                          : 'bg-[#2E4A62]/12 text-[#2E4A62]'
                      }`}
                    >
                      {twSummary.completedSignatureCount === twSummary.totalSignatureCount && (
                        <Check className="h-3 w-3 stroke-[3]" />
                      )}
                      <span>
                        {twSummary.completedSignatureCount}/{twSummary.totalSignatureCount} Games Complete · + Atelier
                      </span>
                    </span>
                  </div>
                  <p className="text-xs font-bold text-[#8F5B1F]">
                    Pick an activity to jump in
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSwitchTab('realm')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#8F2028]/40 bg-[#F4EADA] px-3 py-1.5 text-xs font-bold text-[#8F2028] hover:bg-white"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Back to Realm</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playChime('enter', muted);
                      onNavigate('training-world');
                      onClose();
                    }}
                    className="rounded-lg bg-[#2E4A62] px-3.5 py-1.5 text-xs font-bold text-[#F1E5CC] shadow hover:bg-[#3A5C78]"
                  >
                    Open World Hub
                  </button>
                </div>
              </div>

              {/* Desktop Illustrated Region Canvas */}
              <div
                className="relative hidden overflow-hidden rounded-2xl border-2 border-[#8F2028]/45 bg-[#F6ECD5] shadow-inner md:block"
                style={{
                  minHeight: '500px',
                  backgroundImage: `
                    radial-gradient(circle at 18% 22%, rgba(169,56,44,0.10) 0%, transparent 28%),
                    radial-gradient(circle at 50% 18%, rgba(46,74,98,0.11) 0%, transparent 26%),
                    radial-gradient(circle at 82% 24%, rgba(213,163,74,0.18) 0%, transparent 28%),
                    radial-gradient(circle at 52% 76%, rgba(82,121,111,0.14) 0%, transparent 38%),
                    linear-gradient(180deg, #FBF4E4 0%, #EFE1C2 62%, #E5D4AE 100%)
                  `,
                }}
              >
                {/* Painted Environmental Hills, Clouds & Connecting Trails */}
                <svg
                  className="pointer-events-none absolute inset-0 h-full w-full"
                  viewBox="0 0 1000 500"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  {/* Soft distant mountain ridges */}
                  <path d="M0 320 Q160 220 340 290 T720 260 T1000 310 L1000 500 L0 500 Z" fill="#52796F" opacity="0.12" />
                  <path d="M0 390 Q240 315 510 385 T1000 365 L1000 500 L0 500 Z" fill="#3B5249" opacity="0.14" />
                  {/* Gentle winding stream */}
                  <path d="M0 435 Q250 385 500 445 T1000 415" fill="none" stroke="#5B8FA3" strokeWidth="18" opacity="0.20" strokeLinecap="round" />
                  {/* Drifting clouds */}
                  <path d="M65 82 Q82 66 105 74 Q124 62 146 76 Q160 76 160 88 L65 88 Z" fill="#FFFFFF" opacity="0.65" />
                  <path d="M620 62 Q638 46 662 54 Q682 44 704 58 L704 68 L620 68 Z" fill="#FFFFFF" opacity="0.58" />
                  {/* Winding dotted treasure trails linking all 6 stops */}
                  <path
                    d="M 180 110 Q 340 60 500 90 T 820 110 Q 860 225 820 340 Q 660 400 500 380 Q 340 400 180 340 Q 140 225 180 110"
                    fill="none"
                    stroke="#8F2028"
                    strokeWidth="4"
                    strokeDasharray="8 10"
                    opacity="0.45"
                    strokeLinecap="round"
                  />
                  {/* Cross-bridge shortcut connecting top-center to bottom-center */}
                  <path
                    d="M 500 90 Q 485 235 500 380"
                    fill="none"
                    stroke="#8F5B1F"
                    strokeWidth="2.5"
                    strokeDasharray="5 9"
                    opacity="0.32"
                  />
                </svg>

                {/* Six Illustrated Landmark Stations */}
                {TRAINING_JOURNEY_LOCATIONS.map((loc) => {
                  const progress = twSummary.byId[loc.id];
                  const isCurrent =
                    route === 'training-world' && activeTrainingActivity === loc.id;
                  const isCompleted = progress.status === 'completed';
                  const isInProgress = progress.status === 'in-progress';

                  return (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => {
                        playChime('select', muted);
                        onJumpTrainingActivity(loc.id);
                        onClose();
                      }}
                      style={{
                        left: `${loc.mapX}%`,
                        top: `${loc.mapY}%`,
                      }}
                      aria-label={`Enter ${loc.en} (${loc.zh}) — ${
                        isCompleted
                          ? 'Completed'
                          : isInProgress
                          ? 'In Progress'
                          : 'Not Started'
                      }`}
                      className={`group absolute -translate-x-1/2 -translate-y-1/2 flex w-[172px] flex-col items-center rounded-2xl border-2 p-2.5 text-center shadow-lg transition-all duration-300 hover:-translate-y-[54%] hover:scale-105 hover:shadow-2xl ${
                        isCurrent
                          ? 'z-30 border-[#8F2028] bg-white ring-4 ring-[#8F2028]/25'
                          : isCompleted
                          ? 'z-20 border-[#2D6A4F]/75 bg-[#F4FBF7]/95 hover:border-[#2D6A4F]'
                          : isInProgress
                          ? 'z-20 border-[#D5A34A] bg-[#FFF9EE]/95 hover:border-[#8F2028]'
                          : 'z-10 border-[#8F2028]/40 bg-[#FAF4E8]/94 hover:border-[#8F2028] hover:bg-white'
                      }`}
                    >
                      {/* Panda Traveler Marker */}
                      {isCurrent && (
                        <div className="pointer-events-none absolute -top-8 left-1/2 z-30 -translate-x-1/2">
                          <TravelerMascot
                            size="xs"
                            animated={true}
                            showBubble={true}
                            bubbleText="Here!"
                          />
                        </div>
                      )}

                      {/* Status Seal */}
                      {isCompleted && (
                        <span
                          className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#2D6A4F] text-white shadow"
                          title={`${loc.en} Completed`}
                        >
                          <Check className="h-3.5 w-3.5 stroke-[3]" />
                        </span>
                      )}
                      {!isCompleted && isInProgress && (
                        <span
                          className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-[#D5A34A] text-[10px] font-black text-[#10201E] shadow"
                          title={`${loc.en} In Progress`}
                        >
                          •
                        </span>
                      )}

                      {/* Distinct Illustrated Landmark Medallion */}
                      <div
                        className={`flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#E5C17B] p-1 shadow-inner transition-transform group-hover:scale-105 ${loc.accentBg}`}
                      >
                        <TrainingLandmarkIcon id={loc.id} className="h-full w-full" />
                      </div>

                      <div className="mt-2 space-y-0.5 w-full">
                        <p className="font-serif text-sm font-bold leading-tight text-[#29231F]">
                          {loc.en}
                        </p>
                        <p className={`text-[10px] font-bold ${loc.accentText}`}>
                          {loc.zh} · {loc.zoneLabel}
                        </p>
                      </div>

                      <div className="mt-1.5 flex items-center justify-center gap-1.5">
                        <span
                          className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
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
                              <span>{isCurrent ? 'Done · Here' : 'Completed'}</span>
                            </>
                          ) : isInProgress ? (
                            <span>{progress.trackingLimited ? 'Partial' : 'In Progress'}</span>
                          ) : (
                            <span>Not Started</span>
                          )}
                        </span>
                      </div>

                      <span className="mt-1 text-[9px] font-semibold text-[#29231F]/65 tabular-nums">
                        {progress.meta}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Mobile Illustrated Card Grid */}
              <div className="grid grid-cols-2 gap-3 md:hidden">
                {TRAINING_JOURNEY_LOCATIONS.map((loc) => {
                  const progress = twSummary.byId[loc.id];
                  const isCurrent =
                    route === 'training-world' && activeTrainingActivity === loc.id;
                  const isCompleted = progress.status === 'completed';
                  const isInProgress = progress.status === 'in-progress';

                  return (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => {
                        playChime('select', muted);
                        onJumpTrainingActivity(loc.id);
                        onClose();
                      }}
                      className={`relative flex flex-col items-center rounded-2xl border-2 p-3.5 text-center shadow-md transition-all ${
                        isCurrent
                          ? 'border-[#8F2028] bg-white ring-2 ring-[#8F2028]/25'
                          : isCompleted
                          ? 'border-[#2D6A4F]/70 bg-[#F4FBF7]'
                          : isInProgress
                          ? 'border-[#D5A34A] bg-[#FFF9EE]'
                          : 'border-[#8F2028]/35 bg-[#FAF4E8]'
                      }`}
                    >
                      {isCompleted && (
                        <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#2D6A4F] text-white shadow">
                          <Check className="h-3 w-3 stroke-[3]" />
                        </span>
                      )}
                      <div
                        className={`flex h-12 w-12 items-center justify-center rounded-xl border border-[#E5C17B] p-1 shadow-inner ${loc.accentBg}`}
                      >
                        <TrainingLandmarkIcon id={loc.id} className="h-full w-full" />
                      </div>
                      <p className="mt-2 font-serif text-xs font-bold leading-snug text-[#29231F]">
                        {loc.en}
                      </p>
                      <p className={`text-[10px] font-bold ${loc.accentText}`}>{loc.zh}</p>
                      <span
                        className={`mt-1.5 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase ${
                          isCompleted
                            ? 'bg-[#2D6A4F]/15 text-[#2D6A4F]'
                            : isInProgress
                            ? 'bg-[#D5A34A]/25 text-[#8F5B1F]'
                            : 'bg-[#8F5B1F]/10 text-[#6F5230]'
                        }`}
                      >
                        {isCompleted
                          ? 'Completed'
                          : isInProgress
                          ? progress.trackingLimited
                            ? 'In Progress (Partial)'
                            : 'In Progress'
                          : 'Not Started'}
                      </span>
                      <span className="mt-0.5 text-[9px] text-[#29231F]/65 tabular-nums">
                        {progress.meta}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Honest Progress Tracking Legend */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-[#8F5B1F]/35 bg-[#FAF4E8]/85 px-4 py-2.5 text-[11px] text-[#5C4426]">
                <div className="flex flex-wrap items-center gap-4 font-semibold">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#2D6A4F] text-white">
                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                    </span>
                    Completed
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-full bg-[#D5A34A]" />
                    In Progress
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-full border border-[#8F2028]/45 bg-[#FAF4E8]" />
                    Not Started
                  </span>
                </div>
                <span className="text-[10px]">
                  Progress saves automatically.
                </span>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* VIEW 3: INDIVIDUAL LESSON (4 Stages: Vocabulary, Dialogues, Grammar, Practice) */}
          {/* ======================================================== */}
          {(activeView === 'lesson-5' || activeView === 'lesson-6') && (() => {
            const summary = activeView === 'lesson-5' ? l5Summary : l6Summary;
            const stageCards: {
              id: Exclude<LessonZoneId, 'intro'>;
              zh: string;
              en: string;
              icon: string;
              bgClass: string;
              textClass: string;
              ctaBgClass: string;
              ctaHoverClass: string;
              ctaLabel: string;
              done: boolean;
              meta: string;
            }[] = [
              {
                id: 'vocab',
                zh: '词汇',
                en: 'Vocabulary',
                icon: '📖',
                bgClass: 'bg-[#3B5249]',
                textClass: 'text-[#3B5249]',
                ctaBgClass: 'bg-[#3B5249]/15',
                ctaHoverClass: 'group-hover:bg-[#3B5249] group-hover:text-[#F1E5CC]',
                ctaLabel: 'Explore Words',
                done: summary.vocabDone,
                meta: `${summary.vocabMastered}/${summary.vocabTotal} words`,
              },
              {
                id: 'dialogue',
                zh: '对话',
                en: 'Dialogues',
                icon: '💬',
                bgClass: 'bg-[#2E4A62]',
                textClass: 'text-[#2E4A62]',
                ctaBgClass: 'bg-[#2E4A62]/15',
                ctaHoverClass: 'group-hover:bg-[#2E4A62] group-hover:text-[#F1E5CC]',
                ctaLabel: 'Practice Talks',
                done: summary.dialogueDone,
                meta: 'Texts & Roleplay',
              },
              {
                id: 'grammar',
                zh: '语法',
                en: 'Grammar',
                icon: '📐',
                bgClass: 'bg-[#8F5B1F]',
                textClass: 'text-[#8F5B1F]',
                ctaBgClass: 'bg-[#8F5B1F]/15',
                ctaHoverClass: 'group-hover:bg-[#8F5B1F] group-hover:text-[#F1E5CC]',
                ctaLabel: 'Master Rules',
                done: summary.grammarDone,
                meta: 'Sentence Patterns',
              },
              ...(activeView === 'lesson-6'
                ? [
                    {
                      id: 'story-3d' as const,
                      zh: '立体街景',
                      en: '3D Experience',
                      icon: '🧊',
                      bgClass: 'bg-[#3B3F8A]',
                      textClass: 'text-[#3B3F8A]',
                      ctaBgClass: 'bg-[#3B3F8A]/15',
                      ctaHoverClass: 'group-hover:bg-[#3B3F8A] group-hover:text-[#F1E5CC]',
                      ctaLabel: 'Enter 3D Street',
                      done: Boolean(summary.story3dDone),
                      meta: 'Interactive 3D Chapter',
                    },
                  ]
                : []),
              {
                id: 'practice',
                zh: '练习',
                en: 'Practice',
                icon: '🎯',
                bgClass: 'bg-[#8F2028]',
                textClass: 'text-[#8F2028]',
                ctaBgClass: 'bg-[#8F2028]/15',
                ctaHoverClass: 'group-hover:bg-[#8F2028] group-hover:text-[#F1E5CC]',
                ctaLabel: 'Play Games',
                done: summary.practiceDone,
                meta: `⭐ ${summary.gameStats.stars}/${summary.gameStats.maxStars} stars`,
              },
            ];

            return (
              <div className="mx-auto max-w-5xl space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="font-serif text-2xl md:text-3xl font-bold text-[#29231F]">
                        {activeView === 'lesson-5' ? '第五课 · Lesson 5' : '第六课 · Lesson 6'}
                      </h3>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums ${
                          summary.isComplete
                            ? 'bg-[#2D6A4F]/15 text-[#2D6A4F]'
                            : 'bg-[#8F2028]/12 text-[#8F2028]'
                        }`}
                      >
                        {summary.isComplete && <Check className="h-3 w-3 stroke-[3]" />}
                        <span>{summary.completedCount}/{summary.totalCorePavilions} Complete</span>
                      </span>
                    </div>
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

                {/* Sequential Illustrated Stage Cards — Always Visible */}
                <div
                  className={`grid gap-4 pt-5 sm:grid-cols-2 ${
                    stageCards.length === 5 ? 'lg:grid-cols-5' : 'lg:grid-cols-4'
                  }`}
                >
                  {stageCards.map((stage) => {
                    const isCurrent =
                      activeLessonId === activeView && activeLessonZone === stage.id;
                    return (
                      <button
                        key={stage.id}
                        type="button"
                        onClick={() => {
                          playChime('select', muted);
                          onJumpLesson(activeView, stage.id);
                          onClose();
                        }}
                        className={`group relative flex flex-col items-center rounded-2xl border-2 p-5 text-center shadow-lg transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${
                          isCurrent
                            ? 'border-[#8F2028] bg-white ring-4 ring-[#8F2028]/25 scale-[1.02]'
                            : stage.done
                            ? 'border-[#2D6A4F]/65 bg-[#F3FAF6] hover:border-[#2D6A4F]'
                            : 'border-[#8F2028]/40 bg-white hover:border-[#8F2028]'
                        }`}
                      >
                        {/* Panda Traveler Marker on Current Stage */}
                        {isCurrent && (
                          <div className="absolute -top-7 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
                            <TravelerMascot
                              size="xs"
                              animated={true}
                              showBubble={true}
                              bubbleText="Here!"
                            />
                          </div>
                        )}

                        {/* Completed Green Checkmark Seal — always visible when complete */}
                        {stage.done && (
                          <span
                            className="absolute right-2.5 top-2.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#2D6A4F] text-white shadow"
                            title={`${stage.en} Complete`}
                          >
                            <Check className="h-3.5 w-3.5 stroke-[3]" />
                          </span>
                        )}

                        <div
                          className={`flex h-16 w-16 items-center justify-center rounded-2xl border border-[#8F2028] ${stage.bgClass} text-2xl text-[#F1E5CC] shadow-inner transition-transform group-hover:scale-105`}
                        >
                          {stage.icon}
                        </div>

                        <h4 className="mt-4 font-serif text-xl font-bold text-[#29231F]">
                          {stage.zh}
                        </h4>
                        <p className={`text-xs font-bold ${stage.textClass}`}>
                          {stage.en}
                        </p>

                        {/* Clear Status Badge */}
                        <span
                          className={`mt-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                            stage.done
                              ? 'bg-[#2D6A4F]/15 text-[#2D6A4F]'
                              : isCurrent
                              ? 'bg-[#8F2028]/12 text-[#8F2028]'
                              : 'bg-[#8F5B1F]/10 text-[#8F5B1F]'
                          }`}
                        >
                          {stage.done ? (
                            <>
                              <Check className="h-2.5 w-2.5 stroke-[3]" />
                              <span>{isCurrent ? 'Complete · Here' : 'Complete'}</span>
                            </>
                          ) : isCurrent ? (
                            <span>Current</span>
                          ) : (
                            <span>Upcoming</span>
                          )}
                        </span>

                        <p className="mt-1.5 text-[10px] font-medium text-[#29231F]/65 tabular-nums">
                          {stage.meta}
                        </p>

                        <span
                          className={`mt-3 rounded-lg ${stage.ctaBgClass} px-3 py-1 text-xs font-bold ${stage.textClass} ${stage.ctaHoverClass} transition-colors`}
                        >
                          {stage.ctaLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()}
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
            Back to Sidebar
          </button>
        </div>
      </div>
    </div>
  );
};
