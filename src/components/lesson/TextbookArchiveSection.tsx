import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Play,
  RotateCcw,
  Square,
  Volume2,
} from 'lucide-react';
import {
  TEXTBOOK_CURRICULUM,
  TextbookDialogueSection,
} from '../../data/textbookCurriculum';
import { PracticeMistake } from '../../data/adventureState';
import { playChime, speakMandarin, speakSequence, stopSpeech } from '../../utils/audio';
import { AnnotatedProse } from '../AnnotatedProse';
import { ChineseText } from '../ChineseText';
import { SourceBadge } from '../SourceBadge';

// ---------------------------------------------------------------------------
// 1. Original Textbook Vocabulary (used inside VocabularyHouse)
// ---------------------------------------------------------------------------

interface TextbookVocabSectionProps {
  lessonId: 'lesson-5' | 'lesson-6';
  muted: boolean;
  existingHanzi: Set<string>;
  masteredVocab: string[];
  onToggleMastered: (id: string) => void;
}

export const TextbookVocabSection: React.FC<TextbookVocabSectionProps> = ({
  lessonId,
  muted,
  existingHanzi,
  masteredVocab,
  onToggleMastered,
}) => {
  const data = TEXTBOOK_CURRICULUM[lessonId];
  const isLesson6 = lessonId === 'lesson-6';
  void existingHanzi;

  return (
    <section className="space-y-5 border-t border-[#D5A34A]/35 pt-8">
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <SourceBadge kind="original" tone="light" label="Textbook" />
          </div>
          <ChineseText
            as="h3"
            zh="课文生词表"
            pinyin="Kèwén shēngcí biǎo"
            en={`Textbook New Words · ${data.sourceLabel}`}
            size="lg"
            tone="light"
            align="left"
            zhClassName="text-2xl leading-none"
            pinyinClassName="text-xs text-[#E5C17B] mt-1"
            enClassName="text-xs text-[#F1E5CC]/80 mt-0.5"
          />
        </div>
      </div>

      {/* Objectives & Warm-up Bar */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-3xl border border-[#D5A34A]/40 bg-[#10201E]/78 p-5 shadow-lg">
          <p className="text-xs font-semibold text-[#E5C17B]">
            Lesson Objectives · Original Textbook
          </p>
          <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#F1E5CC]/88">
            {data.objectives.map((obj, idx) => (
              <li key={obj.id} className="flex gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#E5C17B]/20 text-[11px] font-bold text-[#E5C17B] tabular-nums">
                  {idx + 1}
                </span>
                <span>
                  <AnnotatedProse text={obj.en} tone="light" />
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-3 rounded-3xl border border-[#D5A34A]/40 bg-[#10201E]/78 p-5 shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#E5C17B]">
              Warm-Up · {data.warmup.instructionEn}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {data.warmup.items.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => speakMandarin(w.zh, muted)}
                className="flex flex-col items-start gap-1 rounded-2xl border border-[#D5A34A]/35 bg-[#182D2B]/75 px-3 py-2.5 text-left transition-all hover:-translate-y-0.5 hover:border-[#E5C17B]"
              >
                <span className="rounded-full bg-[#E5C17B]/18 px-2 py-0.5 text-[10px] font-semibold text-[#E5C17B]">
                  {w.letter}
                </span>
                <ChineseText
                  zh={w.zh}
                  pinyin={w.pinyin}
                  en={w.en}
                  size="sm"
                  tone="light"
                  align="left"
                  zhClassName="text-sm leading-snug"
                  pinyinClassName="text-[10px] text-[#E5C17B]"
                  enClassName="text-[10px] text-[#F1E5CC]/72"
                />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Textbook New Words Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data.newWords.map((entry) => {
          const isMastered = masteredVocab.includes(entry.id);
          return (
            <article
              key={entry.id}
              className={`flex flex-col justify-between rounded-3xl border bg-[#FAF4E8] p-5 shadow-md transition-all ${
                isMastered
                  ? 'border-[#2D6A4F]/55 ring-1 ring-[#2D6A4F]/25'
                  : 'border-[#D5A34A]/45 hover:border-[#D5A34A]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 pb-2.5">
                  <span className="rounded-full bg-[#182D2B]/8 px-2.5 py-0.5 text-[10px] font-semibold text-[#182D2B]/80">
                    {entry.textRef} · {entry.partOfSpeech}
                  </span>
                </div>

                <div className="flex items-start justify-between gap-2">
                  <ChineseText
                    zh={entry.hanzi}
                    pinyin={entry.pinyin}
                    en={entry.english}
                    size="md"
                    tone="dark"
                    align="left"
                    zhClassName="text-xl font-bold"
                    pinyinClassName="text-xs text-[#8F5B1F]"
                  />
                  <button
                    type="button"
                    onClick={() => speakMandarin(entry.hanzi, muted)}
                    aria-label={`Play pronunciation for ${entry.hanzi}`}
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border shadow-sm transition-colors ${
                      isLesson6
                        ? 'border-[#8F2028]/35 bg-[#FFFDF8] text-[#8F2028] hover:bg-[#8F2028] hover:text-[#FAF4E8]'
                        : 'border-[#182D2B]/30 bg-[#FFFDF8] text-[#182D2B] hover:bg-[#182D2B] hover:text-[#FAF4E8]'
                    }`}
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>

                {entry.exampleZh && entry.examplePinyin && (
                  <div className="mt-3.5 flex items-start justify-between gap-2 rounded-2xl border border-[#D5A34A]/25 bg-[#F4EAD5]/70 p-3">
                    <ChineseText
                      zh={entry.exampleZh}
                      pinyin={entry.examplePinyin}
                      en={entry.exampleEn}
                      size="xs"
                      tone="dark"
                      align="left"
                      zhClassName="text-xs font-medium"
                      pinyinClassName="text-[10px] text-[#8F5B1F]"
                      enClassName="text-[10px] text-[#29231F]/70"
                    />
                    <button
                      type="button"
                      onClick={() => speakMandarin(entry.exampleZh!, muted)}
                      aria-label={`Play example sentence ${entry.exampleZh}`}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FFFDF8] text-[#8F2028]/80 shadow-sm hover:bg-[#8F2028] hover:text-[#FAF4E8]"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    onToggleMastered(entry.id);
                    playChime('select', muted);
                  }}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    isMastered
                      ? 'border-[#2D6A4F] bg-[#2D6A4F] text-[#FAF4E8]'
                      : 'border-[#29231F]/20 bg-[#FFFDF8] text-[#29231F] hover:border-[#8F2028]'
                  }`}
                >
                  {isMastered && <Check className="h-3.5 w-3.5 text-[#E5C17B]" />}
                  <span>{isMastered ? 'Mastered' : 'Mark Mastered'}</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};

// ---------------------------------------------------------------------------
// 2. Original Textbook Texts 1–3 Reader (used inside DialoguePavilion)
// ---------------------------------------------------------------------------

interface TextbookTextsReaderProps {
  lessonId: 'lesson-5' | 'lesson-6';
  muted: boolean;
  onZoneComplete?: () => void;
  onMistake?: (mistake: Omit<PracticeMistake, 'id' | 'createdAt' | 'reviewed'>) => void;
}

export const TextbookTextsReader: React.FC<TextbookTextsReaderProps> = ({
  lessonId,
  muted,
  onZoneComplete,
  onMistake,
}) => {
  const data = TEXTBOOK_CURRICULUM[lessonId];
  const [selectedTextIdx, setSelectedTextIdx] = useState(0);
  const [activeLineIdx, setActiveLineIdx] = useState<number | null>(null);
  const [listeningAnswers, setListeningAnswers] = useState<Record<string, string>>({});
  const [revealedComp, setRevealedComp] = useState<Record<string, boolean>>({});
  const cancelRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    setSelectedTextIdx(0);
    setActiveLineIdx(null);
    setListeningAnswers({});
    setRevealedComp({});
    return () => {
      if (cancelRef.current) cancelRef.current();
      stopSpeech();
    };
  }, [lessonId]);

  const currentText: TextbookDialogueSection | undefined = data.texts[selectedTextIdx];
  if (!currentText) return null;

  const handleTogglePlayAll = () => {
    if (activeLineIdx !== null) {
      if (cancelRef.current) cancelRef.current();
      stopSpeech();
      setActiveLineIdx(null);
      return;
    }
    const cancel = speakSequence(
      currentText.lines.map((l) => l.zh),
      muted,
      (idx) => {
        setActiveLineIdx(idx);
        if (idx === null) onZoneComplete?.();
      }
    );
    cancelRef.current = cancel || null;
  };

  const handleAnswerListening = (
    q: NonNullable<TextbookDialogueSection['listeningQuestions']>[number],
    chosenId: string
  ) => {
    if (listeningAnswers[q.id] || !q.options || !q.correctOptionId) return;
    setListeningAnswers((prev) => ({ ...prev, [q.id]: chosenId }));
    const isCorrect = chosenId === q.correctOptionId;
    playChime(isCorrect ? 'correct' : 'wrong', muted);
    const correctOpt = q.options.find((o) => o.id === q.correctOptionId);
    const chosenOpt = q.options.find((o) => o.id === chosenId);
    if (!isCorrect && onMistake && correctOpt) {
      onMistake({
        lessonId,
        activityType: 'listening',
        promptZh: q.promptZh,
        promptPinyin: q.promptPinyin,
        promptEn: q.promptEn,
        yourAnswerZh: chosenOpt?.zh,
        yourAnswerPinyin: chosenOpt?.pinyin,
        yourAnswerEn: chosenOpt?.en ?? 'Incorrect choice',
        correctAnswerZh: correctOpt.zh,
        correctAnswerPinyin: correctOpt.pinyin,
        correctAnswerEn: correctOpt.en,
        retryOptions: q.options,
        correctOptionId: q.correctOptionId,
        explanation: `From ${currentText.label} (New HSK Course 1, Audio ${currentText.audioTrack}): the correct answer is ${correctOpt.zh} (${correctOpt.pinyin}, ${correctOpt.en}).`,
      });
    } else if (isCorrect) {
      onZoneComplete?.();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <SourceBadge kind="original" tone="light" label={data.sourceLabel} />
          <span className="rounded-full border border-[#D5A34A]/35 bg-[#10201E]/75 px-3 py-1 text-[11px] font-medium text-[#E5C17B]">
            Audio Track {currentText.audioTrack}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-2xl border border-[#D5A34A]/35 bg-[#10201E]/85 p-1">
            {data.texts.map((t, idx) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  if (cancelRef.current) cancelRef.current();
                  stopSpeech();
                  setActiveLineIdx(null);
                  setSelectedTextIdx(idx);
                  playChime('select', muted);
                }}
                className={`min-h-[38px] rounded-xl px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  selectedTextIdx === idx
                    ? 'border border-[#E5C17B]/50 bg-[#182D2B] text-[#E5C17B] shadow-sm'
                    : 'text-[#F1E5CC]/75 hover:text-[#F1E5CC]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleTogglePlayAll}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-2xl border border-[#E5C17B]/75 bg-[#8F2028] px-4 py-2 text-xs font-semibold text-[#FAF4E8] shadow-sm transition-colors hover:bg-[#A92831] whitespace-nowrap"
          >
            {activeLineIdx !== null ? (
              <>
                <Square className="h-3.5 w-3.5 fill-current text-[#E5C17B]" />
                <span>Stop</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-current text-[#E5C17B]" />
                <span>Play {currentText.label}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Setting Card */}
      <div className="space-y-2.5 rounded-3xl border border-[#D5A34A]/45 bg-[#10201E]/82 p-5 shadow-lg">
        <ChineseText
          zh={currentText.settingZh}
          pinyin={currentText.settingPinyin}
          en={currentText.settingEn}
          size="md"
          tone="light"
          align="left"
          pinyinClassName="text-xs text-[#E5C17B]"
        />
        <p className="text-xs text-[#F1E5CC]/75">
          <span className="font-semibold text-[#E5C17B]">Instruction:</span>{' '}
          {currentText.instructionEn} · {currentText.roleplayInstructionEn}
        </p>
      </div>

      {/* Dialogue Lines */}
      <div className="space-y-3.5">
        {currentText.lines.map((line, idx) => {
          const isActive = activeLineIdx === idx;
          const isEven = idx % 2 === 0;
          return (
            <div
              key={line.id}
              className={`flex ${isEven ? 'justify-start' : 'justify-end'}`}
            >
              <div
                className={`flex w-full max-w-2xl items-start gap-4 border p-4 transition-all md:p-5 ${
                  isEven
                    ? 'rounded-3xl rounded-bl-md'
                    : 'rounded-3xl rounded-br-md'
                } ${
                  isActive
                    ? 'border-[#E5C17B] bg-[#FFFDF8] shadow-[0_12px_28px_rgba(0,0,0,0.4)] ring-2 ring-[#E5C17B]/50'
                    : isEven
                    ? 'border-[#2D6A4F]/35 bg-[#EEF4EE]'
                    : 'border-[#D5A34A]/45 bg-[#FAF4E8]'
                }`}
              >
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 ${
                        isEven ? 'bg-[#2D6A4F]/12' : 'bg-[#8F2028]/10'
                      }`}
                    >
                      <ChineseText
                        zh={line.speakerZh}
                        pinyin={line.speakerPinyin}
                        en={line.speakerEn}
                        size="xs"
                        tone="dark"
                        align="left"
                        zhClassName={`text-xs font-bold ${isEven ? 'text-[#1B4332]' : 'text-[#8F2028]'}`}
                        pinyinClassName="text-[10px] text-[#8F5B1F]"
                        enClassName="text-[10px] text-[#29231F]/65"
                      />
                    </span>
                  </div>

                  <ChineseText
                    zh={line.zh}
                    pinyin={line.pinyin}
                    en={line.en}
                    size="lg"
                    tone="dark"
                    align="left"
                    pinyinClassName="text-[#8F5B1F] font-medium"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (cancelRef.current) cancelRef.current();
                    setActiveLineIdx(idx);
                    speakMandarin(line.zh, muted);
                  }}
                  aria-label={`Play line ${idx + 1}: ${line.zh}`}
                  className={`mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border shadow-sm transition-colors ${
                    isActive
                      ? 'border-[#8F2028] bg-[#8F2028] text-[#FAF4E8]'
                      : 'border-[#8F2028]/30 bg-[#FFFDF8] text-[#8F2028] hover:bg-[#8F2028] hover:text-[#FAF4E8]'
                  }`}
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Interactive Listening Questions */}
      {currentText.listeningQuestions && currentText.listeningQuestions.length > 0 && (
        <div className="space-y-5 rounded-3xl border border-[#D5A34A]/50 bg-[#FAF4E8] p-5 shadow-xl md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#29231F]/10 pb-3">
            <div>
              <SourceBadge kind="original" label="Textbook Listening Check" />
              <p className="mt-1.5 text-xs text-[#29231F]/75">
                {currentText.instructionEn}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setListeningAnswers({})}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#29231F]/15 bg-[#FFFDF8] px-3 py-1.5 text-xs font-semibold text-[#29231F]/75 hover:border-[#8F2028] hover:text-[#8F2028]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {currentText.listeningQuestions.map((q) => {
              const chosen = listeningAnswers[q.id];
              return (
                <div
                  key={q.id}
                  className="space-y-3 rounded-2xl border border-[#D5A34A]/30 bg-[#FFFDF8] p-4 shadow-sm"
                >
                  {q.promptZh && q.promptPinyin ? (
                    <ChineseText
                      zh={q.promptZh}
                      pinyin={q.promptPinyin}
                      en={q.promptEn}
                      size="sm"
                      tone="dark"
                      align="left"
                      zhClassName="text-sm font-semibold"
                    />
                  ) : (
                    <p className="text-sm font-semibold text-[#29231F]">{q.promptEn}</p>
                  )}

                  <div className="space-y-2">
                    {q.options?.map((opt) => {
                      const isPicked = chosen === opt.id;
                      const isRight = opt.id === q.correctOptionId;
                      let cls =
                        'border-[#D5A34A]/30 bg-white hover:border-[#8F2028] text-[#29231F]';
                      if (chosen && isRight) {
                        cls = 'border-[#2D6A4F] bg-[#182D2B] text-[#FAF4E8]';
                      } else if (isPicked && !isRight) {
                        cls = 'border-[#8F2028] bg-[#8F2028]/12 text-[#8F2028]';
                      } else if (chosen) {
                        cls = 'border-[#29231F]/10 bg-[#F4EAD5]/50 opacity-60 text-[#29231F]';
                      }

                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={Boolean(chosen)}
                          onClick={() => handleAnswerListening(q, opt.id)}
                          className={`flex min-h-[46px] w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${cls}`}
                        >
                          <ChineseText
                            zh={opt.zh}
                            pinyin={opt.pinyin}
                            en={opt.en}
                            size="xs"
                            tone={chosen && isRight ? 'light' : 'dark'}
                            align="left"
                            zhClassName="text-sm font-semibold"
                          />
                          <span className="rounded-full bg-black/5 px-2 py-0.5 text-[11px] font-bold uppercase">
                            {opt.id}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Comprehension Questions */}
      {currentText.comprehensionQuestions && currentText.comprehensionQuestions.length > 0 && (
        <div className="space-y-4 rounded-3xl border border-[#D5A34A]/45 bg-[#FAF4E8] p-5 shadow-xl md:p-6">
          <SourceBadge kind="original" label="Answer According to the Text" />
          <div className="grid gap-3 md:grid-cols-2">
            {currentText.comprehensionQuestions.map((q) => {
              const open = Boolean(revealedComp[q.id]);
              return (
                <div
                  key={q.id}
                  className="space-y-3 rounded-2xl border border-[#D5A34A]/30 bg-[#FFFDF8] p-4 shadow-sm"
                >
                  {q.promptZh && q.promptPinyin ? (
                    <ChineseText
                      zh={q.promptZh}
                      pinyin={q.promptPinyin}
                      en={q.promptEn}
                      size="sm"
                      tone="dark"
                      align="left"
                      zhClassName="text-sm font-semibold"
                    />
                  ) : (
                    <p className="text-sm font-semibold text-[#29231F]">{q.promptEn}</p>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      setRevealedComp((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                    }
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#182D2B]/25 bg-[#182D2B]/8 px-3.5 py-1.5 text-xs font-semibold text-[#182D2B] transition-colors hover:bg-[#182D2B] hover:text-[#FAF4E8]"
                  >
                    <span>{open ? 'Hide Model Answer' : 'Reveal Model Answer'}</span>
                    {open ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                  </button>

                  {open && q.answerZh && q.answerPinyin && (
                    <div className="flex items-start justify-between gap-2 rounded-xl border border-[#2D6A4F]/25 bg-[#EEF4EE] p-3">
                      <ChineseText
                        zh={q.answerZh}
                        pinyin={q.answerPinyin}
                        en={q.answerEn}
                        size="sm"
                        tone="dark"
                        align="left"
                        zhClassName="text-base font-semibold text-[#182D2B]"
                      />
                      <button
                        type="button"
                        onClick={() => speakMandarin(q.answerZh!, muted)}
                        aria-label={`Play answer ${q.answerZh}`}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#8F2028] shadow-sm hover:bg-[#8F2028] hover:text-white"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// 3. Original Textbook Grammar & Reference Tables (used inside GrammarGarden)
// ---------------------------------------------------------------------------

interface TextbookGrammarArchiveProps {
  lessonId: 'lesson-5' | 'lesson-6';
  muted: boolean;
}

export const TextbookGrammarArchive: React.FC<TextbookGrammarArchiveProps> = ({
  lessonId,
  muted,
}) => {
  const data = TEXTBOOK_CURRICULUM[lessonId];

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-2">
          <SourceBadge kind="original" tone="light" label={`Original Textbook Grammar · ${data.sourceLabel}`} />
          <ChineseText
            as="h3"
            zh="课文语法注释"
            pinyin="Kèwén yǔfǎ zhùshì"
            en="Authoritative Language Points"
            size="lg"
            tone="light"
            align="left"
            zhClassName="text-2xl leading-none"
            pinyinClassName="text-xs text-[#E5C17B] mt-1"
            enClassName="text-xs text-[#F1E5CC]/80 mt-0.5"
          />
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {data.grammar.map((g) => (
          <article
            key={g.id}
            className="flex flex-col justify-between rounded-3xl border border-[#D5A34A]/50 bg-[#FAF4E8] p-5 shadow-lg md:p-6"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full border border-[#182D2B]/20 bg-[#182D2B]/10 px-3 py-1 text-[11px] font-semibold text-[#182D2B]">
                  Grammar {g.numberLabel}
                </span>
              </div>

              <ChineseText
                zh={g.titleZh}
                pinyin={g.titlePinyin}
                en={g.titleEn}
                size="md"
                tone="dark"
                align="left"
                zhClassName="text-lg font-bold text-[#8F2028]"
                pinyinClassName="text-[11px] text-[#8F5B1F]"
              />

              <div className="rounded-2xl border border-[#2D6A4F]/25 bg-[#EEF4EE] p-3">
                <ChineseText
                  zh={g.patternZh}
                  pinyin={g.patternPinyin}
                  size="xs"
                  tone="dark"
                  align="left"
                  zhClassName="text-xs font-semibold text-[#182D2B]"
                  pinyinClassName="text-[10px] text-[#8F5B1F]"
                />
              </div>

              <p className="text-xs leading-relaxed text-[#29231F]/82">
                <AnnotatedProse text={g.ruleSummaryEn} tone="dark" />
              </p>
            </div>

            <div className="mt-4 space-y-2.5 border-t border-[#29231F]/10 pt-4">
              {g.examples.map((ex, i) => (
                <div
                  key={i}
                  className="flex items-start justify-between gap-2 rounded-2xl border border-[#D5A34A]/30 bg-[#FFFDF8] p-3 shadow-sm"
                >
                  <div className="space-y-1">
                    <ChineseText
                      zh={ex.zh}
                      pinyin={ex.pinyin}
                      en={ex.en}
                      size="xs"
                      tone="dark"
                      align="left"
                      zhClassName="text-sm font-semibold"
                      pinyinClassName="text-[10px] text-[#8F5B1F]"
                    />
                    {ex.note && (
                      <p className="text-[10px] font-medium text-[#182D2B]/75">
                        {ex.note}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => speakMandarin(ex.zh, muted)}
                    aria-label={`Play example ${ex.zh}`}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F4EAD5] text-[#8F2028] transition-colors hover:bg-[#8F2028] hover:text-[#FAF4E8]"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>

      {/* Lesson 5 Reference Tables: 12 Months & 7 Weekdays */}
      {data.referenceTables && (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="rounded-3xl border border-[#D5A34A]/50 bg-[#FAF4E8] p-5 shadow-lg">
            <div className="flex items-center justify-between gap-2 border-b border-[#29231F]/10 pb-3">
              <ChineseText
                zh="十二个月"
                pinyin="Shí’èr gè yuè"
                en="12 Months · Click to Listen"
                size="sm"
                tone="dark"
                align="left"
                zhClassName="text-base font-bold text-[#182D2B]"
              />
              <SourceBadge kind="original" label="Reference Table" />
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
              {data.referenceTables.months.map((m) => (
                <button
                  key={m.zh}
                  type="button"
                  onClick={() => speakMandarin(m.zh, muted)}
                  className="flex flex-col items-center rounded-2xl border border-[#D5A34A]/35 bg-[#FFFDF8] px-2 py-2.5 text-center shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#8F2028]"
                >
                  <ChineseText
                    zh={m.zh}
                    pinyin={m.pinyin}
                    en={m.en}
                    size="xs"
                    tone="dark"
                    align="center"
                    zhClassName="text-sm font-semibold"
                    pinyinClassName="text-[10px] text-[#8F5B1F]"
                    enClassName="text-[10px] text-[#29231F]/65"
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-[#D5A34A]/50 bg-[#FAF4E8] p-5 shadow-lg">
            <div className="flex items-center justify-between gap-2 border-b border-[#29231F]/10 pb-3">
              <ChineseText
                zh="一星期七天"
                pinyin="Yì xīngqī qī tiān"
                en="7 Days of the Week · Click to Listen"
                size="sm"
                tone="dark"
                align="left"
                zhClassName="text-base font-bold text-[#182D2B]"
              />
              <SourceBadge kind="original" label="Reference Table" />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {data.referenceTables.weekdays.map((d) => (
                <button
                  key={d.zh}
                  type="button"
                  onClick={() => speakMandarin(d.zh.split('/')[0].trim(), muted)}
                  className="flex flex-col items-center rounded-2xl border border-[#D5A34A]/35 bg-[#FFFDF8] px-2.5 py-2.5 text-center shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#8F2028]"
                >
                  <ChineseText
                    zh={d.zh}
                    pinyin={d.pinyin}
                    en={d.en}
                    size="xs"
                    tone="dark"
                    align="center"
                    zhClassName="text-sm font-semibold"
                    pinyinClassName="text-[10px] text-[#8F5B1F]"
                    enClassName="text-[10px] text-[#29231F]/65"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

// ---------------------------------------------------------------------------
// 4. Comprehensive Exercises & Classroom Activities (PracticeCourtyard)
// ---------------------------------------------------------------------------

const BREAKFAST_OPTIONS = [
  { id: 'baozi', zh: '包子', pinyin: 'bāozi', en: 'steamed bun' },
  { id: 'jiaozi', zh: '饺子', pinyin: 'jiǎozi', en: 'dumplings' },
  { id: 'miantiaor', zh: '面条儿', pinyin: 'miàntiáor', en: 'noodles' },
  { id: 'mifan', zh: '米饭', pinyin: 'mǐfàn', en: 'rice' },
  { id: 'niunai', zh: '牛奶', pinyin: 'niúnǎi', en: 'milk' },
];

const L5_SKILL_CARDS = [
  { id: 'cook', zh: '做饭', pinyin: 'zuò fàn', en: 'cook' },
  { id: 'noodles', zh: '做面条儿', pinyin: 'zuò miàntiáor', en: 'make noodles' },
  { id: 'dumplings', zh: '做饺子', pinyin: 'zuò jiǎozi', en: 'make dumplings' },
  { id: 'dishes', zh: '做中国菜', pinyin: 'zuò Zhōngguó cài', en: 'cook Chinese dishes' },
];

const L6_CE_DIGITS = '213126975002'.split('');
const PHONE_READ: Record<string, { zh: string; py: string }> = {
  '0': { zh: '零', py: 'líng' },
  '1': { zh: '幺', py: 'yāo' },
  '2': { zh: '二', py: 'èr' },
  '3': { zh: '三', py: 'sān' },
  '5': { zh: '五', py: 'wǔ' },
  '6': { zh: '六', py: 'liù' },
  '7': { zh: '七', py: 'qī' },
  '9': { zh: '九', py: 'jiǔ' },
};

interface TextbookActivitiesPanelProps {
  lessonId: 'lesson-5' | 'lesson-6';
  muted: boolean;
}

export const TextbookActivitiesPanel: React.FC<TextbookActivitiesPanelProps> = ({
  lessonId,
  muted,
}) => {
  const data = TEXTBOOK_CURRICULUM[lessonId];
  const [skillAnswers, setSkillAnswers] = useState<Record<string, 'can' | 'cannot'>>({});
  const [breakfastPlan, setBreakfastPlan] = useState<{
    mon: string[];
    tue: string[];
    sat: string[];
  }>({
    mon: ['baozi', 'niunai'],
    tue: ['miantiaor'],
    sat: ['jiaozi', 'niunai'],
  });

  const toggleBreakfast = (day: 'mon' | 'tue' | 'sat', itemId: string) => {
    playChime('select', muted);
    setBreakfastPlan((prev) => {
      const list = prev[day];
      const next = list.includes(itemId)
        ? list.filter((i) => i !== itemId)
        : [...list, itemId];
      return { ...prev, [day]: next };
    });
  };

  const renderPlanSentence = (dayZh: string, dayPy: string, ids: string[]) => {
    const selected = BREAKFAST_OPTIONS.filter((o) => ids.includes(o.id));
    if (selected.length === 0) return null;
    const zhList = selected.map((o) => o.zh).join('和');
    const pyList = selected.map((o) => o.pinyin).join(' hé ');
    const fullZh = `${dayZh}早饭我想吃${zhList}。`;
    const fullPy = `${dayPy} zǎofàn wǒ xiǎng chī ${pyList}.`;
    return { fullZh, fullPy };
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1.5">
          <SourceBadge kind="original" tone="light" label="Original Textbook Exercises & Activities" />
          <h3 className="font-display text-lg font-semibold text-[#F1E5CC]">
            Comprehensive Exercises &amp; Classroom Activity
          </h3>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5C17B]/40 bg-[#182D2B]/90 px-4 py-3 text-xs text-[#FAF4E8]">
        <p className="font-medium leading-relaxed text-[#FAF4E8]/92">
          <strong className="text-[#E5C17B]">How to use:</strong> Tap any number or phrase card to hear it spoken aloud, then try the classroom activity with a partner or on your own.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Comprehensive Exercises */}
        <div className="space-y-4 rounded-3xl border border-[#D5A34A]/50 bg-[#FAF4E8] p-5 shadow-lg md:p-6">
          <p className="text-xs font-semibold text-[#182D2B]">
            Comprehensive Exercises
          </p>
          <p className="text-xs leading-relaxed text-[#29231F]/80">
            {data.comprehensiveExercises.instructionEn}
          </p>

          {data.comprehensiveExercises.items.map((item) => (
            <div
              key={item.id}
              className="space-y-2.5 rounded-2xl border border-[#D5A34A]/30 bg-[#FFFDF8] p-4 shadow-sm"
            >
              <p className="text-xs font-medium text-[#29231F]">{item.instructionEn}</p>

              {item.type === 'phone-read' && item.promptZh && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {L6_CE_DIGITS.map((d, idx) => {
                      const info = PHONE_READ[d];
                      const isOne = d === '1';
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => speakMandarin(info.zh, muted)}
                          className={`flex min-w-[40px] flex-col items-center rounded-xl border px-1.5 py-2 shadow-sm transition-all hover:-translate-y-0.5 ${
                            isOne
                              ? 'border-[#C84B31]/55 bg-[#F6DFCF] hover:border-[#8F2028]'
                              : 'border-[#D5A34A]/35 bg-white hover:border-[#8F2028]'
                          }`}
                        >
                          <span className="font-display text-sm font-bold leading-none tabular-nums">
                            {d}
                          </span>
                          <ChineseText
                            zh={info.zh}
                            pinyin={info.py}
                            size="xs"
                            tone="dark"
                            align="center"
                            zhClassName="text-[10px] leading-none"
                            pinyinClassName="text-[9px] text-[#8F5B1F]"
                            className="mt-1"
                          />
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      speakMandarin('二幺三幺，二六九七，五零零二', muted)
                    }
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#8F2028]/35 bg-[#8F2028]/8 px-3.5 py-2 text-xs font-semibold text-[#8F2028] transition-colors hover:bg-[#8F2028] hover:text-[#FAF4E8]"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>Play Textbook Number (2131-2697-5002)</span>
                  </button>
                </div>
              )}

              {item.type !== 'phone-read' && item.promptZh && item.promptPinyin && (
                <ChineseText
                  zh={item.promptZh}
                  pinyin={item.promptPinyin}
                  en={item.promptEn}
                  size="sm"
                  tone="dark"
                  align="left"
                  zhClassName="text-sm font-semibold"
                />
              )}
            </div>
          ))}
        </div>

        {/* Classroom Activity */}
        <div className="space-y-4 rounded-3xl border border-[#D5A34A]/50 bg-[#FAF4E8] p-5 shadow-lg md:p-6">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#8F2028]">
              Classroom Activity · {data.classroomActivity.titleEn}
            </p>
          </div>
          <p className="text-xs leading-relaxed text-[#29231F]/80">
            {data.classroomActivity.instructionEn}
          </p>

          {data.classroomActivity.kind === 'group-game' ? (
            <div className="space-y-2.5">
              {L5_SKILL_CARDS.map((card) => {
                const choice = skillAnswers[card.id];
                const respZh =
                  choice === 'cannot' ? `我不会${card.zh}。` : `我会${card.zh}。`;
                const respPy =
                  choice === 'cannot'
                    ? `Wǒ bú huì ${card.pinyin}.`
                    : `Wǒ huì ${card.pinyin}.`;
                return (
                  <div
                    key={card.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D5A34A]/30 bg-[#FFFDF8] p-3.5 shadow-sm"
                  >
                    <ChineseText
                      zh={`你会${card.zh}吗？`}
                      pinyin={`Nǐ huì ${card.pinyin} ma?`}
                      en={`Can you ${card.en}?`}
                      size="xs"
                      tone="dark"
                      align="left"
                      zhClassName="text-sm font-semibold"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSkillAnswers((p) => ({ ...p, [card.id]: 'can' }));
                          speakMandarin(`我会${card.zh}。`, muted);
                        }}
                        className={`min-h-[40px] rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                          choice === 'can'
                            ? 'border-[#2D6A4F] bg-[#182D2B] text-[#FAF4E8]'
                            : 'border-[#29231F]/20 bg-white text-[#29231F] hover:border-[#2D6A4F]'
                        }`}
                      >
                        <ChineseText
                          zh="会"
                          pinyin="huì"
                          size="xs"
                          tone="inherit"
                          align="center"
                          zhClassName="text-xs leading-none"
                          pinyinClassName="text-[9px]"
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSkillAnswers((p) => ({ ...p, [card.id]: 'cannot' }));
                          speakMandarin(`我不会${card.zh}。`, muted);
                        }}
                        className={`min-h-[40px] rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                          choice === 'cannot'
                            ? 'border-[#8F2028] bg-[#8F2028] text-[#FAF4E8]'
                            : 'border-[#29231F]/20 bg-white text-[#29231F] hover:border-[#8F2028]'
                        }`}
                      >
                        <ChineseText
                          zh="不会"
                          pinyin="bú huì"
                          size="xs"
                          tone="inherit"
                          align="center"
                          zhClassName="text-xs leading-none"
                          pinyinClassName="text-[9px]"
                        />
                      </button>
                    </div>
                    {choice && (
                      <div className="w-full rounded-xl bg-[#EEF4EE] px-3 py-2">
                        <ChineseText
                          zh={respZh}
                          pinyin={respPy}
                          size="xs"
                          tone="dark"
                          align="left"
                          zhClassName="text-xs font-semibold text-[#182D2B]"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-3">
              {/* Xiaoyu Example */}
              <div className="rounded-2xl border border-[#2D6A4F]/25 bg-[#EEF4EE] p-3.5">
                <p className="text-[11px] font-semibold text-[#1B4332]">
                  Model Example · Xiaoyu
                </p>
                <ChineseText
                  zh="星期一我想吃包子和牛奶。"
                  pinyin="Xīngqīyī wǒ xiǎng chī bāozi hé niúnǎi."
                  en="On Monday I would like to have steamed buns and milk."
                  size="xs"
                  tone="dark"
                  align="left"
                  className="mt-1"
                  zhClassName="text-sm font-medium"
                />
              </div>

              {(
                [
                  { key: 'mon', zh: '星期一', py: 'Xīngqīyī', en: 'Monday' },
                  { key: 'tue', zh: '星期二', py: 'Xīngqī’èr', en: 'Tuesday' },
                  { key: 'sat', zh: '星期六', py: 'Xīngqīliù', en: 'Saturday' },
                ] as const
              ).map((day) => {
                const picked = breakfastPlan[day.key];
                const sent = renderPlanSentence(day.zh, day.py, picked);
                return (
                  <div
                    key={day.key}
                    className="space-y-2.5 rounded-2xl border border-[#D5A34A]/30 bg-[#FFFDF8] p-3.5 shadow-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <ChineseText
                        zh={day.zh}
                        pinyin={day.py}
                        en={day.en}
                        size="xs"
                        tone="dark"
                        align="left"
                        zhClassName="text-sm font-bold text-[#8F2028]"
                      />
                      {sent && (
                        <button
                          type="button"
                          onClick={() => speakMandarin(sent.fullZh, muted)}
                          aria-label={`Play sentence for ${day.en}`}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F4EAD5] text-[#8F2028] transition-colors hover:bg-[#8F2028] hover:text-[#FAF4E8]"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {BREAKFAST_OPTIONS.map((opt) => {
                        const active = picked.includes(opt.id);
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => toggleBreakfast(day.key, opt.id)}
                            className={`min-h-[38px] rounded-xl border px-3 py-1.5 transition-colors ${
                              active
                                ? 'border-[#2D6A4F] bg-[#182D2B] text-[#FAF4E8]'
                                : 'border-[#D5A34A]/35 bg-white text-[#29231F] hover:border-[#8F2028]'
                            }`}
                          >
                            <ChineseText
                              zh={opt.zh}
                              pinyin={opt.pinyin}
                              size="xs"
                              tone="inherit"
                              align="center"
                              zhClassName="text-xs leading-none"
                              pinyinClassName={`text-[9px] ${
                                active ? 'text-[#E5C17B]' : 'text-[#8F5B1F]'
                              }`}
                            />
                          </button>
                        );
                      })}
                    </div>
                    {sent && (
                      <div className="rounded-xl bg-[#F4EAD5]/70 px-3 py-2">
                        <ChineseText
                          zh={sent.fullZh}
                          pinyin={sent.fullPy}
                          size="xs"
                          tone="dark"
                          align="left"
                          zhClassName="text-xs font-medium text-[#182D2B]"
                          pinyinClassName="text-[10px] text-[#8F5B1F]"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
