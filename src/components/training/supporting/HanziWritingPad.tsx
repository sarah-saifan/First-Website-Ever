import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Award,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  RotateCcw,
  Sparkles,
  Undo2,
} from 'lucide-react';
import { HANZI_GUIDE_CHARS } from '../../../data/hanziStrokeGuides';
import {
  ReviewRecord,
  SavedActivitySession,
  TrainingDifficulty,
  TrainingScope,
} from '../../../data/trainingWorldTypes';
import { playChime, playGameSfx, stopSpeech } from '../../../utils/audio';
import { evaluateHanziAttempt, HanziEvaluationResult } from '../../../utils/hanziEvaluation';
import { ChineseText } from '../../ChineseText';
import { TravelerMascot } from '../../adventure/TravelerMascot';
import { TrainingSessionSummary } from '../shared/TrainingSessionSummary';
import { TrainingShellHeader } from '../shared/TrainingShellHeader';
import { HanziStepTutorial } from './HanziStepTutorial';

export interface HanziPadPayload {
  charIdx: number;
  practicedChars: string[];
  done?: boolean;
}

interface HanziWritingPadProps {
  scope: TrainingScope;
  difficulty: TrainingDifficulty;
  muted: boolean;
  savedSession?: SavedActivitySession<HanziPadPayload>;
  onSaveSession?: (progressLabel: string, payload: HanziPadPayload) => void;
  onComplete?: (score: number, maxScore: number) => void;
  onBackToHub: () => void;
  onNextDifficulty?: (next: TrainingDifficulty) => void;
}

interface StrokePoint {
  x: number;
  y: number;
}

interface DrawnStroke {
  points: StrokePoint[];
  width: number;
}

export const HanziWritingPad: React.FC<HanziWritingPadProps> = ({
  scope,
  difficulty,
  muted,
  savedSession,
  onSaveSession,
  onComplete,
  onBackToHub,
  onNextDifficulty,
}) => {
  const chars = useMemo(() => {
    if (scope === 'mixed') return HANZI_GUIDE_CHARS;
    return HANZI_GUIDE_CHARS.filter((c) => c.lessonId === scope);
  }, [scope]);

  const canRestore = Boolean(
    savedSession &&
      savedSession.scope === scope &&
      savedSession.difficulty === difficulty &&
      !savedSession.payload.done &&
      Array.isArray(savedSession.payload.practicedChars)
  );

  const [charIdx, setCharIdx] = useState<number>(() =>
    canRestore
      ? Math.min(savedSession!.payload.charIdx ?? 0, Math.max(0, chars.length - 1))
      : 0
  );
  const [showGuide, setShowGuide] = useState(difficulty !== 'challenge');
  const [brushSize, setBrushSize] = useState<number>(8);
  const [strokes, setStrokes] = useState<DrawnStroke[]>([]);
  const [manualCheckRequested, setManualCheckRequested] = useState(false);
  const [practicedChars, setPracticedChars] = useState<string[]>(() =>
    canRestore
      ? savedSession!.payload.practicedChars.filter((ch) =>
          chars.some((item) => item.char === ch)
        )
      : []
  );
  const [done, setDone] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const activePointerIdRef = useRef<number | null>(null);
  const currentStrokeRef = useRef<DrawnStroke | null>(null);
  const strokesRef = useRef<DrawnStroke[]>([]);
  const brushSizeRef = useRef<number>(brushSize);
  const completedRef = useRef(false);
  const lastFeedbackStatusRef = useRef<string | null>(null);

  strokesRef.current = strokes;
  brushSizeRef.current = brushSize;

  const active = chars[charIdx] ?? chars[0];

  useEffect(() => {
    setShowGuide(difficulty !== 'challenge');
  }, [difficulty]);

  useEffect(() => () => stopSpeech(), []);

  const syncCanvasResolution = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    const dpr = Math.max(1, window.devicePixelRatio || 1);
    const targetW = Math.max(1, Math.round(rect.width * dpr));
    const targetH = Math.max(1, Math.round(rect.height * dpr));

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    return { width: rect.width, height: rect.height, dpr };
  }, []);

  const redraw = useCallback(
    (allStrokes: DrawnStroke[]) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const metrics = syncCanvasResolution();
      if (!metrics) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const { width, height, dpr } = metrics;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      ctx.strokeStyle = '#1C2B28';
      ctx.fillStyle = '#1C2B28';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      for (const stroke of allStrokes) {
        const pts = stroke.points;
        if (pts.length === 0) continue;

        if (pts.length === 1) {
          const pt = pts[0];
          ctx.beginPath();
          ctx.arc(pt.x * width, pt.y * height, stroke.width / 2, 0, Math.PI * 2);
          ctx.fill();
          continue;
        }

        ctx.lineWidth = stroke.width;
        ctx.beginPath();
        ctx.moveTo(pts[0].x * width, pts[0].y * height);
        for (let i = 1; i < pts.length; i++) {
          ctx.lineTo(pts[i].x * width, pts[i].y * height);
        }
        ctx.stroke();
      }
      ctx.restore();
    },
    [syncCanvasResolution]
  );

  // Keep canvas resolution synced on mount/resize without losing active or committed strokes
  useEffect(() => {
    if (done) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleResize = () => {
      const list = currentStrokeRef.current
        ? [...strokesRef.current, currentStrokeRef.current]
        : strokesRef.current;
      redraw(list);
    };

    handleResize();
    const obs = new ResizeObserver(handleResize);
    obs.observe(canvas);
    return () => obs.disconnect();
  }, [done, active?.char, redraw]);

  // Redraw whenever committed strokes change
  useEffect(() => {
    if (done) return;
    const list = currentStrokeRef.current
      ? [...strokes, currentStrokeRef.current]
      : strokes;
    redraw(list);
  }, [strokes, done, redraw]);

  // Automatically show geometric evaluation once expected strokes are drawn or when requested
  const shouldEvaluate = Boolean(
    active &&
      strokes.length > 0 &&
      (manualCheckRequested || strokes.length >= active.strokeCount)
  );

  const evaluation: HanziEvaluationResult | null = useMemo(() => {
    if (!active || !shouldEvaluate) return null;
    return evaluateHanziAttempt(strokes, active);
  }, [active, shouldEvaluate, strokes]);

  useEffect(() => {
    if (!evaluation) {
      lastFeedbackStatusRef.current = null;
      return;
    }
    const key = `${active?.char}-${evaluation.status}-${strokes.length}`;
    if (lastFeedbackStatusRef.current !== key && evaluation.recognizable) {
      playChime('correct', muted);
    }
    lastFeedbackStatusRef.current = key;
  }, [evaluation, active?.char, strokes.length, muted]);

  const toNormPoint = (
    canvas: HTMLCanvasElement,
    clientX: number,
    clientY: number
  ): StrokePoint => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (clientX - rect.left) / Math.max(1, rect.width))),
      y: Math.min(1, Math.max(0, (clientY - rect.top) / Math.max(1, rect.height))),
    };
  };

  const resetActiveStroke = () => {
    drawingRef.current = false;
    activePointerIdRef.current = null;
    currentStrokeRef.current = null;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();

    const canvas = e.currentTarget;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic/unsupported capture environments
    }

    setManualCheckRequested(false);
    activePointerIdRef.current = e.pointerId;
    drawingRef.current = true;
    const pt = toNormPoint(canvas, e.clientX, e.clientY);
    currentStrokeRef.current = {
      points: [pt],
      width: brushSizeRef.current,
    };
    redraw([...strokesRef.current, currentStrokeRef.current]);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || activePointerIdRef.current !== e.pointerId) return;
    e.preventDefault();

    const canvas = e.currentTarget;
    const stroke = currentStrokeRef.current;
    if (!stroke) return;

    const native = e.nativeEvent;
    const coalesced =
      typeof native.getCoalescedEvents === 'function'
        ? native.getCoalescedEvents()
        : null;
    const events = coalesced && coalesced.length > 0 ? coalesced : [native];

    for (const ev of events) {
      const nextPt = toNormPoint(canvas, ev.clientX, ev.clientY);
      const lastPt = stroke.points[stroke.points.length - 1];
      if (!lastPt || Math.hypot(nextPt.x - lastPt.x, nextPt.y - lastPt.y) >= 0.001) {
        stroke.points.push(nextPt);
      }
    }

    redraw([...strokesRef.current, stroke]);
  };

  const finishActiveStroke = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || activePointerIdRef.current !== e.pointerId) return;
    e.preventDefault();

    const pid = activePointerIdRef.current;
    if (pid !== null) {
      try {
        if (e.currentTarget.hasPointerCapture(pid)) {
          e.currentTarget.releasePointerCapture(pid);
        }
      } catch {
        // Ignore capture release errors
      }
    }

    // Snapshot stroke before clearing ref so batched React 19 state updaters always receive points
    const finished = currentStrokeRef.current;
    resetActiveStroke();

    if (finished && finished.points.length > 0) {
      const committed: DrawnStroke = {
        points: [...finished.points],
        width: finished.width,
      };
      setStrokes((prev) => [...prev, committed]);
    }
  };

  const handleLostPointerCapture = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || activePointerIdRef.current !== e.pointerId) return;
    const finished = currentStrokeRef.current;
    resetActiveStroke();
    if (finished && finished.points.length > 0) {
      const committed: DrawnStroke = {
        points: [...finished.points],
        width: finished.width,
      };
      setStrokes((prev) => [...prev, committed]);
    }
  };

  const handleUndo = () => {
    playChime('select', muted);
    resetActiveStroke();
    setManualCheckRequested(false);
    setStrokes((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    playChime('select', muted);
    resetActiveStroke();
    setManualCheckRequested(false);
    setStrokes([]);
  };

  const finishWritingSession = (finalPracticed: string[]) => {
    const score = finalPracticed.length;
    const maxScore = Math.max(1, chars.length);
    resetActiveStroke();
    setDone(true);
    playGameSfx('quest', muted);
    if (!completedRef.current) {
      completedRef.current = true;
      onComplete?.(score, maxScore);
    }
  };

  const handleMarkPracticed = () => {
    if (!active) return;
    playChime('correct', muted);
    const nextPracticed = practicedChars.includes(active.char)
      ? practicedChars
      : [...practicedChars, active.char];
    setPracticedChars(nextPracticed);

    if (nextPracticed.length >= chars.length) {
      finishWritingSession(nextPracticed);
      return;
    }

    onSaveSession?.(`${nextPracticed.length}/${chars.length} practiced`, {
      charIdx,
      practicedChars: nextPracticed,
    });

    // Advance smoothly to the next unpracticed character if available
    const nextUnpracticedIdx = chars.findIndex(
      (c, i) => i > charIdx && !nextPracticed.includes(c.char)
    );
    if (nextUnpracticedIdx !== -1) {
      resetActiveStroke();
      setManualCheckRequested(false);
      setCharIdx(nextUnpracticedIdx);
      setStrokes([]);
    }
  };

  const handleRestart = () => {
    stopSpeech();
    playChime('select', muted);
    completedRef.current = false;
    resetActiveStroke();
    setManualCheckRequested(false);
    setCharIdx(0);
    setStrokes([]);
    setPracticedChars([]);
    setDone(false);
  };

  const reviewItems: ReviewRecord[] = useMemo(
    () =>
      chars
        .filter((c) => practicedChars.includes(c.char))
        .map((c) => ({
          id: `hanzi-${c.char}`,
          label: `${c.strokeCount} strokes`,
          promptEn: `Radical: ${c.radicalZh} (${c.radicalPinyin})`,
          correctZh: c.char,
          correctPinyin: c.pinyin,
          correctEn: c.en,
          correct: true,
          audioZh: c.char,
          source: 'original',
        })),
    [chars, practicedChars]
  );

  const scoreVal = practicedChars.length;
  const maxScoreVal = Math.max(1, chars.length);
  const ratio = scoreVal / maxScoreVal;
  const stars = ratio >= 0.85 ? 3 : ratio >= 0.6 ? 2 : scoreVal > 0 ? 1 : 0;

  return (
    <div className="overflow-hidden rounded-3xl border-2 border-[#DF948F] bg-gradient-to-b from-[#FFFDF9] to-[#FBECEB] shadow-2xl">
      <TrainingShellHeader
        zh="汉字书写"
        pinyin="Hànzì shūxiě"
        en="Hanzi Writing Pad"
        scope={scope}
        difficulty={difficulty}
        progressText={`${practicedChars.length}/${chars.length} practiced`}
        onBackToHub={onBackToHub}
        onReset={handleRestart}
      />

      <div className="mx-auto max-w-5xl space-y-5 p-4 md:p-7">
        {done ? (
          <TrainingSessionSummary
            titleZh="书写练习完成！"
            titlePinyin="Shūxiě liànxí wánchéng!"
            titleEn="Hanzi Writing Session Complete"
            score={scoreVal}
            maxScore={maxScoreVal}
            stars={stars}
            stats={[{ label: 'Characters Practiced', value: `${scoreVal} / ${maxScoreVal}` }]}
            reviewItems={reviewItems}
            difficulty={difficulty}
            muted={muted}
            onReplay={handleRestart}
            onBackToHub={onBackToHub}
            onNextDifficulty={onNextDifficulty}
          />
        ) : (
          <>
            {/* Friendly Panda Guide Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DF948F] bg-white px-4 py-3 shadow-sm">
              <div className="flex items-center gap-3">
                <TravelerMascot size="sm" animated={false} />
                <div>
                  <p className="text-base font-bold text-[#7B1A22]">
                    Watch each stroke, then draw in your box
                  </p>
                  <p className="text-xs text-[#6B5A48]">
                    Follow the left guide, then write on the right.
                  </p>
                </div>
              </div>

              {practicedChars.length > 0 && (
                <button
                  type="button"
                  onClick={() => finishWritingSession(practicedChars)}
                  className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#1F6E65] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#17534C]"
                >
                  <Award className="h-4 w-4" />
                  <span>Save &amp; Finish ({practicedChars.length}/{chars.length})</span>
                </button>
              )}
            </div>

            {/* Character Picker Strip */}
            <div className="flex flex-wrap gap-2">
              {chars.map((c, idx) => {
                const isActive = idx === charIdx;
                const isDone = practicedChars.includes(c.char);
                return (
                  <button
                    key={c.char}
                    type="button"
                    onClick={() => {
                      playChime('select', muted);
                      resetActiveStroke();
                      setManualCheckRequested(false);
                      setCharIdx(idx);
                      setStrokes([]);
                    }}
                    className={`relative min-w-[58px] rounded-2xl border-2 px-3 py-2 transition-all ${
                      isActive
                        ? 'border-[#8F2028] bg-[#8F2028] text-white shadow-md scale-[1.03]'
                        : isDone
                        ? 'border-[#7AC2B3] bg-[#E8F6F1] text-[#17534C]'
                        : 'border-[#DF948F]/60 bg-white text-[#29231F] hover:border-[#8F2028]'
                    }`}
                  >
                    <ChineseText
                      zh={c.char}
                      pinyin={c.pinyin}
                      size="sm"
                      tone={isActive ? 'light' : 'dark'}
                      align="center"
                    />
                    {isDone && !isActive && (
                      <Check className="absolute right-1 top-1 h-3 w-3 text-[#1F6E65]" />
                    )}
                  </button>
                );
              })}
            </div>

            {active && (
              <div className="grid items-start gap-6 lg:grid-cols-2">
                {/* Left Zone: Step-by-Step Visual Stroke Tutorial (separate from student drawing pad) */}
                <HanziStepTutorial target={active} muted={muted} />

                {/* Right Zone: Student's Interactive Drawing Pad + Tolerant Feedback */}
                <section
                  aria-label={`Practice drawing pad for ${active.char}`}
                  className="flex flex-col justify-between gap-4 rounded-3xl border-2 border-[#DF948F] bg-white p-5 shadow-lg"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#FADAD8] pb-3">
                    <div>
                      <p className="text-sm font-bold text-[#7B1A22]">Your Writing Pad</p>
                      <p className="text-xs font-medium text-[#5A4735] tabular-nums">
                        Drawn {strokes.length} / {active.strokeCount} strokes
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-[#5A4735]">Brush:</span>
                      {[5, 8, 12].map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => setBrushSize(sz)}
                          className={`min-h-[34px] shrink-0 whitespace-nowrap rounded-lg border px-2.5 py-1 text-xs font-bold transition-colors ${
                            brushSize === sz
                              ? 'border-[#8F2028] bg-[#8F2028] text-white'
                              : 'border-[#DF948F] bg-white text-[#29231F] hover:bg-[#FDF1F0]'
                          }`}
                        >
                          {sz === 5 ? 'Fine' : sz === 8 ? 'Medium' : 'Bold'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Mǐzìgé Interactive Canvas Pad */}
                  <div className="mx-auto w-full max-w-[330px] space-y-3">
                    <div className="relative aspect-square w-full touch-none select-none overflow-hidden rounded-3xl border-4 border-[#8F2028] bg-[#FFFDF8] shadow-inner">
                      <svg
                        viewBox="0 0 100 100"
                        className="pointer-events-none absolute inset-0 z-0 h-full w-full"
                        aria-hidden="true"
                      >
                        <line x1="50" y1="0" x2="50" y2="100" stroke="#D5A34A" strokeWidth="0.6" strokeDasharray="2 2" />
                        <line x1="0" y1="50" x2="100" y2="50" stroke="#D5A34A" strokeWidth="0.6" strokeDasharray="2 2" />
                        <line x1="0" y1="0" x2="100" y2="100" stroke="#D5A34A" strokeWidth="0.4" strokeDasharray="2 3" opacity="0.7" />
                        <line x1="100" y1="0" x2="0" y2="100" stroke="#D5A34A" strokeWidth="0.4" strokeDasharray="2 3" opacity="0.7" />
                        {showGuide &&
                          active.guidePaths.map((d, i) => (
                            <path
                              key={i}
                              d={d}
                              fill="none"
                              stroke="#8F2028"
                              strokeWidth="4.2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              opacity="0.2"
                            />
                          ))}
                      </svg>

                      {showGuide && (
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center font-chinese text-[210px] font-normal leading-none text-[#29231F]/10 select-none"
                        >
                          {active.char}
                        </div>
                      )}

                      <canvas
                        ref={canvasRef}
                        onPointerDown={handlePointerDown}
                        onPointerMove={handlePointerMove}
                        onPointerUp={finishActiveStroke}
                        onPointerCancel={finishActiveStroke}
                        onLostPointerCapture={handleLostPointerCapture}
                        aria-label={`Writing pad for ${active.char} (${active.pinyin})`}
                        className="absolute inset-0 z-10 block h-full w-full touch-none select-none cursor-crosshair"
                      />
                    </div>

                    {/* Canvas Utility Controls */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={handleUndo}
                          disabled={strokes.length === 0}
                          className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#DF948F] bg-white px-3.5 py-2 text-xs font-bold text-[#7B1A22] hover:bg-[#FADAD8] disabled:opacity-40"
                        >
                          <Undo2 className="h-3.5 w-3.5" />
                          <span>Undo</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleClear}
                          disabled={strokes.length === 0}
                          className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#DF948F] bg-white px-3.5 py-2 text-xs font-bold text-[#7B1A22] hover:bg-[#FADAD8] disabled:opacity-40"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Clear</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => setShowGuide((g) => !g)}
                        className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#8F2028]/40 bg-white px-3.5 py-2 text-xs font-bold text-[#8F2028] hover:bg-[#FFF2EE]"
                      >
                        {showGuide ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        <span>{showGuide ? 'Hide Guide' : 'Show Guide'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Handwriting Evaluation & Actions */}
                  <div className="space-y-3 border-t border-[#FADAD8] pt-3.5">
                    {strokes.length === 0 ? (
                      <div className="rounded-2xl bg-[#FFF9F8] px-4 py-3 text-xs text-[#5A4735]">
                        Draw <strong className="text-[#8F2028]">{active.char}</strong> ({active.pinyin}) in the box above.
                      </div>
                    ) : !evaluation ? (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#FFF9F8] px-4 py-3">
                        <p className="text-xs font-medium text-[#5A4735] tabular-nums">
                          Keep drawing — {strokes.length} of {active.strokeCount} strokes drawn.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            playChime('select', muted);
                            setManualCheckRequested(true);
                          }}
                          className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#8F2028] bg-white px-3.5 py-1.5 text-xs font-bold text-[#8F2028] hover:bg-[#FFF2EE]"
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          <span>Check Writing</span>
                        </button>
                      </div>
                    ) : (
                      <div
                        role="status"
                        aria-live="polite"
                        className={`space-y-2 rounded-2xl border p-3.5 ${
                          evaluation.recognizable
                            ? 'border-[#7AC2B3] bg-[#E8F6F1] text-[#17534C]'
                            : evaluation.status === 'almost'
                            ? 'border-[#E8C27A] bg-[#FEF6E6] text-[#6B440B]'
                            : 'border-[#DF948F] bg-[#FDECEC] text-[#7B1A22]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            {evaluation.recognizable ? (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1F6E65]" />
                            ) : evaluation.status === 'almost' ? (
                              <AlertCircle className="h-4 w-4 shrink-0 text-[#B7791F]" />
                            ) : (
                              <RotateCcw className="h-4 w-4 shrink-0 text-[#8F2028]" />
                            )}
                            <span className="text-xs font-bold">
                              {evaluation.status === 'great'
                                ? 'Great Writing'
                                : evaluation.status === 'good'
                                ? 'Recognizable'
                                : evaluation.status === 'almost'
                                ? 'Almost There'
                                : 'Try Again'}
                            </span>
                          </div>
                          <span className="font-mono text-xs font-bold tabular-nums opacity-80">
                            Match: {evaluation.score}%
                          </span>
                        </div>

                        <p className="text-xs font-semibold">{evaluation.headline}</p>
                        <ul className="list-disc space-y-0.5 pl-4 text-xs opacity-90">
                          {evaluation.feedback.map((tip, i) => (
                            <li key={i}>{tip}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2.5">
                      {strokes.length > 0 && (
                        <button
                          type="button"
                          onClick={handleClear}
                          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl border border-[#DF948F] bg-white px-4 py-2.5 text-xs font-bold text-[#7B1A22] hover:bg-[#FADAD8]"
                        >
                          <RotateCcw className="h-4 w-4" />
                          <span>Try Again</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={handleMarkPracticed}
                        className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-2xl px-5 py-2.5 text-xs font-bold text-white shadow-md transition-colors ${
                          evaluation?.recognizable
                            ? 'bg-[#1F6E65] hover:bg-[#17534C]'
                            : 'bg-[#8F2028] hover:bg-[#A92831]'
                        }`}
                      >
                        <Check className="h-4 w-4" />
                        <span>
                          {practicedChars.includes(active.char)
                            ? 'Practiced! Next Character'
                            : 'Mark Practiced'}
                        </span>
                      </button>
                    </div>
                  </div>
                </section>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};


