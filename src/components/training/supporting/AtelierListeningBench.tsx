import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, Headphones, RotateCcw, Volume2, X } from 'lucide-react';
import {
  generateQuickPracticeSet,
  getCanonicalVocabPool,
  QuickPracticeQuestion,
} from '../../../data/trainingWorldContent';
import {
  ReviewRecord,
  SavedActivitySession,
  TrainingDifficulty,
  TrainingScope,
} from '../../../data/trainingWorldTypes';
import {
  getChineseSpeechStatus,
  playChime,
  playGameSfx,
  speakMandarinWithEvents,
  stopSpeech,
} from '../../../utils/audio';
import { AnnotatedProse } from '../../AnnotatedProse';
import { ChineseText } from '../../ChineseText';
import { SourceBadge } from '../../SourceBadge';
import { VocabIllustration } from '../../VocabIllustration';
import { TravelerMascot } from '../../adventure/TravelerMascot';
import { TrainingSessionSummary } from '../shared/TrainingSessionSummary';
import { TrainingShellHeader } from '../shared/TrainingShellHeader';
import { VoiceCapabilityNotice } from '../shared/VoiceCapabilityNotice';

export interface AtelierListeningPayload {
  questions: QuickPracticeQuestion[];
  idx: number;
  score: number;
  review: ReviewRecord[];
  done?: boolean;
}

interface AtelierListeningBenchProps {
  scope: TrainingScope;
  difficulty: TrainingDifficulty;
  includeExtras: boolean;
  muted: boolean;
  savedSession?: SavedActivitySession<AtelierListeningPayload>;
  onSaveSession?: (progressLabel: string, payload: AtelierListeningPayload) => void;
  onComplete?: (score: number, maxScore: number) => void;
  onBackToHub: () => void;
  onNextDifficulty?: (next: TrainingDifficulty) => void;
}

const MAX_ATTEMPTS = 2;

export const AtelierListeningBench: React.FC<AtelierListeningBenchProps> = ({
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
  const speechStatus = useMemo(() => getChineseSpeechStatus(), []);
  const vocabLookup = useMemo(() => {
    const map = new Map<string, string>();
    for (const v of getCanonicalVocabPool('mixed', true)) {
      map.set(v.zh, v.id);
    }
    return map;
  }, []);

  const targetCount = difficulty === 'easy' ? 6 : difficulty === 'standard' ? 8 : 10;

  const buildQuestions = () =>
    generateQuickPracticeSet('listening', scope, includeExtras).slice(0, targetCount);

  const canRestore = Boolean(
    savedSession &&
      savedSession.scope === scope &&
      savedSession.difficulty === difficulty &&
      savedSession.includeOptionalExtras === includeExtras &&
      savedSession.payload.questions.length > 0 &&
      !savedSession.payload.done
  );

  const [questions, setQuestions] = useState<QuickPracticeQuestion[]>(() =>
    canRestore ? savedSession!.payload.questions : buildQuestions()
  );
  const [idx, setIdx] = useState<number>(() =>
    canRestore
      ? Math.min(savedSession!.payload.idx, Math.max(0, savedSession!.payload.questions.length - 1))
      : 0
  );
  const [attempts, setAttempts] = useState<number>(0);
  const [pickedOpt, setPickedOpt] = useState<string | null>(null);
  const [resolved, setResolved] = useState<boolean>(false);
  const [retryMsg, setRetryMsg] = useState<string | null>(null);
  const [score, setScore] = useState<number>(() =>
    canRestore ? savedSession!.payload.score : 0
  );
  const [review, setReview] = useState<ReviewRecord[]>(() =>
    canRestore ? savedSession!.payload.review : []
  );
  const [done, setDone] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const completedRef = useRef(false);

  useEffect(() => () => stopSpeech(), []);

  const currentQ = questions[idx];

  const handlePlayAudio = (rate = 0.86) => {
    if (!currentQ?.audioZh) return;
    setSpeechError(null);
    speakMandarinWithEvents(currentQ.audioZh, muted, {
      rate,
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
      onError: (_reason, msg) => {
        setIsSpeaking(false);
        setSpeechError(msg);
      },
    });
  };

  const handleRestart = () => {
    stopSpeech();
    playChime('select', muted);
    completedRef.current = false;
    setQuestions(buildQuestions());
    setIdx(0);
    setAttempts(0);
    setPickedOpt(null);
    setResolved(false);
    setRetryMsg(null);
    setScore(0);
    setReview([]);
    setDone(false);
    setIsSpeaking(false);
    setSpeechError(null);
  };

  const handleSelectOption = (optId: string) => {
    if (!currentQ || resolved) return;
    setPickedOpt(optId);
    const isCorrect = optId === currentQ.correctOptionId;
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);

    const chosenOpt = currentQ.options.find((o) => o.id === optId);
    const correctOpt = currentQ.options.find((o) => o.id === currentQ.correctOptionId)!;

    if (isCorrect) {
      playChime('correct', muted);
      const nextScore = score + 1;
      const nextReview: ReviewRecord[] = [
        ...review,
        {
          id: currentQ.id,
          label: currentQ.skillTag || 'Listening',
          promptEn: currentQ.promptEn,
          yourAnswerZh: chosenOpt?.zh,
          yourAnswerPinyin: chosenOpt?.pinyin,
          yourAnswerEn: chosenOpt?.en,
          correctZh: correctOpt.zh,
          correctPinyin: correctOpt.pinyin,
          correctEn: correctOpt.en,
          correct: true,
          explanation: currentQ.explanation,
          audioZh: currentQ.audioZh,
          source: currentQ.source,
        },
      ];
      setScore(nextScore);
      setReview(nextReview);
      setResolved(true);
      setRetryMsg(null);
      onSaveSession?.(`Item ${idx + 1}/${questions.length}`, {
        questions,
        idx,
        score: nextScore,
        review: nextReview,
      });
      return;
    }

    playChime('wrong', muted);
    if (nextAttempts < MAX_ATTEMPTS) {
      setRetryMsg('Almost there! Listen once more and pick another card.');
      return;
    }

    const nextReview: ReviewRecord[] = [
      ...review,
      {
        id: currentQ.id,
        label: currentQ.skillTag || 'Listening',
        promptEn: currentQ.promptEn,
        yourAnswerZh: chosenOpt?.zh,
        yourAnswerPinyin: chosenOpt?.pinyin,
        yourAnswerEn: chosenOpt?.en,
        correctZh: correctOpt.zh,
        correctPinyin: correctOpt.pinyin,
        correctEn: correctOpt.en,
        correct: false,
        explanation: currentQ.explanation,
        audioZh: currentQ.audioZh,
        source: currentQ.source,
      },
    ];
    setReview(nextReview);
    setResolved(true);
    setRetryMsg(null);
    onSaveSession?.(`Item ${idx + 1}/${questions.length}`, {
      questions,
      idx,
      score,
      review: nextReview,
    });
  };

  const handleNext = () => {
    stopSpeech();
    setIsSpeaking(false);
    setSpeechError(null);
    if (idx + 1 >= questions.length) {
      playGameSfx('quest', muted);
      setDone(true);
      if (!completedRef.current) {
        completedRef.current = true;
        onComplete?.(score, Math.max(1, questions.length));
      }
      return;
    }
    const nextIdx = idx + 1;
    setIdx(nextIdx);
    setAttempts(0);
    setPickedOpt(null);
    setResolved(false);
    setRetryMsg(null);
  };

  const maxScore = Math.max(1, questions.length);
  const ratio = score / maxScore;
  const stars = ratio >= 0.85 ? 3 : ratio >= 0.6 ? 2 : score > 0 ? 1 : 0;

  return (
    <div className="overflow-hidden rounded-3xl border-2 border-[#7AC2B3] bg-gradient-to-b from-[#F4FBF9] to-[#E6F4F0] shadow-2xl">
      <TrainingShellHeader
        zh="听音工坊"
        pinyin="Tīngyīn gōngfáng"
        en="Listening Bench"
        scope={scope}
        difficulty={difficulty}
        progressText={`Sound ${Math.min(idx + 1, questions.length)}/${questions.length}`}
        onBackToHub={onBackToHub}
        onReset={handleRestart}
      />

      <div className="mx-auto max-w-3xl space-y-5 p-4 md:p-8">
        {!speechStatus.hasChineseVoice && <VoiceCapabilityNotice kind="tts-unavailable" />}

        {done || !currentQ ? (
          <TrainingSessionSummary
            titleZh="听音练习完成！"
            titlePinyin="Tīngyīn liànxí wánchéng!"
            titleEn="Listening Bench Complete"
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
          <div className="space-y-5 rounded-3xl border-2 border-[#7AC2B3] bg-white p-5 shadow-lg md:p-7">
            {/* Panda Guide + Instruction */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D7F0E9] pb-4">
              <div className="flex items-center gap-3">
                <TravelerMascot size="sm" animated={false} />
                <div>
                  <p className="text-base font-bold text-[#17534C]">Listen and choose!</p>
                  <p className="text-xs text-[#4C6E67]">
                    <AnnotatedProse text={currentQ.promptEn} tone="dark" />
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <SourceBadge kind={currentQ.source} tone="dark" />
                {currentQ.skillTag && (
                  <span className="rounded-lg bg-[#D7F0E9] px-2.5 py-1 text-[11px] font-bold text-[#17534C]">
                    {currentQ.skillTag}
                  </span>
                )}
              </div>
            </div>

            {/* Big Play Sound Stage */}
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-[#B4E3D7] bg-[#F2FAF7] p-5 text-center">
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => handlePlayAudio(0.86)}
                  className="inline-flex min-h-[48px] items-center gap-2.5 rounded-2xl bg-[#1F6E65] px-6 py-3 text-sm font-bold text-white shadow-md transition-transform hover:scale-[1.02] hover:bg-[#17534C]"
                >
                  <Headphones className="h-5 w-5" />
                  <span>{isSpeaking ? 'Playing Sound...' : 'Play Sound'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handlePlayAudio(0.65)}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl border-2 border-[#7AC2B3] bg-white px-4 py-3 text-xs font-bold text-[#17534C] hover:bg-[#E8F6F1]"
                >
                  <Volume2 className="h-4 w-4" />
                  <span>Slow (0.7×)</span>
                </button>
              </div>

              {/* Dynamic equalizer bars active only while audio speaks */}
              <div className="flex h-5 items-end gap-1" aria-hidden="true">
                {[10, 18, 14, 20, 12].map((h, barIdx) => (
                  <span
                    key={barIdx}
                    className={`w-1.5 rounded-full transition-all duration-200 ${
                      isSpeaking ? 'bg-[#1F6E65]' : 'bg-[#B4E3D7]'
                    }`}
                    style={{
                      height: isSpeaking ? `${h}px` : '6px',
                    }}
                  />
                ))}
              </div>

              {speechError && (
                <p className="text-xs font-medium text-[#9A3F1C]">{speechError}</p>
              )}

              {(!speechStatus.hasChineseVoice || speechError) && (
                <p className="rounded-lg bg-white/90 px-3 py-1.5 text-xs italic text-[#17534C]">
                  Meaning clue: “
                  {currentQ.options.find((o) => o.id === currentQ.correctOptionId)?.en}”
                </p>
              )}
            </div>

            {retryMsg && !resolved && (
              <div className="flex items-center gap-2 rounded-xl border border-[#E6A77B] bg-[#FFF5EC] px-4 py-2.5 text-xs font-bold text-[#9A3F1C]">
                <RotateCcw className="h-4 w-4 shrink-0" />
                <span>{retryMsg}</span>
              </div>
            )}

            {/* Answer Cards */}
            <div className="grid gap-3 sm:grid-cols-2">
              {currentQ.options.map((opt) => {
                const isCorrect = opt.id === currentQ.correctOptionId;
                const isChosen = pickedOpt === opt.id;
                const vocabId = vocabLookup.get(opt.zh);

                let cardStyle =
                  'border-[#CFE7E0] bg-white hover:border-[#1F6E65] hover:bg-[#F7FCFA]';
                if (resolved) {
                  if (isCorrect) {
                    cardStyle = 'border-[#1F6E65] bg-[#1F6E65] text-white shadow-md';
                  } else if (isChosen) {
                    cardStyle = 'border-[#C94A4A] bg-[#FDECEC] text-[#8F2028]';
                  } else {
                    cardStyle = 'border-[#E6EFEA] bg-white/60 opacity-55';
                  }
                } else if (isChosen && !isCorrect) {
                  cardStyle = 'border-[#E6A77B] bg-[#FFF5EC]';
                }

                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={resolved}
                    onClick={() => handleSelectOption(opt.id)}
                    className={`flex min-h-[72px] items-center justify-between gap-3 rounded-2xl border-2 p-4 text-left transition-all ${cardStyle}`}
                  >
                    <div className="flex items-center gap-3">
                      {vocabId && (
                        <VocabIllustration
                          id={vocabId}
                          accent={resolved && isCorrect ? 'imperial' : 'jade'}
                          size="sm"
                        />
                      )}
                      <ChineseText
                        zh={opt.zh}
                        pinyin={opt.pinyin}
                        en={difficulty === 'easy' || resolved ? opt.en : undefined}
                        size="md"
                        tone={resolved && isCorrect ? 'light' : 'dark'}
                        align="left"
                      />
                    </div>
                    {resolved && isCorrect && <Check className="h-5 w-5 shrink-0 text-[#FFE49B]" />}
                    {resolved && isChosen && !isCorrect && (
                      <X className="h-5 w-5 shrink-0 text-[#C94A4A]" />
                    )}
                  </button>
                );
              })}
            </div>

            {resolved && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#B4E3D7] bg-[#F2FAF7] p-4">
                <p className="min-w-0 flex-1 text-xs leading-relaxed text-[#29231F]">
                  <AnnotatedProse text={currentQ.explanation} tone="dark" />
                </p>
                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-2xl bg-[#8F2028] px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#A92831]"
                >
                  <span>{idx + 1 < questions.length ? 'Next Sound' : 'Finish'}</span>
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
