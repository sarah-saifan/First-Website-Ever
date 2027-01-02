import React, { useEffect, useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Pause, Play, RotateCcw, Volume2 } from 'lucide-react';
import { HanziGuideChar } from '../../../data/hanziStrokeGuides';
import { speakMandarin } from '../../../utils/audio';
import { getSvgStrokeGeometry } from '../../../utils/hanziEvaluation';
import { ChineseText } from '../../ChineseText';

interface HanziStepTutorialProps {
  target: HanziGuideChar;
  muted: boolean;
}

export const HanziStepTutorial: React.FC<HanziStepTutorialProps> = ({ target, muted }) => {
  const strokeCount = target.guidePaths.length;
  const totalSteps = strokeCount + 1; // Steps 1..N draw each stroke, Step N+1 shows complete character

  const [step, setStep] = useState<number>(1);
  const [autoPlaying, setAutoPlaying] = useState<boolean>(false);
  const [strokeAnimated, setStrokeAnimated] = useState<boolean>(true);

  const geometries = useMemo(
    () => target.guidePaths.map((d) => getSvgStrokeGeometry(d)),
    [target.guidePaths]
  );

  // Reset to Step 1 whenever target character changes
  useEffect(() => {
    setAutoPlaying(false);
    setStep(1);
  }, [target.char]);

  // Smooth stroke draw-in trigger when advancing to a stroke step
  useEffect(() => {
    if (step > strokeCount) {
      setStrokeAnimated(true);
      return;
    }
    setStrokeAnimated(false);
    const raf = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        setStrokeAnimated(true);
      });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [step, strokeCount, target.char]);

  // Auto-play progression for Replay mode
  useEffect(() => {
    if (!autoPlaying) return;
    if (step >= totalSteps) {
      setAutoPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStep((s) => Math.min(totalSteps, s + 1));
    }, 1050);
    return () => window.clearTimeout(timer);
  }, [autoPlaying, step, totalSteps]);

  const isCompleteStep = step > strokeCount;
  const activeStrokeIdx = step - 1;
  const activeGeom = !isCompleteStep ? geometries[activeStrokeIdx] : null;
  const currentHint = isCompleteStep
    ? `Complete character (${strokeCount} strokes)`
    : target.strokeHints[activeStrokeIdx] ?? `Draw stroke ${step}`;

  const handlePrev = () => {
    setAutoPlaying(false);
    setStep((s) => Math.max(1, s - 1));
  };

  const handleNext = () => {
    setAutoPlaying(false);
    setStep((s) => Math.min(totalSteps, s + 1));
  };

  const handleReplay = () => {
    if (autoPlaying) {
      setAutoPlaying(false);
      return;
    }
    setStep(1);
    setAutoPlaying(true);
  };

  return (
    <section
      aria-label={`Step-by-step stroke tutorial for ${target.char}`}
      className="flex flex-col justify-between gap-4 rounded-3xl border-2 border-[#DF948F] bg-white p-5 shadow-lg"
    >
      {/* Target Character Header with Pinyin & Audio */}
      <div className="space-y-2 border-b border-[#FADAD8] pb-3.5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <ChineseText
            zh={target.char}
            pinyin={target.pinyin}
            en={target.en}
            size="xl"
            tone="dark"
            align="left"
          />
          <button
            type="button"
            onClick={() => speakMandarin(target.char, muted)}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#8F2028] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#A92831]"
          >
            <Volume2 className="h-4 w-4" />
            <span>Hear</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-[#5A4735]">
          <span>
            <strong className="text-[#8F2028] tabular-nums">{target.strokeCount}</strong> strokes
          </span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1">
            <span>Radical:</span>
            <ChineseText
              zh={target.radicalZh}
              pinyin={target.radicalPinyin}
              size="xs"
              tone="dark"
              align="center"
            />
          </span>
          <span aria-hidden="true">·</span>
          <span>Step-by-Step Stroke Guide</span>
        </div>
      </div>

      {/* Large Mǐzìgé Visual Stroke Construction Stage */}
      <div className="mx-auto w-full max-w-[300px]">
        <div className="relative aspect-square w-full overflow-hidden rounded-3xl border-2 border-[#DF948F] bg-[#FFFDF8]">
          <svg
            viewBox="0 0 100 100"
            className="block h-full w-full"
            role="img"
            aria-label={
              isCompleteStep
                ? `${target.char} complete character`
                : `${target.char} stroke ${step} of ${strokeCount}`
            }
          >
            {/* Rice grid (Mǐzìgé) */}
            <line x1="50" y1="0" x2="50" y2="100" stroke="#D5A34A" strokeWidth="0.6" strokeDasharray="2 2" />
            <line x1="0" y1="50" x2="100" y2="50" stroke="#D5A34A" strokeWidth="0.6" strokeDasharray="2 2" />
            <line x1="0" y1="0" x2="100" y2="100" stroke="#D5A34A" strokeWidth="0.4" strokeDasharray="2 3" opacity="0.65" />
            <line x1="100" y1="0" x2="0" y2="100" stroke="#D5A34A" strokeWidth="0.4" strokeDasharray="2 3" opacity="0.65" />

            {/* Subtle silhouette of upcoming strokes for spatial reference */}
            {!isCompleteStep &&
              target.guidePaths.map((d, idx) =>
                idx > activeStrokeIdx ? (
                  <path
                    key={`future-${idx}`}
                    d={d}
                    fill="none"
                    stroke="#29231F"
                    strokeWidth="5.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.1"
                  />
                ) : null
              )}

            {/* Previously completed strokes (or all strokes on final Complete step) */}
            {target.guidePaths.map((d, idx) => {
              const isCompleted = isCompleteStep || idx < activeStrokeIdx;
              if (!isCompleted) return null;
              return (
                <path
                  key={`done-${idx}`}
                  d={d}
                  fill="none"
                  stroke="#1C2B28"
                  strokeWidth="6.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              );
            })}

            {/* Current active stroke with faint trace + smooth animated draw + start dot + end arrow */}
            {!isCompleteStep && activeGeom && (
              <g>
                {/* Faint path underlayer so stroke stays legible before animation settles */}
                <path
                  d={target.guidePaths[activeStrokeIdx]}
                  fill="none"
                  stroke="#8F2028"
                  strokeWidth="6.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.22"
                />
                {/* Animated active stroke */}
                <path
                  key={`active-${target.char}-${activeStrokeIdx}`}
                  d={target.guidePaths[activeStrokeIdx]}
                  fill="none"
                  stroke="#8F2028"
                  strokeWidth="6.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray={Math.max(1, activeGeom.pathLength)}
                  strokeDashoffset={
                    strokeAnimated ? 0 : Math.max(1, activeGeom.pathLength)
                  }
                  className="transition-[stroke-dashoffset] duration-500 ease-out motion-reduce:transition-none"
                />

                {/* Directional arrowhead showing stroke direction at end */}
                <g
                  transform={`translate(${activeGeom.end.x}, ${activeGeom.end.y}) rotate(${activeGeom.endAngleDeg})`}
                >
                  <path
                    d="M -6.8 -4.2 L 2.2 0 L -6.8 4.2 Z"
                    fill="#8F2028"
                    stroke="#FFFDF8"
                    strokeWidth="1.2"
                    strokeLinejoin="round"
                  />
                </g>

                {/* Numbered Start point marker */}
                <g transform={`translate(${activeGeom.start.x}, ${activeGeom.start.y})`}>
                  <circle
                    r="4.8"
                    fill="#1F6E65"
                    stroke="#FFFDF8"
                    strokeWidth="1.3"
                  />
                  <text
                    x="0"
                    y="0.3"
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill="#FFFFFF"
                    fontSize="5"
                    fontWeight="700"
                  >
                    {step}
                  </text>
                </g>
              </g>
            )}
          </svg>
        </div>

        {/* Visual Legend: Completed vs Current Stroke vs Start -> Arrow */}
        <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] font-medium text-[#5A4735]">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#1F6E65]" />
            <span>Start point</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-1.5 w-4 rounded-full bg-[#8F2028]" />
            <span>Current stroke</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-1.5 w-4 rounded-full bg-[#1C2B28]" />
            <span>Done</span>
          </span>
        </div>
      </div>

      {/* Step Description & Interactive Step Controls */}
      <div className="space-y-3 border-t border-[#FADAD8] pt-3.5">
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#FFF9F8] px-3.5 py-2.5">
          <div className="min-w-0">
            <p className="text-[11px] font-bold text-[#8F2028]">
              {isCompleteStep ? 'Final Step · Complete Character' : `Stroke ${step} of ${strokeCount}`}
            </p>
            <p className="text-xs font-medium text-[#29231F]">{currentHint}</p>
          </div>
          {isCompleteStep && (
            <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-[#1F6E65]">
              <Check className="h-4 w-4" />
              <span>Ready</span>
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrev}
              disabled={step <= 1}
              className="inline-flex min-h-[42px] shrink-0 items-center gap-1 whitespace-nowrap rounded-xl border border-[#DF948F] bg-white px-3.5 py-2 text-xs font-bold text-[#7B1A22] hover:bg-[#FADAD8] disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Previous</span>
            </button>

            <span className="min-w-[54px] text-center font-mono text-xs font-bold tabular-nums text-[#5A4735]">
              {step} / {totalSteps}
            </span>

            <button
              type="button"
              onClick={handleNext}
              disabled={step >= totalSteps}
              className="inline-flex min-h-[42px] shrink-0 items-center gap-1 whitespace-nowrap rounded-xl border border-[#DF948F] bg-white px-3.5 py-2 text-xs font-bold text-[#7B1A22] hover:bg-[#FADAD8] disabled:opacity-40"
            >
              <span>Next</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleReplay}
            className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#8F2028]/40 bg-[#FFF2EE] px-4 py-2 text-xs font-bold text-[#8F2028] hover:bg-[#FADAD8]"
          >
            {autoPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                <span>Pause</span>
              </>
            ) : step > 1 ? (
              <>
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Replay</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                <span>Play Steps</span>
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
};
