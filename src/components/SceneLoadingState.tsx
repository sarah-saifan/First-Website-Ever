import React from 'react';
import { ChineseText } from './ChineseText';

interface SceneLoadingStateProps {
  zh?: string;
  pinyin?: string;
  en?: string;
  compact?: boolean;
}

export const SceneLoadingState: React.FC<SceneLoadingStateProps> = ({
  zh = '正在开启',
  pinyin = 'Zhèngzài kāiqǐ',
  en = 'Preparing scene…',
  compact = false,
}) => {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex w-full flex-col items-center justify-center gap-4 bg-[#10201E] px-6 text-center ${
        compact ? 'min-h-[360px] rounded-3xl border border-[#D5A34A]/30 py-12' : 'min-h-[calc(100vh-4rem)] py-16'
      }`}
    >
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#D5A34A]/70 bg-[#8F2028] shadow-lg">
        <ChineseText
          zh="旅"
          pinyin="lǚ"
          size="seal"
          tone="light"
          align="center"
          zhClassName="text-2xl leading-none"
          pinyinClassName="text-[9px] text-[#E5C17B] mt-0.5"
        />
      </div>

      <ChineseText
        zh={zh}
        pinyin={pinyin}
        en={en}
        size="md"
        tone="light"
        align="center"
        zhClassName="text-xl md:text-2xl text-[#FAF4E8]"
        pinyinClassName="text-xs text-[#E5C17B] mt-1"
        enClassName="text-xs font-medium tracking-[0.06em] text-[#FAF4E8]/80 mt-1"
      />

      <div className="h-1 w-40 overflow-hidden rounded-full bg-[#182D2B]">
        <div className="h-full w-1/2 animate-pulse rounded-full bg-gradient-to-r from-[#D5A34A] to-[#E5C17B]" />
      </div>
    </div>
  );
};
