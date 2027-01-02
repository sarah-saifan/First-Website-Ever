import React from 'react';
import { Check, Compass, Timer, Volume2 } from 'lucide-react';
import { GameKind } from '../../data/games';

interface GameActivityPreviewProps {
  kind: GameKind;
  compact?: boolean;
}

/**
 * Rounded, child-friendly visual diagrams for each mini-game card and intro screen.
 * Each activity shows its actual mechanic at a glance using canonical Chinese + Pinyin.
 */
export const GameActivityPreview: React.FC<GameActivityPreviewProps> = React.memo(({
  kind,
  compact = false,
}) => {
  const frameClass = compact
    ? 'rounded-2xl border border-[#E5C17B]/35 bg-[#102421]/90 p-2.5'
    : 'rounded-2xl border border-[#D5A34A]/40 bg-[#102421] p-4 shadow-sm';

  switch (kind) {
    case 'word-match':
      return (
        <div className={frameClass} aria-hidden="true">
          <div className="relative grid grid-cols-[1fr_28px_1fr] items-center gap-1">
            <div className="space-y-1.5">
              <div className="rounded-xl border border-[#E5C17B]/65 bg-[#1B3A32] px-2 py-1.5 text-center">
                <p className="font-chinese text-xs font-bold leading-tight text-[#FAF4E8]">
                  今天
                </p>
                <p className="text-[9px] leading-tight text-[#E5C17B]">jīntiān</p>
              </div>
              <div className="rounded-xl border border-[#D5A34A]/30 bg-[#10201E] px-2 py-1.5 text-center opacity-75">
                <p className="font-chinese text-xs font-bold leading-tight text-[#FAF4E8]">
                  休息
                </p>
                <p className="text-[9px] leading-tight text-[#E5C17B]">xiūxi</p>
              </div>
            </div>

            <svg
              viewBox="0 0 28 48"
              className="h-12 w-full overflow-visible"
              fill="none"
            >
              <path
                d="M0 13 C12 13, 16 13, 28 13"
                stroke="#E5C17B"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <circle cx="0" cy="13" r="3" fill="#E5C17B" />
              <circle cx="28" cy="13" r="3" fill="#E5C17B" />
              <path
                d="M0 36 C12 36, 16 36, 28 36"
                stroke="#D5A34A"
                strokeOpacity="0.4"
                strokeWidth="1.5"
                strokeDasharray="3 3"
              />
            </svg>

            <div className="space-y-1.5">
              <div className="rounded-xl border border-[#E5C17B]/65 bg-[#1B3A32] px-2 py-2 text-center">
                <p className="text-[10px] font-semibold leading-tight text-[#FAF4E8]">
                  today
                </p>
              </div>
              <div className="rounded-xl border border-[#D5A34A]/30 bg-[#10201E] px-2 py-2 text-center opacity-75">
                <p className="text-[10px] font-medium leading-tight text-[#FAF4E8]/80">
                  to rest
                </p>
              </div>
            </div>
          </div>
        </div>
      );

    case 'sentence-builder':
      return (
        <div className={frameClass} aria-hidden="true">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <span className="rounded-xl border border-[#D5A34A]/50 bg-[#FAF4E8] px-2 py-1 text-center text-[#29231F]">
                <span className="block font-chinese text-[11px] font-bold leading-tight">
                  做饭
                </span>
                <span className="block text-[8px] leading-tight text-[#8F5B1F]">
                  zuò fàn
                </span>
              </span>
              <span className="text-xs font-bold text-[#E5C17B]">→</span>
              <span className="rounded-xl border border-[#E5C17B] bg-[#1B3A32] px-2 py-1 text-center">
                <span className="block font-chinese text-[11px] font-bold leading-tight text-[#FAF4E8]">
                  我会
                </span>
                <span className="block text-[8px] leading-tight text-[#E5C17B]">
                  wǒ huì
                </span>
              </span>
              <span className="rounded-xl border border-[#E5C17B] bg-[#1B3A32] px-2 py-1 text-center">
                <span className="block font-chinese text-[11px] font-bold leading-tight text-[#FAF4E8]">
                  做饭
                </span>
                <span className="block text-[8px] leading-tight text-[#E5C17B]">
                  zuò fàn
                </span>
              </span>
              <span className="font-chinese text-xs font-bold text-[#E5C17B]">。</span>
            </div>
            <div className="flex items-center justify-center gap-1.5 text-[9px] text-[#E5C17B]/85">
              <span className="rounded-lg border border-dashed border-[#D5A34A]/55 px-2 py-0.5 font-bold">
                1
              </span>
              <span className="rounded-lg border border-dashed border-[#D5A34A]/55 px-2 py-0.5 font-bold">
                2
              </span>
              <span className="rounded-lg border border-dashed border-[#D5A34A]/55 px-2 py-0.5 font-bold">
                3
              </span>
              <span className="ml-1 text-[#FAF4E8]/80">Order tiles</span>
            </div>
          </div>
        </div>
      );

    case 'listening':
      return (
        <div className={frameClass} aria-hidden="true">
          <div className="flex items-center gap-2.5">
            <div className="flex shrink-0 items-center gap-1.5 rounded-xl border border-[#E5C17B]/65 bg-[#8F2028] px-3 py-2.5 text-[#FAF4E8]">
              <Volume2 className="h-4 w-4 text-[#E5C17B]" />
              <div className="flex items-end gap-0.5">
                <span className="h-2 w-0.5 rounded-full bg-[#E5C17B]" />
                <span className="h-3.5 w-0.5 rounded-full bg-[#E5C17B]" />
                <span className="h-2.5 w-0.5 rounded-full bg-[#E5C17B]" />
              </div>
            </div>

            <div className="grid flex-1 grid-cols-2 gap-1.5">
              <div className="flex items-center justify-between rounded-xl border border-[#E5C17B]/75 bg-[#1B3A32] px-2 py-1.5">
                <div>
                  <p className="font-chinese text-[11px] font-bold leading-tight text-[#FAF4E8]">
                    饺子
                  </p>
                  <p className="text-[8px] leading-tight text-[#E5C17B]">jiǎozi</p>
                </div>
                <Check className="h-3.5 w-3.5 text-[#E5C17B]" />
              </div>
              <div className="rounded-xl border border-[#D5A34A]/25 bg-[#10201E] px-2 py-1.5 opacity-75">
                <p className="font-chinese text-[11px] font-bold leading-tight text-[#FAF4E8]">
                  面条儿
                </p>
                <p className="text-[8px] leading-tight text-[#E5C17B]">miàntiáor</p>
              </div>
            </div>
          </div>
        </div>
      );

    case 'memory':
      return (
        <div className={frameClass} aria-hidden="true">
          <div className="grid grid-cols-4 gap-1.5">
            <div className="flex h-12 flex-col items-center justify-center rounded-xl border border-[#E5C17B]/70 bg-[#FAF4E8] px-1 text-[#29231F]">
              <span className="font-chinese text-[11px] font-bold leading-tight">
                包子
              </span>
              <span className="text-[8px] leading-tight text-[#8F5B1F]">bāozi</span>
            </div>
            <div className="flex h-12 flex-col items-center justify-center rounded-xl border border-[#D5A34A]/45 bg-[#1B3A32] text-[#E5C17B]">
              <span className="font-chinese text-xs font-bold leading-tight">词</span>
              <span className="text-[8px] leading-tight text-[#E5C17B]/80">cí</span>
            </div>
            <div className="flex h-12 items-center justify-center rounded-xl border border-[#E5C17B]/70 bg-[#FAF4E8] px-1 text-center text-[9px] font-bold leading-tight text-[#182D2B]">
              buns
            </div>
            <div className="flex h-12 flex-col items-center justify-center rounded-xl border border-[#D5A34A]/45 bg-[#1B3A32] text-[#E5C17B]">
              <span className="font-chinese text-xs font-bold leading-tight">词</span>
              <span className="text-[8px] leading-tight text-[#E5C17B]/80">cí</span>
            </div>
          </div>
        </div>
      );

    case 'timed':
      return (
        <div className={frameClass} aria-hidden="true">
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-1.5 rounded-full bg-[#1B3A32] px-2.5 py-1 text-[#E5C17B]">
              <Timer className="h-3.5 w-3.5 text-[#E5C17B]" />
              <span className="text-[11px] font-bold tabular-nums text-[#FAF4E8]">
                0:25
              </span>
            </div>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#29231F]">
              <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-[#D5A34A] to-[#C84B31]" />
            </div>
            <div className="rounded-xl border border-[#E5C17B]/60 bg-[#8F2028] px-2.5 py-1 text-center">
              <p className="font-chinese text-[10px] font-bold leading-tight text-[#FAF4E8]">
                十月十二号
              </p>
              <p className="text-[8px] leading-tight text-[#E5C17B]">shí yuè shí’èr hào</p>
              <p className="text-[8px] leading-tight text-[#FAF4E8]/85">Oct 12</p>
            </div>
          </div>
        </div>
      );

    case 'missions':
      return (
        <div className={frameClass} aria-hidden="true">
          <div className="grid grid-cols-3 gap-1.5 text-center">
            <div className="rounded-xl border border-[#E5C17B]/60 bg-[#1B3A32] px-1.5 py-1.5">
              <p className="text-[9px] font-bold text-[#E5C17B]">1. Date</p>
              <p className="font-chinese text-[10px] leading-tight text-[#FAF4E8]">十月</p>
              <p className="text-[8px] leading-tight text-[#E5C17B]/85">shí yuè</p>
            </div>
            <div className="rounded-xl border border-[#D5A34A]/35 bg-[#10201E] px-1.5 py-1.5">
              <p className="text-[9px] font-bold text-[#FAF4E8]/90">2. Shop</p>
              <p className="font-chinese text-[10px] leading-tight text-[#E5C17B]">买东西</p>
              <p className="text-[8px] leading-tight text-[#FAF4E8]/75">mǎi dōngxi</p>
            </div>
            <div className="rounded-xl border border-[#D5A34A]/35 bg-[#10201E] px-1.5 py-1.5">
              <p className="text-[9px] font-bold text-[#FAF4E8]/90">3. Call</p>
              <p className="font-chinese text-[10px] leading-tight text-[#E5C17B]">手机号</p>
              <p className="text-[8px] leading-tight text-[#FAF4E8]/75">shǒujī hào</p>
            </div>
          </div>
        </div>
      );

    case 'roleplay':
      return (
        <div className={frameClass} aria-hidden="true">
          <div className="space-y-1.5">
            <div className="mr-5 rounded-2xl rounded-tl-md border border-[#D5A34A]/45 bg-[#1B3A32] px-3 py-1.5 text-left">
              <p className="font-chinese text-[11px] font-semibold leading-tight text-[#FAF4E8]">
                你会做饭吗？
              </p>
              <p className="text-[8px] leading-tight text-[#E5C17B]">
                Nǐ huì zuò fàn ma?
              </p>
            </div>
            <div className="ml-5 rounded-2xl rounded-tr-md border border-[#E5C17B]/65 bg-[#8F2028] px-3 py-1.5 text-right">
              <p className="font-chinese text-[11px] font-semibold leading-tight text-[#FAF4E8]">
                我会做一些菜。
              </p>
              <p className="text-[8px] leading-tight text-[#E5C17B]">
                Wǒ huì zuò yìxiē cài.
              </p>
            </div>
          </div>
        </div>
      );

    case 'explore':
    default:
      return (
        <div className={frameClass} aria-hidden="true">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#E5C17B]/75 bg-[#8F2028] text-[#FAF4E8]">
                <Compass className="h-4 w-4" />
              </span>
              <div className="rounded-xl border border-[#E5C17B]/55 bg-[#1B3A32] px-2.5 py-1">
                <p className="font-chinese text-[11px] font-bold leading-tight text-[#FAF4E8]">
                  星期天
                </p>
                <p className="text-[8px] leading-tight text-[#E5C17B]">xīngqītiān</p>
              </div>
            </div>
            <span className="rounded-full border border-[#D5A34A]/50 bg-[#1B3A32] px-3 py-1 text-[9px] font-bold text-[#E5C17B] tabular-nums">
              Find 3 / 5
            </span>
          </div>
        </div>
      );
  }
});
GameActivityPreview.displayName = 'GameActivityPreview';
