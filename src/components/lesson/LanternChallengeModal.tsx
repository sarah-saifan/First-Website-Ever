import React, { useMemo, useState } from 'react';
import { RotateCcw, Volume2, X } from 'lucide-react';
import { VocabItem } from '../../data/curriculum';
import { playChime, speakMandarin } from '../../utils/audio';
import { ChineseText } from '../ChineseText';
import { VocabIllustration } from '../VocabIllustration';
import { HowToPlayButton } from '../games/PracticeGameIntro';

interface LanternChallengeModalProps {
  items: VocabItem[];
  lessonTitleZh: string;
  lessonTitlePinyin: string;
  accent?: 'jade' | 'imperial';
  muted: boolean;
  onClose: () => void;
}

export const LanternChallengeModal: React.FC<LanternChallengeModalProps> = ({
  items,
  lessonTitleZh,
  lessonTitlePinyin,
  accent = 'jade',
  muted,
  onClose,
}) => {
  const [started, setStarted] = useState(false);
  const [roundSeed, setRoundSeed] = useState(0);
  const [pickedId, setPickedId] = useState<string | null>(null);

  const { target, choices } = useMemo(() => {
    const safeItems = items.length >= 3 ? items : items;
    const tIndex = (roundSeed * 3 + 1) % safeItems.length;
    const targetItem = safeItems[tIndex];
    const distractors = safeItems
      .filter((i) => i.id !== targetItem.id)
      .slice(roundSeed % Math.max(1, safeItems.length - 2), (roundSeed % Math.max(1, safeItems.length - 2)) + 2);
    const pool = [targetItem, ...distractors];
    // Deterministic reorder based on roundSeed
    const ordered =
      roundSeed % 3 === 0
        ? [pool[1], pool[0], pool[2]].filter(Boolean)
        : roundSeed % 3 === 1
        ? [pool[2], pool[1], pool[0]].filter(Boolean)
        : pool;
    return { target: targetItem, choices: ordered };
  }, [items, roundSeed]);

  const isCorrect = pickedId !== null && pickedId === target.id;

  const handlePick = (id: string) => {
    if (pickedId !== null) return;
    setPickedId(id);
    const ok = id === target.id;
    playChime(ok ? 'correct' : 'wrong', muted);
    speakMandarin(target.hanzi.split('/')[0].trim(), muted);
  };

  const handleAnother = () => {
    playChime('select', muted);
    setPickedId(null);
    setRoundSeed((s) => s + 1);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#091312]/88 px-4 py-6"
      role="dialog"
      aria-modal="true"
      aria-label="Lantern Vocabulary Challenge"
    >
      <div className="animate-scene-arrive relative w-full max-w-xl rounded-3xl border-2 border-[#E5C17B] bg-[#FAF4E8] p-6 text-[#29231F] shadow-2xl md:p-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close lantern challenge"
          className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full border border-[#D5A34A]/45 bg-[#FFFDF8] text-[#29231F] transition-colors hover:border-[#8F2028] hover:text-[#8F2028]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-start justify-between gap-3 border-b border-[#D5A34A]/30 pb-4 pr-12">
          <div>
            <p className="text-xs font-bold text-[#8F2028]">
              Lantern Discovery
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-3">
              <ChineseText
                zh="灯笼谜语"
                pinyin="Dēnglong míyǔ"
                en="Lantern Vocabulary Challenge"
                size="lg"
                tone="dark"
                align="left"
                zhClassName="text-[#182D2B]"
              />
            </div>
            <div className="mt-2">
              <ChineseText
                zh={lessonTitleZh}
                pinyin={lessonTitlePinyin}
                size="xs"
                tone="dark"
                align="left"
                pinyinClassName="text-[#8F5B1F]"
              />
            </div>
          </div>
          {started && (
            <HowToPlayButton
              tone="dark"
              label="Rules"
              onClick={() => setStarted(false)}
            />
          )}
        </div>

        {!started ? (
          <div className="mt-6 space-y-5">
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-[#E5C17B]/55 bg-gradient-to-br from-[#1B3A32] to-[#10201E] px-6 py-6 text-center text-[#FAF4E8]">
              <div className="animate-float-lantern flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#E5C17B] bg-[#8F2028] shadow-[0_0_24px_rgba(213,163,74,0.45)]">
                <ChineseText
                  zh="灯"
                  pinyin="dēng"
                  size="seal"
                  tone="light"
                  align="center"
                  zhClassName="text-2xl leading-none"
                  pinyinClassName="text-[9px] text-[#E5C17B] mt-0.5"
                />
              </div>
              <p className="max-w-sm text-sm font-semibold text-[#FAF4E8]">
                Light up the glowing lantern by picking the matching English meaning.
              </p>
            </div>

            <ol className="space-y-2">
              {[
                'Read the Chinese word on the lantern (tap Listen to hear it).',
                'Choose the matching English card below.',
                'Tap Another Lantern to practice a new word.',
              ].map((step, i) => (
                <li
                  key={step}
                  className="flex items-center gap-3 rounded-2xl border border-[#D5A34A]/35 bg-[#FFFDF8] px-4 py-2.5 text-xs font-medium text-[#29231F]"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1B4332] text-[11px] font-bold text-[#FAF4E8]">
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[46px] rounded-2xl border border-[#D5A34A]/50 bg-[#FFFDF8] px-5 py-2.5 text-xs font-bold text-[#29231F] hover:border-[#8F2028]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  playChime('enter', muted);
                  setStarted(true);
                }}
                className="min-h-[46px] rounded-2xl border-2 border-[#E5C17B] bg-[#8F2028] px-7 py-2.5 text-xs font-bold text-[#FAF4E8] shadow-md transition-transform hover:scale-[1.02] hover:bg-[#A92831]"
              >
                Light Lanterns
              </button>
            </div>
          </div>
        ) : (
        <>
        {/* Hanging Lantern Prompt */}
        <div className="mt-6 flex flex-col items-center gap-4 rounded-2xl border border-[#E5C17B]/55 bg-gradient-to-br from-[#1B3A32] to-[#10201E] px-6 py-7 text-center text-[#FAF4E8] shadow-inner">
          <div className="animate-float-lantern flex h-20 w-20 items-center justify-center rounded-2xl border-2 border-[#E5C17B] bg-[#8F2028] shadow-[0_0_28px_rgba(213,163,74,0.45)]">
            <ChineseText
              zh="灯"
              pinyin="dēng"
              size="seal"
              tone="light"
              align="center"
              zhClassName="text-3xl leading-none"
              pinyinClassName="text-[10px] text-[#E5C17B] mt-0.5"
            />
          </div>

          <ChineseText
            zh={target.hanzi}
            pinyin={target.pinyin}
            size="xl"
            tone="light"
            align="center"
            zhClassName="text-3xl md:text-4xl leading-tight"
            pinyinClassName="text-sm md:text-base text-[#E5C17B] mt-1 font-medium"
          />

          <button
            type="button"
            onClick={() => speakMandarin(target.hanzi.split('/')[0].trim(), muted)}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#E5C17B]/65 bg-[#10201E]/75 px-5 py-2 text-xs font-bold text-[#E5C17B] transition-colors hover:bg-[#8F2028] hover:text-[#FAF4E8]"
          >
            <Volume2 className="h-4 w-4" />
            <span>Listen</span>
          </button>
        </div>

        {/* Meaning Choices */}
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {choices.map((opt) => {
            const picked = pickedId === opt.id;
            const correct = opt.id === target.id;
            const revealed = pickedId !== null;

            let cls =
              'border-[#D5A34A]/45 bg-[#FFFDF8] text-[#29231F] hover:-translate-y-0.5 hover:border-[#8F2028] shadow-sm';
            if (revealed && correct) cls = 'border-[#2D6A4F] bg-[#2D6A4F] text-[#FAF4E8] shadow-md';
            else if (revealed && picked && !correct)
              cls = 'border-[#8F2028] bg-[#FDF1EC] text-[#29231F]';
            else if (revealed) cls = 'border-[#29231F]/10 bg-[#FAF4E8]/60 opacity-60 text-[#29231F]';

            return (
              <button
                key={opt.id}
                type="button"
                disabled={revealed}
                onClick={() => handlePick(opt.id)}
                className={`flex flex-col items-center gap-2 rounded-2xl border p-4 text-center transition-all ${cls}`}
              >
                <VocabIllustration id={opt.id} accent={accent} />
                <span className="text-xs font-bold leading-snug">{opt.english}</span>
                <span className="text-[10px] opacity-75 capitalize">{opt.partOfSpeech}</span>
              </button>
            );
          })}
        </div>

        {/* Feedback & Controls */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#D5A34A]/30 pt-4">
          {pickedId !== null ? (
            <div className="space-y-1">
              <p
                className={`text-sm font-bold ${
                  isCorrect ? 'text-[#2D6A4F]' : 'text-[#8F2028]'
                }`}
              >
                {isCorrect ? 'Lantern illuminated!' : 'Try lighting another lantern:'}
              </p>
              <ChineseText
                zh={target.exampleZh}
                pinyin={target.examplePinyin}
                en={target.exampleEn}
                size="xs"
                tone="dark"
                align="left"
              />
            </div>
          ) : (
            <p className="text-xs text-[#5A4735]">
              Choose the meaning that matches this glowing lantern word.
            </p>
          )}

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleAnother}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#D5A34A]/50 bg-[#FFFDF8] px-4 py-2 text-xs font-bold text-[#29231F] hover:border-[#8F2028]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Another Lantern</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] rounded-xl bg-[#8F2028] px-5 py-2 text-xs font-bold text-[#FAF4E8] shadow-sm hover:bg-[#A92831]"
            >
              Return
            </button>
          </div>
        </div>
        </>
        )}
      </div>
    </div>
  );
};
