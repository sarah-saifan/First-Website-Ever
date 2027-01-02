import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Check,
  Delete,
  GripVertical,
  Phone,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import {
  DynamicExerciseItem,
  ExerciseDifficulty,
  generateDateExerciseSet,
  generatePhoneExerciseSet,
  generateSentenceExerciseSet,
  generateShoppingSituationSet,
} from '../../data/dynamicExercises';
import { PracticeMistake } from '../../data/adventureState';
import { playChime, speakMandarin, speakMandarinWithEvents } from '../../utils/audio';
import { AnnotatedProse } from '../AnnotatedProse';
import { ChineseText } from '../ChineseText';
import { SourceBadge } from '../SourceBadge';
import { TravelerMascot } from '../adventure/TravelerMascot';
import { HowToPlayButton, PracticeGameIntro } from '../games/PracticeGameIntro';
import { GregorianMonthGrid } from '../training/timeTraveler/CalendarPinStage';

type LabTab = 'dates' | 'phones' | 'sentences' | 'shopping';

interface DynamicPracticeLabProps {
  lessonId: 'lesson-5' | 'lesson-6';
  muted: boolean;
  onMistake?: (mistake: Omit<PracticeMistake, 'id' | 'createdAt' | 'reviewed'>) => void;
}

const MONTH_NAMES = [
  '',
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const KEYPAD_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['0'],
];
const TAB_ACTION_CUES: Record<LabTab, string> = {
  dates: 'Pick the matching date on the bilingual calendar or order the date blocks.',
  phones: 'Listen at normal or slow speed, then dial the number on the handset keypad.',
  sentences: 'Drag or tap word blocks into the numbered slots to build natural Mandarin.',
  shopping: 'Read or listen to the market moment, then choose the most natural reply.',
};

const TAB_INTROS: Record<
  LabTab,
  { zh: string; pinyin: string; en: string; badge: string; objective: string; steps: string[]; tip: string }
> = {
  dates: {
    zh: '日期工坊',
    pinyin: 'Rìqī gōngfáng',
    en: 'Dates & Calendar Lab',
    badge: 'Calendar Practice',
    objective: 'Find the matching date on the calendar or order the date blocks.',
    steps: [
      'Read or listen to the Chinese date.',
      'Tap the matching day on the calendar grid.',
      'Check your answer to see the full Chinese date.',
    ],
    tip: 'In Mandarin, the month always comes before the day!',
  },
  phones: {
    zh: '电话工坊',
    pinyin: 'Diànhuà gōngfáng',
    en: 'Phone Number Lab',
    badge: 'Listening & Dialing',
    objective: 'Listen to a phone number and dial the exact digits.',
    steps: [
      'Tap Listen (or Slow 0.7×) to hear the digits.',
      'Remember that 1 is spoken as 幺 (yāo) in phone numbers.',
      'Tap the handset keypad and press Check.',
    ],
    tip: 'Listen twice at slow speed if you miss a digit!',
  },
  sentences: {
    zh: '组句工坊',
    pinyin: 'Zǔ jù gōngfáng',
    en: 'Sentence & Grammar Lab',
    badge: 'Word Order',
    objective: 'Build clear Mandarin sentences by tapping or dragging word tiles.',
    steps: [
      'Read the English goal for the sentence.',
      'Tap or drag each Chinese block into the numbered slots.',
      'Press Check to verify the order.',
    ],
    tip: 'Tap a placed block anytime to send it back!',
  },
  shopping: {
    zh: '购物情景',
    pinyin: 'Gòuwù qíngjǐng',
    en: 'Shopping & Situations',
    badge: 'Real-Life Replies',
    objective: 'Pick the most natural Mandarin reply for each market moment.',
    steps: [
      'Read or listen to the short situation.',
      'Compare the reply choices carefully.',
      'Check your answer to see why it fits best.',
    ],
    tip: 'Think about polite, everyday words from Lesson 6!',
  },
};
const PHONE_DIGIT_LABELS: Record<string, { zh: string; py: string }> = {
  '0': { zh: '零', py: 'líng' },
  '1': { zh: '幺', py: 'yāo' },
  '2': { zh: '二', py: 'èr' },
  '3': { zh: '三', py: 'sān' },
  '4': { zh: '四', py: 'sì' },
  '5': { zh: '五', py: 'wǔ' },
  '6': { zh: '六', py: 'liù' },
  '7': { zh: '七', py: 'qī' },
  '8': { zh: '八', py: 'bā' },
  '9': { zh: '九', py: 'jiǔ' },
};

export const DynamicPracticeLab: React.FC<DynamicPracticeLabProps> = ({
  lessonId,
  muted,
  onMistake,
}) => {
  const isLesson6 = lessonId === 'lesson-6';
  const defaultTab: LabTab = isLesson6 ? 'phones' : 'dates';
  const [activeTab, setActiveTab] = useState<LabTab>(defaultTab);
  const [difficulty, setDifficulty] = useState<ExerciseDifficulty>('standard');
  const [startedTabs, setStartedTabs] = useState<Partial<Record<LabTab, boolean>>>({});
  const seenSignaturesRef = useRef<Set<string>>(new Set());
  const [generation, setGeneration] = useState(0);

  // Sync active tab when switching lessons
  React.useEffect(() => {
    setActiveTab(lessonId === 'lesson-6' ? 'phones' : 'dates');
    setStartedTabs({});
    seenSignaturesRef.current = new Set();
    setGeneration((g) => g + 1);
  }, [lessonId]);

  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [tileOrder, setTileOrder] = useState<string[]>([]);
  const [dragTileId, setDragTileId] = useState<string | null>(null);
  const [pickedDay, setPickedDay] = useState<number | null>(null);
  const [dialed, setDialed] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [isSlowPlaying, setIsSlowPlaying] = useState(false);

  const items: DynamicExerciseItem[] = useMemo(() => {
    // `generation` triggers fresh non-repeating sets
    void generation;
    const seen = seenSignaturesRef.current;
    if (activeTab === 'dates') return generateDateExerciseSet(difficulty, 6, seen);
    if (activeTab === 'phones') return generatePhoneExerciseSet(difficulty, 5, seen);
    if (activeTab === 'shopping') return generateShoppingSituationSet(difficulty, 4, seen);
    return generateSentenceExerciseSet(lessonId, difficulty, 6, seen);
  }, [lessonId, activeTab, difficulty, generation]);

  const resetQuestionState = () => {
    setSelectedOption(null);
    setTileOrder([]);
    setPickedDay(null);
    setDialed('');
    setSubmitted(false);
    setIsCorrect(null);
  };

  const handleFreshSet = () => {
    playChime('select', muted);
    setGeneration((g) => g + 1);
    setCurrentIdx(0);
    setScore(0);
    setAnsweredCount(0);
    resetQuestionState();
  };

  const handleSwitchTab = (tab: LabTab) => {
    if (tab === activeTab) return;
    playChime('select', muted);
    setActiveTab(tab);
    setCurrentIdx(0);
    setScore(0);
    setAnsweredCount(0);
    resetQuestionState();
  };

  const handleSwitchDifficulty = (diff: ExerciseDifficulty) => {
    if (diff === difficulty) return;
    playChime('select', muted);
    setDifficulty(diff);
    setCurrentIdx(0);
    setScore(0);
    setAnsweredCount(0);
    resetQuestionState();
  };

  const current = items[currentIdx];
  const sessionDone = answeredCount >= items.length && submitted && currentIdx === items.length - 1;

  const recordResult = (
    ok: boolean,
    item: DynamicExerciseItem,
    userAnswer?: { zh?: string; pinyin?: string; en: string }
  ) => {
    setSubmitted(true);
    setIsCorrect(ok);
    setAnsweredCount((c) => c + 1);
    if (ok) {
      setScore((s) => s + 1);
      setStreak((st) => st + 1);
      playChime('correct', muted);
    } else {
      setStreak(0);
      playChime('wrong', muted);
      const activityType = item.kind.startsWith('phone')
        ? 'listening'
        : item.kind === 'sentence-order' || item.kind === 'date-construct'
        ? 'sentence-builder'
        : 'missions';
      const fallbackOptions = [
        {
          id: 'correct',
          zh: item.answerZh,
          pinyin: item.answerPinyin,
          en: item.answerEn,
        },
        ...(userAnswer?.zh
          ? [
              {
                id: 'wrong-picked',
                zh: userAnswer.zh,
                pinyin: userAnswer.pinyin ?? '',
                en: userAnswer.en,
              },
            ]
          : []),
      ];
      onMistake?.({
        lessonId: item.lessonId,
        activityType,
        promptZh: item.promptZh,
        promptPinyin: item.promptPinyin,
        promptEn: item.promptEn,
        yourAnswerZh: userAnswer?.zh,
        yourAnswerPinyin: userAnswer?.pinyin,
        yourAnswerEn: userAnswer?.en ?? 'Incorrect response',
        correctAnswerZh: item.answerZh,
        correctAnswerPinyin: item.answerPinyin,
        correctAnswerEn: item.answerEn,
        retryOptions: item.options && item.options.length > 0 ? item.options : fallbackOptions,
        correctOptionId: item.correctOptionId ?? 'correct',
        explanation: item.explanation,
        audioZh: item.audioZh,
      });
    }
  };

  const handleSelectOption = (optId: string) => {
    if (!current || submitted) return;
    setSelectedOption(optId);
    const chosen = current.options?.find((o) => o.id === optId);
    recordResult(optId === current.correctOptionId, current, chosen);
  };

  const handlePickCalendarDay = (day: number) => {
    if (!current || !current.calendar || submitted) return;
    setPickedDay(day);
    recordResult(day === current.calendar.targetDay, current, {
      en: `${MONTH_NAMES[current.calendar.month]} ${day}, ${current.calendar.year}`,
    });
  };

  const playPromptAudio = (text: string, rate = 1) => {
    setIsSlowPlaying(rate < 1);
    setIsAudioPlaying(true);
    speakMandarinWithEvents(text, muted, {
      rate,
      onStart: () => setIsAudioPlaying(true),
      onEnd: () => {
        setIsAudioPlaying(false);
        setIsSlowPlaying(false);
      },
      onError: () => {
        setIsAudioPlaying(false);
        setIsSlowPlaying(false);
      },
    });
  };

  const handleTileToggle = (tileId: string) => {
    if (!current || submitted) return;
    const tile = current.tiles?.find((t) => t.id === tileId);
    if (tile) speakMandarin(tile.zh, muted);
    playChime('select', muted);
    setTileOrder((prev) =>
      prev.includes(tileId) ? prev.filter((id) => id !== tileId) : [...prev, tileId]
    );
  };

  const handleTileDropAtSlot = (tileId: string, targetIdx: number) => {
    if (!current || submitted) return;
    const tile = current.tiles?.find((t) => t.id === tileId);
    if (tile) speakMandarin(tile.zh, muted);
    playChime('select', muted);
    setTileOrder((prev) => {
      const next = prev.filter((id) => id !== tileId);
      const safeIdx = Math.max(0, Math.min(targetIdx, next.length));
      next.splice(safeIdx, 0, tileId);
      return next;
    });
  };

  const handleCheckTiles = () => {
    if (!current || !current.correctTileOrder || submitted) return;
    const ok =
      tileOrder.length === current.correctTileOrder.length &&
      tileOrder.every((id, i) => id === current.correctTileOrder![i]);
    const pickedTiles = tileOrder
      .map((id) => current.tiles?.find((t) => t.id === id))
      .filter(Boolean);
    recordResult(ok, current, {
      zh: pickedTiles.map((t) => t!.zh).join(''),
      pinyin: pickedTiles.map((t) => t!.pinyin).join(' '),
      en: pickedTiles.map((t) => t!.en).join(' '),
    });
  };

  const handleDialDigit = (digit: string) => {
    if (!current || !current.phone || submitted) return;
    if (dialed.length >= current.phone.digits.length) return;
    playChime('select', muted);
    speakMandarin(PHONE_DIGIT_LABELS[digit].zh, muted);
    setDialed((d) => d + digit);
  };

  const handleCheckDial = () => {
    if (!current || !current.phone || submitted) return;
    recordResult(dialed === current.phone.digits, current, {
      zh: dialed,
      en: `Dialed: ${dialed}`,
    });
  };

  const handleNext = () => {
    if (currentIdx < items.length - 1) {
      playChime('select', muted);
      setCurrentIdx((i) => i + 1);
      resetQuestionState();
    }
  };

  const tabs: { id: LabTab; label: string; icon: React.FC<{ className?: string }> }[] =
    isLesson6
      ? [
          { id: 'phones', label: 'Dynamic Phone Lab', icon: Phone },
          { id: 'sentences', label: 'Sentence & Grammar', icon: Sparkles },
          { id: 'shopping', label: 'Shopping & Situations', icon: ShoppingBag },
        ]
      : [
          { id: 'dates', label: 'Dynamic Dates & Calendar', icon: Calendar },
          { id: 'sentences', label: 'Sentence & Grammar', icon: Sparkles },
        ];

  return (
    <section
      aria-label="Dynamic Exercise Studio"
      className="space-y-5 rounded-3xl border border-[#E5C17B]/45 bg-[#10201E]/88 p-5 shadow-2xl backdrop-blur-sm md:p-7"
    >
      {/* Studio Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#D5A34A]/25 pb-5 lg:flex-row lg:items-end">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <SourceBadge
              kind="additional"
              tone="light"
              label="Dynamic Practice"
            />
          </div>
          <ChineseText
            as="h3"
            zh={isLesson6 ? '动态练习坊' : '动态历法坊'}
            pinyin={isLesson6 ? 'Dòngtài liànxí fāng' : 'Dòngtài lìfǎ fāng'}
            en={
              isLesson6
                ? 'Dynamic Exercise Studio · Phone, Grammar & Situations'
                : 'Dynamic Exercise Studio · Real Calendar Dates & Sentences'
            }
            size="lg"
            tone="light"
            align="left"
            zhClassName="text-2xl leading-none"
            pinyinClassName="text-xs text-[#E5C17B] mt-1"
            enClassName="text-xs text-[#F1E5CC]/80 mt-0.5"
          />
        </div>

        {/* Difficulty & Fresh Set */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 rounded-2xl border border-[#D5A34A]/35 bg-[#0C1715]/90 p-1">
            {(['easy', 'standard', 'challenge'] as ExerciseDifficulty[]).map((diff) => (
              <button
                key={diff}
                type="button"
                onClick={() => handleSwitchDifficulty(diff)}
                className={`min-h-[36px] rounded-xl px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors ${
                  difficulty === diff
                    ? 'bg-[#8F2028] text-[#FAF4E8] shadow-sm'
                    : 'text-[#F1E5CC]/70 hover:text-[#F1E5CC]'
                }`}
              >
                {diff}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleFreshSet}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-2xl border border-[#E5C17B]/65 bg-[#182D2B] px-4 py-2 text-xs font-semibold text-[#E5C17B] shadow-sm transition-colors hover:bg-[#8F2028] hover:text-[#FAF4E8]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Generate Fresh Set</span>
          </button>
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleSwitchTab(tab.id)}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-2xl border px-4 py-2 text-xs font-semibold transition-all ${
                active
                  ? 'border-[#E5C17B] bg-[#8F2028] text-[#FAF4E8] shadow-md'
                  : 'border-[#D5A34A]/35 bg-[#182D2B]/70 text-[#F1E5CC]/82 hover:border-[#E5C17B] hover:bg-[#182D2B]'
              }`}
            >
              <Icon className="h-4 w-4 text-[#E5C17B]" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Exercise Card or Friendly Tab Intro */}
      {current && !startedTabs[activeTab] ? (
        <PracticeGameIntro
          titleZh={TAB_INTROS[activeTab].zh}
          titlePinyin={TAB_INTROS[activeTab].pinyin}
          titleEn={TAB_INTROS[activeTab].en}
          badge={TAB_INTROS[activeTab].badge}
          meta={`${items.length} Questions · ${difficulty}`}
          objective={TAB_INTROS[activeTab].objective}
          steps={TAB_INTROS[activeTab].steps}
          mascotTip={TAB_INTROS[activeTab].tip}
          startLabel="Start Practice"
          accent={isLesson6 ? 'imperial' : 'jade'}
          onStart={() => {
            playChime('enter', muted);
            setStartedTabs((prev) => ({ ...prev, [activeTab]: true }));
          }}
        />
      ) : current ? (
        <div className="space-y-5 rounded-3xl border border-[#D5A34A]/55 bg-[#FAF4E8] p-5 shadow-xl md:p-7">
          {/* Card Top Bar & Visual Progress */}
          <div className="space-y-3 border-b border-[#29231F]/10 pb-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-xl border border-[#182D2B]/25 bg-[#182D2B]/10 px-2.5 py-1 text-[11px] font-semibold text-[#182D2B]">
                  {current.kindLabel}
                </span>
                <span className="text-[11px] text-[#29231F]/65">{current.sourceRef}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold tabular-nums">
                <HowToPlayButton
                  tone="dark"
                  label="Rules"
                  onClick={() =>
                    setStartedTabs((prev) => ({ ...prev, [activeTab]: false }))
                  }
                />
                <span className="rounded-full bg-[#8F2028]/10 px-3 py-1 text-[#8F2028]">
                  Question {currentIdx + 1} / {items.length}
                </span>
                <span className="rounded-full bg-[#2D6A4F]/12 px-3 py-1 text-[#1B4332]">
                  Score: {score}
                </span>
              </div>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#29231F]/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#2D6A4F] to-[#D5A34A] transition-all duration-300"
                style={{
                  width: `${Math.min(100, Math.round((answeredCount / Math.max(1, items.length)) * 100))}%`,
                }}
              />
            </div>
          </div>

          {/* Action Cue Banner with Mascot */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D5A34A]/35 bg-[#F4EAD5]/85 px-4 py-3">
            <div className="flex items-center gap-3">
              <TravelerMascot size="xs" animated showBubble={false} className="shrink-0" />
              <p className="text-xs font-semibold text-[#5A4735]">
                {TAB_ACTION_CUES[activeTab]}
              </p>
            </div>
            {streak >= 2 && (
              <span className="rounded-full bg-[#E5C17B]/45 px-3 py-1 text-[11px] font-bold text-[#8F5B1F] tabular-nums">
                {streak} streak
              </span>
            )}
          </div>

          {/* Prompt + Visual Audio Wave Controls */}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2.5">
              <p className="text-sm font-medium text-[#29231F] md:text-base">
                <AnnotatedProse text={current.promptEn} tone="dark" />
              </p>
              {current.promptZh && (
                <div className="inline-block rounded-2xl border border-[#D5A34A]/35 bg-[#FFFDF8] px-4 py-2.5 shadow-sm">
                  {submitted && current.promptZh.includes('_____') ? (
                    <ChineseText
                      zh={current.promptZh.replace('_____', current.answerZh)}
                      pinyin={(current.promptPinyin ?? '').replace('_____', current.answerPinyin)}
                      size="lg"
                      tone="dark"
                      align="left"
                      zhClassName="text-xl md:text-2xl font-bold text-[#1B4332]"
                      pinyinClassName="text-xs text-[#2D6A4F]"
                    />
                  ) : (
                    <ChineseText
                      zh={current.promptZh}
                      pinyin={current.promptPinyin ?? ''}
                      size="lg"
                      tone="dark"
                      align="left"
                      zhClassName="text-xl md:text-2xl font-bold text-[#182D2B]"
                      pinyinClassName="text-xs text-[#8F5B1F]"
                    />
                  )}
                </div>
              )}
            </div>

            {current.audioZh && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => playPromptAudio(current.audioZh!, 1)}
                  className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold text-[#FAF4E8] shadow-md transition-transform hover:scale-105 ${
                    isAudioPlaying && !isSlowPlaying
                      ? 'bg-[#2D6A4F]'
                      : 'bg-[#8F2028] hover:bg-[#A92831]'
                  }`}
                >
                  {isAudioPlaying && !isSlowPlaying ? (
                    <span className="inline-flex h-3.5 items-end gap-0.5" aria-hidden="true">
                      <span className="w-0.5 h-2 rounded-full bg-[#E5C17B] animate-wave" />
                      <span className="w-0.5 h-3.5 rounded-full bg-[#E5C17B] animate-wave" style={{ animationDelay: '0.15s' }} />
                      <span className="w-0.5 h-2.5 rounded-full bg-[#E5C17B] animate-wave" style={{ animationDelay: '0.3s' }} />
                    </span>
                  ) : (
                    <Volume2 className="h-4 w-4 text-[#E5C17B]" />
                  )}
                  <span>Listen</span>
                </button>
                <button
                  type="button"
                  onClick={() => playPromptAudio(current.audioZh!, 0.7)}
                  className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border-2 px-4 py-2 text-xs font-bold transition-colors ${
                    isAudioPlaying && isSlowPlaying
                      ? 'border-[#2D6A4F] bg-[#2D6A4F] text-[#FAF4E8]'
                      : 'border-[#D5A34A]/60 bg-[#FFFDF8] text-[#5A4735] hover:border-[#8F2028]'
                  }`}
                >
                  <span>Slow (0.7×)</span>
                </button>
              </div>
            )}
          </div>

          {/* Interaction 1: Multiple-Choice Options */}
          {current.options && (
            <div className="grid gap-3 md:grid-cols-2">
              {current.options.map((opt) => {
                const picked = selectedOption === opt.id;
                const right = opt.id === current.correctOptionId;
                let cls =
                  'border-[#D5A34A]/35 bg-[#FFFDF8] hover:border-[#8F2028] hover:bg-white text-[#29231F] shadow-sm';
                if (submitted && right) {
                  cls = 'border-[#2D6A4F] bg-[#182D2B] text-[#FAF4E8] shadow-md';
                } else if (submitted && picked && !right) {
                  cls = 'border-[#8F2028] bg-[#8F2028]/12 text-[#8F2028]';
                } else if (submitted) {
                  cls = 'border-[#29231F]/10 bg-[#F4EAD5]/55 opacity-60 text-[#29231F]';
                }

                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={submitted}
                    onClick={() => handleSelectOption(opt.id)}
                    className={`flex min-h-[60px] items-start justify-between gap-3 rounded-2xl border p-4 text-left transition-all ${cls}`}
                  >
                    <ChineseText
                      zh={opt.zh}
                      pinyin={opt.pinyin}
                      en={opt.en}
                      size="sm"
                      tone={submitted && right ? 'light' : 'dark'}
                      align="left"
                      zhClassName="text-base font-semibold"
                    />
                    {submitted && right && <Check className="h-5 w-5 shrink-0 text-[#E5C17B]" />}
                    {submitted && picked && !right && <X className="h-5 w-5 shrink-0 text-[#8F2028]" />}
                  </button>
                );
              })}
            </div>
          )}

          {/* Interaction 2: Reused Training World Bilingual GregorianMonthGrid */}
          {current.calendar && (
            <div className="max-w-lg space-y-3 rounded-3xl border-2 border-[#D5A34A]/50 bg-[#FAF4E8] p-4 shadow-md">
              <div className="flex items-center justify-between px-1">
                <span className="font-display text-base font-bold text-[#182D2B]">
                  {MONTH_NAMES[current.calendar.month]} {current.calendar.year}
                </span>
                <span className="rounded-full bg-[#E9F5EE] px-2.5 py-0.5 text-[11px] font-bold text-[#2D6A4F] tabular-nums">
                  {current.calendar.daysInMonth} days
                </span>
              </div>
              <GregorianMonthGrid
                year={current.calendar.year}
                month={current.calendar.month}
                mode="pick"
                locked={submitted}
                muted={muted}
                selectedDay={pickedDay}
                targetDay={submitted ? current.calendar.targetDay : null}
                targetLabelEn={submitted ? 'Answer' : 'Target'}
                onDayClick={handlePickCalendarDay}
              />
              {submitted && pickedDay !== null && pickedDay !== current.calendar.targetDay && (
                <p className="rounded-xl bg-[#FDF1EC] px-3 py-2 text-xs font-bold text-[#8F2028]">
                  You picked {MONTH_NAMES[current.calendar.month]} {pickedDay} — the target date is highlighted in jade above.
                </p>
              )}
            </div>
          )}

          {/* Interaction 3: Drag-and-Drop & Tap-to-Place Slotted Tile Ordering */}
          {current.tiles && current.correctTileOrder && (
            <div className="space-y-4">
              <div
                onDragOver={(e) => {
                  if (!submitted) e.preventDefault();
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const id = e.dataTransfer.getData('text/plain') || dragTileId;
                  if (id) handleTileDropAtSlot(id, tileOrder.length);
                  setDragTileId(null);
                }}
                className="min-h-[96px] rounded-2xl border-2 border-dashed border-[#D5A34A]/65 bg-[#F4EAD5]/80 p-4"
              >
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] font-bold text-[#8F5B1F]">
                    Your Sentence Slots — drag blocks to reorder or tap to return
                  </p>
                  <span className="rounded-full bg-[#FFFDF8] px-2.5 py-0.5 text-[10px] font-bold text-[#5A4735] tabular-nums">
                    {tileOrder.length} / {current.correctTileOrder.length}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap">
                  {Array.from({ length: current.correctTileOrder.length }).map((_, slotIdx) => {
                    const id = tileOrder[slotIdx];
                    const tile = id ? current.tiles!.find((t) => t.id === id) : null;
                    const slotRight = submitted && id === current.correctTileOrder![slotIdx];
                    const slotWrong = submitted && id !== current.correctTileOrder![slotIdx];

                    return (
                      <div
                        key={`slot-${slotIdx}`}
                        onDragOver={(e) => {
                          if (!submitted) e.preventDefault();
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          const dropped = e.dataTransfer.getData('text/plain') || dragTileId;
                          if (dropped) handleTileDropAtSlot(dropped, slotIdx);
                          setDragTileId(null);
                        }}
                        className={`flex min-h-[64px] min-w-[84px] items-center justify-center rounded-2xl border-2 px-3 py-2 transition-all ${
                          tile
                            ? slotRight
                              ? 'border-[#2D6A4F] bg-[#2D6A4F] text-[#FAF4E8] shadow-sm'
                              : slotWrong
                              ? 'border-[#8F2028] bg-[#8F2028] text-[#FAF4E8] shadow-sm'
                              : 'border-[#182D2B] bg-[#182D2B] text-[#FAF4E8] shadow-md'
                            : 'border-dashed border-[#D5A34A]/55 bg-[#FFFDF8]/75 text-[#8F5B1F]/60'
                        }`}
                      >
                        {tile ? (
                          <button
                            type="button"
                            draggable={!submitted}
                            onDragStart={(e) => {
                              setDragTileId(tile.id);
                              e.dataTransfer.setData('text/plain', tile.id);
                            }}
                            onDragEnd={() => setDragTileId(null)}
                            disabled={submitted}
                            onClick={() => handleTileToggle(tile.id)}
                            className="flex items-center gap-1.5"
                          >
                            <GripVertical className="h-3 w-3 opacity-50" />
                            <ChineseText
                              zh={tile.zh}
                              pinyin={tile.pinyin}
                              en={tile.en}
                              size="xs"
                              tone="light"
                              align="center"
                              zhClassName="text-sm font-bold leading-none"
                              pinyinClassName="text-[10px] text-[#E5C17B]"
                            />
                          </button>
                        ) : (
                          <span className="text-[11px] font-bold tabular-nums">
                            {slotIdx + 1}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Draggable Tile Tray */}
              <div className="flex flex-wrap gap-2.5">
                {current.tiles.map((tile) => {
                  const used = tileOrder.includes(tile.id);
                  return (
                    <button
                      key={tile.id}
                      type="button"
                      draggable={!submitted && !used}
                      onDragStart={(e) => {
                        setDragTileId(tile.id);
                        e.dataTransfer.setData('text/plain', tile.id);
                      }}
                      onDragEnd={() => setDragTileId(null)}
                      disabled={submitted || used}
                      onClick={() => handleTileToggle(tile.id)}
                      className={`inline-flex min-h-[52px] items-center gap-2 rounded-2xl border-2 px-4 py-2 shadow-sm transition-all ${
                        used
                          ? 'border-[#29231F]/10 bg-[#F4EAD5]/45 opacity-35'
                          : 'cursor-grab border-[#D5A34A]/65 bg-[#FFFDF8] hover:-translate-y-0.5 hover:border-[#8F2028] active:cursor-grabbing'
                      }`}
                    >
                      {!used && <GripVertical className="h-3.5 w-3.5 text-[#8F5B1F]/55" />}
                      <ChineseText
                        zh={tile.zh}
                        pinyin={tile.pinyin}
                        en={tile.en}
                        size="xs"
                        tone="dark"
                        align="center"
                        zhClassName="text-base font-bold leading-none"
                        pinyinClassName="text-[10px] text-[#8F5B1F]"
                      />
                    </button>
                  );
                })}
              </div>

              {!submitted && (
                <button
                  type="button"
                  disabled={tileOrder.length !== current.correctTileOrder.length}
                  onClick={handleCheckTiles}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl bg-[#182D2B] px-6 py-2.5 text-xs font-bold text-[#FAF4E8] shadow-md transition-colors hover:bg-[#2D6A4F] disabled:opacity-40"
                >
                  <Check className="h-4 w-4 text-[#E5C17B]" />
                  <span>Check Order</span>
                </button>
              )}
            </div>
          )}

          {/* Interaction 4: Realistic Rounded Phone Handset Keypad Dialer */}
          {current.phone && (
            <div className="grid gap-6 md:grid-cols-[minmax(280px,360px)_1fr]">
              <div className="mx-auto w-full max-w-[340px] space-y-4 rounded-[2.2rem] border-4 border-[#182D2B] bg-gradient-to-b from-[#1E3330] to-[#10201E] p-5 shadow-2xl">
                {/* Speaker Notch */}
                <div className="mx-auto h-1.5 w-14 rounded-full bg-[#FAF4E8]/20" aria-hidden="true" />

                {/* Handset Screen: Grouped Digit Slots */}
                <div className="space-y-2 rounded-2xl border border-[#E5C17B]/35 bg-[#0C1715] px-4 py-3.5 text-center shadow-inner">
                  <div className="flex flex-wrap items-center justify-center gap-1">
                    {Array.from({ length: current.phone.digits.length }).map((_, i) => {
                      const ch = dialed[i];
                      const expected = current.phone!.digits[i];
                      const isMatch = submitted && ch === expected;
                      const isMiss = submitted && ch !== expected;
                      const addDash =
                        (current.phone!.digits.length === 11 && (i === 3 || i === 7)) ||
                        (current.phone!.digits.length === 8 && i === 4);
                      return (
                        <React.Fragment key={i}>
                          {addDash && (
                            <span className="px-0.5 text-xs font-bold text-[#E5C17B]/45">-</span>
                          )}
                          <span
                            className={`flex h-9 w-6 items-center justify-center rounded-lg border text-sm font-bold tabular-nums transition-all ${
                              isMatch
                                ? 'border-[#74C69D] bg-[#2D6A4F] text-[#FAF4E8]'
                                : isMiss
                                ? 'border-[#F4A261] bg-[#8F2028] text-[#FAF4E8]'
                                : ch
                                ? 'border-[#E5C17B]/70 bg-[#182D2B] text-[#E5C17B]'
                                : 'border-[#FAF4E8]/15 bg-[#10201E] text-[#FAF4E8]/25'
                            }`}
                          >
                            {ch ?? '·'}
                          </span>
                        </React.Fragment>
                      );
                    })}
                  </div>
                  <p className="text-[10px] font-semibold text-[#F1E5CC]/65 tabular-nums">
                    {dialed.length} / {current.phone.digits.length} digits dialed
                  </p>
                </div>

                {/* Classic 3×3 + 0 Tactile Keypad */}
                <div className="space-y-2.5">
                  {KEYPAD_ROWS.map((row, rIdx) => (
                    <div
                      key={rIdx}
                      className={`grid gap-2.5 ${row.length === 1 ? 'grid-cols-3' : 'grid-cols-3'}`}
                    >
                      {row.length === 1 && <span aria-hidden="true" />}
                      {row.map((d) => {
                        const info = PHONE_DIGIT_LABELS[d];
                        const isOne = d === '1';
                        return (
                          <button
                            key={d}
                            type="button"
                            disabled={submitted}
                            onClick={() => handleDialDigit(d)}
                            className={`flex min-h-[60px] flex-col items-center justify-center rounded-2xl border-b-4 py-2 shadow-md transition-all active:translate-y-0.5 active:border-b-0 ${
                              isOne
                                ? 'border-[#8F2028] bg-[#FCEAE4] text-[#4E1A16] hover:bg-[#FAD6CB]'
                                : 'border-[#C8B89A] bg-[#FAF4E8] text-[#182D2B] hover:bg-white'
                            }`}
                          >
                            <span className="font-display text-lg font-bold leading-none tabular-nums">
                              {d}
                            </span>
                            <ChineseText
                              zh={info.zh}
                              pinyin={info.py}
                              size="xs"
                              tone="dark"
                              align="center"
                              className="mt-1"
                              zhClassName="text-[11px] font-bold leading-none"
                              pinyinClassName="text-[9px] text-[#8F5B1F]"
                            />
                          </button>
                        );
                      })}
                      {row.length === 1 && (
                        <button
                          type="button"
                          disabled={submitted || dialed.length === 0}
                          onClick={() => {
                            playChime('select', muted);
                            setDialed((s) => s.slice(0, -1));
                          }}
                          aria-label="Backspace digit"
                          className="flex min-h-[60px] items-center justify-center rounded-2xl border border-[#FAF4E8]/20 bg-[#182D2B] text-[#FAF4E8] transition-colors hover:border-[#E5C17B] disabled:opacity-35"
                        >
                          <Delete className="h-5 w-5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={submitted || dialed.length !== current.phone.digits.length}
                  onClick={handleCheckDial}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#2D6A4F] px-5 py-2.5 text-sm font-bold text-[#FAF4E8] shadow-lg transition-all hover:bg-[#3A8463] disabled:opacity-40"
                >
                  <Phone className="h-4 w-4 text-[#E5C17B]" />
                  <span>Dial &amp; Check</span>
                </button>
              </div>

              <div className="flex flex-col justify-center gap-4">
                {current.phone.ordinaryContrastNote && (
                  <div className="space-y-2 rounded-3xl border border-[#D5A34A]/45 bg-[#F4EAD5] p-5 text-xs leading-relaxed text-[#29231F]/88 shadow-sm">
                    <p className="text-xs font-bold text-[#8F2028]">
                      Quick Tip · Phone Numbers vs. Counting
                    </p>
                    <p>
                      <AnnotatedProse
                        text={current.phone.ordinaryContrastNote}
                        tone="dark"
                      />
                    </p>
                  </div>
                )}
                <div className="rounded-3xl border border-[#2D6A4F]/30 bg-[#E9F5EE] p-5 text-xs text-[#1B4332]">
                  <p className="font-bold">Notice the highlighted button “1” (幺 yāo)?</p>
                  <p className="mt-1 text-[#1B4332]/85">
                    Tap any keypad button to hear it spoken aloud as you dial!
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Feedback & Explanation */}
          {submitted && (
            <div
              className={`rounded-2xl border p-4 md:p-5 ${
                isCorrect
                  ? 'border-[#2D6A4F]/35 bg-[#2D6A4F]/8'
                  : 'border-[#8F2028]/35 bg-[#8F2028]/8'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <p
                    className={`text-sm font-bold ${
                      isCorrect ? 'text-[#1B4332]' : 'text-[#8F2028]'
                    }`}
                  >
                    {isCorrect ? 'Correct!' : 'Not quite — added to Mistake Review:'}
                  </p>
                  <ChineseText
                    zh={current.answerZh}
                    pinyin={current.answerPinyin}
                    en={current.answerEn}
                    size="sm"
                    tone="dark"
                    align="left"
                    zhClassName="text-base font-bold text-[#182D2B]"
                  />
                  <p className="text-xs leading-relaxed text-[#29231F]/80">
                    <AnnotatedProse text={current.explanation} tone="dark" />
                  </p>
                </div>

                {sessionDone ? (
                  <button
                    type="button"
                    onClick={handleFreshSet}
                    className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-2xl bg-[#182D2B] px-5 py-2.5 text-xs font-semibold text-[#E5C17B] shadow-sm transition-colors hover:bg-[#8F2028] hover:text-[#FAF4E8]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>
                      Set Complete ({score}/{items.length}) · Generate Fresh Set
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-2xl bg-[#8F2028] px-5 py-2.5 text-xs font-semibold text-[#FAF4E8] shadow-sm transition-colors hover:bg-[#A92831]"
                  >
                    <span>Next Exercise</span>
                    <ArrowRight className="h-4 w-4 text-[#E5C17B]" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      ) : null}
    </section>
  );
};
