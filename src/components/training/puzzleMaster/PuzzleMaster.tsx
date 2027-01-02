import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Eye,
  HelpCircle,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
} from 'lucide-react';
import puzzleWorkshopHero from '../../../assets/images/puzzle_workshop_hero_1798844632505.webp';
import { generatePuzzleMasterSet } from '../../../data/trainingWorldContent';
import {
  PuzzleChunk,
  PuzzleMasterItem,
  ReviewRecord,
  SavedActivitySession,
  TrainingDifficulty,
  TrainingScope,
} from '../../../data/trainingWorldTypes';
import { playChime, speakMandarin, speakSequence, stopSpeech } from '../../../utils/audio';
import { AnnotatedProse } from '../../AnnotatedProse';
import { ChineseText } from '../../ChineseText';
import { TravelerMascot } from '../../adventure/TravelerMascot';
import { TrainingSessionSummary } from '../shared/TrainingSessionSummary';
import { TrainingShellHeader } from '../shared/TrainingShellHeader';
import { DialogueSequenceStage } from './DialogueSequenceStage';
import { SentencePuzzleStages } from './SentencePuzzleStages';
import {
  getPuzzleMode,
  makeInitialSlots,
  makeScrambledMovableIds,
  PUZZLE_MODE_META,
  PUZZLE_TYPE_PREVIEWS,
} from './puzzleMasterConfig';

interface PuzzleMasterPayload {
  puzzles: PuzzleMasterItem[];
  idx: number;
  orderIds: string[];
  placedSlots?: (string | null)[];
  trayOrder?: string[];
  started: boolean;
  score: number;
  hintsUsed: number;
  review: ReviewRecord[];
  done?: boolean;
}

interface PuzzleMasterProps {
  scope: TrainingScope;
  difficulty: TrainingDifficulty;
  muted: boolean;
  savedSession?: SavedActivitySession<PuzzleMasterPayload>;
  onSaveSession: (progressLabel: string, payload: PuzzleMasterPayload) => void;
  onComplete: (score: number, maxScore: number) => void;
  onBackToHub: () => void;
  onNextDifficulty: (next: TrainingDifficulty) => void;
}

const MAX_ATTEMPTS = 2;

export const PuzzleMaster: React.FC<PuzzleMasterProps> = ({
  scope,
  difficulty,
  muted,
  savedSession,
  onSaveSession,
  onComplete,
  onBackToHub,
  onNextDifficulty,
}) => {
  const canRestore = Boolean(
    savedSession &&
      savedSession.scope === scope &&
      savedSession.difficulty === difficulty &&
      savedSession.payload.puzzles.length > 0
  );

  const [puzzles, setPuzzles] = useState<PuzzleMasterItem[]>(() =>
    canRestore ? savedSession!.payload.puzzles : generatePuzzleMasterSet(scope, difficulty)
  );
  const [idx, setIdx] = useState<number>(() =>
    canRestore ? Math.min(savedSession!.payload.idx, savedSession!.payload.puzzles.length - 1) : 0
  );

  const initialPuzzle = puzzles[idx];

  const [slots, setSlots] = useState<(string | null)[]>(() => {
    if (!initialPuzzle) return [];
    if (canRestore) {
      const savedSlots = savedSession!.payload.placedSlots;
      if (savedSlots && savedSlots.length === initialPuzzle.correctOrder.length) {
        return savedSlots;
      }
      if (
        savedSession!.payload.started &&
        savedSession!.payload.orderIds.length === initialPuzzle.correctOrder.length
      ) {
        return savedSession!.payload.orderIds;
      }
    }
    return makeInitialSlots(initialPuzzle);
  });

  const [trayOrder, setTrayOrder] = useState<string[]>(() => {
    if (!initialPuzzle) return [];
    if (canRestore && savedSession!.payload.trayOrder?.length) {
      return savedSession!.payload.trayOrder;
    }
    return makeScrambledMovableIds(initialPuzzle);
  });

  const [started, setStarted] = useState<boolean>(() =>
    canRestore ? savedSession!.payload.started : false
  );
  const [attempts, setAttempts] = useState<number>(0);
  const [attemptFeedback, setAttemptFeedback] = useState<{
    matched: number;
    total: number;
  } | null>(null);
  const [checked, setChecked] = useState<null | 'correct' | 'wrong'>(null);
  const [lastEarned, setLastEarned] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [score, setScore] = useState<number>(() => (canRestore ? savedSession!.payload.score : 0));
  const [hintsUsed, setHintsUsed] = useState<number>(() =>
    canRestore ? savedSession!.payload.hintsUsed : 0
  );
  const [review, setReview] = useState<ReviewRecord[]>(() =>
    canRestore ? savedSession!.payload.review : []
  );
  const [done, setDone] = useState<boolean>(() =>
    canRestore ? Boolean(savedSession!.payload.done) : false
  );
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const completedRef = useRef<boolean>(Boolean(canRestore && savedSession?.payload.done));

  const puzzle = puzzles[idx];
  const maxScore = puzzles.length * 10;
  const mode = puzzle ? getPuzzleMode(puzzle) : 'sentence-build';
  const modeMeta = PUZZLE_MODE_META[mode];

  // Keep orderIds synced for backward-compatible saved payloads
  const compatOrderIds = puzzle
    ? slots.map((id, i) => id ?? puzzle.correctOrder[i])
    : [];

  useEffect(() => {
    if (!puzzle) return;
    const label = done
      ? `Completed ${puzzles.length}/${puzzles.length}`
      : `Puzzle ${Math.min(idx + 1, puzzles.length)}/${puzzles.length}`;
    onSaveSession(label, {
      puzzles,
      idx,
      orderIds: compatOrderIds,
      placedSlots: slots,
      trayOrder,
      started,
      score,
      hintsUsed,
      review,
      done,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [puzzles, idx, slots, trayOrder, started, score, hintsUsed, review, done]);

  useEffect(() => () => stopSpeech(), []);

  const chunkById = (id: string | null | undefined): PuzzleChunk | undefined =>
    id ? puzzle?.chunks.find((c) => c.id === id) : undefined;

  const initPuzzleState = (targetPuzzle: PuzzleMasterItem) => {
    setSlots(makeInitialSlots(targetPuzzle));
    setTrayOrder(makeScrambledMovableIds(targetPuzzle));
    setAttempts(0);
    setAttemptFeedback(null);
    setChecked(null);
    setLastEarned(null);
    setShowHint(false);
  };

  const handleFreshRun = () => {
    stopSpeech();
    playChime('select', muted);
    const next = generatePuzzleMasterSet(scope, difficulty);
    completedRef.current = false;
    setPuzzles(next);
    setIdx(0);
    if (next[0]) {
      initPuzzleState(next[0]);
    } else {
      setSlots([]);
      setTrayOrder([]);
    }
    setScore(0);
    setHintsUsed(0);
    setReview([]);
    setDone(false);
    setStarted(true);
  };

  const handleResetPuzzle = () => {
    if (!puzzle || checked !== null) return;
    playChime('select', muted);
    setSlots(makeInitialSlots(puzzle));
    setTrayOrder(makeScrambledMovableIds(puzzle));
    setAttemptFeedback(null);
  };

  const allSlotsFilled = Boolean(
    puzzle && slots.length === puzzle.correctOrder.length && slots.every(Boolean)
  );

  const recordOutcome = (isCorrect: boolean, currentSlots: (string | null)[]) => {
    if (!puzzle) return;
    const userZh =
      mode === 'dialogue-order'
        ? currentSlots.map((id) => chunkById(id)?.zh ?? '').join(' ')
        : `${currentSlots.map((id) => chunkById(id)?.zh ?? '').join('')}${puzzle.endingPunctuation}`;
    const userPy = currentSlots.map((id) => chunkById(id)?.pinyin ?? '').join(' ');

    setReview((prev) => [
      ...prev.filter((r) => r.id !== puzzle.id),
      {
        id: puzzle.id,
        label: puzzle.puzzleKindLabel ?? modeMeta.badgeLabel,
        promptEn: puzzle.english,
        yourAnswerZh: userZh,
        yourAnswerPinyin: userPy,
        correctZh: puzzle.answerZh,
        correctPinyin: puzzle.answerPinyin,
        correctEn: puzzle.english,
        correct: isCorrect,
        explanation: puzzle.orderExplanation,
        audioZh: puzzle.answerZh,
        source: puzzle.source,
      },
    ]);
  };

  const playCanonicalAudio = () => {
    if (!puzzle) return;
    if (mode === 'dialogue-order') {
      const lines = puzzle.correctOrder
        .map((cid) => chunkById(cid)?.zh ?? '')
        .filter(Boolean);
      speakSequence(lines, muted, () => {});
    } else {
      speakMandarin(puzzle.answerZh, muted);
    }
  };

  const handleCheck = () => {
    if (!puzzle || checked !== null || !allSlotsFilled) return;

    const matched = slots.filter((id, i) => id === puzzle.correctOrder[i]).length;
    const isCorrect = matched === puzzle.correctOrder.length;

    if (isCorrect) {
      const earned = showHint || attempts > 0 ? 7 : 10;
      setChecked('correct');
      setAttemptFeedback(null);
      setLastEarned(earned);
      setScore((s) => s + earned);
      playChime('correct', muted);
      playCanonicalAudio();
      recordOutcome(true, slots);
      return;
    }

    if (attempts + 1 < MAX_ATTEMPTS) {
      playChime('wrong', muted);
      setAttempts((a) => a + 1);
      setAttemptFeedback({ matched, total: puzzle.correctOrder.length });
      setShowHint(true);
      return;
    }

    setChecked('wrong');
    setAttemptFeedback(null);
    setLastEarned(0);
    playChime('wrong', muted);
    recordOutcome(false, slots);
  };

  const handleRevealAfterRetry = () => {
    if (!puzzle || checked !== null) return;
    stopSpeech();
    setChecked('wrong');
    setAttemptFeedback(null);
    setLastEarned(0);
    playChime('wrong', muted);
    recordOutcome(false, slots);
  };

  const handleNext = () => {
    stopSpeech();
    if (idx < puzzles.length - 1) {
      const nextIdx = idx + 1;
      setIdx(nextIdx);
      initPuzzleState(puzzles[nextIdx]);
    } else {
      playChime('seal', muted);
      setDone(true);
      if (!completedRef.current) {
        completedRef.current = true;
        onComplete(score, maxScore);
      }
    }
  };

  const stars =
    score / Math.max(1, maxScore) >= 0.85
      ? 3
      : score / Math.max(1, maxScore) >= 0.6
      ? 2
      : 1;

  return (
    <div className="overflow-hidden rounded-2xl border border-[#D5A34A]/55 bg-[#F8EDD6] shadow-2xl">
      <TrainingShellHeader
        zh="拼词大师"
        pinyin="Pīncí dàshī"
        en="Chinese Puzzle Master"
        scope={scope}
        difficulty={difficulty}
        progressText={`Puzzle ${Math.min(idx + 1, puzzles.length)}/${puzzles.length}`}
        onBackToHub={() => {
          stopSpeech();
          onBackToHub();
        }}
        onReset={handleFreshRun}
      />

      <div className="relative overflow-hidden bg-gradient-to-b from-[#FAF0DC] via-[#F4E3C2] to-[#EDD4A8]">
        {!heroImgFailed && (
          <img
            src={puzzleWorkshopHero}
            alt="Sunlit traditional Chinese wooden puzzle workshop"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-22"
          />
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(252,245,230,0.72) 0%, rgba(247,232,202,0.82) 100%)',
          }}
        />

        <div className="relative z-10">
          {done ? (
            <div className="p-5 md:p-8">
              <TrainingSessionSummary
                titleZh="太棒了！"
                titlePinyin="Tài bàng le!"
                titleEn="All Puzzles Complete!"
                score={score}
                maxScore={maxScore}
                stars={stars}
                stats={[
                  {
                    label: 'Solved',
                    value: `${review.filter((r) => r.correct).length}/${puzzles.length}`,
                  },
                  { label: 'Hints Used', value: `${hintsUsed}` },
                ]}
                reviewItems={review}
                difficulty={difficulty}
                muted={muted}
                onReplay={handleFreshRun}
                onBackToHub={onBackToHub}
                onNextDifficulty={onNextDifficulty}
              />
            </div>
          ) : !started ? (
            /* Friendly, Uncluttered Workshop Welcome */
            <div className="mx-auto max-w-3xl px-5 py-8 md:px-8 md:py-12">
              <div className="rounded-3xl border-2 border-[#E7C988] bg-[#FFFDF8]/96 p-6 text-center shadow-xl md:p-8">
                <div className="mx-auto flex max-w-lg flex-col items-center gap-3">
                  <TravelerMascot size="lg" animated showBubble={false} />
                  <ChineseText
                    zh="拼词工坊"
                    pinyin="Pīncí Gōngfāng"
                    en="Chinese Puzzle Workshop"
                    size="xl"
                    tone="dark"
                    align="center"
                  />
                  <p className="text-sm leading-relaxed text-[#4F4337]">
                    Help Panda put Chinese words, chats, and characters back in order!
                  </p>
                </div>

                {/* Simple 4-card visual preview */}
                <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {PUZZLE_TYPE_PREVIEWS.map((card) => (
                    <div
                      key={card.mode}
                      className={`flex flex-col items-center rounded-2xl border-2 p-3.5 text-center ${card.chipClass}`}
                    >
                      <span className="text-xs font-extrabold tracking-wide text-[#5C3D11] uppercase">
                        {card.title}
                      </span>
                      <div className="my-2 rounded-xl bg-white/90 px-2.5 py-1.5 shadow-2xs">
                        <ChineseText
                          zh={card.sampleZh}
                          pinyin={card.samplePinyin}
                          size="xs"
                          tone="dark"
                          align="center"
                        />
                      </div>
                      <p className="text-[11px] leading-snug text-[#4F4337]">{card.summary}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-7">
                  <button
                    type="button"
                    onClick={() => {
                      playChime('enter', muted);
                      setStarted(true);
                    }}
                    className="inline-flex min-h-[52px] items-center gap-2.5 rounded-2xl bg-[#C93B3B] px-8 py-3.5 text-sm font-bold tracking-wide text-white shadow-lg transition-all hover:-translate-y-0.5 hover:bg-[#AD2B2B]"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>Start Puzzle</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            puzzle && (
              <div className="mx-auto max-w-4xl space-y-4 p-4 md:p-7">
                {/* Clean Progress + Score Pill Bar */}
                <div className="flex items-center justify-between gap-4 rounded-2xl border border-[#E5C98E] bg-white/88 px-4 py-2.5 shadow-xs">
                  <div className="flex flex-1 items-center gap-3">
                    <span className="text-xs font-bold text-[#7A5D36] tabular-nums">
                      {idx + 1} / {puzzles.length}
                    </span>
                    <div className="h-2.5 flex-1 max-w-[200px] overflow-hidden rounded-full bg-[#EFE2C6]">
                      <div
                        className="h-full rounded-full bg-[#34A853] transition-all duration-300"
                        style={{
                          width: `${((idx + (checked ? 1 : 0)) / puzzles.length) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                  <span className="rounded-full bg-[#FFF3D6] px-3 py-1 text-xs font-extrabold text-[#9A5B13] tabular-nums">
                    Score: {score}
                  </span>
                </div>

                {/* Simple Mission Card with Panda Guide */}
                <div className="flex items-center justify-between gap-4 rounded-3xl border-2 border-[#E7C988] bg-[#FFFDF8]/96 p-4 shadow-md md:p-5">
                  <div className="flex items-center gap-3.5">
                    <div className="hidden shrink-0 sm:block">
                      <TravelerMascot
                        size="sm"
                        animated={checked === 'correct'}
                        showBubble={false}
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${modeMeta.badgeStyle}`}
                        >
                          {modeMeta.badgeLabel}
                        </span>
                        <span className="text-xs font-bold text-[#6E5432]">
                          {modeMeta.instructionEn}
                        </span>
                      </div>
                      <p className="font-display text-lg font-bold text-[#29231F] md:text-2xl">
                        “{puzzle.english}”
                      </p>
                    </div>
                  </div>

                  {checked === null && (
                    <button
                      type="button"
                      onClick={handleResetPuzzle}
                      aria-label="Reset puzzle pieces"
                      title="Reset pieces"
                      className="shrink-0 rounded-xl border border-[#E3C68A] bg-white p-2.5 text-[#7A5D36] transition-colors hover:border-[#C93B3B] hover:text-[#C93B3B]"
                    >
                      <RotateCcw className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {/* Main Puzzle Stage */}
                {mode === 'dialogue-order' ? (
                  <DialogueSequenceStage
                    puzzle={puzzle}
                    difficulty={difficulty}
                    slots={slots}
                    trayOrder={trayOrder}
                    muted={muted}
                    isSolvedOrLocked={checked !== null}
                    showAttemptFeedback={attemptFeedback !== null && checked === null}
                    onUpdateSlots={setSlots}
                  />
                ) : (
                  <SentencePuzzleStages
                    puzzle={puzzle}
                    mode={mode}
                    difficulty={difficulty}
                    slots={slots}
                    trayOrder={trayOrder}
                    muted={muted}
                    isSolvedOrLocked={checked !== null}
                    showAttemptFeedback={attemptFeedback !== null && checked === null}
                    onUpdateSlots={setSlots}
                  />
                )}

                {/* Gentle Retry Feedback & Optional Hint (only when needed) */}
                {checked === null && attemptFeedback && (
                  <div className="flex items-center gap-3 rounded-2xl border-2 border-[#E09132] bg-[#FFF4E0] px-4 py-3 text-sm font-bold text-[#8A4409] shadow-xs">
                    <TravelerMascot size="xs" animated={false} showBubble={false} />
                    <span>
                      Almost there! {attemptFeedback.matched} of {attemptFeedback.total} right — one more try!
                    </span>
                  </div>
                )}

                {checked === null && showHint && (
                  <div className="flex items-start gap-2.5 rounded-2xl border border-[#86CBB0] bg-[#EAF7F1] px-4 py-3 text-xs text-[#14533C]">
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#1F8A70]" />
                    <div>
                      <span className="font-bold">Hint: </span>
                      <AnnotatedProse text={puzzle.hint} tone="dark" />
                    </div>
                  </div>
                )}

                {/* Clear Single Action Footer */}
                {checked === null ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex items-center gap-2">
                      {!showHint && (
                        <button
                          type="button"
                          onClick={() => {
                            playChime('hint', muted);
                            setShowHint(true);
                            setHintsUsed((h) => h + 1);
                          }}
                          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#E3C68A] bg-white/95 px-4 py-2 text-xs font-bold text-[#7A5D36] shadow-xs transition-colors hover:border-[#D5A34A] hover:text-[#29231F]"
                        >
                          <HelpCircle className="h-4 w-4 text-[#D98245]" />
                          <span>Hint</span>
                        </button>
                      )}
                      {attempts > 0 && (
                        <button
                          type="button"
                          onClick={handleRevealAfterRetry}
                          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#E3C68A] bg-white/95 px-4 py-2 text-xs font-bold text-[#7A5D36] shadow-xs transition-colors hover:border-[#C93B3B] hover:text-[#C93B3B]"
                        >
                          <Eye className="h-4 w-4" />
                          <span>Show Answer</span>
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={handleCheck}
                      disabled={!allSlotsFilled}
                      className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-[#C93B3B] px-7 py-3 text-sm font-bold text-white shadow-md transition-all hover:bg-[#AD2B2B] disabled:cursor-not-allowed disabled:bg-[#D5C3A3] disabled:text-white/80 disabled:shadow-none"
                    >
                      <Check className="h-4 w-4" />
                      <span>{attempts > 0 ? 'Try Again' : modeMeta.checkLabel}</span>
                    </button>
                  </div>
                ) : (
                  /* Short, Joyful Completion / Answer Banner */
                  <div
                    className={`rounded-3xl border-2 p-5 shadow-lg ${
                      checked === 'correct'
                        ? 'border-[#34A853] bg-[#E8F7EE]'
                        : 'border-[#E09132] bg-[#FFF4E0]'
                    }`}
                  >
                    <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span
                            className={`text-base font-extrabold ${
                              checked === 'correct' ? 'text-[#14533C]' : 'text-[#8A4409]'
                            }`}
                          >
                            {checked === 'correct'
                              ? modeMeta.successMessage
                              : 'Here is the right order:'}
                          </span>
                          {lastEarned !== null && lastEarned > 0 && (
                            <span className="rounded-full bg-[#34A853] px-3 py-0.5 text-xs font-bold text-white tabular-nums">
                              +{lastEarned} pts
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {puzzle.correctOrder.map((cid) => {
                            const c = chunkById(cid);
                            if (!c) return null;
                            return (
                              <div
                                key={cid}
                                className="rounded-xl border border-[#D9C7A3] bg-white px-3 py-1.5 shadow-2xs"
                              >
                                <ChineseText
                                  zh={c.zh}
                                  pinyin={c.pinyin}
                                  size="sm"
                                  tone="dark"
                                  align="center"
                                />
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2.5">
                        <button
                          type="button"
                          onClick={playCanonicalAudio}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#E3C68A] bg-white px-4 py-2 text-xs font-bold text-[#29231F] transition-colors hover:border-[#C93B3B] hover:text-[#C93B3B]"
                        >
                          <Volume2 className="h-4 w-4 text-[#C93B3B]" />
                          <span>Hear It</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleNext}
                          className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl bg-[#1F8A70] px-6 py-2.5 text-sm font-bold text-white shadow-md transition-colors hover:bg-[#176D58]"
                        >
                          <span>{idx < puzzles.length - 1 ? 'Next' : 'Finish'}</span>
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
};
