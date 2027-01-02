import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Volume2,
} from 'lucide-react';
import {
  getDaysInMonth,
  getWeekdaySun0,
  intToZh,
  yearToZh,
} from '../../../data/dynamicExercises';
import { TimeEraTask } from '../../../data/trainingWorldTypes';
import { playChime } from '../../../utils/audio';
import { speakMandarin } from '../../../utils/audio';
import { ChineseText } from '../../ChineseText';
import { MONTH_NAMES_EN, WEEKDAY_INFO, isLeapYear } from './timeTravelerConfig';

export type CalendarStageStep = 'year' | 'month' | 'day';
export type CalendarDateField = 'year' | 'month' | 'day';

export interface GregorianMonthGridProps {
  year: number;
  month: number; // 1–12
  mode: 'pick' | 'investigate';
  locked: boolean;
  muted: boolean;
  selectedDay?: number | null;
  targetDay?: number | null;
  targetLabelEn?: string;
  targetLabelZh?: string;
  targetLabelPy?: string;
  anchorDay?: number | null;
  hintDay?: number | null;
  inspectedDay?: number | null;
  revealWeekdayCol?: number | null;
  onDayClick?: (dayNum: number) => void;
  footerSlot?: React.ReactNode;
}

export const GregorianMonthGrid: React.FC<GregorianMonthGridProps> = ({
  year,
  month,
  mode,
  locked,
  muted,
  selectedDay = null,
  targetDay = null,
  targetLabelEn = 'Target',
  targetLabelZh,
  targetLabelPy,
  anchorDay = null,
  hintDay = null,
  inspectedDay = null,
  revealWeekdayCol = null,
  onDayClick,
  footerSlot,
}) => {
  const daysInMonth = getDaysInMonth(year, month);
  const firstWeekdaySun0 = getWeekdaySun0(year, month, 1);
  const monthName = MONTH_NAMES_EN[month] ?? `Month ${month}`;
  const isInvestigate = mode === 'investigate';

  return (
    <div className="overflow-hidden rounded-xl border border-[#DFD2B8] bg-white">
      {/* Bilingual Weekday Headers — strictly neutral before submission in investigate mode */}
      <div className="grid grid-cols-7 border-b border-[#E5D7BC] bg-[#F7EEDB] px-1.5 py-2 sm:px-3">
        {WEEKDAY_INFO.map((wd) => {
          const isRevealedCol = locked && revealWeekdayCol === wd.sun0;
          return (
            <div
              key={wd.sun0}
              className={`flex flex-col items-center justify-center rounded-lg py-1 text-center transition-colors ${
                isRevealedCol
                  ? 'bg-[#1E5C4E] text-[#FAF4E8] ring-1 ring-[#E5C17B]'
                  : ''
              }`}
            >
              <span
                className={`inline-flex items-center gap-0.5 text-[10px] font-bold ${
                  isRevealedCol ? 'text-[#F3D89A]' : 'text-[#6B4A22]'
                }`}
              >
                <span>{wd.shortEn}</span>
                {isRevealedCol && <Check className="h-2.5 w-2.5" />}
              </span>
              <span
                className={`font-chinese text-xs font-semibold leading-tight ${
                  isRevealedCol ? 'text-[#FAF4E8]' : 'text-[#29231F]'
                }`}
              >
                {wd.shortZh}
              </span>
              <span
                className={`text-[9px] leading-tight ${
                  isRevealedCol ? 'text-[#D6F3E8]' : 'text-[#8F5B1F]'
                }`}
              >
                {wd.shortPy}
              </span>
            </div>
          );
        })}
      </div>

      {/* Day Squares */}
      <div className="grid grid-cols-7 gap-1.5 p-2 sm:gap-2 sm:p-3">
        {Array.from({ length: firstWeekdaySun0 }).map((_, i) => (
          <div
            key={`pad-${i}`}
            className="min-h-[50px] sm:min-h-[56px]"
            aria-hidden="true"
          />
        ))}

        {Array.from({ length: daysInMonth }).map((_, i) => {
          const dNum = i + 1;
          const isSelected = !locked && !isInvestigate && selectedDay === dNum;
          const isLockedTarget = locked && targetDay === dNum;
          const isInvestigateTarget = isInvestigate && !locked && targetDay === dNum;
          const isTodayAnchor = anchorDay === dNum && !isInvestigateTarget && !isLockedTarget && !isSelected;
          const isHintGlow = !isInvestigate && !locked && hintDay === dNum && !isSelected;
          const isInspected = isInvestigate && !locked && inspectedDay === dNum && !isInvestigateTarget;

          let tileCls = isInvestigate
            ? 'border-[#E6DAC4] bg-[#FFFDF9] text-[#29231F] hover:border-[#8F5B1F]/60 hover:bg-[#FAF4E8] cursor-pointer'
            : 'border-[#E2D4BA] bg-[#FFFDF9] text-[#29231F] hover:border-[#8F2028] hover:bg-[#FFF6E6] cursor-pointer';

          if (isLockedTarget) {
            tileCls =
              'border-[#1E5C4E] bg-[#1E5C4E] text-[#FAF4E8] shadow-md ring-2 ring-[#E5C17B]';
          } else if (isSelected) {
            tileCls =
              'border-[#8F2028] bg-[#8F2028] text-[#FAF4E8] shadow-md ring-2 ring-[#E5C17B] cursor-pointer';
          } else if (isInvestigateTarget) {
            tileCls =
              'border-[#8F2028] bg-[#FFF0D4] text-[#4E1A16] shadow-sm ring-2 ring-[#D5A34A] cursor-pointer';
          } else if (isTodayAnchor) {
            tileCls =
              'border-[#C98B3B] bg-[#FFF5DE] text-[#5C360F] ring-1 ring-[#D5A34A]/60 cursor-pointer';
          } else if (isInspected) {
            tileCls =
              'border-[#4D6DA8] bg-[#EDF2FA] text-[#1A2947] cursor-pointer';
          } else if (isHintGlow) {
            tileCls =
              'border-[#D5A34A] bg-[#FFF7DF] text-[#29231F] ring-2 ring-[#D5A34A] cursor-pointer';
          } else if (locked) {
            tileCls = 'border-[#EFE6D4] bg-[#FAF7F0] text-[#29231F]/40';
          }

          // Never expose the weekday inside aria-label while an investigate task is unsolved
          const ariaParts = [`${monthName} ${dNum}, ${year}`];
          if (isInvestigateTarget) ariaParts.push('highlighted target date');
          if (isTodayAnchor) ariaParts.push('Today');
          if (isLockedTarget) ariaParts.push('confirmed target date');

          return (
            <button
              key={dNum}
              type="button"
              disabled={locked}
              aria-pressed={isInvestigate ? isInspected || isInvestigateTarget : isSelected}
              aria-label={ariaParts.join(' — ')}
              onClick={() => {
                if (locked || !onDayClick) return;
                playChime('select', muted);
                onDayClick(dNum);
              }}
              className={`relative flex min-h-[50px] flex-col items-center justify-center rounded-xl border-2 px-1 py-1 text-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8F2028] disabled:cursor-default sm:min-h-[56px] ${tileCls}`}
            >
              <span className="text-sm font-bold leading-none tabular-nums sm:text-base">
                {dNum}
              </span>

              {isLockedTarget && (
                <span className="mt-0.5 inline-flex items-center gap-0.5 text-[9px] font-bold text-[#F3D89A]">
                  <Check className="h-3 w-3" />
                  <span>Pinned</span>
                </span>
              )}

              {isSelected && !isLockedTarget && (
                <span className="mt-0.5 inline-flex items-center gap-0.5 text-[9px] font-bold text-[#F3D89A]">
                  <Check className="h-3 w-3" />
                  <span>Picked</span>
                </span>
              )}

              {isInvestigateTarget && (
                targetLabelZh && targetLabelPy ? (
                  <span className="mt-0.5 inline-flex flex-col items-center leading-none">
                    <span className="font-chinese text-[9px] font-bold text-[#8F2028]">
                      {targetLabelZh}
                    </span>
                    <span className="text-[8px] text-[#7A3B1E]">{targetLabelPy}</span>
                  </span>
                ) : (
                  <span className="mt-0.5 text-[9px] font-bold text-[#8F2028]">
                    {targetLabelEn}
                  </span>
                )
              )}

              {isTodayAnchor && (
                <span className="mt-0.5 inline-flex flex-col items-center leading-none">
                  <span className="font-chinese text-[9px] font-bold text-[#5C360F]">
                    今天
                  </span>
                  <span className="text-[8px] text-[#8A4E16]">jīntiān</span>
                </span>
              )}
            </button>
          );
        })}
      </div>

      {footerSlot}
    </div>
  );
};

interface CalendarPinStageProps {
  task: TimeEraTask;
  muted: boolean;
  locked: boolean;
  selectedYear: number | null;
  selectedMonth: number | null;
  selectedDay: number | null;
  activeStep: CalendarStageStep;
  wrongFields: CalendarDateField[];
  confirmedFields: CalendarDateField[];
  showHint: boolean;
  onChangeStep: (step: CalendarStageStep) => void;
  onSelectYear: (year: number) => void;
  onSelectMonth: (month: number) => void;
  onSelectDay: (day: number) => void;
  onConfirmDate: () => void;
}

const MIN_YEAR = 1990;
const MAX_YEAR = 2040;
const YEAR_WINDOW_SIZE = 6;

function computeInitialWindowStart(targetYear: number): number {
  const start = targetYear - 2;
  return Math.max(MIN_YEAR, Math.min(MAX_YEAR - YEAR_WINDOW_SIZE + 1, start));
}

export const CalendarPinStage: React.FC<CalendarPinStageProps> = ({
  task,
  muted,
  locked,
  selectedYear,
  selectedMonth,
  selectedDay,
  activeStep,
  wrongFields,
  confirmedFields,
  showHint,
  onChangeStep,
  onSelectYear,
  onSelectMonth,
  onSelectDay,
  onConfirmDate,
}) => {
  const targetYear = task.targetYear ?? task.year;
  const targetMonth = task.targetMonth ?? task.month;
  const targetDay = task.calendar?.targetDay ?? task.targetDay ?? task.day;
  const isShiftPin = task.day !== targetDay;
  const targetMonthName = MONTH_NAMES_EN[targetMonth] ?? `Month ${targetMonth}`;

  const [windowStart, setWindowStart] = useState<number>(() =>
    computeInitialWindowStart(targetYear)
  );

  // Reset year window cleanly when advancing to a new calendar task
  useEffect(() => {
    setWindowStart(computeInitialWindowStart(targetYear));
  }, [task.id, targetYear]);

  // Display target calendar when locked so student sees exact pinned location
  const displayYear = locked ? targetYear : selectedYear;
  const displayMonth = locked ? targetMonth : selectedMonth;
  const displayDay = locked ? targetDay : selectedDay;

  const displayedDaysInMonth =
    displayYear !== null && displayMonth !== null
      ? getDaysInMonth(displayYear, displayMonth)
      : 31;
  const displayedFirstWeekdaySun0 =
    displayYear !== null && displayMonth !== null
      ? getWeekdaySun0(displayYear, displayMonth, 1)
      : 0;
  const assembledWeekdaySun0 =
    displayYear !== null && displayMonth !== null && displayDay !== null && displayDay <= displayedDaysInMonth
      ? getWeekdaySun0(displayYear, displayMonth, displayDay)
      : null;

  const assembledYearObj = displayYear !== null ? yearToZh(displayYear) : null;
  const assembledMonthObj = displayMonth !== null ? intToZh(displayMonth) : null;
  const assembledDayObj = displayDay !== null ? intToZh(displayDay) : null;
  const assembledWeekdayMeta =
    assembledWeekdaySun0 !== null ? WEEKDAY_INFO[assembledWeekdaySun0] : null;

  const yearChoices = Array.from(
    { length: YEAR_WINDOW_SIZE },
    (_, i) => windowStart + i
  ).filter((y) => y >= MIN_YEAR && y <= MAX_YEAR);

  const canConfirm =
    !locked &&
    selectedYear !== null &&
    selectedMonth !== null &&
    selectedDay !== null &&
    selectedDay <= getDaysInMonth(selectedYear, selectedMonth);

  const steps: Array<{
    key: CalendarStageStep;
    number: string;
    labelEn: string;
    labelZh: string;
    labelPy: string;
    valueText: string | null;
    isWrong: boolean;
    isRight: boolean;
  }> = [
    {
      key: 'year',
      number: '1',
      labelEn: 'Year',
      labelZh: '年',
      labelPy: 'nián',
      valueText: selectedYear !== null ? String(selectedYear) : null,
      isWrong: !locked && wrongFields.includes('year'),
      isRight: locked || (!wrongFields.includes('year') && confirmedFields.includes('year')),
    },
    {
      key: 'month',
      number: '2',
      labelEn: 'Month',
      labelZh: '月',
      labelPy: 'yuè',
      valueText:
        selectedMonth !== null ? MONTH_NAMES_EN[selectedMonth] ?? `M${selectedMonth}` : null,
      isWrong: !locked && wrongFields.includes('month'),
      isRight: locked || (!wrongFields.includes('month') && confirmedFields.includes('month')),
    },
    {
      key: 'day',
      number: '3',
      labelEn: 'Day',
      labelZh: '日',
      labelPy: 'rì',
      valueText: selectedDay !== null ? `Day ${selectedDay}` : null,
      isWrong: !locked && wrongFields.includes('day'),
      isRight: locked || (!wrongFields.includes('day') && confirmedFields.includes('day')),
    },
  ];

  const effectiveStep: CalendarStageStep = locked ? 'day' : activeStep;

  return (
    <div className="space-y-4">
      {/* Clue Note Card */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D9C7A3] bg-[#FFFDF8] px-4 py-3.5 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FFF3DC] text-[#8A4E16]">
            <MapPin className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <span className="block text-[11px] font-semibold tracking-wide text-[#8F5B1F]">
              {isShiftPin ? 'Friend’s Calendar Note' : 'Date Card Clue'}
            </span>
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
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#D5A34A]/60 bg-[#FAF4E8] px-3.5 py-2 text-xs font-semibold text-[#5C3D18] transition-colors hover:bg-[#F3E5C8] whitespace-nowrap shrink-0"
        >
          <Volume2 className="h-4 w-4" />
          <span>Listen</span>
        </button>
      </div>

      {/* Interactive 3-Stage Calendar Shell */}
      <div className="overflow-hidden rounded-2xl border border-[#CBB286] bg-[#FFFDF7] shadow-md">
        {/* Top Binding Header + Progression Bar: Year -> Month -> Day */}
        <div className="bg-[#8F2028] px-4 py-4 text-[#F8EFE0] sm:px-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CalendarIcon className="h-4 w-4 text-[#F3D89A]" />
              <span className="text-xs font-bold tracking-wide text-[#FFF8EB]">
                Interactive Date Calendar
              </span>
            </div>
            <span className="text-[11px] text-[#F1D8A8]">
              Written date uses{' '}
              <span className="inline-flex flex-col items-center leading-none align-middle px-0.5">
                <span className="font-chinese font-bold text-[#FFF8EB]">日</span>
                <span className="text-[9px] text-[#F3D89A]">rì</span>
              </span>{' '}
              (day)
            </span>
          </div>

          <div className="grid grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-1.5 sm:gap-2.5">
            {steps.map((step, idx) => {
              const isCurrent = effectiveStep === step.key;
              const canJump =
                !locked &&
                (step.key === 'year' ||
                  step.key === 'month' ||
                  (step.key === 'day' && selectedYear !== null && selectedMonth !== null));

              let stepCls = 'border-[#E5C17B]/35 bg-[#6E171E]/85 text-[#F5E9D3]';
              if (step.isRight) {
                stepCls = 'border-[#8AD7BE] bg-[#1E5C4E] text-[#FAF4E8]';
              } else if (step.isWrong) {
                stepCls = 'border-[#FFD0C7] bg-[#B83B32] text-white';
              } else if (isCurrent) {
                stepCls = 'border-[#F3D89A] bg-[#FFFDF7] text-[#29231F] shadow-sm';
              } else if (step.valueText) {
                stepCls = 'border-[#F3D89A]/70 bg-[#5C1318] text-[#FAF4E8]';
              }

              return (
                <React.Fragment key={step.key}>
                  <button
                    type="button"
                    disabled={!canJump}
                    onClick={() => {
                      if (!canJump) return;
                      playChime('select', muted);
                      onChangeStep(step.key);
                    }}
                    className={`flex min-h-[56px] flex-col items-center justify-center rounded-xl border-2 px-2 py-1.5 text-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F3D89A] disabled:cursor-default ${
                      canJump ? 'cursor-pointer hover:brightness-105' : 'opacity-70'
                    } ${stepCls}`}
                  >
                    <div className="flex items-center gap-1 text-[10px] font-bold">
                      <span>{step.number}. {step.labelEn}</span>
                      {step.isRight && <Check className="h-3 w-3 shrink-0" />}
                      {step.isWrong && <AlertCircle className="h-3 w-3 shrink-0" />}
                    </div>
                    {step.valueText ? (
                      <span className="mt-0.5 text-xs font-bold tabular-nums leading-tight sm:text-sm">
                        {step.valueText}
                      </span>
                    ) : (
                      <span
                        className={`mt-0.5 inline-flex items-baseline gap-1 text-[11px] opacity-80`}
                      >
                        <span className="font-chinese">{step.labelZh}</span>
                        <span className="text-[9px]">{step.labelPy}</span>
                      </span>
                    )}
                  </button>

                  {idx < steps.length - 1 && (
                    <ArrowRight
                      className="h-3.5 w-3.5 shrink-0 text-[#F3D89A]/80 sm:h-4 sm:w-4"
                      aria-hidden="true"
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* Stage Body */}
        <div className="p-4 sm:p-5">
          {/* STAGE 1 — SELECT YEAR */}
          {effectiveStep === 'year' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-[#29231F]">
                    Step 1 — Select the Year
                  </p>
                  <p className="text-xs text-[#6B5A47]">
                    Browse with the arrows, then tap the right year card.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={windowStart <= MIN_YEAR}
                    onClick={() => {
                      playChime('select', muted);
                      setWindowStart((s) => Math.max(MIN_YEAR, s - YEAR_WINDOW_SIZE));
                    }}
                    aria-label="Show earlier years"
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[#D5A34A]/60 bg-[#FAF4E8] px-3 py-1.5 text-xs font-semibold text-[#5C3D18] hover:bg-[#F3E5C8] disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span className="hidden sm:inline">Earlier</span>
                  </button>
                  <button
                    type="button"
                    disabled={windowStart + YEAR_WINDOW_SIZE - 1 >= MAX_YEAR}
                    onClick={() => {
                      playChime('select', muted);
                      setWindowStart((s) =>
                        Math.min(MAX_YEAR - YEAR_WINDOW_SIZE + 1, s + YEAR_WINDOW_SIZE)
                      );
                    }}
                    aria-label="Show later years"
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[#D5A34A]/60 bg-[#FAF4E8] px-3 py-1.5 text-xs font-semibold text-[#5C3D18] hover:bg-[#F3E5C8] disabled:opacity-40"
                  >
                    <span className="hidden sm:inline">Later</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {yearChoices.map((yr) => {
                  const yZh = yearToZh(yr);
                  const isSelected = selectedYear === yr;
                  const leap = isLeapYear(yr);
                  const isHintGlow = showHint && yr === targetYear;

                  let cls =
                    'border-[#E2D4BA] bg-white text-[#29231F] hover:border-[#8F2028] hover:bg-[#FFF7E8] hover:-translate-y-0.5';
                  if (isSelected) {
                    cls =
                      'border-[#8F2028] bg-[#8F2028] text-[#FAF4E8] shadow-md ring-2 ring-[#E5C17B]';
                  } else if (isHintGlow) {
                    cls = 'border-[#D5A34A] bg-[#FFF7DF] text-[#29231F] ring-2 ring-[#D5A34A]';
                  }

                  return (
                    <button
                      key={yr}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => {
                        playChime('select', muted);
                        onSelectYear(yr);
                      }}
                      className={`flex min-h-[82px] flex-col items-center justify-center gap-1 rounded-xl border-2 px-3 py-3 text-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8F2028] cursor-pointer ${cls}`}
                    >
                      <span className="text-xl font-bold tabular-nums leading-none">
                        {yr}
                      </span>
                      <ChineseText
                        zh={yZh.zh}
                        pinyin={yZh.pinyin}
                        size="xs"
                        tone={isSelected ? 'light' : 'dark'}
                        align="center"
                      />
                      {leap && (
                        <span
                          className={`text-[10px] font-semibold ${
                            isSelected ? 'text-[#F3D89A]' : 'text-[#8A4E16]'
                          }`}
                        >
                          Leap year (366 days)
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {selectedYear !== null && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      playChime('select', muted);
                      onChangeStep('month');
                    }}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#1E5C4E] px-5 py-2 text-xs font-bold text-[#FAF4E8] hover:bg-[#27705F]"
                  >
                    <span>Next: Choose Month</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* STAGE 2 — SELECT MONTH */}
          {effectiveStep === 'month' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-[#29231F]">
                    Step 2 — Select the Month
                    {selectedYear !== null ? ` in ${selectedYear}` : ''}
                  </p>
                  <p className="text-xs text-[#6B5A47]">
                    Choose from all 12 months below.
                    {selectedYear !== null && isLeapYear(selectedYear)
                      ? ` ${selectedYear} is a leap year — February has 29 days!`
                      : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playChime('select', muted);
                    onChangeStep('year');
                  }}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[#D5A34A]/60 bg-[#FAF4E8] px-3 py-1.5 text-xs font-semibold text-[#5C3D18] hover:bg-[#F3E5C8]"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>Change Year</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
                {Array.from({ length: 12 }, (_, i) => i + 1).map((mNum) => {
                  const mZh = intToZh(mNum);
                  const mName = MONTH_NAMES_EN[mNum] ?? `Month ${mNum}`;
                  const daysCount = getDaysInMonth(selectedYear ?? targetYear, mNum);
                  const isSelected = selectedMonth === mNum;
                  const isHintGlow = showHint && mNum === targetMonth;

                  let cls =
                    'border-[#E2D4BA] bg-white text-[#29231F] hover:border-[#8F2028] hover:bg-[#FFF7E8] hover:-translate-y-0.5';
                  if (isSelected) {
                    cls =
                      'border-[#8F2028] bg-[#8F2028] text-[#FAF4E8] shadow-md ring-2 ring-[#E5C17B]';
                  } else if (isHintGlow) {
                    cls = 'border-[#D5A34A] bg-[#FFF7DF] text-[#29231F] ring-2 ring-[#D5A34A]';
                  }

                  return (
                    <button
                      key={mNum}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => {
                        playChime('select', muted);
                        onSelectMonth(mNum);
                      }}
                      className={`flex min-h-[82px] flex-col items-center justify-center gap-1 rounded-xl border-2 px-2.5 py-2.5 text-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8F2028] cursor-pointer ${cls}`}
                    >
                      <span
                        className={`text-xs font-bold ${
                          isSelected ? 'text-[#F3D89A]' : 'text-[#7A4B1E]'
                        }`}
                      >
                        {mName}
                      </span>
                      <ChineseText
                        zh={`${mZh.zh}月`}
                        pinyin={`${mZh.pinyin} yuè`}
                        size="sm"
                        tone={isSelected ? 'light' : 'dark'}
                        align="center"
                      />
                      <span
                        className={`text-[10px] tabular-nums ${
                          isSelected ? 'text-[#F5E9D3]' : 'text-[#6B5A47]'
                        }`}
                      >
                        {daysCount} days{mNum === 2 && daysCount === 29 ? ' (leap)' : ''}
                      </span>
                    </button>
                  );
                })}
              </div>

              {selectedYear !== null && selectedMonth !== null && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      playChime('select', muted);
                      onChangeStep('day');
                    }}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#1E5C4E] px-5 py-2 text-xs font-bold text-[#FAF4E8] hover:bg-[#27705F]"
                  >
                    <span>Next: Choose Day</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* STAGE 3 — SELECT DAY (Real Gregorian Calendar Grid) */}
          {effectiveStep === 'day' && displayYear !== null && displayMonth !== null && (
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-[#29231F] tabular-nums">
                    {MONTH_NAMES_EN[displayMonth]} {displayYear}
                    {displayMonth === 2 && isLeapYear(displayYear)
                      ? ' · Leap Year February (29 days)'
                      : ` · ${displayedDaysInMonth} days`}
                  </p>
                  <p className="text-xs text-[#6B5A47]">
                    {locked
                      ? `Pinned exact date: ${targetMonthName} ${targetDay}, ${targetYear}.`
                      : isShiftPin && displayYear === task.year && displayMonth === task.month
                      ? 'Start at Today, then tap tomorrow’s day square.'
                      : 'Tap the exact day square, then press Confirm Date.'}
                  </p>
                </div>
                {!locked && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        playChime('select', muted);
                        onChangeStep('year');
                      }}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[#D5A34A]/60 bg-[#FAF4E8] px-2.5 py-1 text-xs font-semibold text-[#5C3D18] hover:bg-[#F3E5C8]"
                    >
                      <span>Year</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playChime('select', muted);
                        onChangeStep('month');
                      }}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[#D5A34A]/60 bg-[#FAF4E8] px-2.5 py-1 text-xs font-semibold text-[#5C3D18] hover:bg-[#F3E5C8]"
                    >
                      <span>Month</span>
                    </button>
                  </div>
                )}
              </div>

              <GregorianMonthGrid
                year={displayYear}
                month={displayMonth}
                mode="pick"
                locked={locked}
                muted={muted}
                selectedDay={selectedDay}
                targetDay={locked ? targetDay : null}
                anchorDay={
                  isShiftPin && displayYear === task.year && displayMonth === task.month
                    ? task.day
                    : null
                }
                hintDay={
                  showHint &&
                  !locked &&
                  displayYear === targetYear &&
                  displayMonth === targetMonth
                    ? targetDay
                    : null
                }
                onDayClick={onSelectDay}
                footerSlot={
                  isShiftPin && displayYear === task.year && displayMonth === task.month ? (
                    <div className="flex flex-wrap items-center justify-center gap-2.5 border-t border-[#E5D7BC] bg-[#FAF4E8] px-4 py-2 text-[11px] text-[#5C4426]">
                      <span className="inline-flex items-center gap-1.5 font-semibold">
                        <span className="inline-block h-3 w-3 rounded border border-[#C98B3B] bg-[#FFF2D4]" />
                        <span>
                          Today: {MONTH_NAMES_EN[task.month]} {task.day}
                        </span>
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-[#8F5B1F]" aria-hidden="true" />
                      <span className="inline-flex items-center gap-1">
                        <span>
                          Move <strong>+1 day</strong> forward for
                        </span>
                        <span className="inline-flex flex-col items-center px-0.5 leading-none">
                          <span className="font-chinese text-xs font-bold text-[#29231F]">
                            明天
                          </span>
                          <span className="text-[9px] text-[#8F5B1F]">míngtiān</span>
                        </span>
                      </span>
                    </div>
                  ) : undefined
                }
              />
            </div>
          )}
        </div>

        {/* Persistent Assembled Date Bar + Confirm Date Button */}
        <div className="flex flex-col gap-3 border-t border-[#E5D7BC] bg-[#FAF4E8] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="min-w-0 space-y-1">
            <span className="block text-[11px] font-bold text-[#7A4B1E]">
              {locked ? 'Confirmed Calendar Date:' : 'Your Selected Date:'}
            </span>
            {assembledYearObj && assembledMonthObj && assembledDayObj ? (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <ChineseText
                  zh={`${assembledYearObj.zh}${assembledMonthObj.zh}月${assembledDayObj.zh}日`}
                  pinyin={`${assembledYearObj.pinyin} ${assembledMonthObj.pinyin} yuè ${assembledDayObj.pinyin} rì`}
                  size="sm"
                  tone="dark"
                  align="left"
                />
                {assembledWeekdayMeta && (
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#4A3D31]">
                    <span className="text-[#8F5B1F]">·</span>
                    <span>
                      {assembledWeekdayMeta.en}
                    </span>
                    <span className="inline-flex flex-col items-center leading-none">
                      <span className="font-chinese text-xs font-semibold text-[#1E5C4E]">
                        {assembledWeekdayMeta.zh}
                      </span>
                      <span className="text-[9px] text-[#1E5C4E]">
                        {assembledWeekdayMeta.pinyin}
                      </span>
                    </span>
                  </span>
                )}
              </div>
            ) : (
              <p className="text-xs text-[#6B5A47]">
                {displayYear === null
                  ? 'Select a Year → Month → Day to build your date.'
                  : displayMonth === null
                  ? `${displayYear} selected — now choose a Month and Day.`
                  : `${MONTH_NAMES_EN[displayMonth]} ${displayYear} selected — now choose a Day.`}
              </p>
            )}
          </div>

          {!locked && (
            <button
              type="button"
              disabled={!canConfirm}
              onClick={onConfirmDate}
              className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#8F2028] px-6 py-2.5 text-sm font-bold text-[#FAF4E8] shadow-sm transition-all hover:bg-[#A92831] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C17B]"
            >
              <Check className="h-4 w-4 text-[#F3D89A]" />
              <span>{wrongFields.length > 0 ? 'Confirm Updated Date' : 'Confirm Date'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
