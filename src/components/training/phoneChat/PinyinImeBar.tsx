import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Delete, Keyboard, Send, X } from 'lucide-react';
import {
  ImeCandidate,
  ImeToken,
  getDigitsPinyin,
  hasUnconvertedLatinLetters,
  lookupImeCandidates,
  resolvePinyinForText,
} from '../../../data/trainingPinyinIme';
import { WordTrayChip } from '../../../data/phoneChatScenarios';
import { ChineseText } from '../../ChineseText';

interface PinyinImeBarProps {
  tokens: ImeToken[];
  onChangeTokens: (next: ImeToken[]) => void;
  onSubmit: () => void;
  disabled?: boolean;
  isPhoneNumberTurn?: boolean;
  wordTray?: WordTrayChip[];
  showWordTray?: boolean;
  placeholder?: string;
}

export const PinyinImeBar: React.FC<PinyinImeBarProps> = ({
  tokens,
  onChangeTokens,
  onSubmit,
  disabled = false,
  isPhoneNumberTurn = false,
  wordTray = [],
  showWordTray = false,
  placeholder,
}) => {
  const [pinyinBuffer, setPinyinBuffer] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const candidates: ImeCandidate[] = useMemo(
    () => lookupImeCandidates(pinyinBuffer, 10),
    [pinyinBuffer]
  );

  useEffect(() => {
    setActiveIdx(0);
  }, [pinyinBuffer]);

  useEffect(() => {
    if (disabled) setPinyinBuffer('');
  }, [disabled]);

  const composedZh = useMemo(() => tokens.map((t) => t.zh).join(''), [tokens]);

  const pickCandidate = (cand: ImeCandidate) => {
    onChangeTokens([...tokens, { zh: cand.zh, pinyin: cand.pinyin }]);
    setPinyinBuffer('');
    setActiveIdx(0);
    inputRef.current?.focus();
  };

  const appendRawToken = (raw: string) => {
    const clean = raw;
    if (!clean) return;
    if (/^[0-9+\s]+$/.test(clean)) {
      const py = getDigitsPinyin(clean, isPhoneNumberTurn || clean.replace(/[\s+]/g, '').length >= 4);
      onChangeTokens([...tokens, { zh: clean, pinyin: py || clean }]);
    } else if (/^[。？！，、]$/.test(clean)) {
      const punctPy: Record<string, string> = {
        '。': '.',
        '？': '?',
        '！': '!',
        '，': ',',
        '、': ',',
      };
      onChangeTokens([...tokens, { zh: clean, pinyin: punctPy[clean] ?? '' }]);
    } else {
      onChangeTokens([
        ...tokens,
        { zh: clean, pinyin: resolvePinyinForText(clean, isPhoneNumberTurn) },
      ]);
    }
  };

  const handleRemoveLast = () => {
    if (tokens.length === 0) return;
    onChangeTokens(tokens.slice(0, -1));
  };

  const handleRemoveAt = (idx: number) => {
    onChangeTokens(tokens.filter((_, i) => i !== idx));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const hasBuffer = pinyinBuffer.trim().length > 0;

    if (hasBuffer && candidates.length > 0) {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setActiveIdx((prev) => (prev + 1) % candidates.length);
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setActiveIdx((prev) => (prev - 1 + candidates.length) % candidates.length);
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        pickCandidate(candidates[activeIdx] ?? candidates[0]);
        return;
      }
      if (/^[1-5]$/.test(e.key)) {
        const idx = Number(e.key) - 1;
        if (candidates[idx]) {
          e.preventDefault();
          pickCandidate(candidates[idx]);
          return;
        }
      }
    }

    if (e.key === 'Escape' && hasBuffer) {
      e.preventDefault();
      setPinyinBuffer('');
      return;
    }

    if (e.key === 'Backspace' && !pinyinBuffer && tokens.length > 0) {
      e.preventDefault();
      handleRemoveLast();
      return;
    }

    if (e.key === 'Enter' && !hasBuffer) {
      e.preventDefault();
      if (composedZh.trim()) {
        onSubmit();
      }
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    // Direct digits/phone numbers/+ or pasted Hanzi bypass the Pinyin buffer when no letters are typed
    if (!/[a-zA-Z]/.test(val) && val.length > 0) {
      // Append smoothly so phone numbers like 433601493190 stay grouped cleanly
      if (/^[0-9+]+$/.test(val) && tokens.length > 0 && /^[0-9+]+$/.test(tokens[tokens.length - 1].zh)) {
        const combined = tokens[tokens.length - 1].zh + val;
        const nextTokens = tokens.slice(0, -1);
        nextTokens.push({
          zh: combined,
          pinyin: getDigitsPinyin(combined, isPhoneNumberTurn || combined.replace(/^\+/, '').length >= 4),
        });
        onChangeTokens(nextTokens);
      } else {
        appendRawToken(val);
      }
      setPinyinBuffer('');
      return;
    }
    setPinyinBuffer(val);
  };

  const hasRawLatin = hasUnconvertedLatinLetters(composedZh) || pinyinBuffer.trim().length > 0;
  const resolvedPlaceholder =
    placeholder ??
    (isPhoneNumberTurn
      ? 'Type Pinyin or digits (e.g. 433601493190)…'
      : 'Type Pinyin (e.g. jintian, wo, xiang, chi)…');

  return (
    <div className="space-y-2 border-t-2 border-[#D9CBB2] bg-[#FAF4E8] px-3 py-2.5 sm:px-3.5">
      {/* Live Pinyin → Hanzi Candidate Strip (EVERY candidate always displays Pinyin underneath) */}
      {pinyinBuffer.trim().length > 0 && (
        <div
          className="rounded-2xl border border-[#D5A34A] bg-white p-2 shadow-sm"
          role="listbox"
          aria-label="Hanzi suggestions"
        >
          <div className="mb-1.5 flex items-center justify-between gap-2 px-1">
            <span className="text-[10px] font-bold text-[#8F5B1F]">
              Tap a word for “{pinyinBuffer}” (keys 1–5, ←/→, Space)
            </span>
            <button
              type="button"
              onClick={() => setPinyinBuffer('')}
              aria-label="Clear Pinyin typing"
              className="rounded-full p-0.5 text-[#5C4426]/65 hover:bg-[#EFE2C6] hover:text-[#29231F]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          {candidates.length > 0 ? (
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {candidates.map((cand, idx) => {
                const isActive = idx === activeIdx;
                return (
                  <button
                    key={`${cand.zh}-${idx}`}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    onClick={() => pickCandidate(cand)}
                    className={`inline-flex min-h-[46px] shrink-0 items-center gap-1.5 rounded-xl border-2 px-2.5 py-1 transition-all ${
                      isActive
                        ? 'border-[#C84B31] bg-[#FFF4EE] shadow-sm'
                        : 'border-[#E2D4BA] bg-[#FAF4E8] hover:border-[#2D6A4F] hover:bg-white'
                    }`}
                  >
                    {idx < 5 && (
                      <span
                        className={`flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold tabular-nums ${
                          isActive
                            ? 'bg-[#C84B31] text-white'
                            : 'bg-[#E5D4B4] text-[#5C4426]'
                        }`}
                      >
                        {idx + 1}
                      </span>
                    )}
                    <ChineseText
                      zh={cand.zh}
                      pinyin={cand.pinyin}
                      size="xs"
                      tone="dark"
                      align="center"
                    />
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="px-1 text-[11px] text-[#5C4426]">
              No Lesson 5/6 match for “{pinyinBuffer}”. Try typing another syllable like{' '}
              <strong className="text-[#2D6A4F]">wo</strong>,{' '}
              <strong className="text-[#2D6A4F]">jintian</strong>,{' '}
              <strong className="text-[#2D6A4F]">xiang</strong>, or{' '}
              <strong className="text-[#2D6A4F]">chi</strong>.
            </p>
          )}
        </div>
      )}

      {/* Easy Mode Single-Word Helper Tray (NOT full-sentence multiple-choice answers!) */}
      {showWordTray && wordTray.length > 0 && pinyinBuffer.trim().length === 0 && (
        <div className="space-y-1">
          <span className="block px-0.5 text-[10px] font-bold tracking-wide text-[#2D6A4F] uppercase">
            Word Tray · Tap words or type Pinyin
          </span>
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {wordTray.map((chip) => (
              <button
                key={`${chip.zh}-${chip.en}`}
                type="button"
                disabled={disabled}
                onClick={() => {
                  onChangeTokens([...tokens, { zh: chip.zh, pinyin: chip.pinyin }]);
                  inputRef.current?.focus();
                }}
                className="inline-flex min-h-[44px] shrink-0 flex-col items-center justify-center rounded-xl border border-[#2D6A4F]/30 bg-white px-2.5 py-1 shadow-xs transition-all hover:-translate-y-0.5 hover:border-[#2D6A4F] hover:bg-[#F1FAF5] disabled:opacity-40"
              >
                <ChineseText zh={chip.zh} pinyin={chip.pinyin} size="xs" tone="dark" align="center" />
                <span className="text-[9px] font-medium text-[#5C4426]/75">{chip.en}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Composed Message Preview — EVERY token ALWAYS displays Pinyin directly underneath */}
      {tokens.length > 0 && (
        <div className="flex items-start justify-between gap-2 rounded-2xl border border-[#2D6A4F]/30 bg-white px-3 py-2 shadow-inner">
          <div className="flex min-w-0 flex-1 flex-wrap items-end gap-x-1.5 gap-y-1">
            {tokens.map((tok, i) => (
              <button
                key={`${tok.zh}-${i}`}
                type="button"
                onClick={() => handleRemoveAt(i)}
                title="Tap to remove"
                className="group rounded-lg px-1 py-0.5 transition-colors hover:bg-[#FDECE8]"
              >
                <ChineseText
                  zh={tok.zh}
                  pinyin={tok.pinyin}
                  size="sm"
                  tone="dark"
                  align="center"
                  zhClassName="group-hover:text-[#A92831]"
                />
              </button>
            ))}
          </div>
          <div className="flex shrink-0 items-center gap-1 pt-0.5">
            <button
              type="button"
              onClick={handleRemoveLast}
              aria-label="Delete last word"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#D9CBB2] bg-[#FAF4E8] text-[#5C4426] hover:border-[#C84B31] hover:text-[#C84B31]"
            >
              <Delete className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onChangeTokens([])}
              aria-label="Clear message"
              className="inline-flex h-8 items-center rounded-lg border border-[#D9CBB2] bg-[#FAF4E8] px-2 text-[10px] font-bold text-[#5C4426] hover:border-[#C84B31] hover:text-[#C84B31]"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Main Smartphone Message Input Bar */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        <div
          className={`flex min-w-0 flex-1 items-center rounded-full border-2 bg-white px-3 transition-colors ${
            disabled
              ? 'border-[#D9CBB2] bg-[#F2E9D8]'
              : 'border-[#C9B694] focus-within:border-[#2D6A4F]'
          }`}
        >
          <Keyboard className="mr-2 h-4 w-4 shrink-0 text-[#2D6A4F]" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={pinyinBuffer}
            disabled={disabled}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder={disabled ? 'Waiting for reply…' : resolvedPlaceholder}
            aria-label="Type Pinyin to compose Chinese message"
            enterKeyHint="send"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            className="h-11 w-full bg-transparent text-sm text-[#29231F] placeholder:text-[#5C4426]/55 focus:outline-none disabled:cursor-not-allowed"
          />
        </div>

        <button
          type="button"
          disabled={disabled}
          onClick={() => appendRawToken('。')}
          aria-label="Insert period"
          className="hidden h-11 w-9 shrink-0 items-center justify-center rounded-full border border-[#C9B694] bg-white font-chinese text-sm font-bold text-[#5C4426] hover:border-[#2D6A4F] hover:text-[#2D6A4F] disabled:opacity-40 sm:inline-flex"
        >
          。
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => appendRawToken('？')}
          aria-label="Insert question mark"
          className="hidden h-11 w-9 shrink-0 items-center justify-center rounded-full border border-[#C9B694] bg-white font-chinese text-sm font-bold text-[#5C4426] hover:border-[#2D6A4F] hover:text-[#2D6A4F] disabled:opacity-40 sm:inline-flex"
        >
          ？
        </button>

        <button
          type="button"
          disabled={disabled || !composedZh.trim() || pinyinBuffer.trim().length > 0}
          onClick={onSubmit}
          aria-label="Send message"
          className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-[#C84B31] px-4 text-xs font-bold text-white shadow-md transition-all hover:bg-[#A92831] active:scale-95 disabled:bg-[#C9B694] disabled:text-white/80 disabled:shadow-none"
        >
          <Send className="h-4 w-4" />
          <span className="hidden sm:inline">Send</span>
        </button>
      </div>

      {hasRawLatin && (
        <p className="px-1 text-[10px] font-semibold text-[#8F5B1F]">
          Tap a Hanzi word above (or press Space) to convert your Pinyin before sending.
        </p>
      )}
    </div>
  );
};
