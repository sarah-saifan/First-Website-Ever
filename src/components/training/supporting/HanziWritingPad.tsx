import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Award, Check, Eye, EyeOff, RotateCcw, Undo2, Volume2 } from 'lucide-react';
import { HANZI_GUIDE_CHARS } from '../../../data/hanziStrokeGuides';
import {
  ReviewRecord,
  SavedActivitySession,
  TrainingDifficulty,
  TrainingScope,
} from '../../../data/trainingWorldTypes';
import { playChime, playGameSfx, speakMandarin, stopSpeech } from '../../../utils/audio';
import { ChineseText } from '../../ChineseText';
import { TravelerMascot } from '../../adventure/TravelerMascot';
import { TrainingSessionSummary } from '../shared/TrainingSessionSummary';
import { TrainingShellHeader } from '../shared/TrainingShellHeader';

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
  const [strokes, setStrokes] = useState<StrokePoint[][]>([]);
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
  const currentStrokeRef = useRef<StrokePoint[]>([]);
  const completedRef = useRef(false);

  const active = chars[charIdx] ?? chars[0];

  useEffect(() => {
    setShowGuide(difficulty !== 'challenge');
  }, [difficulty]);

  useEffect(() => () => stopSpeech(), []);

  const redraw = (allStrokes: StrokePoint[][]) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = canvas.width / dpr;
    const height = canvas.height / dpr;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    ctx.strokeStyle = '#1C2B28';
    ctx.lineWidth = brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (const stroke of allStrokes) {
      if (stroke.length < 2) {
        const pt = stroke[0];
        if (pt) {
          ctx.beginPath();
          ctx.arc(pt.x * width, pt.y * height, brushSize / 2, 0, Math.PI * 2);
          ctx.fillStyle = '#1C2B28';
          ctx.fill();
        }
        continue;
      }
      ctx.beginPath();
      ctx.moveTo(stroke[0].x * width, stroke[0].y * height);
      for (let i = 1; i < stroke.length; i++) {
        ctx.lineTo(stroke[i].x * width, stroke[i].y * height);
      }
      ctx.stroke();
    }
    ctx.restore();
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      redraw(strokes);
    };
    resize();
    const obs = new ResizeObserver(resize);
    obs.observe(canvas);
    return () => obs.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [strokes, brushSize, done]);

  const getNormPoint = (e: React.PointerEvent<HTMLCanvasElement>): StrokePoint => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (e.clientX - rect.left) / Math.max(1, rect.width))),
      y: Math.min(1, Math.max(0, (e.clientY - rect.top) / Math.max(1, rect.height))),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = getNormPoint(e);
    currentStrokeRef.current = [pt];
    redraw([...strokes, currentStrokeRef.current]);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    currentStrokeRef.current = [...currentStrokeRef.current, getNormPoint(e)];
    redraw([...strokes, currentStrokeRef.current]);
  };

  const handlePointerUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    if (currentStrokeRef.current.length > 0) {
      setStrokes((prev) => [...prev, currentStrokeRef.current]);
    }
    currentStrokeRef.current = [];
  };

  const handleUndo = () => {
    playChime('select', muted);
    setStrokes((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    playChime('select', muted);
    setStrokes([]);
  };

  const finishWritingSession = (finalPracticed: string[]) => {
    const score = finalPracticed.length;
    const maxScore = Math.max(1, chars.length);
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
      setCharIdx(nextUnpracticedIdx);
      setStrokes([]);
    }
  };

  const handleRestart = () => {
    stopSpeech();
    playChime('select', muted);
    completedRef.current = false;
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

      <div className="mx-auto max-w-4xl space-y-5 p-4 md:p-8">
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
            {/* Friendly Panda Guide */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DF948F] bg-white px-4 py-3 shadow-sm">
              <div className="flex items-center gap-3">
                <TravelerMascot size="sm" animated={false} />
                <div>
                  <p className="text-base font-bold text-[#7B1A22]">Trace the character!</p>
                  <p className="text-xs text-[#6B5A48]">
                    Draw on the rice-grid pad below, then mark each character practiced.
                  </p>
                </div>
              </div>

              {practicedChars.length > 0 && (
                <button
                  type="button"
                  onClick={() => finishWritingSession(practicedChars)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#1F6E65] px-4 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-[#17534C]"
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
              <div className="grid gap-6 md:grid-cols-[330px_1fr]">
                {/* Mǐzìgé Canvas Writing Pad */}
                <div className="space-y-3">
                  <div className="relative aspect-square w-full overflow-hidden rounded-3xl border-4 border-[#8F2028] bg-[#FFFDF8] shadow-inner">
                    {/* Traditional 米字格 grid + optional guide overlay */}
                    <svg
                      viewBox="0 0 100 100"
                      className="pointer-events-none absolute inset-0 h-full w-full"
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
                            opacity="0.22"
                          />
                        ))}
                    </svg>

                    {showGuide && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 flex items-center justify-center font-chinese text-[210px] font-normal leading-none text-[#29231F]/10 select-none"
                      >
                        {active.char}
                      </div>
                    )}

                    <canvas
                      ref={canvasRef}
                      onPointerDown={handlePointerDown}
                      onPointerMove={handlePointerMove}
                      onPointerUp={handlePointerUp}
                      onPointerCancel={handlePointerUp}
                      aria-label={`Writing pad for ${active.char} (${active.pinyin})`}
                      className="relative z-10 h-full w-full touch-none cursor-crosshair"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleUndo}
                        disabled={strokes.length === 0}
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[#DF948F] bg-white px-3 text-xs font-bold text-[#7B1A22] hover:bg-[#FADAD8] disabled:opacity-40"
                      >
                        <Undo2 className="h-3.5 w-3.5" />
                        <span>Undo</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleClear}
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[#DF948F] bg-white px-3 text-xs font-bold text-[#7B1A22] hover:bg-[#FADAD8]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Clear</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowGuide((g) => !g)}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[#8F2028]/40 bg-white px-3 text-xs font-bold text-[#8F2028] hover:bg-[#FFF2EE]"
                    >
                      {showGuide ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      <span>{showGuide ? 'Hide Guide' : 'Show Guide'}</span>
                    </button>
                  </div>
                </div>

                {/* Character Info & Stroke Order Guidance */}
                <div className="flex flex-col justify-between gap-5 rounded-3xl border-2 border-[#DF948F] bg-white p-5 shadow-lg md:p-6">
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#FADAD8] pb-4">
                      <ChineseText
                        zh={active.char}
                        pinyin={active.pinyin}
                        en={active.en}
                        size="xl"
                        tone="dark"
                        align="left"
                      />
                      <button
                        type="button"
                        onClick={() => speakMandarin(active.char, muted)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#8F2028] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#A92831]"
                      >
                        <Volume2 className="h-4 w-4" />
                        <span>Hear</span>
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-[#5A4735]">
                      <span className="rounded-lg bg-[#FDF1F0] px-2.5 py-1">
                        Strokes: <strong className="text-[#8F2028]">{active.strokeCount}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#FDF1F0] px-2.5 py-1">
                        <span>Radical:</span>
                        <ChineseText
                          zh={active.radicalZh}
                          pinyin={active.radicalPinyin}
                          size="xs"
                          tone="dark"
                          align="center"
                        />
                      </span>
                      <span className="rounded-lg bg-[#FAF0DC] px-2.5 py-1 text-[#8F5B1F]">
                        Drawn: {strokes.length}
                      </span>
                    </div>

                    <div className="space-y-2 rounded-2xl bg-[#FFF9F8] p-3.5">
                      <p className="text-[11px] font-bold tracking-[0.1em] text-[#8F2028] uppercase">
                        Stroke Order Guide
                      </p>
                      <ol className="list-decimal space-y-1 pl-5 text-xs leading-relaxed text-[#29231F]/85">
                        {active.strokeHints.map((step, i) => (
                          <li key={i}>{step}</li>
                        ))}
                      </ol>
                    </div>

                    <div className="flex items-center gap-2 pt-1 text-xs">
                      <span className="font-bold text-[#5A4735]">Brush:</span>
                      {[5, 8, 12].map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => setBrushSize(sz)}
                          className={`rounded-xl border px-3 py-1.5 font-bold transition-colors ${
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

                  <div className="space-y-2 border-t border-[#FADAD8] pt-4">
                    <p className="text-[11px] text-[#6B5A48]">
                      Compare your strokes with the faint rice-grid guide, then mark complete.
                    </p>
                    <button
                      type="button"
                      onClick={handleMarkPracticed}
                      className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-[#8F2028] px-5 py-2.5 text-xs font-bold tracking-[0.06em] text-white uppercase shadow-md hover:bg-[#A92831]"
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
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
