import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Blocks,
  Check,
  Eye,
  EyeOff,
  GripVertical,
  Phone,
  RotateCcw,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import {
  SENTENCE_PUZZLES,
  getSentenceWordMap,
  validateConstructedSentence,
} from '../../data/games';
import { playChime, speakMandarin } from '../../utils/audio';
import { AnnotatedProse } from '../AnnotatedProse';
import { ChineseText } from '../ChineseText';
import { TravelerMascot } from '../adventure/TravelerMascot';

interface GrammarWorkshopLabProps {
  lessonId: 'lesson-5' | 'lesson-6';
  muted: boolean;
  onComplete?: () => void;
}

const DATE_BUILDER_BLOCKS = [
  {
    id: 'year',
    targetIdx: 0,
    step: '1. Biggest',
    zh: '年',
    pinyin: 'nián',
    en: 'Year',
    exZh: '2026年',
    exPinyin: 'èr líng èr liù nián',
    chipCls: 'bg-[#2D6A4F] border-[#1E4F3A] text-[#FAF4E8]',
    lightCls: 'border-[#2D6A4F]/45 bg-[#E9F5EE] text-[#182D2B]',
  },
  {
    id: 'month',
    targetIdx: 1,
    step: '2. Next',
    zh: '月',
    pinyin: 'yuè',
    en: 'Month',
    exZh: '十月',
    exPinyin: 'shí yuè',
    chipCls: 'bg-[#365D75] border-[#234357] text-[#FAF4E8]',
    lightCls: 'border-[#365D75]/45 bg-[#EBF3F8] text-[#182D2B]',
  },
  {
    id: 'day',
    targetIdx: 2,
    step: '3. Day',
    zh: '号 / 日',
    pinyin: 'hào / rì',
    en: 'Date',
    exZh: '十二号',
    exPinyin: 'shí’èr hào',
    chipCls: 'bg-[#8F5B1F] border-[#6E4414] text-[#FAF4E8]',
    lightCls: 'border-[#D5A34A]/65 bg-[#FDF5E2] text-[#182D2B]',
  },
  {
    id: 'weekday',
    targetIdx: 3,
    step: '4. Smallest',
    zh: '星期',
    pinyin: 'xīngqī',
    en: 'Weekday',
    exZh: '星期日',
    exPinyin: 'xīngqīrì',
    chipCls: 'bg-[#8F2028] border-[#6B151B] text-[#FAF4E8]',
    lightCls: 'border-[#B96842]/50 bg-[#FDF1EC] text-[#182D2B]',
  },
];

const INITIAL_DATE_SHUFFLE = ['day', 'year', 'weekday', 'month'];

const PHONE_CONTRAST_DIGITS = [
  { digit: '0', phoneZh: '零', phonePy: 'líng', countZh: '零', countPy: 'líng', diff: false },
  { digit: '1', phoneZh: '幺', phonePy: 'yāo', countZh: '一', countPy: 'yī', diff: true },
  { digit: '2', phoneZh: '二', phonePy: 'èr', countZh: '二', countPy: 'èr', diff: false },
  { digit: '7', phoneZh: '七', phonePy: 'qī', countZh: '七', countPy: 'qī', diff: false },
  { digit: '8', phoneZh: '八', phonePy: 'bā', countZh: '八', countPy: 'bā', diff: false },
];

export const GrammarWorkshopLab: React.FC<GrammarWorkshopLabProps> = ({
  lessonId,
  muted,
  onComplete,
}) => {
  const isLesson6 = lessonId === 'lesson-6';

  // --- Lesson 5 Date Builder State ---
  const [dateMode, setDateMode] = useState<'blueprint' | 'build'>('build');
  const [dateSlots, setDateSlots] = useState<(string | null)[]>([null, null, null, null]);
  const [dateDragId, setDateDragId] = useState<string | null>(null);
  const [dateChecked, setDateChecked] = useState(false);
  const [dateCorrect, setDateCorrect] = useState<boolean | null>(null);

  // --- Lesson 6 Phone vs Counting Contrast State ---
  const [contrastMode, setContrastMode] = useState<'phone' | 'count'>('phone');
  const [oneQuizPick, setOneQuizPick] = useState<'yao' | 'yi' | null>(null);

  // --- Verified Sentence Pattern Mini-Lab (reuses SENTENCE_PUZZLES verbatim) ---
  const labPuzzles = useMemo(() => SENTENCE_PUZZLES[lessonId].slice(0, 3), [lessonId]);
  const [puzzleIdx, setPuzzleIdx] = useState(0);
  const [placedIds, setPlacedIds] = useState<(string | null)[]>([]);
  const [activeSlot, setActiveSlot] = useState<number | null>(0);
  const [dragWordId, setDragWordId] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [checked, setChecked] = useState(false);
  const [isRight, setIsRight] = useState<boolean | null>(null);

  const puzzle = labPuzzles[puzzleIdx];
  const wordMap = useMemo(() => getSentenceWordMap(puzzle), [puzzle]);
  const shuffledWordIds = useMemo(() => {
    const ids = puzzle.words.map((w) => w.id);
    if (ids.length <= 1) return ids;
    // Rotate deterministically so initial tray differs from target order
    return [...ids.slice(1), ids[0]].reverse();
  }, [puzzle]);

  useEffect(() => {
    setDateSlots([null, null, null, null]);
    setDateChecked(false);
    setDateCorrect(null);
    setOneQuizPick(null);
    setPuzzleIdx(0);
  }, [lessonId]);

  useEffect(() => {
    setPlacedIds(Array.from({ length: puzzle.correctOrder.length }, () => null));
    setActiveSlot(0);
    setShowHint(false);
    setChecked(false);
    setIsRight(null);
  }, [puzzle]);

  // --- Date Builder Helpers ---
  const dateBlockMap = useMemo(() => {
    const m = new Map<string, (typeof DATE_BUILDER_BLOCKS)[number]>();
    DATE_BUILDER_BLOCKS.forEach((b) => m.set(b.id, b));
    return m;
  }, []);

  const datePlacedSet = new Set(dateSlots.filter(Boolean) as string[]);
  const dateTrayIds = INITIAL_DATE_SHUFFLE.filter((id) => !datePlacedSet.has(id));
  const dateAllFilled = dateSlots.every(Boolean);

  const placeDateBlock = (blockId: string, targetSlot: number) => {
    if (dateChecked) return;
    const block = dateBlockMap.get(blockId);
    if (block) speakMandarin(block.exZh, muted);
    playChime('select', muted);
    setDateSlots((prev) => {
      const next = [...prev];
      const existing = next.indexOf(blockId);
      const occupant = next[targetSlot];
      if (existing !== -1 && existing !== targetSlot) {
        next[existing] = occupant;
      }
      next[targetSlot] = blockId;
      return next;
    });
  };

  const handleDateTrayTap = (blockId: string) => {
    const empty = dateSlots.indexOf(null);
    if (empty === -1) return;
    placeDateBlock(blockId, empty);
  };

  const handleCheckDateOrder = () => {
    if (!dateAllFilled) return;
    const ok = dateSlots.every((id, idx) => DATE_BUILDER_BLOCKS[idx].id === id);
    setDateChecked(true);
    setDateCorrect(ok);
    playChime(ok ? 'correct' : 'wrong', muted);
    if (ok) {
      speakMandarin('2026年十月十二号星期日', muted);
      onComplete?.();
    }
  };

  const handleResetDate = () => {
    setDateSlots([null, null, null, null]);
    setDateChecked(false);
    setDateCorrect(null);
    playChime('select', muted);
  };

  // --- Sentence Pattern Mini-Lab Helpers ---
  const placedSet = new Set(placedIds.filter(Boolean) as string[]);
  const trayWordIds = shuffledWordIds.filter((id) => !placedSet.has(id));
  const allPlaced = placedIds.every(Boolean);

  const findNextEmpty = (arr: (string | null)[]) => {
    const idx = arr.indexOf(null);
    return idx === -1 ? null : idx;
  };

  const placeWordInSlot = (wordId: string, targetIdx: number) => {
    if (checked) return;
    const w = wordMap.get(wordId);
    if (w) speakMandarin(w.zh, muted);
    playChime('select', muted);
    setPlacedIds((prev) => {
      const next = [...prev];
      const existing = next.indexOf(wordId);
      const occupant = next[targetIdx];
      if (existing !== -1 && existing !== targetIdx) {
        next[existing] = occupant;
      }
      next[targetIdx] = wordId;
      setActiveSlot(findNextEmpty(next));
      return next;
    });
  };

  const handleWordTrayTap = (wordId: string) => {
    if (checked) return;
    const target =
      activeSlot !== null && placedIds[activeSlot] === null
        ? activeSlot
        : findNextEmpty(placedIds);
    if (target === null) return;
    placeWordInSlot(wordId, target);
  };

  const handleCheckSentence = () => {
    if (!allPlaced) return;
    const ok = validateConstructedSentence(puzzle, placedIds).correct;
    setChecked(true);
    setIsRight(ok);
    playChime(ok ? 'correct' : 'wrong', muted);
    if (ok) {
      speakMandarin(puzzle.explanationZh, muted);
      onComplete?.();
    }
  };

  const handleResetSentence = () => {
    setPlacedIds(Array.from({ length: puzzle.correctOrder.length }, () => null));
    setActiveSlot(0);
    setChecked(false);
    setIsRight(null);
    playChime('select', muted);
  };

  return (
    <div className="space-y-6">
      {/* LESSON 5: INTERACTIVE TIME-ORDER BUILDER */}
      {!isLesson6 ? (
        <div className="rounded-3xl border border-[#D5A34A]/55 bg-[#FAF4E8] p-5 text-[#29231F] shadow-xl md:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#D5A34A]/30 pb-4">
            <div className="flex items-center gap-3">
              <TravelerMascot size="xs" animated showBubble={false} className="shrink-0" />
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#365D75]/15 px-3 py-0.5 text-[11px] font-bold text-[#234357]">
                  <Blocks className="h-3.5 w-3.5" />
                  Hands-On Time Order Scroll
                </span>
                <p className="mt-1 text-sm text-[#5A4735]">
                  {dateMode === 'build'
                    ? 'Snap the 4 time blocks from Biggest → Smallest!'
                    : 'Tap any colored block to hear its example aloud.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 rounded-2xl border border-[#D5A34A]/45 bg-[#F4EAD5] p-1">
              <button
                type="button"
                onClick={() => {
                  setDateMode('build');
                  playChime('select', muted);
                }}
                className={`min-h-[36px] rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                  dateMode === 'build'
                    ? 'bg-[#2D6A4F] text-[#FAF4E8] shadow-sm'
                    : 'text-[#5A4735] hover:text-[#182D2B]'
                }`}
              >
                Build It!
              </button>
              <button
                type="button"
                onClick={() => {
                  setDateMode('blueprint');
                  playChime('select', muted);
                }}
                className={`min-h-[36px] rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                  dateMode === 'blueprint'
                    ? 'bg-[#365D75] text-[#FAF4E8] shadow-sm'
                    : 'text-[#5A4735] hover:text-[#182D2B]'
                }`}
              >
                Blueprint
              </button>
            </div>
          </div>

          {dateMode === 'blueprint' ? (
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {DATE_BUILDER_BLOCKS.map((block) => (
                <button
                  key={block.id}
                  type="button"
                  onClick={() => {
                    playChime('select', muted);
                    speakMandarin(block.exZh, muted);
                  }}
                  className={`flex flex-col items-center rounded-2xl border-2 p-4 text-center shadow-sm transition-all hover:-translate-y-0.5 ${block.lightCls}`}
                >
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${block.chipCls}`}>
                    {block.step}
                  </span>
                  <ChineseText
                    zh={block.zh}
                    pinyin={block.pinyin}
                    en={block.en}
                    size="lg"
                    tone="dark"
                    align="center"
                    className="mt-3"
                    zhClassName="text-2xl font-bold text-[#182D2B]"
                    pinyinClassName="text-xs font-semibold text-[#8F5B1F]"
                    enClassName="text-xs font-medium text-[#5A4735]"
                  />
                  <div className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#FFFDF8] px-3 py-2">
                    <ChineseText
                      zh={block.exZh}
                      pinyin={block.exPinyin}
                      size="xs"
                      tone="dark"
                      align="center"
                      zhClassName="text-sm font-bold text-[#182D2B]"
                      pinyinClassName="text-[10px] text-[#8F5B1F]"
                    />
                    <Volume2 className="h-3.5 w-3.5 shrink-0 text-[#8F5B1F]" />
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              {/* Target Rail: 4 Ordered Slots */}
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {dateSlots.map((slotBlockId, idx) => {
                  const block = slotBlockId ? dateBlockMap.get(slotBlockId) : null;
                  const slotOk = dateChecked && slotBlockId === DATE_BUILDER_BLOCKS[idx].id;
                  const slotBad = dateChecked && slotBlockId !== DATE_BUILDER_BLOCKS[idx].id;
                  return (
                    <div
                      key={idx}
                      onDragOver={(e) => {
                        if (!dateChecked) e.preventDefault();
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        const id = e.dataTransfer.getData('text/plain') || dateDragId;
                        if (id) placeDateBlock(id, idx);
                        setDateDragId(null);
                      }}
                      onClick={() => {
                        if (!dateChecked && block) {
                          playChime('select', muted);
                          setDateSlots((prev) => {
                            const next = [...prev];
                            next[idx] = null;
                            return next;
                          });
                        }
                      }}
                      className={`flex min-h-[112px] flex-col items-center justify-center rounded-2xl border-2 p-3 text-center transition-all ${
                        block ? 'cursor-pointer' : ''
                      } ${
                        slotOk
                          ? 'border-[#2D6A4F] bg-[#E9F5EE] ring-2 ring-[#2D6A4F]/30'
                          : slotBad
                          ? 'border-[#8F2028] bg-[#FDF1EC] ring-2 ring-[#8F2028]/30'
                          : block
                          ? `${block.chipCls} shadow-md`
                          : 'border-dashed border-[#D5A34A]/65 bg-[#F4EAD5]/70'
                      }`}
                    >
                      <span
                        className={`text-[10px] font-bold ${
                          block && !dateChecked ? 'text-[#E5C17B]' : 'text-[#8F5B1F]'
                        }`}
                      >
                        {DATE_BUILDER_BLOCKS[idx].step}
                      </span>
                      {block ? (
                        <div className="mt-1.5 space-y-1">
                          <ChineseText
                            zh={block.exZh}
                            pinyin={block.exPinyin}
                            en={block.en}
                            size="sm"
                            tone={dateChecked ? 'dark' : 'light'}
                            align="center"
                            zhClassName="text-lg font-bold leading-none"
                            pinyinClassName={`text-[10px] ${
                              dateChecked ? 'text-[#8F5B1F]' : 'text-[#E5C17B]'
                            }`}
                            enClassName={`text-[11px] font-semibold ${
                              dateChecked ? 'text-[#5A4735]' : 'text-[#FAF4E8]/90'
                            }`}
                          />
                        </div>
                      ) : (
                        <span className="mt-2 text-xs text-[#8F5B1F]/70">Drop block</span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Draggable Block Tray */}
              {!dateChecked && dateTrayIds.length > 0 && (
                <div className="flex flex-wrap items-center justify-center gap-2.5 rounded-2xl border border-[#D5A34A]/35 bg-[#F4EAD5]/65 p-3.5">
                  {dateTrayIds.map((id) => {
                    const block = dateBlockMap.get(id)!;
                    return (
                      <div
                        key={id}
                        draggable
                        onDragStart={(e) => {
                          setDateDragId(id);
                          e.dataTransfer.setData('text/plain', id);
                        }}
                        onDragEnd={() => setDateDragId(null)}
                        onClick={() => handleDateTrayTap(id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleDateTrayTap(id);
                          }
                        }}
                        className={`inline-flex cursor-grab items-center gap-2 rounded-2xl border-2 px-4 py-2.5 shadow-sm transition-transform hover:-translate-y-0.5 active:cursor-grabbing ${block.lightCls}`}
                      >
                        <GripVertical className="h-3.5 w-3.5 opacity-50" />
                        <ChineseText
                          zh={block.exZh}
                          pinyin={block.exPinyin}
                          en={block.en}
                          size="xs"
                          tone="dark"
                          align="center"
                          zhClassName="text-sm font-bold text-[#182D2B] leading-none"
                          pinyinClassName="text-[10px] text-[#8F5B1F]"
                          enClassName="text-[10px] font-semibold text-[#5A4735]"
                        />
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Actions & Feedback */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => speakMandarin('2026年十月十二号星期日', muted)}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#D5A34A]/50 bg-[#FFFDF8] px-4 py-2 text-xs font-bold text-[#182D2B] hover:border-[#2D6A4F]"
                >
                  <Volume2 className="h-4 w-4 text-[#2D6A4F]" />
                  <span>Hear Full Date</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleResetDate}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#D5A34A]/50 bg-[#FFFDF8] px-3.5 py-2 text-xs font-bold text-[#5A4735] hover:border-[#8F2028]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reset</span>
                  </button>
                  {!dateChecked && (
                    <button
                      type="button"
                      disabled={!dateAllFilled}
                      onClick={handleCheckDateOrder}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#2D6A4F] px-5 py-2 text-xs font-bold text-[#FAF4E8] shadow-sm hover:bg-[#1E4F3A] disabled:opacity-40"
                    >
                      <Check className="h-4 w-4 text-[#E5C17B]" />
                      <span>Check Date Order</span>
                    </button>
                  )}
                </div>
              </div>

              {dateChecked && (
                <div
                  className={`flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-xs font-bold ${
                    dateCorrect
                      ? 'border-[#2D6A4F]/45 bg-[#E9F5EE] text-[#1B4332]'
                      : 'border-[#8F2028]/40 bg-[#FDF1EC] text-[#8F2028]'
                  }`}
                >
                  {dateCorrect ? (
                    <>
                      <Check className="h-4 w-4 shrink-0 text-[#2D6A4F]" />
                      <span>Spot on! Year (年) → Month (月) → Date (号/日) → Weekday (星期).</span>
                    </>
                  ) : (
                    <>
                      <X className="h-4 w-4 shrink-0 text-[#8F2028]" />
                      <span>Almost! Always start with the biggest unit (年 nián) and end with the smallest (星期 xīngqī).</span>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        /* LESSON 6: INTERACTIVE PHONE VS ORDINARY COUNTING SWITCH */
        <div className="rounded-3xl border border-[#D5A34A]/55 bg-[#FAF4E8] p-5 text-[#29231F] shadow-xl md:p-7">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D5A34A]/30 pb-4">
            <div className="flex items-center gap-3">
              <TravelerMascot size="xs" animated showBubble={false} className="shrink-0" />
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#8F2028]/12 px-3 py-0.5 text-[11px] font-bold text-[#8F2028]">
                  <Phone className="h-3.5 w-3.5" />
                  Phone vs. Counting Switch
                </span>
                <p className="mt-1 text-sm text-[#5A4735]">
                  Flip the switch and tap digit <strong>1</strong> to hear why phone numbers sound different!
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 rounded-2xl border border-[#D5A34A]/45 bg-[#F4EAD5] p-1">
              <button
                type="button"
                onClick={() => {
                  setContrastMode('phone');
                  playChime('select', muted);
                  speakMandarin('幺', muted);
                }}
                className={`min-h-[36px] rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                  contrastMode === 'phone'
                    ? 'bg-[#8F2028] text-[#FAF4E8] shadow-sm'
                    : 'text-[#5A4735] hover:text-[#182D2B]'
                }`}
              >
                Phone Number (幺 yāo)
              </button>
              <button
                type="button"
                onClick={() => {
                  setContrastMode('count');
                  playChime('select', muted);
                  speakMandarin('一', muted);
                }}
                className={`min-h-[36px] rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                  contrastMode === 'count'
                    ? 'bg-[#2D6A4F] text-[#FAF4E8] shadow-sm'
                    : 'text-[#5A4735] hover:text-[#182D2B]'
                }`}
              >
                Counting (一 yī)
              </button>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-5">
            {PHONE_CONTRAST_DIGITS.map((item) => {
              const zh = contrastMode === 'phone' ? item.phoneZh : item.countZh;
              const py = contrastMode === 'phone' ? item.phonePy : item.countPy;
              const highlight = item.diff;
              return (
                <button
                  key={item.digit}
                  type="button"
                  onClick={() => {
                    playChime('select', muted);
                    speakMandarin(zh, muted);
                  }}
                  className={`flex flex-col items-center rounded-2xl border-2 p-3.5 shadow-sm transition-all hover:-translate-y-0.5 active:scale-95 ${
                    highlight
                      ? contrastMode === 'phone'
                        ? 'border-[#8F2028] bg-[#FCEAE4] ring-2 ring-[#8F2028]/25'
                        : 'border-[#2D6A4F] bg-[#E9F5EE] ring-2 ring-[#2D6A4F]/25'
                      : 'border-[#D5A34A]/40 bg-[#FFFDF8]'
                  }`}
                >
                  <span className="font-display text-2xl font-bold tabular-nums text-[#182D2B]">
                    {item.digit}
                  </span>
                  <ChineseText
                    zh={zh}
                    pinyin={py}
                    size="sm"
                    tone="dark"
                    align="center"
                    className="mt-1.5"
                    zhClassName="text-lg font-bold leading-none"
                    pinyinClassName="text-xs font-semibold text-[#8F5B1F]"
                  />
                  {highlight && (
                    <span
                      className={`mt-1.5 rounded-full px-2 py-0.5 text-[9px] font-bold text-[#FAF4E8] ${
                        contrastMode === 'phone' ? 'bg-[#8F2028]' : 'bg-[#2D6A4F]'
                      }`}
                    >
                      {contrastMode === 'phone' ? 'Phone!' : 'Counting'}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Mini Quick-Check */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D5A34A]/40 bg-[#F4EAD5] p-4">
            <span className="text-xs font-bold text-[#182D2B]">
              Quick Check: When reading a phone number aloud, which sound is <strong>1</strong>?
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setOneQuizPick('yao');
                  playChime('correct', muted);
                  speakMandarin('幺', muted);
                }}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 px-4 py-1.5 text-xs font-bold transition-all ${
                  oneQuizPick === 'yao'
                    ? 'border-[#2D6A4F] bg-[#2D6A4F] text-[#FAF4E8]'
                    : 'border-[#D5A34A]/55 bg-[#FFFDF8] text-[#182D2B] hover:border-[#8F2028]'
                }`}
              >
                <ChineseText
                  zh="幺"
                  pinyin="yāo"
                  size="xs"
                  tone={oneQuizPick === 'yao' ? 'light' : 'dark'}
                  align="center"
                  zhClassName="text-sm font-bold leading-none"
                  pinyinClassName={`text-[10px] ${
                    oneQuizPick === 'yao' ? 'text-[#E5C17B]' : 'text-[#8F5B1F]'
                  }`}
                />
                {oneQuizPick === 'yao' && <Check className="h-3.5 w-3.5 text-[#E5C17B]" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setOneQuizPick('yi');
                  playChime('wrong', muted);
                  speakMandarin('一', muted);
                }}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 px-4 py-1.5 text-xs font-bold transition-all ${
                  oneQuizPick === 'yi'
                    ? 'border-[#8F2028] bg-[#FDF1EC] text-[#8F2028]'
                    : 'border-[#D5A34A]/55 bg-[#FFFDF8] text-[#182D2B] hover:border-[#8F2028]'
                }`}
              >
                <ChineseText
                  zh="一"
                  pinyin="yī"
                  size="xs"
                  tone="dark"
                  align="center"
                  zhClassName="text-sm font-bold leading-none"
                  pinyinClassName="text-[10px] text-[#8F5B1F]"
                />
                {oneQuizPick === 'yi' && <X className="h-3.5 w-3.5 text-[#8F2028]" />}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VERIFIED INTERACTIVE SENTENCE BLOCK BUILDER (reuses SENTENCE_PUZZLES) */}
      <div className="rounded-3xl border border-[#74C69D]/45 bg-[#10201E]/88 p-5 text-[#FAF4E8] shadow-2xl md:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#FAF4E8]/12 pb-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2D6A4F]/60 px-3 py-0.5 text-[11px] font-bold text-[#D8F3DC]">
              <Sparkles className="h-3.5 w-3.5 text-[#E5C17B]" />
              Build It · Sentence Pattern Lab
            </span>
            <p className="text-sm text-[#FAF4E8]/85">
              Drag or tap the word blocks below to build:{' '}
              <strong className="text-[#E5C17B]">“{puzzle.english}”</strong>
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            {labPuzzles.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setPuzzleIdx(idx);
                  playChime('select', muted);
                }}
                className={`h-9 min-w-[36px] rounded-xl px-3 text-xs font-bold tabular-nums transition-all ${
                  puzzleIdx === idx
                    ? 'bg-[#E5C17B] text-[#10201E] shadow-sm'
                    : 'bg-[#182D2B] text-[#FAF4E8]/75 hover:text-[#FAF4E8]'
                }`}
              >
                #{idx + 1}
              </button>
            ))}
          </div>
        </div>

        {/* Progressive Hint Toggle */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setShowHint((v) => !v);
              playChime('hint', muted);
            }}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#E5C17B]/35 bg-[#182D2B] px-3 py-1.5 text-xs font-semibold text-[#E5C17B] hover:border-[#E5C17B]"
          >
            {showHint ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            <span>{showHint ? 'Hide Pattern Hint' : 'Reveal Pattern Hint'}</span>
          </button>

          {showHint && (
            <span className="rounded-xl bg-[#234357]/75 px-3 py-1.5 text-xs text-[#FAF4E8]/90">
              {puzzle.structureHint}
            </span>
          )}
        </div>

        {/* Numbered Target Slots */}
        <div className="mt-4 flex flex-wrap items-stretch gap-2.5 rounded-2xl border-2 border-dashed border-[#E5C17B]/40 bg-[#182D2B]/75 p-4">
          {placedIds.map((id, idx) => {
            const word = id ? wordMap.get(id) : null;
            const focused = !checked && activeSlot === idx;
            return (
              <div
                key={`s-${idx}`}
                onDragOver={(e) => {
                  if (!checked) e.preventDefault();
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const dropped = e.dataTransfer.getData('text/plain') || dragWordId;
                  if (dropped) placeWordInSlot(dropped, idx);
                  setDragWordId(null);
                }}
                onClick={() => {
                  if (checked) return;
                  if (word) {
                    playChime('select', muted);
                    setPlacedIds((prev) => {
                      const next = [...prev];
                      next[idx] = null;
                      return next;
                    });
                    setActiveSlot(idx);
                  } else {
                    setActiveSlot(idx);
                  }
                }}
                className={`flex min-h-[72px] min-w-[92px] flex-1 flex-col items-center justify-center rounded-2xl border-2 px-3 py-2 text-center transition-all ${
                  !checked ? 'cursor-pointer' : ''
                } ${
                  word
                    ? checked
                      ? isRight
                        ? 'border-[#74C69D] bg-[#2D6A4F] text-[#FAF4E8]'
                        : 'border-[#F4A261] bg-[#8F2028] text-[#FAF4E8]'
                      : 'border-[#E5C17B] bg-[#FAF4E8] text-[#182D2B] shadow-md'
                    : focused
                    ? 'border-[#E5C17B] bg-[#1D3532] ring-2 ring-[#E5C17B]/35'
                    : 'border-dashed border-[#FAF4E8]/25 bg-[#10201E]/60'
                }`}
              >
                {word ? (
                  <ChineseText
                    zh={word.zh}
                    pinyin={word.pinyin}
                    en={word.en}
                    size="sm"
                    tone={checked ? 'light' : 'dark'}
                    align="center"
                    zhClassName="text-lg font-bold leading-none"
                    pinyinClassName={`text-[10px] ${
                      checked ? 'text-[#E5C17B]' : 'text-[#8F5B1F]'
                    }`}
                    enClassName={`text-[10px] ${
                      checked ? 'text-[#FAF4E8]/85' : 'text-[#5A4735]'
                    }`}
                  />
                ) : (
                  <span className="text-[11px] font-bold text-[#FAF4E8]/45 tabular-nums">
                    Slot {idx + 1}
                  </span>
                )}
              </div>
            );
          })}
          {puzzle.endingPunctuation && (
            <span className="self-center px-1 font-chinese text-2xl font-bold text-[#E5C17B]">
              {puzzle.endingPunctuation}
            </span>
          )}
        </div>

        {/* Draggable Word Bank */}
        {!checked && trayWordIds.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2.5">
            {trayWordIds.map((id) => {
              const word = wordMap.get(id);
              if (!word) return null;
              return (
                <div
                  key={id}
                  draggable
                  onDragStart={(e) => {
                    setDragWordId(id);
                    e.dataTransfer.setData('text/plain', id);
                  }}
                  onDragEnd={() => setDragWordId(null)}
                  onClick={() => handleWordTrayTap(id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleWordTrayTap(id);
                    }
                  }}
                  className="inline-flex min-h-[54px] cursor-grab items-center gap-2 rounded-2xl border-2 border-[#D5A34A]/65 bg-[#FAF4E8] px-4 py-2 text-[#182D2B] shadow-md transition-transform hover:-translate-y-0.5 hover:border-[#E5C17B] active:cursor-grabbing"
                >
                  <GripVertical className="h-3.5 w-3.5 text-[#8F5B1F]/60" />
                  <ChineseText
                    zh={word.zh}
                    pinyin={word.pinyin}
                    en={word.en}
                    size="xs"
                    tone="dark"
                    align="center"
                    zhClassName="text-base font-bold leading-none"
                    pinyinClassName="text-[10px] text-[#8F5B1F]"
                    enClassName="text-[10px] text-[#5A4735]"
                  />
                </div>
              );
            })}
          </div>
        )}

        {/* Controls / Feedback */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleResetSentence}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#FAF4E8]/25 bg-[#182D2B] px-4 py-2 text-xs font-semibold text-[#FAF4E8]/85 hover:border-[#E5C17B]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Blocks</span>
          </button>

          {!checked ? (
            <button
              type="button"
              disabled={!allPlaced}
              onClick={handleCheckSentence}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#E5C17B] px-6 py-2 text-xs font-bold text-[#10201E] shadow-md transition-transform hover:scale-[1.02] disabled:opacity-40"
            >
              <Check className="h-4 w-4" />
              <span>Check Sentence</span>
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => speakMandarin(puzzle.explanationZh, muted)}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#2D6A4F] px-4 py-2 text-xs font-bold text-[#FAF4E8] hover:bg-[#1E4F3A]"
              >
                <Volume2 className="h-4 w-4 text-[#E5C17B]" />
                <span>Hear Answer</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPuzzleIdx((i) => (i + 1) % labPuzzles.length);
                  playChime('select', muted);
                }}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#8F2028] px-5 py-2 text-xs font-bold text-[#FAF4E8] hover:bg-[#A92831]"
              >
                <span>Next Pattern</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#E5C17B]" />
              </button>
            </div>
          )}
        </div>

        {checked && (
          <div
            className={`mt-4 space-y-1.5 rounded-2xl border p-4 ${
              isRight
                ? 'border-[#74C69D]/55 bg-[#1B4332]/75'
                : 'border-[#F4A261]/55 bg-[#4A201F]/75'
            }`}
          >
            <p className="text-xs font-bold text-[#E5C17B]">
              {isRight ? 'Great sentence!' : 'Compare with the natural order:'}
            </p>
            <ChineseText
              zh={puzzle.explanationZh}
              pinyin={puzzle.explanationPinyin}
              size="md"
              tone="light"
              align="left"
              zhClassName="text-lg font-bold text-[#FAF4E8]"
              pinyinClassName="text-xs text-[#E5C17B]"
            />
            <p className="text-xs text-[#FAF4E8]/85">
              <AnnotatedProse text={puzzle.explanation} tone="light" />
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
