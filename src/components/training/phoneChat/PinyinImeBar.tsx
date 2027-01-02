import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Delete,
  HelpCircle,
  Keyboard,
  Plus,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import {
  ImeCandidate,
  ImeToken,
  getDigitsPinyin,
  hasUnconvertedLatinLetters,
  lookupImeCandidates,
  resolvePinyinForText,
} from '../../../data/trainingPinyinIme';
import { WordTrayChip } from '../../../data/phoneChatScenarios';
import { TrainingDifficulty } from '../../../data/trainingWorldTypes';
import { ChineseText } from '../../ChineseText';
import { TravelerMascot } from '../../adventure/TravelerMascot';

interface PinyinImeBarProps {
  tokens: ImeToken[];
  onChangeTokens: (next: ImeToken[]) => void;
  onSubmit: () => void;
  disabled?: boolean;
  difficulty?: TrainingDifficulty;
  isPhoneNumberTurn?: boolean;
  wordTray?: WordTrayChip[];
  showWordTray?: boolean;
  placeholder?: string;
}

const HAS_PINYIN_LETTER = /[a-zA-Zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]/;

export const PinyinImeBar: React.FC<PinyinImeBarProps> = ({
  tokens,
  onChangeTokens,
  onSubmit,
  disabled = false,
  difficulty = 'standard',
  isPhoneNumberTurn = false,
  wordTray = [],
  showWordTray = false,
  placeholder,
}) => {
  const [pinyinBuffer, setPinyinBuffer] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const [showTypingGuide, setShowTypingGuide] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const isComposingRef = useRef(false);
  const prevDisabledRef = useRef(disabled);

  const candidates: ImeCandidate[] = useMemo(
    () => lookupImeCandidates(pinyinBuffer, 10),
    [pinyinBuffer]
  );

  useEffect(() => {
    setActiveIdx(0);
  }, [pinyinBuffer]);

  useEffect(() => {
    if (disabled) {
      setPinyinBuffer('');
      isComposingRef.current = false;
    } else if (prevDisabledRef.current && !disabled) {
      requestAnimationFrame(() => {
        inputRef.current?.focus({ preventScroll: true });
      });
    }
    prevDisabledRef.current = disabled;
  }, [disabled]);

  const focusInputSafely = () => {
    if (disabled) return;
    inputRef.current?.focus({ preventScroll: true });
    requestAnimationFrame(() => {
      inputRef.current?.focus({ preventScroll: true });
    });
  };

  const composedZh = useMemo(() => tokens.map((t) => t.zh).join(''), [tokens]);

  const pickCandidate = (cand: ImeCandidate) => {
    onChangeTokens([...tokens, { zh: cand.zh, pinyin: cand.pinyin }]);
    setPinyinBuffer('');
    setActiveIdx(0);
    focusInputSafely();
  };

  const appendRawToken = (raw: string) => {
    const clean = raw;
    if (!clean || !clean.trim()) return;
    if (/^[0-9+\s]+$/.test(clean)) {
      const py = getDigitsPinyin(
        clean,
        isPhoneNumberTurn || clean.replace(/[\s+]/g, '').length >= 4
      );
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
    focusInputSafely();
  };

  const handleRemoveAt = (idx: number) => {
    onChangeTokens(tokens.filter((_, i) => i !== idx));
    focusInputSafely();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing || isComposingRef.current) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;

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

    if (e.key === 'Escape') {
      if (pinyinBuffer.length > 0) {
        e.preventDefault();
        setPinyinBuffer('');
        return;
      }
      if (showTypingGuide) {
        e.preventDefault();
        setShowTypingGuide(false);
        return;
      }
    }

    if (e.key === 'Backspace' && pinyinBuffer.length === 0 && tokens.length > 0) {
      e.preventDefault();
      handleRemoveLast();
      return;
    }

    if (e.key === ' ' && !hasBuffer) {
      e.preventDefault();
      return;
    }

    if (e.key === 'Enter' && !hasBuffer) {
      e.preventDefault();
      if (composedZh.trim()) {
        onSubmit();
      }
    }
  };

  const commitInputValue = (val: string, isDeletion: boolean) => {
    if (isComposingRef.current || isDeletion) {
      setPinyinBuffer(val);
      return;
    }

    if (val.length === 0) {
      setPinyinBuffer('');
      return;
    }

    // Keep any Pinyin letters/tone marks in the controlled buffer for live IME lookup
    if (HAS_PINYIN_LETTER.test(val)) {
      setPinyinBuffer(val);
      return;
    }

    // Ignore pure whitespace so Space never creates a blank token
    const trimmed = val.trim();
    if (!trimmed) {
      setPinyinBuffer('');
      return;
    }

    // Direct digits/phone numbers/+ or pasted Hanzi bypass the Pinyin buffer cleanly
    if (
      /^[0-9+]+$/.test(trimmed) &&
      tokens.length > 0 &&
      /^[0-9+]+$/.test(tokens[tokens.length - 1].zh)
    ) {
      const combined = tokens[tokens.length - 1].zh + trimmed;
      const nextTokens = tokens.slice(0, -1);
      nextTokens.push({
        zh: combined,
        pinyin: getDigitsPinyin(
          combined,
          isPhoneNumberTurn || combined.replace(/^\+/, '').length >= 4
        ),
      });
      onChangeTokens(nextTokens);
    } else {
      appendRawToken(trimmed);
    }
    setPinyinBuffer('');
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    const isNativeComposing = Boolean(
      (e.nativeEvent as InputEvent | undefined)?.isComposing
    );
    if (isNativeComposing) {
      setPinyinBuffer(val);
      return;
    }
    const isDeletion = val.length < pinyinBuffer.length;
    commitInputValue(val, isDeletion);
  };

  const handleCompositionStart = () => {
    isComposingRef.current = true;
  };

  const handleCompositionEnd = (e: React.CompositionEvent<HTMLInputElement>) => {
    isComposingRef.current = false;
    commitInputValue(e.currentTarget.value, false);
  };

  const hasBuffer = pinyinBuffer.trim().length > 0;
  const hasRawLatin = hasUnconvertedLatinLetters(composedZh) || hasBuffer;
  const canSend = !disabled && Boolean(composedZh.trim()) && !hasBuffer;

  const resolvedPlaceholder =
    placeholder ??
    (isPhoneNumberTurn
      ? 'Type Pinyin or phone digits…'
      : showWordTray
      ? 'Or type Pinyin (e.g. jintian)…'
      : 'Type Pinyin (e.g. wo, jintian, xiang)…');

  const emptyMessagePrompt = isPhoneNumberTurn
    ? 'Build your sentence or type the phone digits below.'
    : showWordTray
    ? 'Tap words below to build your Chinese reply.'
    : 'Type Pinyin below, then tap a Chinese word to add it here.';

  return (
    <div className="space-y-2.5 border-t-2 border-[#D9CBB2] bg-[#FAF4E8] px-3 py-3 sm:px-3.5">
      {/* Compact Dismissible 4-Step Illustrated Pinyin Typing Guide */}
      {showTypingGuide && (
        <div
          role="region"
          aria-label="How to Type Chinese guide"
          className="animate-stage-in max-h-[42vh] overflow-y-auto rounded-2xl border-2 border-[#D5A34A] bg-white p-3 shadow-md"
        >
          <div className="mb-2.5 flex items-center justify-between gap-2 border-b border-[#EFE2C6] pb-2">
            <div className="flex items-center gap-2">
              <TravelerMascot size="xs" animated={false} />
              <div>
                <h3 className="text-xs font-bold text-[#29231F]">
                  How to Type Chinese
                </h3>
                <p className="text-[10px] text-[#5C4426]/80">
                  Example only — type words below to build your reply
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowTypingGuide(false);
                focusInputSafely();
              }}
              aria-label="Close typing guide"
              className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#D9CBB2] bg-[#FAF4E8] text-[#5C4426] hover:border-[#C84B31] hover:text-[#C84B31]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2 min-[400px]:grid-cols-2">
            {/* STEP 1 — Type Pinyin */}
            <div className="flex flex-col justify-between rounded-xl border border-[#E2D4BA] bg-[#FAF4E8] p-2.5">
              <div className="flex items-center justify-between gap-1">
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#8F5B1F] uppercase">
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#2D6A4F] text-[9px] text-white tabular-nums">
                    1
                  </span>
                  Type Pinyin
                </span>
                <ArrowRight className="hidden h-3 w-3 text-[#8F5B1F]/65 min-[400px]:block" />
              </div>
              <div className="mt-1.5 flex items-center gap-1.5 rounded-full border border-[#C9B694] bg-white px-2.5 py-1">
                <Keyboard className="h-3 w-3 shrink-0 text-[#2D6A4F]" />
                <span className="font-mono text-xs font-bold text-[#29231F]">
                  jintian
                </span>
              </div>
              <span className="mt-1 text-[9px] font-medium text-[#5C4426]/75">
                Pinyin typing field
              </span>
            </div>

            {/* STEP 2 — Choose a Chinese Candidate */}
            <div className="flex flex-col justify-between rounded-xl border border-[#E2D4BA] bg-[#FAF4E8] p-2.5">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#8F5B1F] uppercase">
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#2D6A4F] text-[9px] text-white tabular-nums">
                  2
                </span>
                Choose Word
              </span>
              <div className="mt-1.5 flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-lg border-2 border-[#C84B31] bg-[#FFF4EE] px-2 py-0.5 shadow-xs">
                  <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#C84B31] text-[8px] font-bold text-white">
                    1
                  </span>
                  <ChineseText
                    zh="今天"
                    pinyin="jīntiān"
                    size="xs"
                    tone="dark"
                    align="center"
                  />
                </span>
                <span className="text-[10px] font-semibold text-[#5C4426]/75">
                  Tap or Space
                </span>
              </div>
              <span className="mt-1 text-[9px] font-medium text-[#5C4426]/75">
                Chinese candidate suggestions
              </span>
            </div>

            {/* STEP 3 — Build the Message */}
            <div className="flex flex-col justify-between rounded-xl border border-[#E2D4BA] bg-[#FAF4E8] p-2.5">
              <div className="flex items-center justify-between gap-1">
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#8F5B1F] uppercase">
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#2D6A4F] text-[9px] text-white tabular-nums">
                    3
                  </span>
                  Build Message
                </span>
                <ArrowRight className="hidden h-3 w-3 text-[#8F5B1F]/65 min-[400px]:block" />
              </div>
              <div className="mt-1.5 flex items-center gap-1.5 rounded-lg border border-[#2D6A4F]/35 bg-white px-2 py-1">
                <span className="rounded-md border border-[#2D6A4F]/25 bg-[#F4FAF6] px-1.5 py-0.5">
                  <ChineseText
                    zh="今天"
                    pinyin="jīntiān"
                    size="xs"
                    tone="dark"
                    align="center"
                  />
                </span>
                <span className="text-[10px] text-[#5C4426]/70">
                  + type more…
                </span>
              </div>
              <span className="mt-1 text-[9px] font-medium text-[#5C4426]/75">
                Composed message area
              </span>
            </div>

            {/* STEP 4 — Send the Message */}
            <div className="flex flex-col justify-between rounded-xl border border-[#E2D4BA] bg-[#FAF4E8] p-2.5">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#8F5B1F] uppercase">
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#2D6A4F] text-[9px] text-white tabular-nums">
                  4
                </span>
                Send Reply
              </span>
              <div className="mt-1.5 flex items-center justify-between gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#C84B31] px-2 py-1 text-[10px] font-bold text-white shadow-xs">
                  <Send className="h-2.5 w-2.5" />
                  <span>Send</span>
                </span>
                <span className="font-bold text-[#8F5B1F]" aria-hidden="true">
                  →
                </span>
                <span className="rounded-xl rounded-br-sm bg-[#2D6A4F] px-2.5 py-1 shadow-xs">
                  <ChineseText
                    zh="今天"
                    pinyin="jīntiān"
                    size="xs"
                    tone="light"
                    align="center"
                    zhClassName="text-white"
                    pinyinClassName="text-[#F5DF9A]"
                  />
                </span>
              </div>
              <span className="mt-1 text-[9px] font-medium text-[#5C4426]/75">
                Send button &amp; outgoing bubble
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 1. Composed Chinese Message Box (Always visible when your turn so the pipeline is obvious) */}
      {!disabled && (
        <div
          className={`rounded-2xl border px-3 py-2 transition-colors ${
            tokens.length > 0
              ? 'border-[#2D6A4F]/45 bg-white shadow-inner'
              : 'border-dashed border-[#C9B694] bg-[#FFFDF9]'
          }`}
        >
          <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold tracking-wide text-[#2D6A4F] uppercase">
                Your Chinese Message
              </span>
              <button
                type="button"
                onClick={() => setShowTypingGuide((prev) => !prev)}
                aria-expanded={showTypingGuide}
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold transition-colors ${
                  showTypingGuide
                    ? 'border-[#2D6A4F] bg-[#2D6A4F] text-white'
                    : 'border-[#D5A34A]/70 bg-[#FFF8EA] text-[#8F5B1F] hover:border-[#2D6A4F] hover:text-[#2D6A4F]'
                }`}
              >
                <HelpCircle className="h-3 w-3" />
                <span>How to Type Chinese</span>
              </button>
            </div>
            {tokens.length > 0 && (
              <div className="flex items-center gap-1.5">
                <span className="hidden text-[10px] font-medium text-[#5C4426]/65 sm:inline">
                  Tap a word to remove
                </span>
                <button
                  type="button"
                  onClick={handleRemoveLast}
                  aria-label="Undo last word"
                  className="inline-flex h-6 items-center gap-1 rounded-full border border-[#D9CBB2] bg-[#FAF4E8] px-2 text-[10px] font-bold text-[#5C4426] hover:border-[#C84B31] hover:text-[#C84B31]"
                >
                  <Delete className="h-3 w-3" />
                  <span>Undo</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onChangeTokens([]);
                    focusInputSafely();
                  }}
                  aria-label="Clear message"
                  className="inline-flex h-6 items-center rounded-full border border-[#D9CBB2] bg-[#FAF4E8] px-2 text-[10px] font-bold text-[#5C4426] hover:border-[#C84B31] hover:text-[#C84B31]"
                >
                  Clear
                </button>
              </div>
            )}
          </div>

          {tokens.length > 0 ? (
            <div className="flex flex-wrap items-end gap-1.5 pt-0.5">
              {tokens.map((tok, i) => (
                <button
                  key={`${tok.zh}-${i}`}
                  type="button"
                  onClick={() => handleRemoveAt(i)}
                  title="Tap to remove"
                  aria-label={`Remove ${tok.zh}`}
                  className="group relative inline-flex items-center gap-1 rounded-xl border border-[#2D6A4F]/25 bg-[#F4FAF6] px-2 py-1 transition-colors hover:border-[#C84B31]/60 hover:bg-[#FDECE8]"
                >
                  <ChineseText
                    zh={tok.zh}
                    pinyin={tok.pinyin}
                    size="sm"
                    tone="dark"
                    align="center"
                    zhClassName="group-hover:text-[#A92831]"
                  />
                  <X className="h-3 w-3 text-[#5C4426]/40 transition-colors group-hover:text-[#A92831]" />
                </button>
              ))}
            </div>
          ) : (
            <p className="py-1 text-xs font-medium text-[#5C4426]/65">
              {emptyMessagePrompt}
            </p>
          )}
        </div>
      )}

      {/* 2A. Live Pinyin → Hanzi Candidate Suggestions */}
      {hasBuffer && (
        <div
          className="rounded-2xl border-2 border-[#D5A34A] bg-white p-2 shadow-sm"
          role="listbox"
          aria-label="Chinese word suggestions"
        >
          <div className="mb-1.5 flex items-center justify-between gap-2 px-1">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#8F5B1F]">
              <Sparkles className="h-3 w-3 text-[#D5A34A]" />
              <span>Tap a Chinese word for “{pinyinBuffer}”</span>
              <span className="hidden font-medium text-[#5C4426]/70 sm:inline">
                (or press Space / 1–5)
              </span>
            </span>
            <button
              type="button"
              onClick={() => {
                setPinyinBuffer('');
                focusInputSafely();
              }}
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
                const showGloss = difficulty !== 'challenge' && cand.en;
                return (
                  <button
                    key={`${cand.zh}-${idx}`}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    onClick={() => pickCandidate(cand)}
                    className={`inline-flex min-h-[48px] shrink-0 items-center gap-1.5 rounded-xl border-2 px-2.5 py-1 transition-all ${
                      isActive
                        ? 'border-[#C84B31] bg-[#FFF4EE] shadow-sm'
                        : 'border-[#E2D4BA] bg-[#FAF4E8] hover:border-[#2D6A4F] hover:bg-white'
                    }`}
                  >
                    {idx < 5 && (
                      <span
                        className={`hidden h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold tabular-nums sm:flex ${
                          isActive
                            ? 'bg-[#C84B31] text-white'
                            : 'bg-[#E5D4B4] text-[#5C4426]'
                        }`}
                      >
                        {idx + 1}
                      </span>
                    )}
                    <div className="flex flex-col items-center">
                      <ChineseText
                        zh={cand.zh}
                        pinyin={cand.pinyin}
                        size="xs"
                        tone="dark"
                        align="center"
                      />
                      {showGloss && (
                        <span className="max-w-[92px] truncate text-[9px] font-medium text-[#5C4426]/75">
                          {cand.en}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="px-1 py-1 text-[11px] font-medium text-[#5C4426]">
              No match for “{pinyinBuffer}”. Check your Pinyin spelling or try{' '}
              <strong className="text-[#2D6A4F]">wo</strong>,{' '}
              <strong className="text-[#2D6A4F]">jintian</strong>,{' '}
              <strong className="text-[#2D6A4F]">xiang</strong>, or{' '}
              <strong className="text-[#2D6A4F]">chi</strong>.
            </p>
          )}
        </div>
      )}

      {/* 2B. Easy Mode Word Tray (Single words/building blocks, never full sentences) */}
      {showWordTray && wordTray.length > 0 && !hasBuffer && (
        <div className="rounded-2xl border border-[#2D6A4F]/25 bg-[#F1FAF5] p-2">
          <div className="mb-1.5 flex items-center justify-between gap-2 px-1">
            <span className="text-[10px] font-bold tracking-wide text-[#2D6A4F] uppercase">
              Tap words to add to your reply
            </span>
            {isPhoneNumberTurn && (
              <span className="text-[10px] font-semibold text-[#8F5B1F]">
                + type numbers below
              </span>
            )}
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-0.5">
            {wordTray.map((chip) => (
              <button
                key={`${chip.zh}-${chip.en}`}
                type="button"
                disabled={disabled}
                onClick={() => {
                  onChangeTokens([...tokens, { zh: chip.zh, pinyin: chip.pinyin }]);
                  focusInputSafely();
                }}
                className="group inline-flex min-h-[48px] shrink-0 items-center gap-1.5 rounded-xl border border-[#2D6A4F]/35 bg-white px-2.5 py-1 shadow-xs transition-all hover:-translate-y-0.5 hover:border-[#2D6A4F] hover:bg-[#E6F4EC] disabled:opacity-40"
              >
                <span className="flex flex-col items-center">
                  <ChineseText
                    zh={chip.zh}
                    pinyin={chip.pinyin}
                    size="xs"
                    tone="dark"
                    align="center"
                  />
                  <span className="text-[9px] font-medium text-[#5C4426]/80">
                    {chip.en}
                  </span>
                </span>
                <Plus className="h-3 w-3 shrink-0 text-[#2D6A4F]/60 group-hover:text-[#2D6A4F]" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 3. Pinyin Input Field + Prominent Send Button */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        <div
          onClick={() => {
            if (!disabled) inputRef.current?.focus({ preventScroll: true });
          }}
          className={`flex min-w-0 flex-1 items-center rounded-full border-2 bg-white px-3 transition-colors ${
            disabled
              ? 'border-[#D9CBB2] bg-[#F2E9D8]'
              : 'cursor-text border-[#C9B694] focus-within:border-[#2D6A4F]'
          }`}
        >
          <Keyboard
            className="mr-2 h-4 w-4 shrink-0 text-[#2D6A4F]"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="text"
            value={pinyinBuffer}
            disabled={disabled}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            onCompositionStart={handleCompositionStart}
            onCompositionEnd={handleCompositionEnd}
            placeholder={disabled ? 'Waiting for reply…' : resolvedPlaceholder}
            aria-label="Type Pinyin to compose Chinese message"
            enterKeyHint="send"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            className="h-11 w-full bg-transparent text-sm text-[#29231F] placeholder:text-[#5C4426]/55 focus:outline-none disabled:cursor-not-allowed"
          />
          {hasBuffer && !disabled && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setPinyinBuffer('');
                focusInputSafely();
              }}
              aria-label="Clear typed Pinyin"
              className="ml-1 rounded-full p-1 text-[#5C4426]/60 hover:bg-[#EFE2C6] hover:text-[#29231F]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            appendRawToken('。');
            focusInputSafely();
          }}
          aria-label="Insert period"
          className="hidden h-11 w-9 shrink-0 items-center justify-center rounded-full border border-[#C9B694] bg-white font-chinese text-sm font-bold text-[#5C4426] hover:border-[#2D6A4F] hover:text-[#2D6A4F] disabled:opacity-40 sm:inline-flex"
        >
          。
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            appendRawToken('？');
            focusInputSafely();
          }}
          aria-label="Insert question mark"
          className="hidden h-11 w-9 shrink-0 items-center justify-center rounded-full border border-[#C9B694] bg-white font-chinese text-sm font-bold text-[#5C4426] hover:border-[#2D6A4F] hover:text-[#2D6A4F] disabled:opacity-40 sm:inline-flex"
        >
          ？
        </button>

        <button
          type="button"
          disabled={!canSend}
          onClick={onSubmit}
          aria-label="Send message"
          className={`inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-xs font-bold transition-all ${
            canSend
              ? 'bg-[#C84B31] text-white shadow-md hover:bg-[#A92831] active:scale-95'
              : 'cursor-not-allowed bg-[#D9CBB2] text-[#7A6A55]'
          }`}
        >
          <Send className="h-4 w-4" />
          <span>Send</span>
        </button>
      </div>

      {/* Contextual guidance shown only when unconverted Pinyin letters need selection */}
      {hasRawLatin && !disabled && (
        <p className="px-1 text-[11px] font-semibold text-[#8F5B1F]">
          Tap a Chinese word above ↑ to convert “{pinyinBuffer.trim()}” before sending.
        </p>
      )}
    </div>
  );
};


