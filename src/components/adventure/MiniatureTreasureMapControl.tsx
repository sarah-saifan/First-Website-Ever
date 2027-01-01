import React from 'react';
import { Compass, Map } from 'lucide-react';
import { LessonId } from '../../data/adventureState';
import { playChime } from '../../utils/audio';

interface MiniatureTreasureMapControlProps {
  muted: boolean;
  route?: string;
  activeLessonId?: LessonId | null;
  onOpenMap: () => void;
}

export const MiniatureTreasureMapControl: React.FC<MiniatureTreasureMapControlProps> = ({
  muted,
  route = 'map',
  activeLessonId = null,
  onOpenMap,
}) => {
  const handleClick = () => {
    playChime('select', muted);
    onOpenMap();
  };

  // Concise current location label
  let locationLabel = 'City Map · 城市全景';
  if (activeLessonId === 'lesson-5') {
    locationLabel = 'Lesson 5 · 第五课';
  } else if (activeLessonId === 'lesson-6') {
    locationLabel = 'Lesson 6 · 第六课';
  } else if (route === 'academy') {
    locationLabel = 'Academy · 书院';
  } else if (route === 'training-world') {
    locationLabel = 'Training · 演练天地';
  } else if (route === 'adventure-gate') {
    locationLabel = 'Final Exam · 冒险之门';
  }

  return (
    <aside
      aria-label="Folded Traveler's Map Control"
      className="fixed bottom-5 left-5 z-40"
    >
      <button
        type="button"
        onClick={handleClick}
        aria-label={`Open illustrated adventure treasure map. Current location: ${locationLabel}`}
        className="group relative flex items-center gap-3 overflow-hidden rounded-xl border-2 border-[#8F2028] bg-[#DFCEAA] px-3.5 py-2.5 shadow-[0_12px_32px_rgba(0,0,0,0.65)] transition-all duration-200 hover:-translate-y-1 hover:border-[#D5A34A] hover:shadow-[0_16px_40px_rgba(213,163,74,0.35)]"
        style={{
          backgroundImage:
            'linear-gradient(135deg, #EADCC0 0%, #DFCEAA 40%, #CFBC90 100%)',
        }}
      >
        {/* Parchment Fold Crease Simulation */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-12 w-[1px] bg-[#B0996E]/50 shadow-[1px_0_2px_rgba(255,255,255,0.4)]"
        />

        {/* Vintage Folded Map Icon with Wax Seal Badge */}
        <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#8F2028]/80 bg-[#8F2028] text-[#F1E5CC] shadow-inner transition-transform group-hover:scale-105">
          <Map className="h-5 w-5 text-[#E5C17B]" />
          {/* Compass needle accent */}
          <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full border border-[#D5A34A] bg-[#2E4A62] shadow">
            <Compass className="h-2.5 w-2.5 text-[#E5C17B]" />
          </span>
        </div>

        {/* Map Label and Location Indicator */}
        <div className="flex flex-col items-start text-left">
          <div className="flex items-center gap-1.5">
            <span className="font-serif text-sm font-bold leading-none text-[#29231F]">
              寻宝图
            </span>
            <span className="text-[10px] font-semibold text-[#8F5B1F]">
              Xúnbǎo tú
            </span>
          </div>

          {/* Current Location Badge */}
          <div className="mt-1 flex items-center gap-1 rounded bg-[#8F2028]/10 px-1.5 py-0.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[#8F2028] animate-pulse" />
            <span className="font-display text-[10px] font-bold text-[#8F2028] tracking-tight">
              {locationLabel}
            </span>
          </div>
        </div>

        {/* Tactile map corner fold ribbon */}
        <div
          aria-hidden="true"
          className="absolute -right-6 -top-6 h-12 w-12 rotate-45 bg-[#D5A34A]/25"
        />
      </button>
    </aside>
  );
};
