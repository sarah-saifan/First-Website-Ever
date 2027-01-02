import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Headphones,
  Layers,
  PenTool,
  Play,
  Sparkles,
  Type,
} from 'lucide-react';
import { ChineseText } from '../../ChineseText';
import { TravelerMascot } from '../../adventure/TravelerMascot';
import { StarRow } from '../../games/StarRow';
import { ATELIER_BENCH_IMAGES } from './atelierAssets';
import { ATELIER_BENCHES, AtelierBenchMeta, AtelierId } from './atelierConfig';

interface AtelierLandingSectionProps {
  getBenchStars: (id: AtelierId) => number;
  hasBenchSession: (id: AtelierId) => boolean;
  onLaunchBench: (id: AtelierId) => void;
}

const BENCH_ICONS: Record<AtelierId, React.ComponentType<{ className?: string }>> = {
  vocab: Layers,
  listening: Headphones,
  reading: BookOpen,
  cloze: Type,
  grammar: Sparkles,
  hanzi: PenTool,
};

interface AtelierBenchCardProps {
  bench: AtelierBenchMeta;
  stars: number;
  hasSession: boolean;
  onLaunch: () => void;
}

const AtelierBenchCard: React.FC<AtelierBenchCardProps> = ({
  bench,
  stars,
  hasSession,
  onLaunch,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const Icon = BENCH_ICONS[bench.id];
  const isCompleted = stars > 0;

  return (
    <button
      type="button"
      onClick={onLaunch}
      className={`group flex flex-col overflow-hidden rounded-3xl border-2 bg-white text-left shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl ${bench.borderClass}`}
    >
      {/* Illustrated Bench Header */}
      <div
        className={`relative h-40 w-full overflow-hidden bg-gradient-to-br ${bench.fallbackGradient}`}
      >
        {!imgFailed ? (
          <img
            src={ATELIER_BENCH_IMAGES[bench.id]}
            alt={`${bench.en} — illustrated Chinese learning workshop`}
            referrerPolicy="no-referrer"
            loading="lazy"
            decoding="async"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <Icon className="h-12 w-12 text-[#5A4735]/70" />
          </div>
        )}

        {/* Top-left Kind Pill & Top-right Status */}
        <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1 text-[11px] font-bold shadow-sm ${bench.badgeClass}`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{bench.kindLabel}</span>
          </span>

          {isCompleted ? (
            <span className="inline-flex items-center gap-1 rounded-xl bg-white/95 px-2.5 py-1 shadow-sm">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#1F6E65]" />
              <StarRow stars={stars} size="sm" />
            </span>
          ) : hasSession ? (
            <span className="inline-flex items-center gap-1 rounded-xl bg-[#8F2028] px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
              <Play className="h-3 w-3 fill-current" />
              <span>Resume</span>
            </span>
          ) : null}
        </div>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col justify-between gap-4 p-4 md:p-5">
        <div className="space-y-2">
          <ChineseText
            zh={bench.zh}
            pinyin={bench.pinyin}
            en={bench.en}
            size="sm"
            tone="dark"
            align="left"
          />
          <p className="text-xs leading-relaxed text-[#5A4735]">{bench.shortDesc}</p>
        </div>

        <div className="flex items-center justify-between border-t border-[#EFE7D6] pt-3">
          <span className="text-[11px] font-bold text-[#8F5B1F]">
            {isCompleted ? 'Completed' : hasSession ? 'In Progress' : 'Ready to Practice'}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#8F2028] px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition-colors group-hover:bg-[#A92831]">
            <span>{hasSession && !isCompleted ? 'Continue' : isCompleted ? 'Play Again' : 'Start'}</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </button>
  );
};

export const AtelierLandingSection: React.FC<AtelierLandingSectionProps> = ({
  getBenchStars,
  hasBenchSession,
  onLaunchBench,
}) => {
  const completedCount = ATELIER_BENCHES.filter((b) => getBenchStars(b.id) > 0).length;

  return (
    <div className="overflow-hidden rounded-3xl border-2 border-[#D5A34A]/65 bg-gradient-to-b from-[#FFFDF7] to-[#F7ECD4] p-5 shadow-2xl md:p-8">
      {/* Welcoming Workshop Header with Panda Guide */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#E5D3AF] pb-5">
        <div className="flex items-center gap-4">
          <TravelerMascot size="md" animated={false} />
          <div className="space-y-1">
            <ChineseText
              zh="辅修工坊"
              pinyin="Fǔxiū gōngfáng"
              en="Supporting Practice Atelier"
              size="md"
              tone="dark"
              align="left"
            />
            <p className="text-xs font-semibold text-[#5A4735] md:text-sm">
              Choose a bench for Lesson 5 &amp; Lesson 6 practice.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-2xl border border-[#D5A34A]/60 bg-white px-4 py-2.5 shadow-sm">
          <CheckCircle2 className="h-4 w-4 text-[#1F6E65]" />
          <span className="text-xs font-bold text-[#29231F] tabular-nums">
            {completedCount} / {ATELIER_BENCHES.length} benches completed
          </span>
        </div>
      </div>

      {/* Six Illustrated Learning Benches */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ATELIER_BENCHES.map((bench) => (
          <AtelierBenchCard
            key={bench.id}
            bench={bench}
            stars={getBenchStars(bench.id)}
            hasSession={hasBenchSession(bench.id)}
            onLaunch={() => onLaunchBench(bench.id)}
          />
        ))}
      </div>
    </div>
  );
};
