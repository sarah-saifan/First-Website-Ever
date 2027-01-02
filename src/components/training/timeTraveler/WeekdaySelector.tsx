import React from 'react';
import { Check, Volume2, X } from 'lucide-react';
import { playChime, speakMandarin } from '../../../utils/audio';
import { ChineseText } from '../../ChineseText';
import { WEEKDAY_INFO } from './timeTravelerConfig';

interface WeekdaySelectorProps {
  muted: boolean;
  locked: boolean;
  correctWeekdaySun0: number;
  selectedWeekday: number | null;
  wrongWeekdays: number[];
  onSelectWeekday: (sun0: number) => void;
  onConfirm: () => void;
  accentTone?: 'warm' | 'jade';
}

export const WeekdaySelector: React.FC<WeekdaySelectorProps> = ({
  muted,
  locked,
  correctWeekdaySun0,
  selectedWeekday,
  wrongWeekdays,
  onSelectWeekday,
  onConfirm,
  accentTone = 'warm',
}) => {
  const selectedMeta =
    selectedWeekday !== null ? WEEKDAY_INFO.find((w) => w.sun0 === selectedWeekday) : undefined;
  const correctMeta = WEEKDAY_INFO.find((w) => w.sun0 === correctWeekdaySun0);

  const selectedBorder = accentTone === 'jade' ? 'border-[#1E5C4E]' : 'border-[#8F2028]';
  const selectedBg = accentTone === 'jade' ? 'bg-[#1E5C4E]' : 'bg-[#8F2028]';
  const hoverBorder =
    accentTone === 'jade'
      ? 'hover:border-[#1E5C4E] hover:bg-[#F2FAF7]'
      : 'hover:border-[#8F2028] hover:bg-[#FFF7E8]';
  const focusRing =
    accentTone === 'jade' ? 'focus-visible:ring-[#1E5C4E]' : 'focus-visible:ring-[#8F2028]';
  const baseBorder = accentTone === 'jade' ? 'border-[#CBE0D9]' : 'border-[#DFD2B8]';

  // Display Monday → Sunday or Sunday → Saturday? Standard Gregorian calendar headers in this app use Sun → Sat (0..6).
  // Showing Sun (星期日) through Sat (星期六) keeps visual alignment identical with the calendar headers.
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-bold text-[#3A3028]">
          Choose a weekday (all 7 days):
        </span>
        <span className="text-[#6B5A47]">
          Focus:{' '}
          <span className="inline-flex flex-col items-center leading-none align-middle px-0.5">
            <span className="font-chinese font-bold text-[#29231F]">星期</span>
            <span className="text-[9px] text-[#8F5B1F]">xīngqī</span>
          </span>{' '}
          (weekday)
        </span>
      </div>

      {/* All 7 Weekdays — full-card clickable buttons */}
      <div
        role="group"
        aria-label="Select a day of the week"
        className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7"
      >
        {WEEKDAY_INFO.map((wd) => {
          const isCorrect = wd.sun0 === correctWeekdaySun0;
          const isSelected = selectedWeekday === wd.sun0;
          const wasWrong = wrongWeekdays.includes(wd.sun0);

          let cardCls = `${baseBorder} bg-white text-[#29231F] ${hoverBorder} hover:-translate-y-0.5 cursor-pointer`;
          let textTone: 'dark' | 'light' = 'dark';

          if (locked) {
            if (isCorrect) {
              cardCls = 'border-[#1E5C4E] bg-[#1E5C4E] text-[#FAF4E8] shadow-md ring-2 ring-[#E5C17B]';
              textTone = 'light';
            } else if (wasWrong || (isSelected && !isCorrect)) {
              cardCls = 'border-[#C97B6E] bg-[#FBECE8] text-[#8F2028] opacity-85';
            } else {
              cardCls = 'border-[#EAE0CE] bg-[#FAF7F0] text-[#29231F]/45 opacity-60';
            }
          } else if (wasWrong) {
            cardCls = 'border-[#C97B6E] bg-[#FBECE8] text-[#8F2028] opacity-75 cursor-not-allowed';
          } else if (isSelected) {
            cardCls = `${selectedBorder} ${selectedBg} text-[#FAF4E8] shadow-md ring-2 ring-[#E5C17B] -translate-y-0.5 cursor-pointer`;
            textTone = 'light';
          }

          return (
            <button
              key={wd.sun0}
              type="button"
              disabled={locked || wasWrong}
              aria-pressed={isSelected}
              aria-label={`${wd.en}, ${wd.zh} (${wd.pinyin})${wasWrong ? ' — already tried' : ''}`}
              onClick={() => {
                if (locked || wasWrong) return;
                playChime('select', muted);
                onSelectWeekday(wd.sun0);
              }}
              className={`relative flex min-h-[108px] w-full flex-col items-center justify-between gap-1.5 rounded-xl border-2 px-2 py-3 text-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 ${focusRing} disabled:cursor-not-allowed ${cardCls}`}
            >
              <span
                className={`text-[11px] font-bold tracking-wide ${
                  textTone === 'light' ? 'text-[#F3D89A]' : 'text-[#7A4B1E]'
                }`}
              >
                {wd.en}
              </span>

              <ChineseText
                zh={wd.zh}
                pinyin={wd.pinyin}
                size="sm"
                tone={textTone}
                align="center"
              />

              {wd.sun0 === 0 ? (
                <span
                  className={`inline-flex flex-col items-center leading-none text-[9px] ${
                    textTone === 'light' ? 'text-[#E9DFC9]' : 'text-[#6B5A47]'
                  }`}
                >
                  <span className="font-chinese">also 星期天</span>
                  <span>xīngqītiān</span>
                </span>
              ) : (
                <span className="h-[18px]" aria-hidden="true" />
              )}

              {/* Selection / Validation Status Indicator */}
              {locked && isCorrect && (
                <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#F3D89A] text-[#1E5C4E]">
                  <Check className="h-3 w-3 stroke-[3]" />
                </span>
              )}
              {!locked && isSelected && !wasWrong && (
                <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#F3D89A] text-[#29231F]">
                  <Check className="h-3 w-3 stroke-[3]" />
                </span>
              )}
              {wasWrong && !(locked && isCorrect) && (
                <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#A63A32] text-white">
                  <X className="h-3 w-3 stroke-[3]" />
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Selected Weekday Summary & Explicit Confirm Action */}
      {!locked && (
        <div className="flex flex-col gap-3 rounded-xl border border-[#DFD2B8] bg-[#FAF6EE] p-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-semibold text-[#5C4426]">Selected weekday:</span>
            {selectedMeta ? (
              <div className="flex items-center gap-2.5 rounded-lg border border-[#D9C7A3] bg-white px-3 py-1.5 shadow-sm">
                <ChineseText
                  zh={selectedMeta.zh}
                  pinyin={selectedMeta.pinyin}
                  en={selectedMeta.en}
                  size="xs"
                  tone="dark"
                  align="left"
                />
                <button
                  type="button"
                  onClick={() => speakMandarin(selectedMeta.zh, muted)}
                  aria-label={`Hear ${selectedMeta.zh}`}
                  className="flex h-8 w-8 items-center justify-center rounded-md border border-[#E5D7BC] bg-[#FAF4E8] text-[#5C3D18] hover:bg-[#F3E5C8]"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <span className="text-xs text-[#8F5B1F]">
                Tap any weekday card above to select it.
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={selectedWeekday === null || wrongWeekdays.includes(selectedWeekday)}
            onClick={onConfirm}
            className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#8F2028] px-6 py-2.5 text-sm font-bold text-[#FAF4E8] shadow-sm transition-all hover:bg-[#A92831] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C17B]"
          >
            <Check className="h-4 w-4 text-[#F3D89A]" />
            <span>Confirm Weekday</span>
          </button>
        </div>
      )}

      {/* Subtle confirmation summary when locked */}
      {locked && correctMeta && (
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#4A3D31]">
          <span className="font-semibold">Correct weekday:</span>
          <span className="font-bold text-[#1E5C4E]">{correctMeta.en}</span>
          <span aria-hidden="true">·</span>
          <ChineseText
            zh={correctMeta.zh}
            pinyin={correctMeta.pinyin}
            size="xs"
            tone="dark"
            align="left"
          />
        </div>
      )}
    </div>
  );
};
