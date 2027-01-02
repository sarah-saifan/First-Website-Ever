import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Check,
  Compass,
  Eye,
  HelpCircle,
  Lock,
  Play,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { getDaysInMonth, intToZh, yearToZh } from '../../../data/dynamicExercises';
import { generateTimeTravelerTasks } from '../../../data/trainingWorldContent';
import {
  ReviewRecord,
  SavedActivitySession,
  TimeEraId,
  TimeEraTask,
  TrainingDifficulty,
  TrainingScope,
} from '../../../data/trainingWorldTypes';
import { playChime, speakMandarin, stopSpeech } from '../../../utils/audio';
import { TravelerMascot } from '../../adventure/TravelerMascot';
import { AnnotatedProse } from '../../AnnotatedProse';
import { ChineseText } from '../../ChineseText';
import { SourceBadge } from '../../SourceBadge';
import { TrainingSessionSummary } from '../shared/TrainingSessionSummary';
import { TrainingShellHeader } from '../shared/TrainingShellHeader';
import {
  CalendarDateField,
  CalendarPinStage,
  CalendarStageStep,
} from './CalendarPinStage';
import { TemporalDialMachine } from './TemporalDialMachine';
import {
  DialogueTimelineStage,
  PhoneScheduleStage,
  PlanShiftTimelineStage,
  WeekdayWheelStage,
  WrittenVsSpokenStage,
} from './TimeReasoningStages';
import {
  ERA_THEMES,
  MONTH_NAMES_EN,
  TIME_STATION_HERO,
  TimeTaskFlavor,
  WEEKDAY_INFO,
  getTaskBriefing,
  getTaskFlavor,
  normalizeAnnotatedText,
} from './timeTravelerConfig';

interface TimeTravelerPayload {
  tasks: TimeEraTask[];
  idx: number;
  started: boolean;
  score: number;
  hintsUsed: number;
  unlockedEras: TimeEraId[];
  review: ReviewRecord[];
  done?: boolean;
}

interface TimeTravelerProps {
  scope: TrainingScope;
  difficulty: TrainingDifficulty;
  muted: boolean;
  savedSession?: SavedActivitySession<TimeTravelerPayload>;
  onSaveSession: (progressLabel: string, payload: TimeTravelerPayload) => void;
  onComplete: (score: number, maxScore: number) => void;
  onBackToHub: () => void;
  onNextDifficulty: (next: TrainingDifficulty) => void;
}

type DialField = 'year' | 'month' | 'day' | 'weekday';

const MAX_ATTEMPTS = 2;
const ERA_ORDER: TimeEraId[] = ['past', 'present', 'future'];

const FLAVOR_LABELS: Record<TimeTaskFlavor, string> = {
  'calendar-pin': 'Calendar Pin',
  'date-dials': 'Date Ticket Builder',
  'weekday-wheel': 'Weekday Check',
  'relative-shift': 'Plan Shift Timeline',
  'phone-schedule': 'Phone Readout',
  'timeline-check': 'Itinerary Match',
  'written-spoken': 'Written & Spoken Dates',
};

function getRetryFeedback(
  task: TimeEraTask,
  flavor: TimeTaskFlavor,
  details?: {
    wrongDay?: number;
    wrongCalFields?: CalendarDateField[];
    confirmedCalFields?: CalendarDateField[];
    wrongFields?: DialField[];
  }
): string {
  if (flavor === 'calendar-pin' && details?.wrongCalFields?.length) {
    const wrong = details.wrongCalFields;
    const confirmed = details.confirmedCalFields ?? [];
    const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
    const targetDay = task.calendar?.targetDay ?? task.targetDay ?? task.day;
    if (wrong.length === 1 && wrong[0] === 'day' && details.wrongDay) {
      const direction = details.wrongDay < targetDay ? 'later' : 'earlier';
      return `Your Year and Month are right! Try a ${direction} day square on the calendar.`;
    }
    const rightText =
      confirmed.length > 0 ? `Your ${confirmed.map(cap).join(' and ')} ${confirmed.length === 1 ? 'is' : 'are'} right. ` : '';
    return `${rightText}Check your ${wrong.map(cap).join(' and ')} and press Confirm Updated Date.`;
  }
  if (flavor === 'date-dials' && details?.wrongFields?.length) {
    const names = details.wrongFields.map((f) => f.charAt(0).toUpperCase() + f.slice(1));
    return `Almost! Your right dials are locked green — check ${names.join(', ')} and try again.`;
  }
  if (flavor === 'phone-schedule') {
    return 'Not quite! Double-check each digit from left to right — remember 1 is 幺 (yāo) in phone numbers.';
  }
  if (flavor === 'timeline-check') {
    return 'Close! Check all three clues together: Day, Place, and Transport.';
  }
  if (flavor === 'written-spoken') {
    return 'Not that one. Keep the month before the day and match the exact same day number!';
  }
  if (flavor === 'relative-shift') {
    return 'Check the arrow from Today on the timeline and try one more time!';
  }
  return 'Not quite that weekday — check the hint below and try once more!';
}

export const TimeTraveler: React.FC<TimeTravelerProps> = ({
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
      savedSession.payload.tasks.length > 0
  );

  const [tasks, setTasks] = useState<TimeEraTask[]>(() =>
    canRestore && savedSession
      ? savedSession.payload.tasks
      : generateTimeTravelerTasks(scope, difficulty)
  );
  const [idx, setIdx] = useState<number>(() =>
    canRestore && savedSession ? savedSession.payload.idx : 0
  );
  const [started, setStarted] = useState<boolean>(() =>
    canRestore && savedSession ? savedSession.payload.started : false
  );
  const [score, setScore] = useState<number>(() =>
    canRestore && savedSession ? savedSession.payload.score : 0
  );
  const [hintsUsed, setHintsUsed] = useState<number>(() =>
    canRestore && savedSession ? savedSession.payload.hintsUsed : 0
  );
  const [unlockedEras, setUnlockedEras] = useState<TimeEraId[]>(() =>
    canRestore && savedSession ? savedSession.payload.unlockedEras : []
  );
  const [review, setReview] = useState<ReviewRecord[]>(() =>
    canRestore && savedSession ? savedSession.payload.review : []
  );
  const [done, setDone] = useState<boolean>(() =>
    Boolean(canRestore && savedSession?.payload.done)
  );

  // Guard duplicate reward callbacks when restoring an already-completed session
  const completedRef = useRef<boolean>(Boolean(canRestore && savedSession?.payload.done));

  // Per-task interactive state
  const [pickedOption, setPickedOption] = useState<string | null>(null);
  const [wrongOptions, setWrongOptions] = useState<string[]>([]);
  const [selectedWeekday, setSelectedWeekday] = useState<number | null>(null);
  const [wrongWeekdays, setWrongWeekdays] = useState<number[]>([]);
  const [calYear, setCalYear] = useState<number | null>(null);
  const [calMonth, setCalMonth] = useState<number | null>(null);
  const [calDay, setCalDay] = useState<number | null>(null);
  const [calStep, setCalStep] = useState<CalendarStageStep>('year');
  const [calWrongFields, setCalWrongFields] = useState<CalendarDateField[]>([]);
  const [calConfirmedFields, setCalConfirmedFields] = useState<CalendarDateField[]>([]);
  const [dialYear, setDialYear] = useState<string>('');
  const [dialMonth, setDialMonth] = useState<string>('');
  const [dialDay, setDialDay] = useState<string>('');
  const [dialWeek, setDialWeek] = useState<string>('');
  const [wrongFields, setWrongFields] = useState<DialField[]>([]);
  const [attempts, setAttempts] = useState<number>(0);
  const [retryMessage, setRetryMessage] = useState<string | null>(null);
  const [checked, setChecked] = useState<null | 'correct' | 'wrong'>(null);
  const [showHint, setShowHint] = useState<boolean>(false);
  const [explicitHint, setExplicitHint] = useState<boolean>(false);
  const [lastEarnedPoints, setLastEarnedPoints] = useState<number>(0);

  // Background image fallback tracking (Zero-Broken-Image Policy)
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [eraImgFailed, setEraImgFailed] = useState<Record<string, boolean>>({});

  const task = tasks[idx];
  const maxScore = tasks.length * 10;
  const flavor: TimeTaskFlavor = task ? getTaskFlavor(task) : 'weekday-wheel';
  const activeEra = task ? ERA_THEMES[task.era] : ERA_THEMES.present;
  const briefing = task ? getTaskBriefing(task) : null;

  useEffect(() => {
    const label = done ? 'Completed' : `Era ${idx + 1}/${tasks.length}`;
    onSaveSession(label, {
      tasks,
      idx,
      started,
      score,
      hintsUsed,
      unlockedEras,
      review,
      done,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tasks, idx, started, score, hintsUsed, unlockedEras, review, done]);

  useEffect(() => () => stopSpeech(), []);

  const resetInputs = () => {
    setPickedOption(null);
    setWrongOptions([]);
    setSelectedWeekday(null);
    setWrongWeekdays([]);
    setCalYear(null);
    setCalMonth(null);
    setCalDay(null);
    setCalStep('year');
    setCalWrongFields([]);
    setCalConfirmedFields([]);
    setDialYear('');
    setDialMonth('');
    setDialDay('');
    setDialWeek('');
    setWrongFields([]);
    setAttempts(0);
    setRetryMessage(null);
    setChecked(null);
    setShowHint(false);
    setExplicitHint(false);
    setLastEarnedPoints(0);
  };

  const handleFreshRun = () => {
    stopSpeech();
    playChime('select', muted);
    completedRef.current = false;
    const nextTasks = generateTimeTravelerTasks(scope, difficulty);
    setTasks(nextTasks);
    setIdx(0);
    setScore(0);
    setHintsUsed(0);
    setUnlockedEras([]);
    setReview([]);
    setDone(false);
    resetInputs();
    setStarted(true);
  };

  const lockOutcome = (
    isCorrect: boolean,
    userZh: string,
    userPy: string,
    userEn: string,
    assisted: boolean
  ) => {
    if (!task) return;
    setRetryMessage(null);
    setChecked(isCorrect ? 'correct' : 'wrong');

    if (isCorrect) {
      const earned = assisted ? 7 : 10;
      setLastEarnedPoints(earned);
      playChime('correct', muted);
      speakMandarin(task.answerZh, muted);
      setScore((s) => s + earned);
      setUnlockedEras((prev) => (prev.includes(task.era) ? prev : [...prev, task.era]));
    } else {
      setLastEarnedPoints(0);
      playChime('wrong', muted);
    }

    setReview((prev) => [
      ...prev.filter((r) => r.id !== task.id),
      {
        id: task.id,
        label: `${ERA_THEMES[task.era].en} · ${FLAVOR_LABELS[flavor]}`,
        promptZh: task.promptZh,
        promptPinyin: task.promptPinyin,
        promptEn: task.promptEn,
        yourAnswerZh: userZh,
        yourAnswerPinyin: userPy,
        yourAnswerEn: userEn,
        correctZh: task.answerZh,
        correctPinyin: task.answerPinyin,
        correctEn: task.answerEn,
        correct: isCorrect,
        explanation: normalizeAnnotatedText(task.explanation),
        audioZh: task.answerZh,
        source: task.source,
      },
    ]);
  };

  const handleOptionCheck = (optId: string) => {
    if (!task || checked !== null || !task.options || wrongOptions.includes(optId)) return;
    setPickedOption(optId);
    const opt = task.options.find((o) => o.id === optId);
    const isCorrect = optId === task.correctOptionId;

    if (isCorrect) {
      lockOutcome(
        true,
        opt?.zh ?? '',
        opt?.pinyin ?? '',
        opt?.en ?? '',
        showHint || attempts > 0
      );
      return;
    }

    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);
    setWrongOptions((prev) => (prev.includes(optId) ? prev : [...prev, optId]));

    if (nextAttempts < MAX_ATTEMPTS) {
      playChime('wrong', muted);
      setShowHint(true);
      setRetryMessage(getRetryFeedback(task, flavor));
    } else {
      lockOutcome(false, opt?.zh ?? '', opt?.pinyin ?? '', opt?.en ?? '', true);
    }
  };

  const handleWeekdayConfirm = () => {
    if (
      !task ||
      checked !== null ||
      selectedWeekday === null ||
      wrongWeekdays.includes(selectedWeekday)
    ) {
      return;
    }
    const wdMeta = WEEKDAY_INFO[selectedWeekday];
    const isCorrect = selectedWeekday === task.weekdaySun0;

    if (isCorrect) {
      lockOutcome(
        true,
        wdMeta.zh,
        wdMeta.pinyin,
        wdMeta.en,
        showHint || attempts > 0
      );
      return;
    }

    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);
    setWrongWeekdays((prev) =>
      prev.includes(selectedWeekday) ? prev : [...prev, selectedWeekday]
    );

    if (nextAttempts < MAX_ATTEMPTS) {
      playChime('wrong', muted);
      setSelectedWeekday(null);
      setShowHint(true);
      setRetryMessage(getRetryFeedback(task, flavor));
    } else {
      lockOutcome(false, wdMeta.zh, wdMeta.pinyin, wdMeta.en, true);
    }
  };

  const handleCalSelectYear = (yearNum: number) => {
    if (checked !== null) return;
    setCalYear(yearNum);
    setCalWrongFields((prev) => prev.filter((f) => f !== 'year'));
    setCalConfirmedFields((prev) => prev.filter((f) => f !== 'year'));
    if (calMonth !== null && calDay !== null && calDay > getDaysInMonth(yearNum, calMonth)) {
      setCalDay(null);
    }
    if (calMonth === null || calWrongFields.includes('month')) {
      setCalStep('month');
    } else if (calDay === null || calWrongFields.includes('day')) {
      setCalStep('day');
    }
  };

  const handleCalSelectMonth = (monthNum: number) => {
    if (checked !== null) return;
    setCalMonth(monthNum);
    setCalWrongFields((prev) => prev.filter((f) => f !== 'month'));
    setCalConfirmedFields((prev) => prev.filter((f) => f !== 'month'));
    const yr = calYear ?? (task?.targetYear ?? task?.year ?? 2026);
    if (calDay !== null && calDay > getDaysInMonth(yr, monthNum)) {
      setCalDay(null);
    }
    if (calYear !== null) {
      setCalStep('day');
    }
  };

  const handleCalSelectDay = (dayNum: number) => {
    if (checked !== null) return;
    setCalDay(dayNum);
    setCalWrongFields((prev) => prev.filter((f) => f !== 'day'));
    setCalConfirmedFields((prev) => prev.filter((f) => f !== 'day'));
  };

  const handleCalendarConfirm = () => {
    if (!task || checked !== null || calYear === null || calMonth === null || calDay === null) {
      return;
    }
    const targetYear = task.targetYear ?? task.year;
    const targetMonth = task.targetMonth ?? task.month;
    const targetDay = task.calendar?.targetDay ?? task.targetDay ?? task.day;

    const nextWrong: CalendarDateField[] = [];
    const nextConfirmed: CalendarDateField[] = [];

    if (calYear === targetYear) nextConfirmed.push('year');
    else nextWrong.push('year');
    if (calMonth === targetMonth) nextConfirmed.push('month');
    else nextWrong.push('month');
    if (calDay === targetDay) nextConfirmed.push('day');
    else nextWrong.push('day');

    const yObj = yearToZh(calYear);
    const mObj = intToZh(calMonth);
    const dObj = intToZh(calDay);
    const userZh = `${yObj.zh}${mObj.zh}月${dObj.zh}日`;
    const userPy = `${yObj.pinyin} ${mObj.pinyin} yuè ${dObj.pinyin} rì`;
    const userEn = `${MONTH_NAMES_EN[calMonth]} ${calDay}, ${calYear}`;

    if (nextWrong.length === 0) {
      setCalWrongFields([]);
      setCalConfirmedFields(['year', 'month', 'day']);
      lockOutcome(true, userZh, userPy, userEn, showHint || attempts > 0);
      return;
    }

    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);
    setCalWrongFields(nextWrong);
    setCalConfirmedFields(nextConfirmed);

    if (nextAttempts < MAX_ATTEMPTS) {
      playChime('wrong', muted);
      setShowHint(true);
      setCalStep(nextWrong[0]);
      setRetryMessage(
        getRetryFeedback(task, flavor, {
          wrongDay: calDay,
          wrongCalFields: nextWrong,
          confirmedCalFields: nextConfirmed,
        })
      );
    } else {
      lockOutcome(false, userZh, userPy, userEn, true);
    }
  };

  const handleDialSubmit = () => {
    if (!task || !task.buildTiles || checked !== null) return;
    const bt = task.buildTiles;
    const nextWrong: DialField[] = [];
    if (dialYear !== bt.correctYearId) nextWrong.push('year');
    if (dialMonth !== bt.correctMonthId) nextWrong.push('month');
    if (dialDay !== bt.correctDayId) nextWrong.push('day');
    if (dialWeek !== bt.correctWeekdayId) nextWrong.push('weekday');

    const pickLabel = (arr: typeof bt.yearOptions, id: string) => arr.find((x) => x.id === id);
    const y = pickLabel(bt.yearOptions, dialYear);
    const m = pickLabel(bt.monthOptions, dialMonth);
    const d = pickLabel(bt.dayOptions, dialDay);
    const w = pickLabel(bt.weekdayOptions, dialWeek);
    const userZh = `${y?.zh ?? ''}${m?.zh ?? ''}${d?.zh ?? ''}，${w?.zh ?? ''}`;
    const userPy = `${y?.pinyin ?? ''} ${m?.pinyin ?? ''} ${d?.pinyin ?? ''}, ${w?.pinyin ?? ''}`;
    const userEn = `${m?.en ?? ''} ${d?.en ?? ''}, ${y?.en ?? ''}`;

    if (nextWrong.length === 0) {
      setWrongFields([]);
      lockOutcome(true, userZh, userPy, userEn, showHint || attempts > 0);
      return;
    }

    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);
    setWrongFields(nextWrong);

    if (nextAttempts < MAX_ATTEMPTS) {
      playChime('wrong', muted);
      setShowHint(true);
      setRetryMessage(getRetryFeedback(task, flavor, { wrongFields: nextWrong }));
    } else {
      lockOutcome(false, userZh, userPy, userEn, true);
    }
  };

  const handleRevealAnswer = () => {
    if (!task || checked !== null) return;
    lockOutcome(false, 'Skipped', '', 'Requested answer', true);
  };

  const handleShowHint = () => {
    if (!showHint) {
      setHintsUsed((h) => h + 1);
    }
    playChime('hint', muted);
    setShowHint(true);
    setExplicitHint(true);
  };

  const handleNext = () => {
    stopSpeech();
    if (idx < tasks.length - 1) {
      setIdx((i) => i + 1);
      resetInputs();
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
    score / Math.max(1, maxScore) >= 0.85 ? 3 : score / Math.max(1, maxScore) >= 0.6 ? 2 : 1;

  // Determine active era backdrop
  const showStationBackdrop = !started || done;
  const activeBgSrc = showStationBackdrop ? TIME_STATION_HERO : activeEra.image;
  const activeBgFailed = showStationBackdrop ? heroImgFailed : Boolean(eraImgFailed[activeEra.id]);

  // Count completed tasks per era for the route bar
  const getEraCheckpointCounts = (eraId: TimeEraId) => {
    const eraTasks = tasks.filter((t) => t.era === eraId);
    const doneCount = eraTasks.filter((t) => review.some((r) => r.id === t.id)).length;
    return { total: eraTasks.length, doneCount };
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-[#C99B4E]/55 bg-[#142322] shadow-2xl">
      <TrainingShellHeader
        zh="时光旅人"
        pinyin="Shíguāng lǚrén"
        en="Time Traveler"
        scope={scope}
        difficulty={difficulty}
        progressText={done ? 'Journey Complete' : `Stop ${Math.min(idx + 1, tasks.length)}/${tasks.length}`}
        onBackToHub={() => {
          stopSpeech();
          onBackToHub();
        }}
        onReset={handleFreshRun}
      />

      <div className="relative min-h-[540px] overflow-hidden bg-gradient-to-b from-[#23322E] via-[#1B2B29] to-[#111D1C]">
        {/* Illustrated Backdrop Image (with styled gradient fallback) */}
        {!activeBgFailed && (
          <img
            key={activeBgSrc}
            src={activeBgSrc}
            alt={
              showStationBackdrop
                ? 'Warm illustrated Chinese clockwork time-travel train station with brass astrolabe and glowing lanterns'
                : `${activeEra.en} — ${activeEra.stationNameEn} illustrated Chinese environment`
            }
            referrerPolicy="no-referrer"
            onError={() => {
              if (showStationBackdrop) {
                setHeroImgFailed(true);
              } else {
                setEraImgFailed((prev) => ({ ...prev, [activeEra.id]: true }));
              }
            }}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-500"
          />
        )}

        {/* Measured Contrast Scrim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-all duration-500"
          style={{
            background: showStationBackdrop
              ? 'linear-gradient(180deg, rgba(16,28,28,0.52) 0%, rgba(16,28,28,0.34) 45%, rgba(14,24,23,0.92) 100%)'
              : activeEra.overlayGradient,
          }}
        />

        <div className="relative z-10">
          {/* Completed Journey Summary */}
          {done ? (
            <div className="p-5 md:p-8">
              <TrainingSessionSummary
                titleZh="三世历法，皆已贯通！"
                titlePinyin="Sān shì lìfǎ, jiē yǐ guàntōng!"
                titleEn="You Solved Every Time Stop"
                score={score}
                maxScore={maxScore}
                stars={stars}
                stats={[
                  { label: 'Eras Unlocked', value: `${unlockedEras.length} / 3` },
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
            /* Station Landing Screen */
            <div className="mx-auto flex max-w-4xl flex-col gap-6 px-5 py-8 md:px-8 md:py-11">
              {/* Welcome Banner */}
              <div className="flex flex-col items-center gap-4 rounded-2xl border border-[#E5C17B]/55 bg-[#FFFDF7]/94 p-6 text-center shadow-xl backdrop-blur-sm sm:flex-row sm:text-left">
                <div className="shrink-0">
                  <TravelerMascot size="lg" animated={true} showBubble={false} />
                </div>
                <div className="flex-1 space-y-2">
                  <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#8F2028]">
                      <Compass className="h-3.5 w-3.5" />
                      <span>Time-Travel Station</span>
                    </span>
                    <span className="text-xs text-[#8F5B1F] tabular-nums">
                      {tasks.length} stops · 3 eras
                    </span>
                  </div>
                  <ChineseText
                    zh="欢迎来到时光车站！"
                    pinyin="Huānyíng láidào Shíguāng Chēzhàn!"
                    en="Welcome to the Time Station"
                    size="md"
                    tone="dark"
                    align="left"
                  />
                  <p className="text-sm leading-relaxed text-[#3A3028]">
                    Travel with our panda guide through Past, Present, and Future. Pin dates on a
                    wall calendar, turn brass date dials, follow plan shifts, and check real dinner
                    schedules in Chinese.
                  </p>
                </div>
                <div className="shrink-0 sm:pl-2">
                  <button
                    type="button"
                    onClick={() => {
                      playChime('enter', muted);
                      setStarted(true);
                    }}
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#8F2028] px-7 py-3 text-sm font-bold text-[#FAF4E8] shadow-md transition-all hover:bg-[#A92831] hover:-translate-y-0.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C17B]"
                  >
                    <Play className="h-4 w-4 fill-current text-[#F3D89A]" />
                    <span>Start Journey</span>
                  </button>
                </div>
              </div>

              {/* Three Illustrated Era Preview Cards */}
              <div className="grid gap-4 sm:grid-cols-3">
                {ERA_ORDER.map((eraId, index) => {
                  const meta = ERA_THEMES[eraId];
                  const failed = Boolean(eraImgFailed[eraId]);
                  const { total } = getEraCheckpointCounts(eraId);
                  return (
                    <div
                      key={eraId}
                      className="overflow-hidden rounded-2xl border border-[#E5C17B]/55 bg-[#FFFDF7]/95 shadow-lg transition-transform duration-200 hover:-translate-y-0.5"
                    >
                      <div className={`relative aspect-[16/9] overflow-hidden ${meta.cardHeaderBg}`}>
                        {!failed && (
                          <img
                            src={meta.image}
                            alt={`${meta.en} — ${meta.stationNameEn}`}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setEraImgFailed((prev) => ({ ...prev, [eraId]: true }))
                            }
                            className="h-full w-full object-cover object-center"
                          />
                        )}
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent"
                        />
                        <div className="absolute bottom-2 left-3 right-3 flex items-end justify-between text-[#FAF4E8]">
                          <span className="text-xs font-bold">
                            Stop {index + 1} · {meta.stationNameEn}
                          </span>
                          {total > 0 && (
                            <span className="text-[11px] font-medium text-[#F3D89A] tabular-nums">
                              {total} {total === 1 ? 'task' : 'tasks'}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="space-y-2 p-4">
                        <ChineseText
                          zh={meta.zh}
                          pinyin={meta.pinyin}
                          en={meta.en}
                          size="sm"
                          tone="dark"
                          align="left"
                        />
                        <p className="text-xs leading-relaxed text-[#4A3D31]">{meta.descEn}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            /* Active Era Checkpoint View */
            task &&
            briefing && (
              <div className="mx-auto max-w-4xl space-y-4 p-4 sm:p-6 md:p-7">
                {/* STEP 1 — Destination Route Strip */}
                <div className="grid grid-cols-3 gap-2 sm:gap-3">
                  {ERA_ORDER.map((eraId) => {
                    const meta = ERA_THEMES[eraId];
                    const isActive = task.era === eraId;
                    const isUnlocked = unlockedEras.includes(eraId);
                    const { total, doneCount } = getEraCheckpointCounts(eraId);
                    return (
                      <div
                        key={eraId}
                        className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 backdrop-blur-md transition-all ${
                          isActive
                            ? 'border-[#F0C975] bg-[#162726]/92 shadow-[0_6px_20px_rgba(0,0,0,0.3)]'
                            : isUnlocked
                            ? 'border-[#65C3A6]/55 bg-[#162C27]/82'
                            : 'border-[#E5C17B]/25 bg-[#142322]/65 opacity-80'
                        }`}
                      >
                        <div className="min-w-0">
                          <ChineseText
                            zh={meta.zhShort}
                            pinyin={meta.pinyinShort}
                            en={meta.en}
                            size="xs"
                            tone="light"
                            align="left"
                          />
                          {total > 0 && (
                            <span className="mt-0.5 block text-[10px] text-[#E5C17B]/90 tabular-nums">
                              {doneCount}/{total} solved
                            </span>
                          )}
                        </div>
                        <div className="shrink-0">
                          {isUnlocked ? (
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1E5C4E] text-[#A3F0D5]">
                              <Check className="h-3.5 w-3.5" />
                            </span>
                          ) : isActive ? (
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#C99B4E]/25 text-[#F3D89A]">
                              <Calendar className="h-3.5 w-3.5" />
                            </span>
                          ) : (
                            <Lock className="h-4 w-4 text-[#FAF4E8]/45" />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Active Mission Desk */}
                <div className="animate-stage-in space-y-5 rounded-2xl border border-[#D9C7A3] bg-[#FFFDF8]/96 p-4 shadow-xl backdrop-blur-sm sm:p-6">
                  {/* Top Bar: Location, Task Type, Source, Score */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5D7BC] pb-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className={`font-bold ${activeEra.accentText}`}>
                        {briefing.whereEn}
                      </span>
                      <span className="text-[#B8A586]" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-semibold text-[#3A3028]">
                        {FLAVOR_LABELS[flavor]}
                      </span>
                      <SourceBadge kind={task.source} tone="dark" />
                    </div>
                    <span className="text-xs font-bold text-[#7A4B1E] tabular-nums">
                      Score: {score} / {maxScore}
                    </span>
                  </div>

                  {/* STEP 2 — Clear Mission Briefing with Panda Guide */}
                  <div className={`flex items-start gap-3 rounded-xl border p-3.5 sm:p-4 ${activeEra.accentBorder} ${activeEra.accentBg}`}>
                    <div className="shrink-0 pt-0.5">
                      <TravelerMascot size="sm" animated={checked === 'correct'} showBubble={false} />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-xs font-semibold text-[#5C4426]">
                        <AnnotatedProse text={briefing.situationEn} tone="dark" />
                      </p>
                      <p className="text-sm font-bold text-[#231D18]">
                        <AnnotatedProse text={briefing.objectiveEn} tone="dark" />
                      </p>
                      <p className="text-xs text-[#4A3D31]">
                        {briefing.actionEn}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => speakMandarin(task.promptZh, muted)}
                      className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border border-[#29231F]/15 bg-white/90 px-3 py-1.5 text-xs font-semibold text-[#29231F] transition-colors hover:bg-white whitespace-nowrap"
                      aria-label="Listen to Chinese prompt"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Hear Clue</span>
                    </button>
                  </div>

                  {/* Prompt Line for context when helpful on calendar/dial tasks */}
                  {flavor === 'date-dials' && (
                    <div className="rounded-xl border border-[#DFD2B8] bg-[#FAF6EE] px-4 py-3 text-center">
                      <p className="text-xs font-semibold text-[#7A4B1E]">
                        <AnnotatedProse text={normalizeAnnotatedText(task.promptEn)} tone="dark" />
                      </p>
                    </div>
                  )}

                  {/* STEP 3 & 4 — Flavor-Specific Interactive Stage */}
                  {flavor === 'calendar-pin' && (
                    <CalendarPinStage
                      task={task}
                      muted={muted}
                      locked={checked !== null}
                      selectedYear={calYear}
                      selectedMonth={calMonth}
                      selectedDay={calDay}
                      activeStep={calStep}
                      wrongFields={calWrongFields}
                      confirmedFields={calConfirmedFields}
                      showHint={explicitHint}
                      onChangeStep={setCalStep}
                      onSelectYear={handleCalSelectYear}
                      onSelectMonth={handleCalSelectMonth}
                      onSelectDay={handleCalSelectDay}
                      onConfirmDate={handleCalendarConfirm}
                    />
                  )}

                  {flavor === 'date-dials' && (
                    <TemporalDialMachine
                      task={task}
                      muted={muted}
                      locked={checked !== null}
                      dialYear={dialYear}
                      dialMonth={dialMonth}
                      dialDay={dialDay}
                      dialWeek={dialWeek}
                      wrongFields={wrongFields}
                      onChangeYear={(id) => {
                        setDialYear(id);
                        setWrongFields((prev) => prev.filter((f) => f !== 'year'));
                      }}
                      onChangeMonth={(id) => {
                        setDialMonth(id);
                        setWrongFields((prev) => prev.filter((f) => f !== 'month'));
                      }}
                      onChangeDay={(id) => {
                        setDialDay(id);
                        setWrongFields((prev) => prev.filter((f) => f !== 'day'));
                      }}
                      onChangeWeek={(id) => {
                        setDialWeek(id);
                        setWrongFields((prev) => prev.filter((f) => f !== 'weekday'));
                      }}
                      onSubmit={handleDialSubmit}
                    />
                  )}

                  {flavor === 'weekday-wheel' && (
                    <WeekdayWheelStage
                      task={task}
                      muted={muted}
                      locked={checked !== null}
                      selectedWeekday={selectedWeekday}
                      wrongWeekdays={wrongWeekdays}
                      onSelectWeekday={setSelectedWeekday}
                      onConfirmWeekday={handleWeekdayConfirm}
                    />
                  )}

                  {flavor === 'relative-shift' && (
                    <PlanShiftTimelineStage
                      task={task}
                      muted={muted}
                      locked={checked !== null}
                      selectedWeekday={selectedWeekday}
                      wrongWeekdays={wrongWeekdays}
                      onSelectWeekday={setSelectedWeekday}
                      onConfirmWeekday={handleWeekdayConfirm}
                    />
                  )}

                  {flavor === 'phone-schedule' && (
                    <PhoneScheduleStage
                      task={task}
                      muted={muted}
                      locked={checked !== null}
                      pickedOption={pickedOption}
                      wrongOptions={wrongOptions}
                      onPickOption={handleOptionCheck}
                    />
                  )}

                  {flavor === 'timeline-check' && (
                    <DialogueTimelineStage
                      task={task}
                      muted={muted}
                      locked={checked !== null}
                      pickedOption={pickedOption}
                      wrongOptions={wrongOptions}
                      onPickOption={handleOptionCheck}
                    />
                  )}

                  {flavor === 'written-spoken' && (
                    <WrittenVsSpokenStage
                      task={task}
                      muted={muted}
                      locked={checked !== null}
                      pickedOption={pickedOption}
                      wrongOptions={wrongOptions}
                      onPickOption={handleOptionCheck}
                    />
                  )}

                  {/* STEP 5 — Forgiving Retry Feedback, Hints & Completion Bar */}
                  {checked === null ? (
                    <div className="space-y-3 border-t border-[#E5D7BC] pt-4">
                      {/* Attempt 1 Forgiving Retry Notice */}
                      {retryMessage && (
                        <div className="flex items-start gap-2.5 rounded-xl border border-[#D48A78] bg-[#FDF1ED] px-4 py-3 text-xs text-[#7D2B24]">
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#A63A32]" />
                          <div className="space-y-1">
                            <p className="font-bold">
                              Try again! ({MAX_ATTEMPTS - attempts} try left)
                            </p>
                            <p>
                              <AnnotatedProse text={retryMessage} tone="dark" />
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Panda Gentle Hint Box */}
                      {showHint ? (
                        <div className="flex items-start gap-2.5 rounded-xl border border-[#DFC07F] bg-[#FFF8E6] px-4 py-3 text-xs text-[#4A3A20]">
                          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#B07A20]" />
                          <div className="space-y-0.5">
                            <p className="font-bold text-[#7A4B1E]">Panda Hint</p>
                            <p className="leading-relaxed">
                              <AnnotatedProse text={briefing.pandaHintEn} tone="dark" />
                            </p>
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-[#6B5A47]">
                          <AnnotatedProse text={briefing.pandaGreetingEn} tone="dark" />
                        </p>
                      )}

                      {/* Helper Actions */}
                      <div className="flex flex-wrap items-center gap-2.5">
                        {(!showHint || (flavor === 'calendar-pin' && !explicitHint)) && (
                          <button
                            type="button"
                            onClick={handleShowHint}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#C99B4E]/60 bg-white px-3.5 py-2 text-xs font-semibold text-[#7A4B1E] transition-colors hover:bg-[#FFF5DE] whitespace-nowrap"
                          >
                            <HelpCircle className="h-3.5 w-3.5" />
                            <span>{showHint ? 'Highlight Day' : 'Show Hint'}</span>
                          </button>
                        )}

                        {attempts > 0 && (
                          <button
                            type="button"
                            onClick={handleRevealAnswer}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#29231F]/20 bg-white px-3.5 py-2 text-xs font-semibold text-[#4A3D31] transition-colors hover:bg-[#F5EFE2] whitespace-nowrap"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>Show Answer</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    /* Locked Outcome Review Card */
                    <div
                      className={`rounded-2xl border p-4 sm:p-5 ${
                        checked === 'correct'
                          ? 'border-[#3C8B76]/55 bg-[#EEF8F4]'
                          : 'border-[#D48A78] bg-[#FDF2EE]'
                      }`}
                    >
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`text-sm font-bold ${
                                checked === 'correct' ? 'text-[#1E5C4E]' : 'text-[#8F2028]'
                              }`}
                            >
                              {checked === 'correct'
                                ? briefing.pandaSuccessEn
                                : 'Here is the exact answer:'}
                            </span>
                            {checked === 'correct' && (
                              <span className="rounded-md bg-[#1E5C4E] px-2 py-0.5 text-[11px] font-bold text-[#FAF4E8] tabular-nums">
                                +{lastEarnedPoints} pts
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-3">
                            <ChineseText
                              zh={task.answerZh}
                              pinyin={task.answerPinyin}
                              en={task.answerEn}
                              size="md"
                              tone="dark"
                              align="left"
                            />
                            <button
                              type="button"
                              onClick={() => speakMandarin(task.answerZh, muted)}
                              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[#29231F]/15 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#29231F] hover:bg-[#FAF4E8]"
                            >
                              <Volume2 className="h-3.5 w-3.5" />
                              <span>Listen</span>
                            </button>
                          </div>

                          <p className="text-xs leading-relaxed text-[#3A3028]">
                            <AnnotatedProse
                              text={normalizeAnnotatedText(task.explanation)}
                              tone="dark"
                            />
                          </p>
                          <p className="text-xs font-medium text-[#5C4426]">
                            <span className="font-bold">Remember:</span>{' '}
                            <AnnotatedProse text={briefing.conceptNoteEn} tone="dark" />
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={handleNext}
                          className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#8F2028] px-6 py-2.5 text-sm font-bold text-[#FAF4E8] shadow-md transition-colors hover:bg-[#A92831] whitespace-nowrap"
                        >
                          <span>{idx < tasks.length - 1 ? 'Next Checkpoint' : 'Finish Journey'}</span>
                          <ArrowRight className="h-4 w-4 text-[#F3D89A]" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
};
