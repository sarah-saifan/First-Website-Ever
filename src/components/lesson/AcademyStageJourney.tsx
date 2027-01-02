import React from 'react';
import { Check, ArrowRight } from 'lucide-react';
import { LessonWorldConfig, LessonZoneId } from '../../data/lessonWorlds';
import { ChineseText } from '../ChineseText';

export type AcademyStageId = Exclude<LessonZoneId, 'intro'>;

const STAGE_THEME: Record<
  AcademyStageId,
  {
    stepNum: number;
    shortLabel: string;
    bg: string;
    border: string;
    ring: string;
    badgeBg: string;
    text: string;
  }
> = {
  vocab: {
    stepNum: 1,
    shortLabel: 'Vocabulary',
    bg: 'from-[#2D6A4F]/95 to-[#182D2B]/98',
    border: 'border-[#74C69D]/60',
    ring: 'ring-[#74C69D]/55',
    badgeBg: 'bg-[#2D6A4F]',
    text: 'text-[#D8F3DC]',
  },
  dialogue: {
    stepNum: 2,
    shortLabel: 'Dialogues',
    bg: 'from-[#B96842]/92 to-[#6E3B28]/98',
    border: 'border-[#F4C28E]/65',
    ring: 'ring-[#F4C28E]/55',
    badgeBg: 'bg-[#B96842]',
    text: 'text-[#FDEBD0]',
  },
  grammar: {
    stepNum: 3,
    shortLabel: 'Grammar',
    bg: 'from-[#365D75]/95 to-[#1B3342]/98',
    border: 'border-[#9CC5DE]/60',
    ring: 'ring-[#9CC5DE]/55',
    badgeBg: 'bg-[#365D75]',
    text: 'text-[#E3F2FA]',
  },
  'story-3d': {
    stepNum: 4,
    shortLabel: '3D Experience',
    bg: 'from-[#3B3F8A]/95 to-[#1F2250]/98',
    border: 'border-[#B8BFFF]/65',
    ring: 'ring-[#B8BFFF]/55',
    badgeBg: 'bg-[#3B3F8A]',
    text: 'text-[#ECEEFF]',
  },
  practice: {
    stepNum: 5,
    shortLabel: 'Practice',
    bg: 'from-[#8F2028]/95 to-[#5C151A]/98',
    border: 'border-[#E5C17B]/70',
    ring: 'ring-[#E5C17B]/60',
    badgeBg: 'bg-[#8F2028]',
    text: 'text-[#FBE8D3]',
  },
};

/**
 * Custom hand-crafted illustrated SVG emblems for the 4 connected Academy learning stages.
 */
export const AcademyStageEmblem: React.FC<{
  stage: AcademyStageId;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}> = React.memo(({ stage, size = 'md', className = '' }) => {
  const dims =
    size === 'sm' ? 'h-9 w-9' : size === 'lg' ? 'h-16 w-16' : 'h-12 w-12';

  const renderArtwork = () => {
    switch (stage) {
      case 'vocab':
        // Word Discovery Garden: open scroll & sprouting jade leaves
        return (
          <>
            <circle cx="32" cy="32" r="28" fill="#1E4738" />
            <circle cx="32" cy="32" r="24" fill="#2D6A4F" opacity="0.55" />
            {/* Open parchment card */}
            <rect x="16" y="21" width="32" height="26" rx="5" fill="#FAF4E8" stroke="#E5C17B" strokeWidth="2" />
            <path d="M23 29 H41 M23 35 H35 M23 41 H39" stroke="#2D6A4F" strokeWidth="2.2" strokeLinecap="round" />
            {/* Sprouting leaf top */}
            <path d="M32 21 C32 14 25 11 21 15 C24 19 28 21 32 21 Z" fill="#95D5B2" />
            <path d="M32 21 C32 14 39 11 43 15 C40 19 36 21 32 21 Z" fill="#74C69D" />
            <circle cx="32" cy="14" r="2.2" fill="#E5C17B" />
          </>
        );
      case 'dialogue':
        // Friendly Teahouse Conversation: dual warm speech bubbles & teacup sparkle
        return (
          <>
            <circle cx="32" cy="32" r="28" fill="#5A2F20" />
            <circle cx="32" cy="32" r="24" fill="#B96842" opacity="0.45" />
            {/* Back bubble */}
            <rect x="24" y="15" width="25" height="19" rx="6" fill="#E5C17B" />
            <path d="M40 33 L45 39 L43 32 Z" fill="#E5C17B" />
            {/* Front cream bubble */}
            <rect x="14" y="26" width="28" height="20" rx="7" fill="#FAF4E8" stroke="#8F2028" strokeWidth="1.8" />
            <path d="M22 45 L18 51 L26 45 Z" fill="#FAF4E8" />
            <circle cx="23" cy="36" r="2.3" fill="#B96842" />
            <circle cx="28.5" cy="36" r="2.3" fill="#8F2028" />
            <circle cx="34" cy="36" r="2.3" fill="#D5A34A" />
          </>
        );
      case 'grammar':
        // Sentence-Building Workshop: snapping woodblock puzzle bricks
        return (
          <>
            <circle cx="32" cy="32" r="28" fill="#1C3545" />
            <circle cx="32" cy="32" r="24" fill="#365D75" opacity="0.5" />
            {/* Three interlocking sentence blocks */}
            <rect x="13" y="29" width="16" height="16" rx="4" fill="#FAF4E8" stroke="#9CC5DE" strokeWidth="1.8" />
            <rect x="35" y="29" width="16" height="16" rx="4" fill="#FDEBD0" stroke="#E5C17B" strokeWidth="1.8" />
            <rect x="24" y="15" width="16" height="16" rx="4" fill="#E5C17B" stroke="#FAF4E8" strokeWidth="1.8" />
            {/* Connector dots */}
            <path d="M29 37 H35" stroke="#E5C17B" strokeWidth="2.8" strokeLinecap="round" />
            <circle cx="21" cy="37" r="2.5" fill="#2D6A4F" />
            <circle cx="43" cy="37" r="2.5" fill="#8F2028" />
            <circle cx="32" cy="23" r="2.5" fill="#1C3545" />
          </>
        );
      case 'story-3d':
        // 3D Street Experience: isometric glowing lantern cube
        return (
          <>
            <circle cx="32" cy="32" r="28" fill="#1F2250" />
            <circle cx="32" cy="32" r="24" fill="#3B3F8A" opacity="0.6" />
            {/* Isometric 3D cube */}
            <polygon points="32,14 48,23 32,32 16,23" fill="#E5C17B" />
            <polygon points="16,23 32,32 32,50 16,41" fill="#5D64C2" stroke="#FAF4E8" strokeWidth="1.2" strokeLinejoin="round" />
            <polygon points="48,23 32,32 32,50 48,41" fill="#2A2F6E" stroke="#FAF4E8" strokeWidth="1.2" strokeLinejoin="round" />
            {/* Tiny golden sparkle */}
            <circle cx="32" cy="23" r="3" fill="#FAF4E8" />
          </>
        );
      case 'practice':
        // Playful Challenge Courtyard: glowing red lantern & golden star
        return (
          <>
            <circle cx="32" cy="32" r="28" fill="#52151B" />
            <circle cx="32" cy="32" r="24" fill="#8F2028" opacity="0.6" />
            {/* Lantern cap & body */}
            <rect x="26" y="14" width="12" height="4" rx="2" fill="#E5C17B" />
            <ellipse cx="32" cy="31" rx="15" ry="13" fill="#C84B31" stroke="#E5C17B" strokeWidth="2" />
            <ellipse cx="32" cy="31" rx="8" ry="12.5" fill="none" stroke="#E5C17B" strokeWidth="1.2" opacity="0.7" />
            <rect x="26" y="43" width="12" height="4" rx="2" fill="#E5C17B" />
            <line x1="32" y1="47" x2="32" y2="53" stroke="#E5C17B" strokeWidth="2.5" strokeLinecap="round" />
            {/* Star in lantern */}
            <path
              d="M32 23 L34.2 28.1 L39.7 28.5 L35.5 32 L36.8 37.3 L32 34.4 L27.2 37.3 L28.5 32 L24.3 28.5 L29.8 28.1 Z"
              fill="#FAF4E8"
            />
          </>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 64 64"
      className={`${dims} shrink-0 drop-shadow-[0_4px_10px_rgba(0,0,0,0.3)] ${className}`}
      aria-hidden="true"
    >
      {renderArtwork()}
    </svg>
  );
});
AcademyStageEmblem.displayName = 'AcademyStageEmblem';

/**
 * Distinct circular scene emblem for Lesson 5 (Sunlit Courtyard) & Lesson 6 (Lantern Street).
 */
export const AcademyLessonBadge: React.FC<{
  lessonId: 'lesson-5' | 'lesson-6';
  size?: 'sm' | 'md';
}> = React.memo(({ lessonId, size = 'md' }) => {
  const cls = size === 'sm' ? 'h-10 w-10' : 'h-12 w-12';
  const isL6 = lessonId === 'lesson-6';

  return (
    <svg viewBox="0 0 64 64" className={`${cls} shrink-0 drop-shadow-md`} aria-hidden="true">
      {isL6 ? (
        <>
          <circle cx="32" cy="32" r="30" fill="#6E1920" stroke="#E5C17B" strokeWidth="2.5" />
          {/* Dusk moon & glowing street lantern */}
          <circle cx="44" cy="18" r="5" fill="#FDEBD0" />
          <line x1="16" y1="14" x2="48" y2="24" stroke="#E5C17B" strokeWidth="1.5" opacity="0.7" />
          <ellipse cx="26" cy="32" rx="10" ry="12" fill="#C84B31" stroke="#E5C17B" strokeWidth="1.8" />
          <rect x="21" y="19" width="10" height="3" rx="1.5" fill="#E5C17B" />
          <rect x="21" y="43" width="10" height="3" rx="1.5" fill="#E5C17B" />
          <circle cx="26" cy="32" r="3.5" fill="#FDEBD0" />
          <path d="M12 52 Q32 45 52 52" stroke="#D5A34A" strokeWidth="2" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="32" cy="32" r="30" fill="#183A33" stroke="#E5C17B" strokeWidth="2.5" />
          {/* Sunlit courtyard sun & curved tiled roof */}
          <circle cx="42" cy="20" r="8" fill="#E5C17B" />
          <path d="M10 34 Q32 22 54 34" stroke="#FAF4E8" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <path d="M14 38 H50" stroke="#D5A34A" strokeWidth="2" strokeLinecap="round" />
          <rect x="22" y="38" width="20" height="14" rx="2" fill="#2D6A4F" stroke="#E5C17B" strokeWidth="1.5" />
          <circle cx="32" cy="45" r="5" fill="#FAF4E8" />
          <path d="M18 52 H46" stroke="#E5C17B" strokeWidth="2" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
});
AcademyLessonBadge.displayName = 'AcademyLessonBadge';

interface AcademyStageJourneyProps {
  lesson: LessonWorldConfig;
  currentZone: LessonZoneId;
  completedZones: string[];
  onSelectZone: (zone: AcademyStageId) => void;
  variant?: 'full' | 'compact';
  onHoverZone?: (zone: LessonZoneId | null) => void;
}

/**
 * Connected 4-stage learning journey bar/trail used on both the Lesson Entrance
 * and inside active learning stages so Vocabulary → Dialogues → Grammar → Practice
 * feels like one continuous illustrated adventure.
 */
export const AcademyStageJourney: React.FC<AcademyStageJourneyProps> = ({
  lesson,
  currentZone,
  completedZones,
  onSelectZone,
  variant = 'full',
  onHoverZone,
}) => {
  const isL6 = lesson.id === 'lesson-6';
  const stages = lesson.zones;
  const completedCount = stages.filter((z) =>
    completedZones.includes(`${lesson.id}:${z.id}`)
  ).length;
  const progressPct = Math.round((completedCount / stages.length) * 100);

  // Determine the first uncompleted stage as "Next Up"
  const nextUpId =
    stages.find((z) => !completedZones.includes(`${lesson.id}:${z.id}`))?.id ?? null;

  if (variant === 'compact') {
    return (
      <div
        className="rounded-2xl border border-[#E5C17B]/35 bg-[#10201E]/88 p-3 shadow-[0_10px_28px_-10px_rgba(0,0,0,0.55)] backdrop-blur-md md:px-4"
        aria-label={`${lesson.numberLabel} learning stages`}
      >
        <div className="mb-2.5 flex items-center justify-between gap-3 px-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#F1E5CC]">
            <span>{lesson.numberLabel} Adventure Trail</span>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="hidden h-2 w-24 overflow-hidden rounded-full bg-[#FAF4E8]/15 sm:block">
              <div
                className="h-full rounded-full transition-[width] duration-500"
                style={{
                  width: `${progressPct}%`,
                  background: isL6
                    ? 'linear-gradient(90deg, #E5C17B 0%, #C84B31 100%)'
                    : 'linear-gradient(90deg, #74C69D 0%, #E5C17B 100%)',
                }}
              />
            </div>
            <span className="tabular-nums text-[11px] font-semibold text-[#E5C17B]">
              {completedCount}/{stages.length} Done
            </span>
          </div>
        </div>

        <div
          className={`grid grid-cols-2 gap-2 ${
            stages.length === 5 ? 'md:grid-cols-5' : 'md:grid-cols-4'
          }`}
        >
          {stages.map((z, idx) => {
            const theme = STAGE_THEME[z.id];
            const isCurrent = currentZone === z.id;
            const isDone = completedZones.includes(`${lesson.id}:${z.id}`);
            const isNext = !isDone && !isCurrent && nextUpId === z.id;

            return (
              <button
                key={z.id}
                type="button"
                onClick={() => onSelectZone(z.id)}
                className={`group relative flex min-h-[52px] items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-all duration-200 ${
                  isCurrent
                    ? `border-[#E5C17B] bg-gradient-to-r ${theme.bg} text-[#FAF4E8] shadow-md ring-2 ring-[#E5C17B]/40`
                    : isDone
                    ? 'border-[#74C69D]/55 bg-[#1B3A32]/85 text-[#FAF4E8] hover:border-[#E5C17B]'
                    : isNext
                    ? 'border-[#E5C17B]/50 bg-[#1D322E]/85 text-[#FAF4E8] hover:border-[#E5C17B]'
                    : 'border-[#FAF4E8]/15 bg-[#132624]/80 text-[#FAF4E8]/80 hover:border-[#E5C17B]/55 hover:text-[#FAF4E8]'
                }`}
              >
                <div className="relative shrink-0">
                  <AcademyStageEmblem stage={z.id} size="sm" />
                  {isDone && (
                    <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full border border-[#FAF4E8] bg-[#2D6A4F] text-[#FAF4E8] shadow">
                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                    </span>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-[10px] font-semibold text-[#E5C17B]">
                    <span className="tabular-nums">Step {idx + 1}</span>
                    {isCurrent && (
                      <span className="rounded-full bg-[#E5C17B]/20 px-1.5 py-px text-[9px] text-[#FAF4E8]">
                        Here
                      </span>
                    )}
                    {isNext && (
                      <span className="rounded-full bg-[#E5C17B]/20 px-1.5 py-px text-[9px] text-[#E5C17B]">
                        Next
                      </span>
                    )}
                  </div>
                  <ChineseText
                    zh={z.hanzi}
                    pinyin={z.pinyin}
                    en={theme.shortLabel}
                    size="xs"
                    tone="light"
                    align="left"
                    zhClassName="text-xs font-bold leading-none mt-0.5"
                    pinyinClassName="text-[9px] text-[#E5C17B] leading-tight"
                    enClassName="text-[10px] text-[#FAF4E8]/85 leading-tight"
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-3xl border border-[#E5C17B]/40 bg-[#10201E]/88 p-4 shadow-[0_20px_50px_-14px_rgba(0,0,0,0.7)] backdrop-blur-md md:p-5">
      {/* Progress Bar Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-2.5">
          <span className="text-sm font-semibold text-[#FAF4E8]">
            Your {stages.length}-Stage Learning Journey
          </span>
          <span className="hidden text-xs text-[#E5C17B]/85 sm:inline">
            {isL6
              ? 'Vocabulary → Dialogues → Grammar → 3D Experience → Practice'
              : 'Vocabulary → Dialogues → Grammar → Practice'}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <div className="h-2.5 w-32 overflow-hidden rounded-full bg-[#FAF4E8]/15">
            <div
              className="h-full rounded-full transition-[width] duration-500"
              style={{
                width: `${progressPct}%`,
                background: isL6
                  ? 'linear-gradient(90deg, #E5C17B 0%, #C84B31 100%)'
                  : 'linear-gradient(90deg, #74C69D 0%, #E5C17B 100%)',
              }}
            />
          </div>
          <span className="tabular-nums text-xs font-bold text-[#E5C17B]">
            {completedCount}/{stages.length} Complete
          </span>
        </div>
      </div>

      {/* Connected Stage Adventure Cards */}
      <div
        className={`relative grid grid-cols-1 gap-3 sm:grid-cols-2 ${
          stages.length === 5 ? 'lg:grid-cols-5' : 'lg:grid-cols-4'
        }`}
      >
        {/* Subtle horizontal connector line behind cards on desktop */}
        <div
          className="pointer-events-none absolute left-[12%] right-[12%] top-1/2 hidden h-1 -translate-y-1/2 rounded-full bg-gradient-to-r from-[#74C69D]/35 via-[#E5C17B]/45 to-[#C84B31]/35 lg:block"
          aria-hidden="true"
        />

        {stages.map((z, idx) => {
          const theme = STAGE_THEME[z.id];
          const isDone = completedZones.includes(`${lesson.id}:${z.id}`);
          const isNext = !isDone && nextUpId === z.id;

          return (
            <button
              key={z.id}
              type="button"
              onMouseEnter={() => onHoverZone?.(z.id)}
              onMouseLeave={() => onHoverZone?.(null)}
              onFocus={() => onHoverZone?.(z.id)}
              onBlur={() => onHoverZone?.(null)}
              onClick={() => onSelectZone(z.id)}
              className={`group relative z-10 flex min-h-[116px] flex-col justify-between rounded-2xl border p-4 text-left shadow-lg transition-all duration-200 hover:-translate-y-1 hover:border-[#E5C17B] ${
                isDone
                  ? 'border-[#74C69D]/70 bg-gradient-to-br from-[#234F41] to-[#132925]'
                  : isNext
                  ? `border-[#E5C17B] bg-gradient-to-br ${theme.bg} ring-2 ring-[#E5C17B]/40`
                  : `border-[#FAF4E8]/22 bg-gradient-to-br ${theme.bg}`
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <AcademyStageEmblem stage={z.id} size="md" />
                    {isDone && (
                      <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#FAF4E8] bg-[#2D6A4F] text-[#FAF4E8] shadow">
                        <Check className="h-3 w-3 stroke-[3]" />
                      </span>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-bold text-[#E5C17B] tabular-nums">
                        Stage {idx + 1}
                      </span>
                      {isDone && (
                        <span className="rounded-full bg-[#74C69D]/25 px-2 py-0.5 text-[10px] font-semibold text-[#D8F3DC]">
                          Done
                        </span>
                      )}
                      {isNext && (
                        <span className="rounded-full bg-[#E5C17B] px-2 py-0.5 text-[10px] font-bold text-[#10201E]">
                          Next
                        </span>
                      )}
                    </div>

                    <ChineseText
                      zh={z.hanzi}
                      pinyin={z.pinyin}
                      en={theme.shortLabel}
                      size="sm"
                      tone="light"
                      align="left"
                      zhClassName="text-base font-bold leading-snug mt-0.5"
                      pinyinClassName="text-[11px] text-[#E5C17B]"
                      enClassName="text-xs text-[#FAF4E8]/90 font-medium"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-[#FAF4E8]/15 pt-2.5 text-[11px] font-semibold text-[#E5C17B]">
                <span>{isDone ? 'Review Stage' : isNext ? 'Start Here' : 'Open Stage'}</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
