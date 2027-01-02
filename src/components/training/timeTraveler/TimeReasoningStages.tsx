import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  MessageCircle,
  Phone,
  Sparkles,
  TrainFront,
  Volume2,
  X,
} from 'lucide-react';
import { getDaysInMonth, intToZh, yearToZh } from '../../../data/dynamicExercises';
import { TimeEraTask } from '../../../data/trainingWorldTypes';
import { speakMandarin } from '../../../utils/audio';
import { ChineseText } from '../../ChineseText';
import { GregorianMonthGrid } from './CalendarPinStage';
import {
  MONTH_NAMES_EN,
  extractPhoneDisplay,
  extractWrittenDatePair,
  isLeapYear,
  parseThreeSlotItinerary,
} from './timeTravelerConfig';
import { WeekdaySelector } from './WeekdaySelector';

interface CommonStageProps {
  task: TimeEraTask;
  muted: boolean;
  locked: boolean;
  pickedOption: string | null;
  wrongOptions: string[];
  onPickOption: (optId: string) => void;
}

interface WeekdayStageProps {
  task: TimeEraTask;
  muted: boolean;
  locked: boolean;
  selectedWeekday: number | null;
  wrongWeekdays: number[];
  onSelectWeekday: (sun0: number) => void;
  onConfirmWeekday: () => void;
}

/* --------------------------------------------------------------------------
 * 1. Weekday Wheel / Week Strip (Past Era Exact Weekday & Leap-Year Check)
 * -------------------------------------------------------------------------- */
export const WeekdayWheelStage: React.FC<WeekdayStageProps> = ({
  task,
  muted,
  locked,
  selectedWeekday,
  wrongWeekdays,
  onSelectWeekday,
  onConfirmWeekday,
}) => {
  const [inspectedDay, setInspectedDay] = useState<number | null>(null);
  useEffect(() => {
    setInspectedDay(null);
  }, [task.id]);

  const isLeap = task.month === 2 && task.day === 29;
  const monthName = MONTH_NAMES_EN[task.month] ?? `Month ${task.month}`;
  const yZh = yearToZh(task.year);
  const mZh = intToZh(task.month);
  const daysInMonth = getDaysInMonth(task.year, task.month);

  return (
    <div className="space-y-4">
      {/* Tear-Off Date Relic Card */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#C99B4E]/65 bg-[#FFFDF7] p-4 shadow-sm sm:p-5">
        <div className="flex items-center gap-4">
          <div className="flex h-20 w-20 shrink-0 flex-col items-center justify-center overflow-hidden rounded-xl border border-[#C98B3B] bg-white shadow-sm">
            <span className="w-full bg-[#7A4B1E] py-0.5 text-center text-[10px] font-bold text-[#F9EBD0]">
              {monthName.slice(0, 3).toUpperCase()} {task.year}
            </span>
            <span className="text-2xl font-bold text-[#29231F] tabular-nums">{task.day}</span>
            {isLeap && (
              <span className="text-[9px] font-bold text-[#8F2028]">Leap Day</span>
            )}
          </div>
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#8A4E16]">
              {isLeap ? 'Special Leap-Year Date' : 'Date to Investigate'}
            </p>
            <ChineseText
              zh={task.promptZh}
              pinyin={task.promptPinyin}
              size="md"
              tone="dark"
              align="left"
            />
          </div>
        </div>
        <button
          type="button"
          onClick={() => speakMandarin(task.promptZh, muted)}
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-[#D5A34A]/60 bg-[#FAF4E8] px-3.5 py-2 text-xs font-semibold text-[#5C3D18] transition-colors hover:bg-[#F3E5C8] whitespace-nowrap shrink-0"
        >
          <Volume2 className="h-4 w-4" />
          <span>Listen</span>
        </button>
      </div>

      {/* Reference Gregorian Calendar — Target Date Highlighted, Weekday NOT Revealed */}
      <div className="space-y-2.5 rounded-2xl border border-[#CBB286] bg-[#FAF4E8] p-3.5 shadow-sm sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <p className="text-xs font-bold text-[#29231F]">
              Find the highlighted date on the calendar. Which weekday is it?
            </p>
            <p className="text-[11px] text-[#6B5A47] tabular-nums">
              {monthName} {task.year}
              {task.month === 2 && isLeapYear(task.year)
                ? ' · Leap Year (29 days)'
                : ` · ${daysInMonth} days`}
            </p>
          </div>
          <ChineseText
            zh={`${yZh.zh}${mZh.zh}月`}
            pinyin={`${yZh.pinyin} ${mZh.pinyin} yuè`}
            size="xs"
            tone="dark"
            align="right"
          />
        </div>

        <GregorianMonthGrid
          year={task.year}
          month={task.month}
          mode="investigate"
          locked={locked}
          muted={muted}
          targetDay={task.day}
          targetLabelEn="Find"
          inspectedDay={inspectedDay}
          revealWeekdayCol={locked ? task.weekdaySun0 : null}
          onDayClick={(d) => setInspectedDay((prev) => (prev === d ? null : d))}
          footerSlot={
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5D7BC] bg-[#FFFDF8] px-3.5 py-2 text-[11px] text-[#5C4426]">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <span className="inline-block h-3 w-3 rounded border-2 border-[#8F2028] bg-[#FFF0D4]" />
                <span>
                  Highlighted date: {monthName} {task.day}, {task.year}
                </span>
              </span>
              <span className="text-[#6B5A47]">
                Look straight up to its column header (
                <span className="inline-flex flex-col items-center px-0.5 align-middle leading-none">
                  <span className="font-chinese text-[11px] font-bold text-[#29231F]">星期</span>
                  <span className="text-[8px] text-[#8F5B1F]">xīngqī</span>
                </span>
                ).
              </span>
            </div>
          }
        />
      </div>

      {/* Full 7-Weekday Interactive Selector */}
      <WeekdaySelector
        muted={muted}
        locked={locked}
        correctWeekdaySun0={task.weekdaySun0}
        selectedWeekday={selectedWeekday}
        wrongWeekdays={wrongWeekdays}
        onSelectWeekday={onSelectWeekday}
        onConfirm={onConfirmWeekday}
        accentTone="warm"
      />
    </div>
  );
};

/* --------------------------------------------------------------------------
 * 2. 3-Day Plan Shift Timeline (Yesterday <- Today -> Tomorrow)
 * -------------------------------------------------------------------------- */
export const PlanShiftTimelineStage: React.FC<WeekdayStageProps> = ({
  task,
  muted,
  locked,
  selectedWeekday,
  wrongWeekdays,
  onSelectWeekday,
  onConfirmWeekday,
}) => {
  const [inspectedDay, setInspectedDay] = useState<number | null>(null);
  useEffect(() => {
    setInspectedDay(null);
  }, [task.id]);

  const targetYear = task.targetYear ?? task.year;
  const targetMonth = task.targetMonth ?? task.month;
  const targetDay = task.targetDay ?? task.day;
  const sameMonth = task.year === targetYear && task.month === targetMonth;
  const isTomorrow =
    targetYear > task.year ||
    (targetYear === task.year && targetMonth > task.month) ||
    (sameMonth && targetDay > task.day);

  const targetMonthName = MONTH_NAMES_EN[targetMonth] ?? `Month ${targetMonth}`;
  const anchorMonthName = MONTH_NAMES_EN[task.month] ?? `Month ${task.month}`;
  const yZh = yearToZh(targetYear);
  const mZh = intToZh(targetMonth);
  const daysInTargetMonth = getDaysInMonth(targetYear, targetMonth);

  return (
    <div className="space-y-4">
      {/* Three-Day Visual Timeline */}
      <div className="rounded-2xl border border-[#3C8B76]/45 bg-[#F2FAF7] p-4 shadow-sm sm:p-5">
        <div className="grid items-center gap-2.5 sm:grid-cols-[1fr_auto_1.2fr_auto_1fr]">
          {/* Yesterday Slot */}
          <div
            className={`flex flex-col items-center rounded-xl border-2 px-3 py-3 text-center ${
              !isTomorrow
                ? 'border-[#8F2028] bg-white shadow-sm'
                : 'border-dashed border-[#B7D5CC] bg-white/60 opacity-75'
            }`}
          >
            <ChineseText zh="昨天" pinyin="zuótiān" en="Yesterday" size="sm" tone="dark" align="center" />
            {!isTomorrow && (
              <span className="mt-1 text-[11px] font-bold text-[#8F2028]">Find this day!</span>
            )}
          </div>

          <ArrowLeft
            className={`mx-auto h-5 w-5 rotate-90 sm:rotate-0 ${
              !isTomorrow ? 'text-[#8F2028]' : 'text-[#9ABCB2]'
            }`}
            aria-hidden="true"
          />

          {/* Today Anchor Slot */}
          <div className="flex flex-col items-center rounded-xl border-2 border-[#1E5C4E] bg-[#1E5C4E] px-3 py-3 text-center text-[#FAF4E8] shadow-sm">
            <span className="mb-0.5 text-[10px] font-semibold text-[#A3F0D5]">Anchor · Today</span>
            <ChineseText
              zh={task.anchorLabelZh ?? '今天'}
              pinyin={task.anchorLabelPinyin ?? 'jīntiān'}
              en={task.anchorLabelEn ?? ''}
              size="xs"
              tone="light"
              align="center"
            />
          </div>

          <ArrowRight
            className={`mx-auto h-5 w-5 rotate-90 sm:rotate-0 ${
              isTomorrow ? 'text-[#8F2028]' : 'text-[#9ABCB2]'
            }`}
            aria-hidden="true"
          />

          {/* Tomorrow Slot */}
          <div
            className={`flex flex-col items-center rounded-xl border-2 px-3 py-3 text-center ${
              isTomorrow
                ? 'border-[#8F2028] bg-white shadow-sm'
                : 'border-dashed border-[#B7D5CC] bg-white/60 opacity-75'
            }`}
          >
            <ChineseText zh="明天" pinyin="míngtiān" en="Tomorrow" size="sm" tone="dark" align="center" />
            {isTomorrow && (
              <span className="mt-1 text-[11px] font-bold text-[#8F2028]">Find this day!</span>
            )}
          </div>
        </div>

        {/* Message Clue Strip */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#CBE0D9] bg-white px-4 py-3">
          <div className="flex items-start gap-2.5">
            <MessageCircle className="mt-1 h-4 w-4 shrink-0 text-[#1E5C4E]" />
            <ChineseText zh={task.promptZh} pinyin={task.promptPinyin} size="sm" tone="dark" align="left" />
          </div>
          <button
            type="button"
            onClick={() => speakMandarin(task.promptZh, muted)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#3C8B76]/50 bg-[#EAF7F3] px-3 py-1.5 text-xs font-semibold text-[#1E5C4E] hover:bg-[#D5EFE7] whitespace-nowrap shrink-0"
          >
            <Volume2 className="h-3.5 w-3.5" />
            <span>Listen</span>
          </button>
        </div>
      </div>

      {/* Reference Gregorian Calendar — Target Shifted Date Highlighted, Weekday NOT Revealed */}
      <div className="space-y-2.5 rounded-2xl border border-[#3C8B76]/45 bg-[#F2FAF7] p-3.5 shadow-sm sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <p className="text-xs font-bold text-[#1A352F]">
              Find the highlighted date on the calendar. Which weekday is it?
            </p>
            <p className="text-[11px] text-[#3B5E55] tabular-nums">
              {sameMonth
                ? `${targetMonthName} ${targetYear} · ${daysInTargetMonth} days`
                : `Today is ${anchorMonthName} ${task.day}, so ${isTomorrow ? 'tomorrow' : 'yesterday'} moves to ${targetMonthName} ${targetDay}, ${targetYear}.`}
            </p>
          </div>
          <ChineseText
            zh={`${yZh.zh}${mZh.zh}月`}
            pinyin={`${yZh.pinyin} ${mZh.pinyin} yuè`}
            size="xs"
            tone="dark"
            align="right"
          />
        </div>

        <GregorianMonthGrid
          year={targetYear}
          month={targetMonth}
          mode="investigate"
          locked={locked}
          muted={muted}
          targetDay={targetDay}
          targetLabelZh={isTomorrow ? '明天' : '昨天'}
          targetLabelPy={isTomorrow ? 'míngtiān' : 'zuótiān'}
          anchorDay={sameMonth ? task.day : null}
          inspectedDay={inspectedDay}
          revealWeekdayCol={locked ? task.weekdaySun0 : null}
          onDayClick={(d) => setInspectedDay((prev) => (prev === d ? null : d))}
          footerSlot={
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#CBE0D9] bg-white px-3.5 py-2 text-[11px] text-[#3B5E55]">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <span className="inline-block h-3 w-3 rounded border-2 border-[#8F2028] bg-[#FFF0D4]" />
                <span>
                  {isTomorrow ? 'Tomorrow' : 'Yesterday'}: {targetMonthName} {targetDay}, {targetYear}
                </span>
              </span>
              {sameMonth && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-3 w-3 rounded border border-[#C98B3B] bg-[#FFF5DE]" />
                  <span>
                    Today: {anchorMonthName} {task.day}
                  </span>
                </span>
              )}
            </div>
          }
        />
      </div>

      {/* Full 7-Weekday Interactive Selector */}
      <WeekdaySelector
        muted={muted}
        locked={locked}
        correctWeekdaySun0={task.weekdaySun0}
        selectedWeekday={selectedWeekday}
        wrongWeekdays={wrongWeekdays}
        onSelectWeekday={onSelectWeekday}
        onConfirm={onConfirmWeekday}
        accentTone="jade"
      />
    </div>
  );
};

/* --------------------------------------------------------------------------
 * 3. Phone Number & Dinner Ticket Readout (Future Mixed-Schedule Variant)
 * -------------------------------------------------------------------------- */
export const PhoneScheduleStage: React.FC<CommonStageProps> = ({
  task,
  muted,
  locked,
  pickedOption,
  wrongOptions,
  onPickOption,
}) => {
  const digits = extractPhoneDisplay(task.promptZh) ?? task.answerEn;

  return (
    <div className="space-y-4">
      {/* Dinner Reservation + Phone Screen */}
      <div className="grid gap-3 rounded-2xl border border-[#4D6DA8]/45 bg-[#F2F5FC] p-4 shadow-sm sm:grid-cols-[1.2fr_1fr] sm:p-5">
        <div className="flex flex-col justify-between gap-2.5 rounded-xl border border-[#CFD9EC] bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#2D4478]">
            <Phone className="h-4 w-4" />
            <span>Restaurant Phone Number</span>
          </div>
          <p className="font-mono text-2xl font-bold tracking-[0.12em] text-[#1A2947] tabular-nums sm:text-3xl">
            {digits}
          </p>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#4C5F84]">
            <span>Dinner on:</span>
            {task.anchorLabelZh && task.anchorLabelPinyin ? (
              <ChineseText
                zh={task.anchorLabelZh}
                pinyin={task.anchorLabelPinyin}
                size="xs"
                tone="dark"
                align="left"
              />
            ) : (
              <span>{task.answerEn}</span>
            )}
          </div>
        </div>

        {/* Visual Rule Helper */}
        <div className="flex flex-col justify-center gap-2.5 rounded-xl border border-[#D9C7A3] bg-[#FFFDF7] p-4">
          <span className="text-[11px] font-bold text-[#8A4E16]">
            Phone Clarity Rule
          </span>
          <div className="flex items-center justify-around gap-2">
            <div className="flex flex-col items-center rounded-lg border border-[#E5C17B] bg-[#FFF5DE] px-3 py-2">
              <span className="text-[11px] font-bold text-[#5C360F]">Digit 1</span>
              <ChineseText zh="幺" pinyin="yāo" size="sm" tone="dark" align="center" />
            </div>
            <span className="text-xs font-semibold text-[#8F5B1F]">not</span>
            <div className="flex flex-col items-center rounded-lg border border-[#E2D4BA] bg-[#FAF6EE] px-3 py-2 opacity-80">
              <span className="text-[11px] font-medium text-[#5C4426]">Counting 1</span>
              <ChineseText zh="一" pinyin="yī" size="sm" tone="dark" align="center" />
            </div>
          </div>
          <p className="text-[11px] leading-snug text-[#5C4426]">
            So listeners never confuse it with{' '}
            <span className="inline-flex flex-col items-center leading-none align-middle">
              <span className="font-chinese text-xs font-bold text-[#29231F]">七</span>
              <span className="text-[9px] text-[#8F5B1F]">qī (7)</span>
            </span>
            .
          </p>
        </div>
      </div>

      {/* Spoken Readout Cards (with Listen button!) */}
      <div className="grid gap-2.5 sm:grid-cols-2">
        {(task.options ?? []).map((opt) => {
          const isCorrect = opt.id === task.correctOptionId;
          const isPicked = pickedOption === opt.id;
          const wasWrong = wrongOptions.includes(opt.id);

          let cls = 'border-[#CFD9EC] bg-white hover:border-[#2D4478] hover:bg-[#F7F9FE]';
          if (locked && isCorrect) cls = 'border-[#1E5C4E] bg-[#1E5C4E] text-[#FAF4E8] shadow-md';
          else if (wasWrong || (locked && isPicked && !isCorrect))
            cls = 'border-[#C97B6E] bg-[#FBECE8] opacity-80';
          else if (locked) cls = 'border-[#E6EAF2] bg-[#F8F9FC] opacity-55';

          return (
            <div
              key={opt.id}
              className={`flex items-stretch gap-1.5 rounded-xl border-2 p-2 transition-all duration-150 ${cls}`}
            >
              <button
                type="button"
                disabled={locked || wasWrong}
                onClick={() => onPickOption(opt.id)}
                className="flex min-h-[64px] min-w-0 flex-1 items-center justify-between gap-2 px-2 py-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D4478] disabled:cursor-default"
              >
                <ChineseText
                  zh={opt.zh}
                  pinyin={opt.pinyin}
                  size="xs"
                  tone={locked && isCorrect ? 'light' : 'dark'}
                  align="left"
                />
                {locked && isCorrect && <Check className="h-4 w-4 shrink-0 text-[#F3D89A]" />}
                {wasWrong && !(locked && isCorrect) && <X className="h-4 w-4 shrink-0 text-[#8F2028]" />}
              </button>
              <button
                type="button"
                onClick={() => speakMandarin(opt.zh, muted)}
                aria-label={`Hear option ${opt.zh}`}
                className={`flex w-10 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                  locked && isCorrect
                    ? 'border-[#F3D89A]/40 bg-white/10 text-[#F3D89A] hover:bg-white/20'
                    : 'border-[#CFD9EC] bg-[#F4F7FC] text-[#2D4478] hover:bg-[#E4ECF9]'
                }`}
              >
                <Volume2 className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* --------------------------------------------------------------------------
 * 4. Dialogue-to-Timeline Itinerary Boarding Passes
 * -------------------------------------------------------------------------- */
export const DialogueTimelineStage: React.FC<CommonStageProps> = ({
  task,
  muted,
  locked,
  pickedOption,
  wrongOptions,
  onPickOption,
}) => {
  return (
    <div className="space-y-4">
      {/* Friend's Chat Message Bubble */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#4D6DA8]/45 bg-[#FFFDF8] p-4 shadow-sm sm:p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#283F6F] text-[#F3D89A]">
            <MessageCircle className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <span className="block text-[11px] font-semibold text-[#2D4478]">
              Incoming Plan Message
            </span>
            <ChineseText zh={task.promptZh} pinyin={task.promptPinyin} size="md" tone="dark" align="left" />
          </div>
        </div>
        <button
          type="button"
          onClick={() => speakMandarin(task.promptZh, muted)}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#4D6DA8]/45 bg-[#EDF2FA] px-3.5 py-2 text-xs font-semibold text-[#283F6F] hover:bg-[#DCE6F7] whitespace-nowrap shrink-0"
        >
          <Volume2 className="h-4 w-4" />
          <span>Listen</span>
        </button>
      </div>

      {/* 3-Slot Itinerary Boarding Passes */}
      <div className="grid gap-3">
        {(task.options ?? []).map((opt) => {
          const isCorrect = opt.id === task.correctOptionId;
          const isPicked = pickedOption === opt.id;
          const wasWrong = wrongOptions.includes(opt.id);
          const parsed = parseThreeSlotItinerary(opt.zh, opt.pinyin);

          let cls = 'border-[#CFD9EC] bg-white hover:border-[#283F6F] hover:bg-[#F7F9FE]';
          if (locked && isCorrect) cls = 'border-[#1E5C4E] bg-[#1E5C4E] text-[#FAF4E8] shadow-md';
          else if (wasWrong || (locked && isPicked && !isCorrect))
            cls = 'border-[#C97B6E] bg-[#FBECE8] opacity-80';
          else if (locked) cls = 'border-[#E6EAF2] bg-[#F8F9FC] opacity-55';

          return (
            <button
              key={opt.id}
              type="button"
              disabled={locked || wasWrong}
              onClick={() => onPickOption(opt.id)}
              className={`flex min-h-[72px] w-full items-center justify-between gap-3 rounded-xl border-2 p-3.5 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#283F6F] disabled:cursor-default ${cls}`}
            >
              {parsed ? (
                <div className="grid flex-1 gap-2 sm:grid-cols-3">
                  <div className="flex items-center gap-2">
                    <CalendarDays className={`h-4 w-4 shrink-0 ${locked && isCorrect ? 'text-[#F3D89A]' : 'text-[#283F6F]'}`} />
                    <ChineseText
                      zh={parsed.dayZh}
                      pinyin={parsed.dayPy}
                      size="xs"
                      tone={locked && isCorrect ? 'light' : 'dark'}
                      align="left"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <Sparkles className={`h-4 w-4 shrink-0 ${locked && isCorrect ? 'text-[#F3D89A]' : 'text-[#8A4E16]'}`} />
                    <ChineseText
                      zh={parsed.placeZh}
                      pinyin={parsed.placePy}
                      size="xs"
                      tone={locked && isCorrect ? 'light' : 'dark'}
                      align="left"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <TrainFront className={`h-4 w-4 shrink-0 ${locked && isCorrect ? 'text-[#F3D89A]' : 'text-[#1E5C4E]'}`} />
                    <ChineseText
                      zh={parsed.actionZh}
                      pinyin={parsed.actionPy}
                      size="xs"
                      tone={locked && isCorrect ? 'light' : 'dark'}
                      align="left"
                    />
                  </div>
                </div>
              ) : (
                <ChineseText
                  zh={opt.zh}
                  pinyin={opt.pinyin}
                  en={opt.en}
                  size="sm"
                  tone={locked && isCorrect ? 'light' : 'dark'}
                  align="left"
                />
              )}

              {locked && isCorrect && <Check className="h-5 w-5 shrink-0 text-[#F3D89A]" />}
              {wasWrong && !(locked && isCorrect) && <X className="h-4 w-4 shrink-0 text-[#8F2028]" />}
            </button>
          );
        })}
      </div>
    </div>
  );
};

/* --------------------------------------------------------------------------
 * 5. Written 日 vs Spoken 号 Side-by-Side Comparator
 * -------------------------------------------------------------------------- */
export const WrittenVsSpokenStage: React.FC<CommonStageProps> = ({
  task,
  muted,
  locked,
  pickedOption,
  wrongOptions,
  onPickOption,
}) => {
  const written = extractWrittenDatePair(task.promptZh, task.promptPinyin);
  const chosenOpt = (task.options ?? []).find((o) =>
    locked ? o.id === task.correctOptionId : o.id === pickedOption
  );

  return (
    <div className="space-y-4">
      {/* Side-by-Side Comparator */}
      <div className="grid items-stretch gap-3 rounded-2xl border border-[#C99B4E]/60 bg-[#FAF4E8] p-4 shadow-sm sm:grid-cols-[1fr_auto_1fr] sm:p-5">
        {/* Written Calendar Card */}
        <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-[#D9C7A3] bg-white p-4 text-center">
          <span className="text-[11px] font-bold text-[#7A4B1E]">
            Written Date (Calendar · Book)
          </span>
          <ChineseText
            zh={written?.dateZh ?? task.promptZh}
            pinyin={written?.datePy ?? task.promptPinyin}
            size="lg"
            tone="dark"
            align="center"
          />
          <span className="text-[11px] text-[#8F5B1F]">
            Uses{' '}
            <span className="inline-flex flex-col items-center leading-none align-middle">
              <span className="font-chinese font-bold text-[#29231F]">日</span>
              <span className="text-[9px] text-[#8F5B1F]">rì</span>
            </span>{' '}
            for writing
          </span>
        </div>

        {/* Arrow Bridge */}
        <div className="flex flex-col items-center justify-center gap-1 py-1">
          <ArrowRight className="h-5 w-5 rotate-90 text-[#8F2028] sm:rotate-0" aria-hidden="true" />
          <span className="text-[10px] font-bold text-[#8F2028]">Same day</span>
        </div>

        {/* Spoken Date Slot */}
        <div
          className={`flex flex-col items-center justify-center gap-2 rounded-xl border-2 p-4 text-center ${
            locked
              ? 'border-[#1E5C4E] bg-[#EAF7F3]'
              : 'border-dashed border-[#8F2028]/45 bg-[#FFFDF8]'
          }`}
        >
          <span className="text-[11px] font-bold text-[#1E5C4E]">
            Spoken Date (Talking Aloud)
          </span>
          {chosenOpt && (locked || !wrongOptions.includes(chosenOpt.id)) ? (
            <ChineseText
              zh={chosenOpt.zh}
              pinyin={chosenOpt.pinyin}
              size="lg"
              tone="dark"
              align="center"
            />
          ) : (
            <div className="flex flex-col items-center gap-1 py-1 text-[#8F5B1F]">
              <span className="text-sm font-semibold">Pick the match below</span>
              <span className="text-[11px]">
                Uses{' '}
                <span className="inline-flex flex-col items-center leading-none align-middle">
                  <span className="font-chinese font-bold text-[#29231F]">号</span>
                  <span className="text-[9px] text-[#8F5B1F]">hào</span>
                </span>{' '}
                when speaking
              </span>
            </div>
          )}
          {locked && (
            <button
              type="button"
              onClick={() => speakMandarin(task.answerZh, muted)}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-[#1E5C4E] px-3 py-1 text-[11px] font-semibold text-[#FAF4E8]"
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>Hear Spoken Form</span>
            </button>
          )}
        </div>
      </div>

      {/* Spoken Ticket Options */}
      <div className="grid gap-2.5 sm:grid-cols-2">
        {(task.options ?? []).map((opt) => {
          const isCorrect = opt.id === task.correctOptionId;
          const isPicked = pickedOption === opt.id;
          const wasWrong = wrongOptions.includes(opt.id);

          let cls = 'border-[#DFD2B8] bg-white hover:border-[#8F2028] hover:bg-[#FFF7E8]';
          if (locked && isCorrect) cls = 'border-[#1E5C4E] bg-[#1E5C4E] text-[#FAF4E8] shadow-md';
          else if (wasWrong || (locked && isPicked && !isCorrect))
            cls = 'border-[#C97B6E] bg-[#FBECE8] opacity-80';
          else if (locked) cls = 'border-[#EAE0CE] bg-[#FAF7F0] opacity-55';

          return (
            <button
              key={opt.id}
              type="button"
              disabled={locked || wasWrong}
              onClick={() => onPickOption(opt.id)}
              className={`flex min-h-[64px] items-center justify-between gap-2 rounded-xl border-2 px-4 py-3 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8F2028] disabled:cursor-default ${cls}`}
            >
              <ChineseText
                zh={opt.zh}
                pinyin={opt.pinyin}
                size="md"
                tone={locked && isCorrect ? 'light' : 'dark'}
                align="left"
              />
              {locked && isCorrect && <Check className="h-5 w-5 shrink-0 text-[#F3D89A]" />}
              {wasWrong && !(locked && isCorrect) && (
                <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-[#8F2028]">
                  <X className="h-4 w-4" />
                  <span>Tried</span>
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
