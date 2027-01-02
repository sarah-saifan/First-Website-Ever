import React from 'react';
import { AlertCircle, Check, Lock, Sparkles } from 'lucide-react';
import { TimeEraTask, TrainingOption } from '../../../data/trainingWorldTypes';
import { playChime } from '../../../utils/audio';
import { ChineseText } from '../../ChineseText';

interface TemporalDialMachineProps {
  task: TimeEraTask;
  muted: boolean;
  locked: boolean;
  dialYear: string;
  dialMonth: string;
  dialDay: string;
  dialWeek: string;
  wrongFields: Array<'year' | 'month' | 'day' | 'weekday'>;
  onChangeYear: (id: string) => void;
  onChangeMonth: (id: string) => void;
  onChangeDay: (id: string) => void;
  onChangeWeek: (id: string) => void;
  onSubmit: () => void;
}

export const TemporalDialMachine: React.FC<TemporalDialMachineProps> = ({
  task,
  muted,
  locked,
  dialYear,
  dialMonth,
  dialDay,
  dialWeek,
  wrongFields,
  onChangeYear,
  onChangeMonth,
  onChangeDay,
  onChangeWeek,
  onSubmit,
}) => {
  const bt = task.buildTiles;
  if (!bt) return null;

  const findOpt = (opts: TrainingOption[], id: string) => opts.find((o) => o.id === id);
  const selectedYear = findOpt(bt.yearOptions, dialYear);
  const selectedMonth = findOpt(bt.monthOptions, dialMonth);
  const selectedDay = findOpt(bt.dayOptions, dialDay);
  const selectedWeek = findOpt(bt.weekdayOptions, dialWeek);

  const slots: Array<{
    key: 'year' | 'month' | 'day' | 'weekday';
    step: string;
    labelEn: string;
    labelZh: string;
    labelPy: string;
    opts: TrainingOption[];
    val: string;
    selected?: TrainingOption;
    correctId: string;
    onPick: (id: string) => void;
  }> = [
    {
      key: 'year',
      step: '1',
      labelEn: 'Year',
      labelZh: '年',
      labelPy: 'nián',
      opts: bt.yearOptions,
      val: dialYear,
      selected: selectedYear,
      correctId: bt.correctYearId,
      onPick: onChangeYear,
    },
    {
      key: 'month',
      step: '2',
      labelEn: 'Month',
      labelZh: '月',
      labelPy: 'yuè',
      opts: bt.monthOptions,
      val: dialMonth,
      selected: selectedMonth,
      correctId: bt.correctMonthId,
      onPick: onChangeMonth,
    },
    {
      key: 'day',
      step: '3',
      labelEn: 'Day',
      labelZh: '日',
      labelPy: 'rì',
      opts: bt.dayOptions,
      val: dialDay,
      selected: selectedDay,
      correctId: bt.correctDayId,
      onPick: onChangeDay,
    },
    {
      key: 'weekday',
      step: '4',
      labelEn: 'Weekday',
      labelZh: '星期',
      labelPy: 'xīngqī',
      opts: bt.weekdayOptions,
      val: dialWeek,
      selected: selectedWeek,
      correctId: bt.correctWeekdayId,
      onPick: onChangeWeek,
    },
  ];

  const allPicked = Boolean(dialYear && dialMonth && dialDay && dialWeek);

  return (
    <div className="space-y-4">
      {/* Live Assembled Time-Travel Ticket Readout */}
      <div className="overflow-hidden rounded-2xl border border-[#C99B4E] bg-[#16282A] p-4 text-[#F8EFE0] shadow-md sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-[#F0C975]">
            Your Time Machine Date Ticket
          </span>
          <span className="text-[#C8D8D4] tabular-nums">
            Target: {task.answerEn}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {slots.map((slot) => {
            const isFieldWrong = wrongFields.includes(slot.key);
            const isFieldLockedRight =
              (locked && slot.val === slot.correctId) ||
              (wrongFields.length > 0 && !isFieldWrong && slot.val === slot.correctId);

            let ticketCls = 'border-[#D5A34A]/35 bg-[#1E3538]/85';
            if (isFieldLockedRight) ticketCls = 'border-[#65C3A6] bg-[#1C473C]';
            else if (isFieldWrong) ticketCls = 'border-[#E6887B] bg-[#4C2320]';
            else if (slot.selected) ticketCls = 'border-[#E5C17B] bg-[#223C40]';

            return (
              <div
                key={slot.key}
                className={`flex min-h-[76px] flex-col items-center justify-center rounded-xl border px-2.5 py-2 text-center transition-colors ${ticketCls}`}
              >
                <span className="mb-1 text-[10px] font-medium text-[#E5C17B]/90">
                  {slot.step}. {slot.labelEn}
                </span>
                {slot.selected ? (
                  <ChineseText
                    zh={slot.selected.zh}
                    pinyin={slot.selected.pinyin}
                    size="sm"
                    tone="light"
                    align="center"
                  />
                ) : (
                  <div className="flex flex-col items-center opacity-55">
                    <span className="font-chinese text-sm text-[#F1E5CC]">? {slot.labelZh}</span>
                    <span className="text-[10px] text-[#E5C17B]">{slot.labelPy}</span>
                  </div>
                )}

                {isFieldWrong && (
                  <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-[#FFC7C0]">
                    <AlertCircle className="h-3 w-3" />
                    <span>Check</span>
                  </span>
                )}
                {isFieldLockedRight && (
                  <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-[#A3F0D5]">
                    <Check className="h-3 w-3" />
                    <span>Right</span>
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Brass Dial Selector Controls */}
      <div className="space-y-4 rounded-2xl border border-[#D9C7A3] bg-[#FFFDF7] p-4 shadow-sm sm:p-5">
        {slots.map((slot) => {
          const isFieldWrong = wrongFields.includes(slot.key);
          const isFieldConfirmed =
            !locked &&
            wrongFields.length > 0 &&
            !isFieldWrong &&
            slot.val === slot.correctId;

          return (
            <div key={slot.key} className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#F3E5C8] text-xs font-bold text-[#7A4B1E] tabular-nums">
                    {slot.step}
                  </span>
                  <span className="text-xs font-bold text-[#29231F]">{slot.labelEn}</span>
                  <span className="inline-flex flex-col items-center leading-none">
                    <span className="font-chinese text-xs font-semibold text-[#5C360F]">
                      {slot.labelZh}
                    </span>
                    <span className="text-[9px] text-[#8F5B1F]">{slot.labelPy}</span>
                  </span>
                </div>

                {isFieldConfirmed && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E5C4E]">
                    <Lock className="h-3 w-3" />
                    <span>Locked right</span>
                  </span>
                )}
                {isFieldWrong && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#A63A32]">
                    <AlertCircle className="h-3 w-3" />
                    <span>Try a different {slot.labelEn.toLowerCase()}</span>
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {slot.opts.map((opt) => {
                  const isSelected = slot.val === opt.id;
                  const isCorrectOpt = opt.id === slot.correctId;
                  let btnCls =
                    'border-[#DFD2B8] bg-[#FAF6EE] text-[#29231F] hover:border-[#8F2028] hover:bg-white';

                  if (locked && isCorrectOpt) {
                    btnCls = 'border-[#1E5C4E] bg-[#1E5C4E] text-[#FAF4E8]';
                  } else if (isFieldConfirmed && isSelected) {
                    btnCls = 'border-[#1E5C4E] bg-[#EAF7F3] text-[#1E5C4E]';
                  } else if (isFieldWrong && isSelected) {
                    btnCls = 'border-[#A63A32] bg-[#FDECEC] text-[#8F2028]';
                  } else if (isSelected) {
                    btnCls = 'border-[#8F2028] bg-[#8F2028] text-[#FAF4E8] shadow-sm';
                  } else if (locked) {
                    btnCls = 'border-[#ECE4D4] bg-[#F8F5EE] opacity-50';
                  }

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={locked || isFieldConfirmed}
                      onClick={() => {
                        playChime('select', muted);
                        slot.onPick(opt.id);
                      }}
                      className={`flex min-h-[54px] items-center justify-center rounded-xl border-2 px-3 py-2 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8F2028] disabled:cursor-default ${btnCls}`}
                    >
                      <ChineseText
                        zh={opt.zh}
                        pinyin={opt.pinyin}
                        size="sm"
                        tone={
                          (locked && isCorrectOpt) || (!isFieldConfirmed && !isFieldWrong && isSelected)
                            ? 'light'
                            : 'dark'
                        }
                        align="center"
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}

        {!locked && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5D7BC] pt-4">
            <p className="text-xs text-[#5C4426]">
              {allPicked
                ? 'Ready! Check your date ticket above, then lock it in.'
                : 'Pick one option in each row (1 to 4).'}
            </p>
            <button
              type="button"
              disabled={!allPicked}
              onClick={onSubmit}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#8F2028] px-6 py-2.5 text-sm font-semibold text-[#FAF4E8] shadow-sm transition-colors hover:bg-[#A92831] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0"
            >
              <Sparkles className="h-4 w-4 text-[#F3D89A]" />
              <span>{wrongFields.length > 0 ? 'Check Updated Date' : 'Lock Date Ticket'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
