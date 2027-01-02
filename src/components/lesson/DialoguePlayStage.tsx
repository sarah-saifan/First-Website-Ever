import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  GripVertical,
  HelpCircle,
  ListOrdered,
  Play,
  RotateCcw,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { LessonWorldConfig } from '../../data/lessonWorlds';
import {
  playChime,
  speakMandarin,
  speakMandarinWithEvents,
  speakSequence,
  stopSpeech,
} from '../../utils/audio';
import { ChineseText } from '../ChineseText';
import { TravelerMascot } from '../adventure/TravelerMascot';

export type DialoguePlayMode = 'sequence' | 'who-said-it';

interface DialoguePlayStageProps {
  lesson: LessonWorldConfig;
  mode: DialoguePlayMode;
  muted: boolean;
  onComplete?: () => void;
  onGoGrammar: () => void;
}

function deterministicShuffle<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  let s = seed + 17;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export const DialoguePlayStage: React.FC<DialoguePlayStageProps> = ({
  lesson,
  mode,
  muted,
  onComplete,
  onGoGrammar,
}) => {
  const [charA, charB] = lesson.characters;
  const lines = lesson.fullDialogue;
  const isLesson6 = lesson.id === 'lesson-6';

  // --- Shared Audio State ---
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [playingSeqIdx, setPlayingSeqIdx] = useState<number | null>(null);
  const cancelSeqRef = useRef<(() => void) | null>(null);

  // --- Sequence (Order the Scene) State ---
  const [seed, setSeed] = useState(1);
  const anchorFirst = lines.length >= 3;
  const [slots, setSlots] = useState<(string | null)[]>(() =>
    lines.map((l, idx) => (anchorFirst && idx === 0 ? l.id : null))
  );
  const [activeSlotIdx, setActiveSlotIdx] = useState<number | null>(
    anchorFirst ? 1 : 0
  );
  const [dragLineId, setDragLineId] = useState<string | null>(null);
  const [seqChecked, setSeqChecked] = useState(false);
  const [seqCorrect, setSeqCorrect] = useState<boolean | null>(null);

  // --- Who Said It? State ---
  const [whoIdx, setWhoIdx] = useState(0);
  const [whoPickedKey, setWhoPickedKey] = useState<'a' | 'b' | null>(null);
  const [whoScore, setWhoScore] = useState(0);
  const [whoStreak, setWhoStreak] = useState(0);
  const [whoDone, setWhoDone] = useState(false);
  const [slowPlaying, setSlowPlaying] = useState(false);

  const shuffledPoolIds = useMemo(() => {
    const movable = lines
      .filter((_, idx) => !(anchorFirst && idx === 0))
      .map((l) => l.id);
    const shuffled = deterministicShuffle(movable, seed + (isLesson6 ? 31 : 7));
    // Guarantee at least one position differs from solved order when >= 2 items
    if (shuffled.length >= 2 && shuffled.every((id, i) => id === movable[i])) {
      return [...shuffled.slice(1), shuffled[0]];
    }
    return shuffled;
  }, [lines, anchorFirst, seed, isLesson6]);

  useEffect(() => {
    setSlots(lines.map((l, idx) => (anchorFirst && idx === 0 ? l.id : null)));
    setActiveSlotIdx(anchorFirst ? 1 : 0);
    setSeqChecked(false);
    setSeqCorrect(null);
    setWhoIdx(0);
    setWhoPickedKey(null);
    setWhoScore(0);
    setWhoStreak(0);
    setWhoDone(false);
    setPlayingSeqIdx(null);
    return () => {
      if (cancelSeqRef.current) cancelSeqRef.current();
      stopSpeech();
    };
  }, [lesson.id, mode, lines, anchorFirst]);

  const lineById = useMemo(() => {
    const map = new Map<string, (typeof lines)[number]>();
    for (const l of lines) map.set(l.id, l);
    return map;
  }, [lines]);

  const playOneLine = (lineId: string, zh: string, rate = 1) => {
    if (cancelSeqRef.current) cancelSeqRef.current();
    setPlayingSeqIdx(null);
    setPlayingId(lineId);
    setSlowPlaying(rate < 1);
    speakMandarinWithEvents(zh, muted, {
      rate,
      onStart: () => setPlayingId(lineId),
      onEnd: () => {
        setPlayingId(null);
        setSlowPlaying(false);
      },
      onError: () => {
        setPlayingId(null);
        setSlowPlaying(false);
      },
    });
  };

  // --- Sequence Handlers ---
  const placedIds = new Set(slots.filter(Boolean) as string[]);
  const trayIds = shuffledPoolIds.filter((id) => !placedIds.has(id));
  const allFilled = slots.every((s) => s !== null);

  const findNextEmptySlot = (nextSlots: (string | null)[]) => {
    for (let i = 0; i < nextSlots.length; i++) {
      if (nextSlots[i] === null) return i;
    }
    return null;
  };

  const placeInSlot = (lineId: string, targetSlot: number) => {
    if (seqChecked || (anchorFirst && targetSlot === 0)) return;
    playChime('select', muted);
    const l = lineById.get(lineId);
    if (l) speakMandarin(l.zh, muted);

    setSlots((prev) => {
      const next = [...prev];
      const existingIdx = next.indexOf(lineId);
      const occupant = next[targetSlot];
      if (existingIdx !== -1 && existingIdx !== targetSlot) {
        next[existingIdx] = occupant;
      }
      next[targetSlot] = lineId;
      setActiveSlotIdx(findNextEmptySlot(next));
      return next;
    });
  };

  const handleTrayTap = (lineId: string) => {
    if (seqChecked) return;
    const target =
      activeSlotIdx !== null && !(anchorFirst && activeSlotIdx === 0)
        ? activeSlotIdx
        : findNextEmptySlot(slots);
    if (target === null) return;
    placeInSlot(lineId, target);
  };

  const handleRemoveSlot = (slotIdx: number) => {
    if (seqChecked || (anchorFirst && slotIdx === 0)) return;
    playChime('select', muted);
    setSlots((prev) => {
      const next = [...prev];
      next[slotIdx] = null;
      return next;
    });
    setActiveSlotIdx(slotIdx);
  };

  const handleCheckSequence = () => {
    if (!allFilled || seqChecked) return;
    const ok = slots.every((id, idx) => id === lines[idx].id);
    setSeqChecked(true);
    setSeqCorrect(ok);
    playChime(ok ? 'correct' : 'wrong', muted);
    if (ok) {
      onComplete?.();
    }
  };

  const handleResetSequence = () => {
    if (cancelSeqRef.current) cancelSeqRef.current();
    stopSpeech();
    setPlayingSeqIdx(null);
    setSeed((s) => s + 1);
    setSlots(lines.map((l, idx) => (anchorFirst && idx === 0 ? l.id : null)));
    setActiveSlotIdx(anchorFirst ? 1 : 0);
    setSeqChecked(false);
    setSeqCorrect(null);
    playChime('select', muted);
  };

  const handlePlayFullScene = () => {
    if (playingSeqIdx !== null) {
      if (cancelSeqRef.current) cancelSeqRef.current();
      stopSpeech();
      setPlayingSeqIdx(null);
      return;
    }
    const cancel = speakSequence(
      lines.map((l) => l.zh),
      muted,
      (idx) => setPlayingSeqIdx(idx)
    );
    cancelSeqRef.current = cancel || null;
  };

  // --- Who Said It Handlers ---
  const whoOrder = useMemo(
    () => deterministicShuffle(lines, (isLesson6 ? 19 : 11) + seed),
    [lines, isLesson6, seed]
  );
  const currentWhoLine = whoOrder[whoIdx];
  const isWhoRight =
    whoPickedKey !== null && currentWhoLine && whoPickedKey === currentWhoLine.speakerKey;

  const handlePickSpeaker = (key: 'a' | 'b') => {
    if (!currentWhoLine || whoPickedKey !== null) return;
    setWhoPickedKey(key);
    const ok = key === currentWhoLine.speakerKey;
    playChime(ok ? 'correct' : 'wrong', muted);
    if (ok) {
      setWhoScore((s) => s + 1);
      setWhoStreak((st) => st + 1);
    } else {
      setWhoStreak(0);
    }
    if (whoIdx === whoOrder.length - 1) {
      onComplete?.();
    }
  };

  const handleNextWho = () => {
    if (whoIdx < whoOrder.length - 1) {
      playChime('select', muted);
      setWhoIdx((i) => i + 1);
      setWhoPickedKey(null);
    } else {
      setWhoDone(true);
    }
  };

  const handleRestartWho = () => {
    playChime('select', muted);
    setSeed((s) => s + 1);
    setWhoIdx(0);
    setWhoPickedKey(null);
    setWhoScore(0);
    setWhoStreak(0);
    setWhoDone(false);
  };

  // =========================================================================
  // MODE 1: ORDER THE SCENE
  // =========================================================================
  if (mode === 'sequence') {
    const slotCount = lines.length;
    const filledCount = slots.filter(Boolean).length;

    return (
      <div className="space-y-5 rounded-3xl border border-[#D5A34A]/55 bg-[#FAF4E8] p-5 text-[#29231F] shadow-2xl md:p-7">
        {/* Action Cue Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D5A34A]/30 pb-4">
          <div className="flex items-center gap-3">
            <TravelerMascot
              size="sm"
              animated
              showBubble={false}
              className="shrink-0"
            />
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B96842]/15 px-3 py-0.5 text-[11px] font-bold text-[#8F2028]">
                <ListOrdered className="h-3.5 w-3.5" />
                Order the Scene · Drag or Tap
              </span>
              <p className="mt-1 text-sm font-medium text-[#5A4735]">
                Arrange the speech bubbles in natural conversation order from Turn 1 to Turn {slotCount}.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded-full bg-[#182D2B]/10 px-3 py-1 text-xs font-bold tabular-nums text-[#182D2B]">
              {filledCount} / {slotCount} placed
            </span>
            <button
              type="button"
              onClick={handleResetSequence}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#D5A34A]/50 bg-[#FFFDF8] px-3 py-1.5 text-xs font-semibold text-[#5A4735] hover:border-[#8F2028] hover:text-[#8F2028]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Shuffle</span>
            </button>
          </div>
        </div>

        {/* Conversation Timeline Slots */}
        <div className="space-y-2.5">
          {slots.map((placedId, idx) => {
            const lockedAnchor = anchorFirst && idx === 0;
            const line = placedId ? lineById.get(placedId) : null;
            const speaker = line ? (line.speakerKey === 'a' ? charA : charB) : null;
            const isSlotFocused = !seqChecked && activeSlotIdx === idx && !lockedAnchor;
            const isCorrectSlot = seqChecked && placedId === lines[idx].id;
            const isWrongSlot = seqChecked && placedId !== lines[idx].id;

            let slotCls =
              'border-dashed border-[#D5A34A]/60 bg-[#F4EAD5]/70 hover:border-[#8F2028]';
            if (lockedAnchor) {
              slotCls = 'border-[#2D6A4F]/55 bg-[#E9F5EE]';
            } else if (isCorrectSlot) {
              slotCls = 'border-[#2D6A4F] bg-[#E9F5EE] ring-1 ring-[#2D6A4F]/30';
            } else if (isWrongSlot) {
              slotCls = 'border-[#8F2028] bg-[#FDF1EC] ring-1 ring-[#8F2028]/30';
            } else if (isSlotFocused) {
              slotCls =
                'border-[#8F2028] bg-[#FFF8EA] ring-2 ring-[#E5C17B]/70 border-dashed';
            } else if (line) {
              slotCls = 'border-[#D5A34A]/70 bg-[#FFFDF8] shadow-sm';
            }

            return (
              <div
                key={`slot-${idx}`}
                onDragOver={(e) => {
                  if (!seqChecked && !lockedAnchor) e.preventDefault();
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const dropped = e.dataTransfer.getData('text/plain') || dragLineId;
                  if (dropped) placeInSlot(dropped, idx);
                  setDragLineId(null);
                }}
                onClick={() => {
                  if (!seqChecked && !lockedAnchor) {
                    if (line) {
                      handleRemoveSlot(idx);
                    } else {
                      setActiveSlotIdx(idx);
                      playChime('select', muted);
                    }
                  }
                }}
                className={`flex min-h-[72px] items-center gap-3 rounded-2xl border-2 px-4 py-3 transition-all ${
                  !seqChecked && !lockedAnchor ? 'cursor-pointer' : ''
                } ${slotCls}`}
              >
                {/* Turn Number Badge */}
                <div
                  className={`flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-xl text-xs font-bold tabular-nums ${
                    lockedAnchor || isCorrectSlot
                      ? 'bg-[#2D6A4F] text-[#FAF4E8]'
                      : isWrongSlot
                      ? 'bg-[#8F2028] text-[#FAF4E8]'
                      : isSlotFocused
                      ? 'bg-[#8F2028] text-[#FAF4E8]'
                      : 'bg-[#E5D7BC] text-[#5A4735]'
                  }`}
                >
                  {lockedAnchor ? <Check className="h-4 w-4 text-[#E5C17B]" /> : idx + 1}
                </div>

                {line && speaker ? (
                  <>
                    <img
                      src={speaker.portraitUrl}
                      alt={speaker.en}
                      referrerPolicy="no-referrer"
                      className={`hidden h-10 w-10 shrink-0 rounded-full border-2 object-cover object-top sm:block ${
                        line.speakerKey === 'a'
                          ? 'border-[#2D6A4F]'
                          : 'border-[#B96842]'
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-[10px] font-bold ${
                            line.speakerKey === 'a' ? 'text-[#2D6A4F]' : 'text-[#8F2028]'
                          }`}
                        >
                          {speaker.en} ({speaker.zh})
                        </span>
                        {lockedAnchor && (
                          <span className="rounded-md bg-[#2D6A4F]/15 px-2 py-0.5 text-[10px] font-bold text-[#2D6A4F]">
                            Opening Clue
                          </span>
                        )}
                        {isCorrectSlot && !lockedAnchor && (
                          <Check className="h-3.5 w-3.5 text-[#2D6A4F]" />
                        )}
                        {isWrongSlot && (
                          <X className="h-3.5 w-3.5 text-[#8F2028]" />
                        )}
                      </div>
                      <ChineseText
                        zh={line.zh}
                        pinyin={line.pinyin}
                        en={seqChecked ? line.en : undefined}
                        size="sm"
                        tone="dark"
                        align="left"
                        zhClassName="text-base md:text-lg font-bold text-[#182D2B]"
                        pinyinClassName="text-xs text-[#8F5B1F]"
                        enClassName="text-xs text-[#5A4735]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        playOneLine(line.id, line.zh);
                      }}
                      aria-label={`Play turn ${idx + 1}`}
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors ${
                        playingId === line.id || playingSeqIdx === idx
                          ? 'border-[#8F2028] bg-[#8F2028] text-[#FAF4E8]'
                          : 'border-[#D5A34A]/45 bg-[#F4EAD5] text-[#8F2028] hover:bg-[#8F2028] hover:text-[#FAF4E8]'
                      }`}
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  </>
                ) : (
                  <p className="text-xs font-medium text-[#8F5B1F]/80">
                    {isSlotFocused
                      ? `Tap a speech bubble below or drop it into Turn ${idx + 1}`
                      : `Turn ${idx + 1} — empty slot`}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* Speech Bubble Tray */}
        {!seqChecked && trayIds.length > 0 && (
          <div className="space-y-2.5 rounded-2xl border border-[#D5A34A]/40 bg-[#F4EAD5]/75 p-4">
            <p className="text-[11px] font-bold text-[#5A4735]">
              Scrambled Speech Bubbles — tap to place or drag into a turn slot
            </p>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {trayIds.map((id) => {
                const line = lineById.get(id);
                if (!line) return null;
                const speaker = line.speakerKey === 'a' ? charA : charB;
                return (
                  <div
                    key={id}
                    draggable
                    onDragStart={(e) => {
                      setDragLineId(id);
                      e.dataTransfer.setData('text/plain', id);
                    }}
                    onDragEnd={() => setDragLineId(null)}
                    onClick={() => handleTrayTap(id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleTrayTap(id);
                      }
                    }}
                    className="group flex cursor-grab items-center gap-2.5 rounded-2xl border-2 border-[#D5A34A]/55 bg-[#FFFDF8] p-3 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#8F2028] active:scale-[0.99] active:cursor-grabbing"
                  >
                    <GripVertical className="h-4 w-4 shrink-0 text-[#8F5B1F]/55 group-hover:text-[#8F2028]" />
                    <img
                      src={speaker.portraitUrl}
                      alt={speaker.en}
                      referrerPolicy="no-referrer"
                      className={`h-9 w-9 shrink-0 rounded-full border object-cover object-top ${
                        line.speakerKey === 'a'
                          ? 'border-[#2D6A4F]'
                          : 'border-[#B96842]'
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <span
                        className={`text-[10px] font-bold ${
                          line.speakerKey === 'a' ? 'text-[#2D6A4F]' : 'text-[#8F2028]'
                        }`}
                      >
                        {speaker.en}
                      </span>
                      <ChineseText
                        zh={line.zh}
                        pinyin={line.pinyin}
                        size="xs"
                        tone="dark"
                        align="left"
                        zhClassName="text-sm font-bold text-[#182D2B] leading-snug"
                        pinyinClassName="text-[11px] text-[#8F5B1F]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        playOneLine(line.id, line.zh);
                      }}
                      aria-label={`Listen to ${line.zh}`}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#D5A34A]/45 bg-[#F4EAD5] text-[#8F2028] hover:bg-[#8F2028] hover:text-[#FAF4E8]"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Action Footer */}
        {!seqChecked ? (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-xs text-[#6B5A48]">
              Tip: tap a placed turn to return it to the tray.
            </span>
            <button
              type="button"
              disabled={!allFilled}
              onClick={handleCheckSequence}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl bg-[#8F2028] px-6 py-2.5 text-sm font-bold text-[#FAF4E8] shadow-md transition-all hover:bg-[#A92831] disabled:opacity-40"
            >
              <Check className="h-4 w-4 text-[#E5C17B]" />
              <span>Check Scene Order</span>
            </button>
          </div>
        ) : (
          <div
            className={`space-y-4 rounded-2xl border p-5 ${
              seqCorrect
                ? 'border-[#2D6A4F]/50 bg-[#E9F5EE]'
                : 'border-[#8F2028]/45 bg-[#FDF1EC]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p
                  className={`text-sm font-bold ${
                    seqCorrect ? 'text-[#1B4332]' : 'text-[#8F2028]'
                  }`}
                >
                  {seqCorrect
                    ? 'Scene complete! Every turn is in natural order.'
                    : 'Almost there — compare your order with the natural flow below.'}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handlePlayFullScene}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#2D6A4F] px-4 py-2 text-xs font-bold text-[#FAF4E8] shadow-sm hover:bg-[#1E4F3A]"
                >
                  {playingSeqIdx !== null ? (
                    <>
                      <Square className="h-3.5 w-3.5 fill-current text-[#E5C17B]" />
                      <span>Stop Scene</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5 fill-current text-[#E5C17B]" />
                      <span>Play Full Scene</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleResetSequence}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#D5A34A]/60 bg-[#FFFDF8] px-4 py-2 text-xs font-bold text-[#29231F] hover:border-[#8F2028]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Try Again</span>
                </button>
                <button
                  type="button"
                  onClick={onGoGrammar}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#8F2028] px-4 py-2 text-xs font-bold text-[#FAF4E8] hover:bg-[#A92831]"
                >
                  <span>Next: Grammar</span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#E5C17B]" />
                </button>
              </div>
            </div>

            {!seqCorrect && (
              <div className="space-y-1.5 border-t border-[#8F2028]/20 pt-3">
                <p className="text-[11px] font-bold text-[#1B4332]">
                  Natural Conversation Order:
                </p>
                {lines.map((l, i) => {
                  const sp = l.speakerKey === 'a' ? charA : charB;
                  return (
                    <div
                      key={l.id}
                      className="flex items-start gap-2.5 rounded-xl bg-[#FFFDF8] px-3 py-2 text-xs"
                    >
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#2D6A4F] text-[10px] font-bold text-[#FAF4E8] tabular-nums">
                        {i + 1}
                      </span>
                      <span className="shrink-0 font-bold text-[#8F2028]">
                        {sp.en}:
                      </span>
                      <ChineseText
                        zh={l.zh}
                        pinyin={l.pinyin}
                        en={l.en}
                        size="xs"
                        tone="dark"
                        align="left"
                        zhClassName="text-xs font-bold text-[#182D2B]"
                        pinyinClassName="text-[10px] text-[#8F5B1F]"
                        enClassName="text-[10px] text-[#5A4735]"
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // MODE 2: WHO SAID IT?
  // =========================================================================
  if (whoDone) {
    return (
      <div className="flex flex-col items-center space-y-5 rounded-3xl border border-[#D5A34A]/55 bg-[#FAF4E8] p-8 text-center text-[#29231F] shadow-2xl">
        <TravelerMascot size="md" animated showBubble={false} />
        <div className="space-y-1">
          <h3 className="font-display text-2xl font-bold text-[#182D2B]">
            Scene Detective Complete!
          </h3>
          <p className="text-sm text-[#5A4735]">
            You matched <strong className="text-[#2D6A4F]">{whoScore}</strong> of{' '}
            <strong>{whoOrder.length}</strong> lines to the right speaker.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={handleRestartWho}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl border border-[#D5A34A]/65 bg-[#FFFDF8] px-5 py-2.5 text-sm font-bold text-[#29231F] hover:border-[#8F2028]"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Play Again</span>
          </button>
          <button
            type="button"
            onClick={onGoGrammar}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl bg-[#8F2028] px-6 py-2.5 text-sm font-bold text-[#FAF4E8] shadow-md hover:bg-[#A92831]"
          >
            <span>Next: Grammar</span>
            <ArrowRight className="h-4 w-4 text-[#E5C17B]" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 rounded-3xl border border-[#D5A34A]/55 bg-[#FAF4E8] p-5 text-[#29231F] shadow-2xl md:p-7">
      {/* Header & Streak */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D5A34A]/30 pb-4">
        <div className="flex items-center gap-3">
          <TravelerMascot size="sm" animated showBubble={false} className="shrink-0" />
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#365D75]/15 px-3 py-0.5 text-[11px] font-bold text-[#234357]">
              <HelpCircle className="h-3.5 w-3.5" />
              Who Said It?
            </span>
            <p className="mt-1 text-sm font-medium text-[#5A4735]">
              Listen to this quote from the scene, then tap the character who spoke it!
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-bold tabular-nums">
          <span className="rounded-full bg-[#182D2B]/10 px-3 py-1 text-[#182D2B]">
            Line {whoIdx + 1} / {whoOrder.length}
          </span>
          {whoStreak >= 2 && (
            <span className="rounded-full bg-[#E5C17B]/40 px-3 py-1 text-[#8F5B1F]">
              {whoStreak} streak
            </span>
          )}
          <span className="rounded-full bg-[#2D6A4F]/15 px-3 py-1 text-[#1B4332]">
            Score {whoScore}
          </span>
        </div>
      </div>

      {/* Mystery Quote Stage */}
      {currentWhoLine && (
        <div className="space-y-5">
          <div className="flex flex-col items-center gap-4 rounded-3xl border-2 border-[#D5A34A]/50 bg-[#F4EAD5] p-6 text-center shadow-inner">
            {/* Animated Audio Wave & Buttons */}
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => playOneLine(currentWhoLine.id, currentWhoLine.zh, 1)}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2 text-xs font-bold text-[#FAF4E8] shadow-md transition-transform hover:scale-105 ${
                  playingId === currentWhoLine.id && !slowPlaying
                    ? 'bg-[#2D6A4F]'
                    : 'bg-[#8F2028] hover:bg-[#A92831]'
                }`}
              >
                <Volume2 className="h-4 w-4 text-[#E5C17B]" />
                <span>Listen</span>
              </button>
              <button
                type="button"
                onClick={() => playOneLine(currentWhoLine.id, currentWhoLine.zh, 0.7)}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border-2 px-4 py-2 text-xs font-bold transition-colors ${
                  playingId === currentWhoLine.id && slowPlaying
                    ? 'border-[#2D6A4F] bg-[#2D6A4F] text-[#FAF4E8]'
                    : 'border-[#D5A34A]/60 bg-[#FFFDF8] text-[#5A4735] hover:border-[#8F2028]'
                }`}
              >
                <span>Slow (0.7×)</span>
              </button>
            </div>

            <div className="max-w-xl rounded-2xl bg-[#FFFDF8] px-6 py-4 shadow-sm ring-1 ring-[#D5A34A]/35">
              <ChineseText
                zh={currentWhoLine.zh}
                pinyin={currentWhoLine.pinyin}
                en={whoPickedKey !== null ? currentWhoLine.en : undefined}
                size="xl"
                tone="dark"
                align="center"
                zhClassName="text-2xl md:text-3xl font-bold text-[#182D2B] leading-snug"
                pinyinClassName="text-sm font-semibold text-[#8F5B1F]"
                enClassName="text-sm font-medium text-[#2D6A4F] mt-1.5"
              />
            </div>
          </div>

          {/* Two Character Portrait Choices */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {[charA, charB].map((ch) => {
              const picked = whoPickedKey === ch.key;
              const isActual = currentWhoLine.speakerKey === ch.key;
              let cardCls =
                'border-[#D5A34A]/55 bg-[#FFFDF8] hover:-translate-y-1 hover:border-[#8F2028] shadow-md';
              if (whoPickedKey !== null) {
                if (isActual) {
                  cardCls =
                    'border-[#2D6A4F] bg-[#E9F5EE] ring-2 ring-[#2D6A4F]/35 shadow-md';
                } else if (picked && !isActual) {
                  cardCls = 'border-[#8F2028] bg-[#FDF1EC] opacity-85';
                } else {
                  cardCls = 'border-[#29231F]/10 bg-[#FAF4E8]/60 opacity-50';
                }
              }

              return (
                <button
                  key={ch.key}
                  type="button"
                  disabled={whoPickedKey !== null}
                  onClick={() => handlePickSpeaker(ch.key)}
                  className={`flex items-center gap-4 rounded-3xl border-2 p-5 text-left transition-all ${cardCls}`}
                >
                  <img
                    src={ch.portraitUrl}
                    alt={ch.en}
                    referrerPolicy="no-referrer"
                    className={`h-16 w-16 shrink-0 rounded-full border-2 object-cover object-top shadow-sm ${
                      ch.key === 'a' ? 'border-[#2D6A4F]' : 'border-[#B96842]'
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <ChineseText
                      zh={ch.zh}
                      pinyin={ch.pinyin}
                      en={ch.en}
                      size="md"
                      tone="dark"
                      align="left"
                      zhClassName="text-lg font-bold text-[#182D2B]"
                      pinyinClassName="text-xs text-[#8F5B1F]"
                      enClassName="text-xs font-semibold text-[#5A4735]"
                    />
                    <p className="mt-0.5 text-[11px] text-[#6B5A48]">{ch.role}</p>
                  </div>
                  {whoPickedKey !== null && isActual && (
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#2D6A4F] text-[#FAF4E8]">
                      <Check className="h-4 w-4" />
                    </span>
                  )}
                  {whoPickedKey !== null && picked && !isActual && (
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#8F2028] text-[#FAF4E8]">
                      <X className="h-4 w-4" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {whoPickedKey !== null && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D5A34A]/45 bg-[#F4EAD5] p-4">
              <p
                className={`text-sm font-bold ${
                  isWhoRight ? 'text-[#1B4332]' : 'text-[#8F2028]'
                }`}
              >
                {isWhoRight
                  ? `Right! ${
                      currentWhoLine.speakerKey === 'a' ? charA.en : charB.en
                    } said that line.`
                  : `Actually, ${
                      currentWhoLine.speakerKey === 'a' ? charA.en : charB.en
                    } said that line!`}
              </p>
              <button
                type="button"
                onClick={handleNextWho}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#8F2028] px-5 py-2 text-xs font-bold text-[#FAF4E8] shadow-sm hover:bg-[#A92831]"
              >
                <span>
                  {whoIdx < whoOrder.length - 1 ? 'Next Line' : 'See Results'}
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-[#E5C17B]" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
