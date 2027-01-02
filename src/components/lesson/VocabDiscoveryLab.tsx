import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Headphones,
  Image as ImageIcon,
  LockOpen,
  RotateCcw,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { VocabItem } from '../../data/curriculum';
import { playChime, speakMandarin, speakMandarinWithEvents, stopSpeech } from '../../utils/audio';
import { TravelerMascot } from '../adventure/TravelerMascot';
import { AnnotatedProse } from '../AnnotatedProse';
import { ChineseText } from '../ChineseText';
import { VocabIllustration } from '../VocabIllustration';

export type VocabPlayMode = 'discover' | 'picture-match' | 'listen-catch';

interface VocabDiscoveryLabProps {
  items: VocabItem[];
  lessonId: 'lesson-5' | 'lesson-6';
  mode: VocabPlayMode;
  muted: boolean;
  masteredVocab: string[];
  onToggleMastered: (id: string) => void;
  onModeChange: (mode: VocabPlayMode) => void;
}

function deterministicShuffle<T>(arr: T[], seed: number): T[] {
  const out = [...arr];
  let s = seed + 1;
  for (let i = out.length - 1; i > 0; i -= 1) {
    s = (s * 1664525 + 1013904223) % 4294967296;
    const j = Math.floor((s / 4294967296) * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const DISCOVERY_TINTS = [
  { sealed: 'from-[#235347] to-[#16362E]', rim: 'border-[#74C69D]/60', label: 'Jade Tile' },
  { sealed: 'from-[#7A2D25] to-[#4F1A15]', rim: 'border-[#F4B183]/60', label: 'Lantern Tile' },
  { sealed: 'from-[#2A4D69] to-[#1B3347]', rim: 'border-[#9CC5DE]/60', label: 'River Tile' },
  { sealed: 'from-[#7A5922] to-[#4F3813]', rim: 'border-[#E5C17B]/65', label: 'Brass Tile' },
];

export const VocabDiscoveryLab: React.FC<VocabDiscoveryLabProps> = ({
  items,
  lessonId,
  mode,
  muted,
  masteredVocab,
  onToggleMastered,
  onModeChange,
}) => {
  const isLesson6 = lessonId === 'lesson-6';
  const accent: 'jade' | 'imperial' = isLesson6 ? 'imperial' : 'jade';

  // Discover state: tapped tiles unseal their illustration + word
  const [revealedIds, setRevealedIds] = useState<string[]>(() =>
    items.slice(0, 1).map((i) => i.id)
  );
  const [focusedId, setFocusedId] = useState<string | null>(() => items[0]?.id ?? null);

  // Mini-challenge state (shared cleanly for Picture Match & Listen & Catch)
  const [roundSeed, setRoundSeed] = useState(1);
  const [qIdx, setQIdx] = useState(0);
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [solved, setSolved] = useState(false);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [score, setScore] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    setRevealedIds(items.slice(0, 1).map((i) => i.id));
    setFocusedId(items[0]?.id ?? null);
    setQIdx(0);
    setWrongIds([]);
    setSolved(false);
    setStreak(0);
    setScore(0);
    setDone(false);
    stopSpeech();
    setIsSpeaking(false);
    return () => stopSpeech();
  }, [lessonId, items]);

  useEffect(() => {
    setQIdx(0);
    setWrongIds([]);
    setSolved(false);
    setDone(false);
    stopSpeech();
    setIsSpeaking(false);
  }, [mode]);

  const deck = useMemo(
    () => deterministicShuffle(items, roundSeed * 31 + (mode === 'listen-catch' ? 7 : 3)),
    [items, roundSeed, mode]
  );

  const currentTarget = deck[qIdx] ?? null;

  const choices = useMemo(() => {
    if (!currentTarget) return [];
    const others = deterministicShuffle(
      items.filter((i) => i.id !== currentTarget.id),
      roundSeed * 97 + qIdx * 13
    ).slice(0, 3);
    return deterministicShuffle([currentTarget, ...others], roundSeed * 53 + qIdx * 19);
  }, [currentTarget, items, roundSeed, qIdx]);

  const focusedItem = items.find((i) => i.id === focusedId) ?? null;

  const handleUnsealTile = (item: VocabItem) => {
    const firstReveal = !revealedIds.includes(item.id);
    if (firstReveal) {
      setRevealedIds((prev) => [...prev, item.id]);
      playChime('seal', muted);
    } else {
      playChime('select', muted);
    }
    setFocusedId(item.id);
    speakMandarin(item.hanzi.split('/')[0].trim(), muted);
  };

  const handleUnsealAll = () => {
    playChime('seal', muted);
    setRevealedIds(items.map((i) => i.id));
  };

  const handlePlayListening = (rate = 1) => {
    if (!currentTarget) return;
    stopSpeech();
    speakMandarinWithEvents(currentTarget.hanzi.split('/')[0].trim(), muted, {
      rate,
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  };

  const handlePickChallengeOption = (opt: VocabItem) => {
    if (!currentTarget || solved || wrongIds.includes(opt.id)) return;
    if (opt.id === currentTarget.id) {
      setSolved(true);
      const pts = wrongIds.length === 0 ? 10 : wrongIds.length === 1 ? 6 : 3;
      setScore((s) => s + pts);
      setStreak((prev) => {
        const next = prev + 1;
        setBestStreak((b) => Math.max(b, next));
        return next;
      });
      playChime('correct', muted);
      speakMandarin(currentTarget.hanzi.split('/')[0].trim(), muted);
    } else {
      setWrongIds((prev) => [...prev, opt.id]);
      setStreak(0);
      playChime('wrong', muted);
    }
  };

  const handleNextChallenge = () => {
    if (qIdx < deck.length - 1) {
      setQIdx((i) => i + 1);
      setWrongIds([]);
      setSolved(false);
      playChime('select', muted);
    } else {
      setDone(true);
      playChime('seal', muted);
    }
  };

  const handleRestartChallenge = () => {
    setRoundSeed((s) => s + 1);
    setQIdx(0);
    setWrongIds([]);
    setSolved(false);
    setStreak(0);
    setScore(0);
    setDone(false);
    playChime('select', muted);
  };

  return (
    <div className="space-y-6">
      {/* Action Cue Header (Training World principle: instant What / How) */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-[#D5A34A]/50 bg-[#10201E]/86 p-5 shadow-xl sm:flex-row sm:items-center">
        <div className="flex items-center gap-3.5">
          <TravelerMascot
            size="sm"
            animated={solved}
            showBubble={false}
          />
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-[11px] font-bold text-[#FAF4E8] ${
                  mode === 'discover'
                    ? 'bg-[#2D6A4F]'
                    : mode === 'picture-match'
                    ? 'bg-[#C84B31]'
                    : 'bg-[#2E5A78]'
                }`}
              >
                {mode === 'discover' ? (
                  <LockOpen className="h-3 w-3" />
                ) : mode === 'picture-match' ? (
                  <ImageIcon className="h-3 w-3" />
                ) : (
                  <Headphones className="h-3 w-3" />
                )}
                <span>
                  {mode === 'discover'
                    ? 'Discover'
                    : mode === 'picture-match'
                    ? 'Picture Match'
                    : 'Listen & Catch'}
                </span>
              </span>
              {mode !== 'discover' && streak >= 2 && (
                <span className="rounded-full bg-[#E5C17B] px-2.5 py-0.5 text-[11px] font-bold text-[#182D2B]">
                  {streak} in a row!
                </span>
              )}
            </div>
            <p className="text-sm font-semibold text-[#FAF4E8]">
              {mode === 'discover'
                ? 'Tap each sealed tile to uncover its picture, Chinese word, and sound.'
                : mode === 'picture-match'
                ? 'Look at the picture — tap the matching Chinese word!'
                : 'Tap Listen, then catch the Chinese word you hear!'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {mode === 'discover' && revealedIds.length < items.length && (
            <button
              type="button"
              onClick={handleUnsealAll}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E5C17B]/55 bg-[#182D2B] px-3.5 py-2 text-xs font-semibold text-[#E5C17B] transition-colors hover:bg-[#2D6A4F] hover:text-[#FAF4E8]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Reveal All ({revealedIds.length}/{items.length})</span>
            </button>
          )}
          {mode !== 'discover' && (
            <div className="rounded-full border border-[#E5C17B]/40 bg-[#182D2B] px-3.5 py-1.5 text-xs font-bold text-[#E5C17B] tabular-nums">
              {Math.min(qIdx + 1, deck.length)}/{deck.length} · {score} pts
            </div>
          )}
        </div>
      </div>

      {/* MODE 1: UNSEAL & DISCOVER (Mystery-box inspired tactile reveal board) */}
      {mode === 'discover' && (
        <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
          {/* Sealed / Discovered Object Grid */}
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3">
            {items.map((item, idx) => {
              const isOpen = revealedIds.includes(item.id);
              const isFocused = focusedId === item.id;
              const isMastered = masteredVocab.includes(item.id);
              const tint = DISCOVERY_TINTS[idx % DISCOVERY_TINTS.length];

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleUnsealTile(item)}
                  className={`group relative flex min-h-[146px] flex-col items-center justify-center rounded-3xl border-2 p-3 text-center transition-all duration-200 active:scale-95 ${
                    isOpen
                      ? isFocused
                        ? 'scale-[1.02] border-[#E5C17B] bg-[#FFFDF8] shadow-[0_14px_28px_-10px_rgba(229,193,123,0.45)] ring-2 ring-[#E5C17B]/50'
                        : isMastered
                        ? 'border-[#2D6A4F]/65 bg-[#EEF7F1] hover:-translate-y-0.5'
                        : 'border-[#D5A34A]/50 bg-[#FAF4E8] hover:-translate-y-0.5 hover:border-[#E5C17B]'
                      : `bg-gradient-to-br ${tint.sealed} ${tint.rim} hover:-translate-y-1 hover:shadow-xl`
                  }`}
                >
                  {isMastered && isOpen && (
                    <span className="absolute right-2.5 top-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#2D6A4F] text-[#FAF4E8] shadow-sm">
                      <Check className="h-3.5 w-3.5 text-[#E5C17B]" />
                    </span>
                  )}

                  {isOpen ? (
                    <div className="flex flex-col items-center gap-1.5">
                      <div className="transition-transform duration-200 group-hover:scale-110">
                        <VocabIllustration id={item.id} accent={accent} size="sm" />
                      </div>
                      <ChineseText
                        zh={item.hanzi.split('/')[0].trim()}
                        pinyin={item.pinyin.split('/')[0].trim()}
                        size="sm"
                        tone="dark"
                        align="center"
                        zhClassName="text-lg font-bold text-[#182D2B] leading-tight"
                        pinyinClassName="text-[11px] font-semibold text-[#8F5B1F]"
                      />
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-[#FAF4E8]">
                      <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#E5C17B]/45 bg-[#10201E]/45 text-lg font-bold text-[#E5C17B] shadow-inner transition-transform duration-200 group-hover:rotate-6 group-hover:scale-110">
                        ?
                      </span>
                      <span className="text-[11px] font-semibold text-[#FAF4E8]/85">
                        Tap to Discover
                      </span>
                      <span className="rounded-full bg-black/20 px-2 py-0.5 text-[10px] font-medium text-[#E5C17B] tabular-nums">
                        #{idx + 1}
                      </span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Focused Discovery Pedestal */}
          <div className="flex flex-col justify-between rounded-3xl border-2 border-[#D5A34A]/65 bg-[#FAF4E8] p-6 text-[#29231F] shadow-2xl">
            {focusedItem ? (
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-[#E9F5EE] px-3 py-1 text-xs font-bold text-[#2D6A4F]">
                    Discovered Word
                  </span>
                  <span className="rounded-full border border-[#D5A34A]/35 bg-[#F4EAD5] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[#6B5A48]">
                    {focusedItem.partOfSpeech}
                  </span>
                </div>

                <div className="flex flex-col items-center gap-4 text-center">
                  <button
                    type="button"
                    onClick={() => speakMandarin(focusedItem.hanzi.split('/')[0].trim(), muted)}
                    aria-label={`Tap picture to hear ${focusedItem.hanzi}`}
                    className="group relative flex items-center justify-center rounded-3xl border border-[#D5A34A]/35 bg-[#FFFDF8] p-4 shadow-md transition-transform hover:scale-105 active:scale-95"
                  >
                    <div className="scale-110">
                      <VocabIllustration id={focusedItem.id} accent={accent} />
                    </div>
                    <span className="absolute -bottom-2.5 right-3 flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#FAF4E8] bg-[#8F2028] text-[#FAF4E8] shadow-md transition-transform group-hover:scale-110">
                      <Volume2 className="h-4 w-4" />
                    </span>
                  </button>

                  <ChineseText
                    zh={focusedItem.hanzi}
                    pinyin={focusedItem.pinyin}
                    en={focusedItem.english}
                    size="hero"
                    tone="dark"
                    align="center"
                    zhClassName="text-4xl font-bold text-[#182D2B]"
                    pinyinClassName="text-lg font-semibold text-[#8F5B1F]"
                    enClassName="text-base font-bold text-[#29231F]"
                  />

                  <button
                    type="button"
                    onClick={() => speakMandarin(focusedItem.hanzi.split('/')[0].trim(), muted)}
                    className={`inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2 text-xs font-bold text-[#FAF4E8] shadow-md transition-transform hover:scale-105 ${
                      isLesson6 ? 'bg-[#8F2028] hover:bg-[#A92831]' : 'bg-[#2D6A4F] hover:bg-[#1E4F3A]'
                    }`}
                  >
                    <Volume2 className="h-4 w-4 text-[#E5C17B]" />
                    <span>Hear Word</span>
                  </button>
                </div>

                {/* Example Sentence */}
                <div className="space-y-2 rounded-2xl border border-[#D5A34A]/35 bg-[#F4EAD5]/85 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <ChineseText
                      zh={focusedItem.exampleZh}
                      pinyin={focusedItem.examplePinyin}
                      en={focusedItem.exampleEn}
                      size="sm"
                      tone="dark"
                      align="left"
                      zhClassName="text-base font-semibold text-[#182D2B]"
                      pinyinClassName="text-xs text-[#8F5B1F]"
                      enClassName="text-xs text-[#5A4735]"
                    />
                    <button
                      type="button"
                      onClick={() => speakMandarin(focusedItem.exampleZh, muted)}
                      aria-label={`Play example ${focusedItem.exampleZh}`}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FFFDF8] text-[#8F2028] shadow-sm hover:bg-[#8F2028] hover:text-[#FAF4E8]"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {focusedItem.note && (
                    <p className="border-t border-[#D5A34A]/25 pt-2 text-xs text-[#8F5B1F]">
                      <AnnotatedProse text={focusedItem.note} tone="dark" />
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      onToggleMastered(focusedItem.id);
                      playChime('select', muted);
                    }}
                    className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-2xl border px-4 py-2 text-xs font-bold transition-all ${
                      masteredVocab.includes(focusedItem.id)
                        ? 'border-[#2D6A4F] bg-[#2D6A4F] text-[#FAF4E8] shadow-md'
                        : 'border-[#D5A34A]/65 bg-[#FFFDF8] text-[#29231F] hover:border-[#2D6A4F]'
                    }`}
                  >
                    {masteredVocab.includes(focusedItem.id) && (
                      <Check className="h-4 w-4 text-[#E5C17B]" />
                    )}
                    <span>
                      {masteredVocab.includes(focusedItem.id)
                        ? 'Mastered!'
                        : 'Stamp Mastered'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onModeChange('picture-match')}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl bg-[#8F2028] px-4 py-2 text-xs font-bold text-[#FAF4E8] shadow-md transition-colors hover:bg-[#A92831]"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#E5C17B]" />
                    <span>Quiz These</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center gap-3 py-10 text-center text-[#5A4735]">
                <TravelerMascot size="md" animated />
                <p className="text-sm font-semibold">Tap any sealed tile on the left to reveal a word!</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODE 2 & 3: PICTURE MATCH / LISTEN & CATCH MINI-CHALLENGES */}
      {mode !== 'discover' && (
        <div className="rounded-3xl border-2 border-[#D5A34A]/60 bg-[#FAF4E8] p-6 text-[#29231F] shadow-2xl md:p-8">
          {done ? (
            <div className="flex flex-col items-center gap-4 py-6 text-center">
              <TravelerMascot size="lg" animated />
              <ChineseText
                zh="太棒了！"
                pinyin="Tài bàng le!"
                en={`You scored ${score} points · Best streak ${bestStreak}!`}
                size="lg"
                tone="dark"
                align="center"
                zhClassName="text-3xl font-bold text-[#182D2B]"
              />
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleRestartChallenge}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl bg-[#2D6A4F] px-6 py-2.5 text-xs font-bold text-[#FAF4E8] shadow-md hover:bg-[#1E4F3A]"
                >
                  <RotateCcw className="h-4 w-4 text-[#E5C17B]" />
                  <span>Play Again</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onModeChange(mode === 'picture-match' ? 'listen-catch' : 'picture-match')
                  }
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl bg-[#8F2028] px-6 py-2.5 text-xs font-bold text-[#FAF4E8] shadow-md hover:bg-[#A92831]"
                >
                  <Sparkles className="h-4 w-4 text-[#E5C17B]" />
                  <span>
                    {mode === 'picture-match' ? 'Try Listen & Catch' : 'Try Picture Match'}
                  </span>
                </button>
              </div>
            </div>
          ) : currentTarget ? (
            <div className="space-y-6">
              {/* Progress Rail */}
              <div className="flex items-center gap-3">
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#E5D7BC]">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      mode === 'picture-match'
                        ? 'bg-gradient-to-r from-[#C84B31] to-[#D5A34A]'
                        : 'bg-gradient-to-r from-[#2E5A78] to-[#74C69D]'
                    }`}
                    style={{
                      width: `${Math.round(((qIdx + (solved ? 1 : 0)) / Math.max(1, deck.length)) * 100)}%`,
                    }}
                  />
                </div>
                <span className="shrink-0 text-xs font-bold text-[#5A4735] tabular-nums">
                  {qIdx + 1} / {deck.length}
                </span>
              </div>

              {/* Prompt Stage */}
              <div className="flex flex-col items-center gap-4 rounded-3xl border border-[#D5A34A]/40 bg-[#FFFDF8] p-6 text-center shadow-inner">
                {mode === 'picture-match' ? (
                  <>
                    <div className={`transition-transform duration-300 ${solved ? 'scale-110' : ''}`}>
                      <VocabIllustration id={currentTarget.id} accent={accent} />
                    </div>
                    <p className="text-sm font-bold text-[#182D2B]">
                      {currentTarget.english}
                    </p>
                    <button
                      type="button"
                      onClick={() => handlePlayListening(1)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#8F2028]/30 bg-[#FDF1EC] px-4 py-1.5 text-xs font-semibold text-[#8F2028] hover:bg-[#8F2028] hover:text-[#FAF4E8]"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>Hint: Hear Word</span>
                    </button>
                  </>
                ) : (
                  <>
                    {/* Pulsing Sound-Wave Orb */}
                    <div className="flex h-10 items-center justify-center gap-1.5" aria-hidden="true">
                      {[0.45, 0.9, 0.6, 1, 0.7, 0.95, 0.5].map((h, i) => (
                        <span
                          key={i}
                          className={`w-1.5 rounded-full bg-[#2E5A78] transition-all ${
                            isSpeaking ? 'animate-wave' : 'opacity-35'
                          }`}
                          style={{
                            height: `${Math.round(h * 32)}px`,
                            animationDelay: `${i * 0.09}s`,
                          }}
                        />
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => handlePlayListening(1)}
                        className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#2E5A78] px-6 py-2.5 text-sm font-bold text-[#FAF4E8] shadow-md transition-transform hover:scale-105 active:scale-95"
                      >
                        <Volume2 className="h-5 w-5 text-[#E5C17B]" />
                        <span>{isSpeaking ? 'Playing…' : 'Listen'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePlayListening(0.72)}
                        className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-[#2E5A78]/35 bg-[#EBF3F8] px-4 py-2.5 text-xs font-bold text-[#2E5A78] hover:bg-[#2E5A78] hover:text-[#FAF4E8]"
                      >
                        <span>Slow (0.7×)</span>
                      </button>
                    </div>
                    {solved && (
                      <p className="text-xs font-semibold text-[#2D6A4F]">
                        {currentTarget.english}
                      </p>
                    )}
                  </>
                )}
              </div>

              {/* 4 Tactile Choice Tiles (always Hanzi + Pinyin together) */}
              <div className="grid grid-cols-2 gap-3.5">
                {choices.map((opt) => {
                  const isWrong = wrongIds.includes(opt.id);
                  const isRight = opt.id === currentTarget.id;

                  let cls =
                    'border-[#D5A34A]/45 bg-[#FFFDF8] text-[#29231F] hover:-translate-y-0.5 hover:border-[#8F2028] shadow-sm';
                  if (solved && isRight) {
                    cls = 'border-[#2D6A4F] bg-[#2D6A4F] text-[#FAF4E8] shadow-lg scale-[1.02]';
                  } else if (isWrong) {
                    cls = 'border-[#8F2028]/50 bg-[#FDF1EC] text-[#8F2028] opacity-60';
                  } else if (solved) {
                    cls = 'border-[#29231F]/10 bg-[#F4EAD5]/50 opacity-45';
                  }

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={solved || isWrong}
                      onClick={() => handlePickChallengeOption(opt)}
                      className={`relative flex min-h-[96px] flex-col items-center justify-center gap-2 rounded-3xl border-2 p-4 text-center transition-all ${cls}`}
                    >
                      {solved && isRight && (
                        <span className="absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-full bg-[#E5C17B] text-[#182D2B]">
                          <Check className="h-4 w-4" />
                        </span>
                      )}
                      {isWrong && (
                        <span className="absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-full bg-[#8F2028]/15 text-[#8F2028]">
                          <X className="h-4 w-4" />
                        </span>
                      )}
                      {mode === 'listen-catch' && (
                        <VocabIllustration id={opt.id} accent={accent} size="sm" />
                      )}
                      <ChineseText
                        zh={opt.hanzi.split('/')[0].trim()}
                        pinyin={opt.pinyin.split('/')[0].trim()}
                        size="md"
                        tone={solved && isRight ? 'light' : 'dark'}
                        align="center"
                        zhClassName="text-xl md:text-2xl font-bold leading-tight"
                        pinyinClassName={`text-xs font-semibold ${
                          solved && isRight ? 'text-[#E5C17B]' : 'text-[#8F5B1F]'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              {/* Feedback Strip */}
              {solved ? (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#2D6A4F]/35 bg-[#E9F5EE] p-4">
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-[#1B4332]">
                      Spot on! {wrongIds.length === 0 ? '+10 pts' : wrongIds.length === 1 ? '+6 pts' : '+3 pts'}
                    </p>
                    <ChineseText
                      zh={currentTarget.exampleZh}
                      pinyin={currentTarget.examplePinyin}
                      en={currentTarget.exampleEn}
                      size="xs"
                      tone="dark"
                      align="left"
                      zhClassName="text-sm font-semibold text-[#182D2B]"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {!masteredVocab.includes(currentTarget.id) && (
                      <button
                        type="button"
                        onClick={() => {
                          onToggleMastered(currentTarget.id);
                          playChime('seal', muted);
                        }}
                        className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#2D6A4F]/45 bg-[#FFFDF8] px-3.5 py-2 text-xs font-bold text-[#2D6A4F] hover:bg-[#2D6A4F] hover:text-[#FAF4E8]"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>Stamp Mastered</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleNextChallenge}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#8F2028] px-5 py-2 text-xs font-bold text-[#FAF4E8] shadow-md hover:bg-[#A92831]"
                    >
                      <span>{qIdx < deck.length - 1 ? 'Next Word' : 'Finish Round'}</span>
                    </button>
                  </div>
                </div>
              ) : (
                wrongIds.length > 0 && (
                  <p className="text-center text-xs font-semibold text-[#8F2028]">
                    Try another tile — listen closely and match!
                  </p>
                )
              )}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
};
