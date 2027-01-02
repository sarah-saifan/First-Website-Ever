import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  HelpCircle,
  RotateCcw,
  Sparkles,
  Type,
  Volume2,
  X,
} from 'lucide-react';
import {
  QuickPracticeQuestion,
  generateQuickPracticeSet,
} from '../../../data/trainingWorldContent';
import {
  ReviewRecord,
  SavedActivitySession,
  SupportingModeId,
  TrainingDifficulty,
  TrainingOption,
  TrainingScope,
} from '../../../data/trainingWorldTypes';
import { playChime, playGameSfx, speakMandarin, stopSpeech } from '../../../utils/audio';
import { AnnotatedProse } from '../../AnnotatedProse';
import { ChineseText } from '../../ChineseText';
import { SourceBadge } from '../../SourceBadge';
import { TravelerMascot } from '../../adventure/TravelerMascot';
import { TrainingSessionSummary } from '../shared/TrainingSessionSummary';
import { TrainingShellHeader } from '../shared/TrainingShellHeader';
import { AtelierListeningBench } from './AtelierListeningBench';
import { AtelierVocabBench } from './AtelierVocabBench';

export interface QuickPracticePayload {
  mode: Exclude<SupportingModeId, 'hanzi'>;
  questions: QuickPracticeQuestion[];
  idx: number;
  score: number;
  review: ReviewRecord[];
  done?: boolean;
}

interface QuickPracticeBenchProps {
  mode: Exclude<SupportingModeId, 'hanzi'>;
  scope: TrainingScope;
  difficulty: TrainingDifficulty;
  includeExtras: boolean;
  muted: boolean;
  savedSession?: SavedActivitySession<QuickPracticePayload>;
  onSaveSession?: (progressLabel: string, payload: QuickPracticePayload) => void;
  onComplete?: (score: number, maxScore: number) => void;
  onBackToHub: () => void;
  onNextDifficulty?: (next: TrainingDifficulty) => void;
}

const MAX_ATTEMPTS = 2;

const MODE_THEME: Record<
  'reading' | 'cloze' | 'grammar',
  {
    zh: string;
    pinyin: string;
    en: string;
    instruction: string;
    subtext: string;
    outerClass: string;
    cardBorder: string;
    softBox: string;
    tagBg: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  reading: {
    zh: '阅读工坊',
    pinyin: 'Yuèdú gōngfáng',
    en: 'Reading Bench',
    instruction: 'Read and find the answer!',
    subtext: 'Read the short story note and tap the best answer.',
    outerClass: 'border-[#91B2DB] bg-gradient-to-b from-[#F4F8FD] to-[#E6EFFA]',
    cardBorder: 'border-[#91B2DB]',
    softBox: 'border-[#B8CFE9] bg-[#F2F7FD]',
    tagBg: 'bg-[#DCE8F8] text-[#26466E]',
    icon: BookOpen,
  },
  cloze: {
    zh: '组句补全',
    pinyin: 'Zǔjù bǔquán',
    en: 'Completion Bench',
    instruction: 'Complete the sentence!',
    subtext: 'Tap a word tile to place it in the blank, then check your sentence.',
    outerClass: 'border-[#E6BE68] bg-gradient-to-b from-[#FFFDF5] to-[#FAF0D7]',
    cardBorder: 'border-[#E6BE68]',
    softBox: 'border-[#EBD091] bg-[#FFF9EB]',
    tagBg: 'bg-[#FAECD0] text-[#7D4C0A]',
    icon: Type,
  },
  grammar: {
    zh: '语法运用',
    pinyin: 'Yǔfǎ yùnyòng',
    en: 'Grammar Bench',
    instruction: 'Choose the correct pattern!',
    subtext: 'Pick the sentence pattern that sounds right in Mandarin.',
    outerClass: 'border-[#B89AD4] bg-gradient-to-b from-[#FAF7FD] to-[#EFE7FA]',
    cardBorder: 'border-[#B89AD4]',
    softBox: 'border-[#D1BDE8] bg-[#F7F2FC]',
    tagBg: 'bg-[#EADFF6] text-[#553373]',
    icon: Sparkles,
  },
};

function renderClozePrompt(
  promptZh: string,
  promptPinyin: string,
  selectedOpt: TrainingOption | null,
  resolved: boolean,
  isCorrectResult: boolean
) {
  const zhParts = promptZh.split('_____');
  const pyParts = promptPinyin.split('_____');

  if (zhParts.length < 2) {
    return (
      <ChineseText
        zh={promptZh}
        pinyin={promptPinyin}
        size="lg"
        tone="dark"
        align="left"
      />
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border-2 border-[#EBD091] bg-white px-4 py-4 shadow-sm">
      {zhParts[0]?.trim() && (
        <ChineseText
          zh={zhParts[0].trim()}
          pinyin={(pyParts[0] ?? '').trim()}
          size="lg"
          tone="dark"
          align="center"
        />
      )}

      <div
        className={`inline-flex min-h-[54px] min-w-[92px] items-center justify-center rounded-xl border-2 px-4 py-1.5 transition-all ${
          resolved
            ? isCorrectResult
              ? 'border-[#1F6E65] bg-[#E8F6F1]'
              : 'border-[#8F2028] bg-[#FFF2EE]'
            : selectedOpt
            ? 'border-[#9C6214] bg-[#FFF5DC] shadow-sm'
            : 'border-dashed border-[#D5A34A] bg-[#FFFBF0]'
        }`}
      >
        {selectedOpt ? (
          <ChineseText
            zh={selectedOpt.zh}
            pinyin={selectedOpt.pinyin}
            size="lg"
            tone="dark"
            align="center"
          />
        ) : (
          <span className="text-sm font-bold text-[#B37822]">?</span>
        )}
      </div>

      {zhParts.slice(1).join('').trim() && (
        <ChineseText
          zh={zhParts.slice(1).join('').trim()}
          pinyin={pyParts.slice(1).join('').trim()}
          size="lg"
          tone="dark"
          align="center"
        />
      )}
    </div>
  );
}

export const QuickPracticeBench: React.FC<QuickPracticeBenchProps> = ({
  mode,
  scope,
  difficulty,
  includeExtras,
  muted,
  savedSession,
  onSaveSession,
  onComplete,
  onBackToHub,
  onNextDifficulty,
}) => {
  if (mode === 'vocab') {
    return (
      <AtelierVocabBench
        scope={scope}
        difficulty={difficulty}
        includeExtras={includeExtras}
        muted={muted}
        onComplete={onComplete}
        onBackToHub={onBackToHub}
        onNextDifficulty={onNextDifficulty}
      />
    );
  }

  if (mode === 'listening') {
    return (
      <AtelierListeningBench
        scope={scope}
        difficulty={difficulty}
        includeExtras={includeExtras}
        muted={muted}
        onComplete={onComplete}
        onBackToHub={onBackToHub}
        onNextDifficulty={onNextDifficulty}
      />
    );
  }

  return (
    <FocusedPracticeBench
      mode={mode}
      scope={scope}
      difficulty={difficulty}
      includeExtras={includeExtras}
      muted={muted}
      savedSession={savedSession}
      onSaveSession={onSaveSession}
      onComplete={onComplete}
      onBackToHub={onBackToHub}
      onNextDifficulty={onNextDifficulty}
    />
  );
};

interface FocusedPracticeBenchProps {
  mode: 'reading' | 'cloze' | 'grammar';
  scope: TrainingScope;
  difficulty: TrainingDifficulty;
  includeExtras: boolean;
  muted: boolean;
  savedSession?: SavedActivitySession<QuickPracticePayload>;
  onSaveSession?: (progressLabel: string, payload: QuickPracticePayload) => void;
  onComplete?: (score: number, maxScore: number) => void;
  onBackToHub: () => void;
  onNextDifficulty?: (next: TrainingDifficulty) => void;
}

const FocusedPracticeBench: React.FC<FocusedPracticeBenchProps> = ({
  mode,
  scope,
  difficulty,
  includeExtras,
  muted,
  savedSession,
  onSaveSession,
  onComplete,
  onBackToHub,
  onNextDifficulty,
}) => {
  const cap = difficulty === 'easy' ? 6 : difficulty === 'standard' ? 8 : 10;

  const canRestore = Boolean(
    savedSession &&
      savedSession.scope === scope &&
      savedSession.difficulty === difficulty &&
      savedSession.includeOptionalExtras === includeExtras &&
      savedSession.payload.mode === mode &&
      savedSession.payload.questions.length > 0 &&
      !savedSession.payload.done
  );

  const buildQuestions = () =>
    generateQuickPracticeSet(mode, scope, includeExtras).slice(0, cap);

  const [questions, setQuestions] = useState<QuickPracticeQuestion[]>(() =>
    canRestore ? savedSession!.payload.questions : buildQuestions()
  );
  const [idx, setIdx] = useState<number>(() =>
    canRestore
      ? Math.min(savedSession!.payload.idx, Math.max(0, savedSession!.payload.questions.length - 1))
      : 0
  );
  const [pickedOpt, setPickedOpt] = useState<string | null>(null);
  const [attempts, setAttempts] = useState<number>(0);
  const [resolved, setResolved] = useState<boolean>(false);
  const [retryHint, setRetryHint] = useState<string | null>(null);
  const [showPatternHint, setShowPatternHint] = useState<boolean>(false);
  const [score, setScore] = useState<number>(() =>
    canRestore ? savedSession!.payload.score : 0
  );
  const [review, setReview] = useState<ReviewRecord[]>(() =>
    canRestore ? savedSession!.payload.review : []
  );
  const [done, setDone] = useState<boolean>(false);
  const completedRef = useRef(false);

  useEffect(() => {
    stopSpeech();
  }, [mode, scope, difficulty, includeExtras]);

  useEffect(() => () => stopSpeech(), []);

  const theme = MODE_THEME[mode];
  const currentQ = questions[idx];
  const selectedOptionObj = useMemo(
    () => currentQ?.options.find((o) => o.id === pickedOpt) ?? null,
    [currentQ, pickedOpt]
  );
  const correctOptionObj = useMemo(
    () => currentQ?.options.find((o) => o.id === currentQ.correctOptionId) ?? null,
    [currentQ]
  );

  const fullResolvedSentenceZh = useMemo(() => {
    if (!currentQ) return '';
    const fill = correctOptionObj?.zh ?? '';
    if (currentQ.promptZh?.includes('_____')) {
      return currentQ.promptZh.replace('_____', fill);
    }
    return currentQ.passageZh || fill || currentQ.promptZh || '';
  }, [currentQ, correctOptionObj]);

  const handleRestart = () => {
    stopSpeech();
    playChime('select', muted);
    completedRef.current = false;
    setQuestions(buildQuestions());
    setIdx(0);
    setPickedOpt(null);
    setAttempts(0);
    setResolved(false);
    setRetryHint(null);
    setShowPatternHint(false);
    setScore(0);
    setReview([]);
    setDone(false);
  };

  const evaluateChoice = (optId: string) => {
    if (!currentQ || resolved) return;
    const isCorrect = optId === currentQ.correctOptionId;
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);

    const chosenOpt = currentQ.options.find((o) => o.id === optId);
    const correctOpt = currentQ.options.find((o) => o.id === currentQ.correctOptionId)!;

    if (isCorrect) {
      playChime('correct', muted);
      if (mode === 'cloze' && currentQ.promptZh?.includes('_____')) {
        speakMandarin(currentQ.promptZh.replace('_____', correctOpt.zh), muted);
      } else if (correctOpt.zh && mode !== 'reading') {
        speakMandarin(correctOpt.zh, muted);
      }
      const nextScore = score + 1;
      const nextReview: ReviewRecord[] = [
        ...review,
        {
          id: currentQ.id,
          label: currentQ.skillTag || theme.en,
          promptZh: currentQ.passageZh || currentQ.promptZh,
          promptPinyin: currentQ.passagePinyin || currentQ.promptPinyin,
          promptEn: currentQ.promptEn,
          yourAnswerZh: chosenOpt?.zh,
          yourAnswerPinyin: chosenOpt?.pinyin,
          yourAnswerEn: chosenOpt?.en,
          correctZh: correctOpt.zh,
          correctPinyin: correctOpt.pinyin,
          correctEn: correctOpt.en,
          correct: true,
          explanation: currentQ.explanation,
          audioZh: currentQ.passageZh || correctOpt.zh,
          source: currentQ.source,
        },
      ];
      setScore(nextScore);
      setReview(nextReview);
      setResolved(true);
      setRetryHint(null);
      onSaveSession?.(`Item ${idx + 1}/${questions.length}`, {
        mode,
        questions,
        idx,
        score: nextScore,
        review: nextReview,
      });
      return;
    }

    playChime('wrong', muted);
    if (nextAttempts < MAX_ATTEMPTS) {
      setRetryHint(
        mode === 'reading'
          ? 'Not quite! Read the note once more and try another card.'
          : mode === 'cloze'
          ? 'Almost! Pick a different word to fit the blank.'
          : 'Look closely at the word order and try one more time!'
      );
      return;
    }

    const nextReview: ReviewRecord[] = [
      ...review,
      {
        id: currentQ.id,
        label: currentQ.skillTag || theme.en,
        promptZh: currentQ.passageZh || currentQ.promptZh,
        promptPinyin: currentQ.passagePinyin || currentQ.promptPinyin,
        promptEn: currentQ.promptEn,
        yourAnswerZh: chosenOpt?.zh,
        yourAnswerPinyin: chosenOpt?.pinyin,
        yourAnswerEn: chosenOpt?.en,
        correctZh: correctOpt.zh,
        correctPinyin: correctOpt.pinyin,
        correctEn: correctOpt.en,
        correct: false,
        explanation: currentQ.explanation,
        audioZh: currentQ.passageZh || correctOpt.zh,
        source: currentQ.source,
      },
    ];
    setReview(nextReview);
    setPickedOpt(currentQ.correctOptionId);
    setResolved(true);
    setRetryHint(null);
    onSaveSession?.(`Item ${idx + 1}/${questions.length}`, {
      mode,
      questions,
      idx,
      score,
      review: nextReview,
    });
  };

  const handleOptionTap = (optId: string) => {
    if (resolved) return;
    if (mode === 'cloze') {
      playChime('select', muted);
      setPickedOpt(optId);
      setRetryHint(null);
      const opt = currentQ?.options.find((o) => o.id === optId);
      if (opt) speakMandarin(opt.zh, muted);
      return;
    }
    setPickedOpt(optId);
    evaluateChoice(optId);
  };

  const handleNext = () => {
    stopSpeech();
    if (idx + 1 >= questions.length) {
      playGameSfx('quest', muted);
      setDone(true);
      if (!completedRef.current) {
        completedRef.current = true;
        onComplete?.(score, Math.max(1, questions.length));
      }
      return;
    }
    setIdx((i) => i + 1);
    setPickedOpt(null);
    setAttempts(0);
    setResolved(false);
    setRetryHint(null);
    setShowPatternHint(false);
  };

  const maxScore = Math.max(1, questions.length);
  const ratio = score / maxScore;
  const stars = ratio >= 0.85 ? 3 : ratio >= 0.6 ? 2 : score > 0 ? 1 : 0;
  const ModeIcon = theme.icon;

  return (
    <div className={`overflow-hidden rounded-3xl border-2 shadow-2xl ${theme.outerClass}`}>
      <TrainingShellHeader
        zh={theme.zh}
        pinyin={theme.pinyin}
        en={theme.en}
        scope={scope}
        difficulty={difficulty}
        progressText={`Item ${Math.min(idx + 1, questions.length)}/${questions.length}`}
        onBackToHub={onBackToHub}
        onReset={handleRestart}
      />

      <div className="mx-auto max-w-3xl space-y-5 p-4 md:p-8">
        {done || !currentQ ? (
          <TrainingSessionSummary
            titleZh={`${theme.zh}完成！`}
            titlePinyin={`${theme.pinyin} wánchéng!`}
            titleEn={`${theme.en} Complete`}
            score={score}
            maxScore={maxScore}
            stars={stars}
            stats={[{ label: 'Correct', value: `${score} / ${maxScore}` }]}
            reviewItems={review}
            difficulty={difficulty}
            muted={muted}
            onReplay={handleRestart}
            onBackToHub={onBackToHub}
            onNextDifficulty={onNextDifficulty}
          />
        ) : (
          <div className={`space-y-5 rounded-3xl border-2 bg-white p-5 shadow-lg md:p-7 ${theme.cardBorder}`}>
            {/* Panda Guide + Single Clear Instruction */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E9E2D5] pb-4">
              <div className="flex items-center gap-3">
                <TravelerMascot size="sm" animated={false} />
                <div>
                  <p className="text-base font-bold text-[#29231F]">{theme.instruction}</p>
                  <p className="text-xs text-[#6B5A48]">{theme.subtext}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <SourceBadge kind={currentQ.source} tone="dark" />
                {currentQ.skillTag && (
                  <span className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold ${theme.tagBg}`}>
                    <ModeIcon className="h-3 w-3" />
                    <span>{currentQ.skillTag}</span>
                  </span>
                )}
              </div>
            </div>

            {/* Mode-Specific Prompt Stage */}
            {mode === 'reading' && currentQ.passageZh && (
              <div className={`space-y-3 rounded-2xl border-2 p-4 md:p-5 ${theme.softBox}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold tracking-[0.06em] text-[#26466E] uppercase">
                    Story Note
                  </span>
                  <button
                    type="button"
                    onClick={() => speakMandarin(currentQ.passageZh!, muted)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#355C8C] px-3.5 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-[#26466E]"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>Hear Story</span>
                  </button>
                </div>
                <ChineseText
                  zh={currentQ.passageZh}
                  pinyin={currentQ.passagePinyin ?? ''}
                  en={difficulty === 'easy' || resolved ? currentQ.passageEn : undefined}
                  size="md"
                  tone="dark"
                  align="left"
                />
              </div>
            )}

            <div className="space-y-3">
              <p className="text-sm font-bold text-[#29231F] md:text-base">
                <AnnotatedProse text={currentQ.promptEn} tone="dark" />
              </p>

              {mode === 'cloze' && currentQ.promptZh && (
                <div className="space-y-3">
                  {renderClozePrompt(
                    currentQ.promptZh,
                    currentQ.promptPinyin ?? '',
                    resolved ? correctOptionObj : selectedOptionObj,
                    resolved,
                    review[review.length - 1]?.correct ?? false
                  )}
                </div>
              )}

              {mode === 'grammar' && currentQ.promptZh && (
                <div className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 p-4 ${theme.softBox}`}>
                  <ChineseText
                    zh={currentQ.promptZh}
                    pinyin={currentQ.promptPinyin ?? ''}
                    size="lg"
                    tone="dark"
                    align="left"
                  />
                  {!resolved && (
                    <button
                      type="button"
                      onClick={() => {
                        playChime('hint', muted);
                        setShowPatternHint((h) => !h);
                      }}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#B89AD4] bg-white px-3 py-1.5 text-xs font-bold text-[#553373] hover:bg-[#EADFF6]"
                    >
                      <HelpCircle className="h-3.5 w-3.5" />
                      <span>{showPatternHint ? 'Hide Clue' : 'Need a Clue?'}</span>
                    </button>
                  )}
                </div>
              )}

              {showPatternHint && !resolved && mode === 'grammar' && (
                <p className="rounded-xl border border-[#D1BDE8] bg-[#FAF7FD] px-3.5 py-2 text-xs font-semibold text-[#553373]">
                  Focus on: {currentQ.skillTag || 'Mandarin word order & negation placement'}.
                </p>
              )}
            </div>

            {retryHint && !resolved && (
              <div className="flex items-center gap-2 rounded-xl border border-[#E6A77B] bg-[#FFF5EC] px-4 py-2.5 text-xs font-bold text-[#9A3F1C]">
                <RotateCcw className="h-4 w-4 shrink-0" />
                <span>{retryHint}</span>
              </div>
            )}

            {/* Answer Cards */}
            <div className="grid gap-3 sm:grid-cols-2">
              {currentQ.options.map((opt) => {
                const isCorrect = opt.id === currentQ.correctOptionId;
                const isPicked = pickedOpt === opt.id;

                let cls = 'border-[#E2DDD2] bg-[#FFFDF9] hover:border-[#8F2028] hover:bg-white';
                if (resolved) {
                  if (isCorrect) cls = 'border-[#1F6E65] bg-[#1F6E65] text-white shadow-md';
                  else if (isPicked) cls = 'border-[#C94A4A] bg-[#FDECEC] text-[#8F2028]';
                  else cls = 'border-[#ECE7DD] bg-white/60 opacity-55';
                } else if (isPicked && mode === 'cloze') {
                  cls = 'border-[#9C6214] bg-[#FFF5DC] shadow-sm';
                }

                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={resolved}
                    onClick={() => handleOptionTap(opt.id)}
                    className={`flex min-h-[68px] items-center justify-between gap-2 rounded-2xl border-2 p-4 text-left transition-all ${cls}`}
                  >
                    <ChineseText
                      zh={opt.zh}
                      pinyin={opt.pinyin}
                      en={difficulty === 'easy' || resolved ? opt.en : undefined}
                      size="md"
                      tone={resolved && isCorrect ? 'light' : 'dark'}
                      align="left"
                    />
                    {resolved && isCorrect && <Check className="h-5 w-5 shrink-0 text-[#FFE49B]" />}
                    {resolved && isPicked && !isCorrect && (
                      <X className="h-5 w-5 shrink-0 text-[#C94A4A]" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Cloze Check Button */}
            {mode === 'cloze' && !resolved && (
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={!pickedOpt}
                  onClick={() => pickedOpt && evaluateChoice(pickedOpt)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#9C6214] px-6 py-2.5 text-xs font-bold text-white shadow-md transition-colors hover:bg-[#7D4C0A] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Check className="h-4 w-4" />
                  <span>Check Sentence</span>
                </button>
              </div>
            )}

            {resolved && (
              <div className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 ${theme.softBox}`}>
                <div className="min-w-0 flex-1 space-y-2">
                  <p className="text-xs leading-relaxed text-[#29231F]">
                    <AnnotatedProse text={currentQ.explanation} tone="dark" />
                  </p>
                  {fullResolvedSentenceZh && (
                    <button
                      type="button"
                      onClick={() => speakMandarin(fullResolvedSentenceZh, muted)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-[#8F2028] shadow-sm hover:bg-[#FFF2EE]"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>Hear Full Sentence</span>
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-2xl bg-[#8F2028] px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#A92831]"
                >
                  <span>{idx + 1 < questions.length ? 'Next' : 'Finish'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
