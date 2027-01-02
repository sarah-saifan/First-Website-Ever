import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Layers, RotateCcw, Sparkles, Volume2 } from 'lucide-react';
import { shuffle } from '../../../data/dynamicExercises';
import { getCanonicalVocabPool } from '../../../data/trainingWorldContent';
import {
  ReviewRecord,
  SavedActivitySession,
  TrainingDifficulty,
  TrainingScope,
} from '../../../data/trainingWorldTypes';
import { playChime, playGameSfx, speakMandarin, stopSpeech } from '../../../utils/audio';
import { ChineseText } from '../../ChineseText';
import { SourceBadge } from '../../SourceBadge';
import { VocabIllustration } from '../../VocabIllustration';
import { TravelerMascot } from '../../adventure/TravelerMascot';
import { TrainingSessionSummary } from '../shared/TrainingSessionSummary';
import { TrainingShellHeader } from '../shared/TrainingShellHeader';

export type CanonicalVocabWord = ReturnType<typeof getCanonicalVocabPool>[number];

export interface AtelierVocabPayload {
  tab: 'match' | 'cards';
  rounds: CanonicalVocabWord[][];
  roundIdx: number;
  matchedIds: string[];
  mistakes: number;
  cardIdx: number;
  cardConfidentIds: string[];
  review: ReviewRecord[];
  done?: boolean;
}

interface AtelierVocabBenchProps {
  scope: TrainingScope;
  difficulty: TrainingDifficulty;
  includeExtras: boolean;
  muted: boolean;
  savedSession?: SavedActivitySession<AtelierVocabPayload>;
  onSaveSession?: (progressLabel: string, payload: AtelierVocabPayload) => void;
  onComplete?: (score: number, maxScore: number) => void;
  onBackToHub: () => void;
  onNextDifficulty?: (next: TrainingDifficulty) => void;
}

const PAIRS_PER_ROUND = 4;

function buildMatchRounds(
  pool: CanonicalVocabWord[],
  difficulty: TrainingDifficulty
): CanonicalVocabWord[][] {
  const totalWords =
    difficulty === 'easy' ? 8 : difficulty === 'standard' ? 12 : 16;
  const selected = shuffle(pool).slice(0, Math.min(pool.length, totalWords));
  const rounds: CanonicalVocabWord[][] = [];
  for (let i = 0; i < selected.length; i += PAIRS_PER_ROUND) {
    const chunk = selected.slice(i, i + PAIRS_PER_ROUND);
    if (chunk.length >= 2) rounds.push(chunk);
  }
  return rounds.length > 0 ? rounds : [pool.slice(0, Math.min(4, pool.length))];
}

export const AtelierVocabBench: React.FC<AtelierVocabBenchProps> = ({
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
  const vocabPool = useMemo(
    () => getCanonicalVocabPool(scope, includeExtras),
    [scope, includeExtras]
  );

  const canRestore = Boolean(
    savedSession &&
      savedSession.scope === scope &&
      savedSession.difficulty === difficulty &&
      savedSession.includeOptionalExtras === includeExtras &&
      savedSession.payload.rounds.length > 0 &&
      !savedSession.payload.done
  );

  const [tab, setTab] = useState<'match' | 'cards'>(() =>
    canRestore ? savedSession!.payload.tab : 'match'
  );
  const [rounds, setRounds] = useState<CanonicalVocabWord[][]>(() =>
    canRestore
      ? savedSession!.payload.rounds
      : buildMatchRounds(vocabPool, difficulty)
  );
  const [roundIdx, setRoundIdx] = useState<number>(() =>
    canRestore
      ? Math.min(
          savedSession!.payload.roundIdx,
          Math.max(0, savedSession!.payload.rounds.length - 1)
        )
      : 0
  );
  const [matchedIds, setMatchedIds] = useState<string[]>(() =>
    canRestore ? savedSession!.payload.matchedIds : []
  );
  const [selectedLeftId, setSelectedLeftId] = useState<string | null>(null);
  const [selectedRightId, setSelectedRightId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [mistakes, setMistakes] = useState<number>(() =>
    canRestore ? savedSession!.payload.mistakes : 0
  );
  const [missedIds, setMissedIds] = useState<string[]>([]);

  const cardDeck = useMemo(
    () => rounds.flat(),
    [rounds]
  );
  const [cardIdx, setCardIdx] = useState<number>(() =>
    canRestore ? savedSession!.payload.cardIdx : 0
  );
  const [cardFlipped, setCardFlipped] = useState(false);
  const [cardConfidentIds, setCardConfidentIds] = useState<string[]>(() =>
    canRestore ? savedSession!.payload.cardConfidentIds : []
  );

  const [review, setReview] = useState<ReviewRecord[]>(() =>
    canRestore ? savedSession!.payload.review : []
  );
  const [done, setDone] = useState(false);
  const completedRef = useRef(false);

  useEffect(() => () => stopSpeech(), []);

  const currentRound = rounds[roundIdx] ?? [];
  const totalPairs = useMemo(
    () => rounds.reduce((acc, r) => acc + r.length, 0),
    [rounds]
  );

  const rightColumnWords = useMemo(
    () => shuffle(currentRound),
    // Reshuffle meanings strictly per round
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [roundIdx, rounds]
  );

  const saveProgress = (
    nextTab: 'match' | 'cards',
    nextRoundIdx: number,
    nextMatched: string[],
    nextMistakes: number,
    nextCardIdx: number,
    nextConfident: string[],
    nextReview: ReviewRecord[],
    isDone = false
  ) => {
    if (!onSaveSession || isDone) return;
    const label =
      nextTab === 'match'
        ? `Round ${Math.min(nextRoundIdx + 1, rounds.length)}/${rounds.length}`
        : `Card ${Math.min(nextCardIdx + 1, cardDeck.length)}/${cardDeck.length}`;
    onSaveSession(label, {
      tab: nextTab,
      rounds,
      roundIdx: nextRoundIdx,
      matchedIds: nextMatched,
      mistakes: nextMistakes,
      cardIdx: nextCardIdx,
      cardConfidentIds: nextConfident,
      review: nextReview,
      done: isDone,
    });
  };

  const handleRestart = () => {
    stopSpeech();
    playChime('select', muted);
    completedRef.current = false;
    const freshRounds = buildMatchRounds(vocabPool, difficulty);
    setRounds(freshRounds);
    setRoundIdx(0);
    setMatchedIds([]);
    setSelectedLeftId(null);
    setSelectedRightId(null);
    setFeedback(null);
    setMistakes(0);
    setMissedIds([]);
    setCardIdx(0);
    setCardFlipped(false);
    setCardConfidentIds([]);
    setReview([]);
    setDone(false);
  };

  const finishActivity = (finalScore: number, maxScore: number) => {
    setDone(true);
    playGameSfx('quest', muted);
    if (!completedRef.current) {
      completedRef.current = true;
      onComplete?.(finalScore, maxScore);
    }
  };

  const tryEvaluatePair = (leftId: string, rightId: string) => {
    if (leftId === rightId) {
      const word = currentRound.find((w) => w.id === leftId);
      playChime('correct', muted);
      if (word) speakMandarin(word.zh, muted);

      const nextMatched = [...matchedIds, leftId];
      const wasClean = !missedIds.includes(leftId);
      const nextReview: ReviewRecord[] = word
        ? [
            ...review.filter((r) => r.id !== word.id),
            {
              id: word.id,
              label: 'Word Match',
              promptZh: word.zh,
              promptPinyin: word.pinyin,
              promptEn: 'Matched meaning',
              correctZh: word.zh,
              correctPinyin: word.pinyin,
              correctEn: word.en,
              correct: wasClean,
              audioZh: word.zh,
              source: word.source,
            },
          ]
        : review;

      setMatchedIds(nextMatched);
      setReview(nextReview);
      setSelectedLeftId(null);
      setSelectedRightId(null);
      setFeedback('Nice match!');

      if (nextMatched.length >= currentRound.length) {
        window.setTimeout(() => {
          setFeedback(null);
          if (roundIdx + 1 >= rounds.length) {
            const cleanMatches = nextReview.filter((r) => r.correct).length;
            const score = Math.max(1, cleanMatches);
            finishActivity(score, Math.max(1, totalPairs));
          } else {
            const nextR = roundIdx + 1;
            setRoundIdx(nextR);
            setMatchedIds([]);
            saveProgress(tab, nextR, [], mistakes, cardIdx, cardConfidentIds, nextReview);
          }
        }, 550);
      } else {
        saveProgress(tab, roundIdx, nextMatched, mistakes, cardIdx, cardConfidentIds, nextReview);
      }
      return;
    }

    // Gentle mismatch retry
    playChime('wrong', muted);
    const nextMistakes = mistakes + 1;
    setMistakes(nextMistakes);
    setMissedIds((prev) => (prev.includes(leftId) ? prev : [...prev, leftId]));
    setFeedback('Almost! Try a different pair.');
    window.setTimeout(() => {
      setSelectedLeftId(null);
      setSelectedRightId(null);
    }, 360);
  };

  const handleSelectLeft = (id: string) => {
    if (matchedIds.includes(id)) return;
    playChime('select', muted);
    const word = currentRound.find((w) => w.id === id);
    if (word) speakMandarin(word.zh, muted);
    setFeedback(null);
    if (selectedRightId) {
      tryEvaluatePair(id, selectedRightId);
    } else {
      setSelectedLeftId(id === selectedLeftId ? null : id);
    }
  };

  const handleSelectRight = (id: string) => {
    if (matchedIds.includes(id)) return;
    playChime('select', muted);
    setFeedback(null);
    if (selectedLeftId) {
      tryEvaluatePair(selectedLeftId, id);
    } else {
      setSelectedRightId(id === selectedRightId ? null : id);
    }
  };

  const currentCard = cardDeck[cardIdx];
  const handleCardDecision = (confident: boolean) => {
    if (!currentCard) return;
    if (confident) playChime('correct', muted);
    else playChime('select', muted);

    const nextConfident = confident
      ? [...new Set([...cardConfidentIds, currentCard.id])]
      : cardConfidentIds.filter((x) => x !== currentCard.id);

    const nextReview: ReviewRecord[] = [
      ...review.filter((r) => r.id !== currentCard.id),
      {
        id: currentCard.id,
        label: 'Picture Card',
        promptZh: currentCard.zh,
        promptPinyin: currentCard.pinyin,
        promptEn: currentCard.en,
        correctZh: currentCard.zh,
        correctPinyin: currentCard.pinyin,
        correctEn: currentCard.en,
        correct: confident,
        audioZh: currentCard.zh,
        source: currentCard.source,
      },
    ];

    setCardConfidentIds(nextConfident);
    setReview(nextReview);
    setCardFlipped(false);

    if (cardIdx + 1 >= cardDeck.length) {
      finishActivity(nextConfident.length, Math.max(1, cardDeck.length));
    } else {
      const nextIdx = cardIdx + 1;
      setCardIdx(nextIdx);
      saveProgress(tab, roundIdx, matchedIds, mistakes, nextIdx, nextConfident, nextReview);
    }
  };

  const scoreValue =
    tab === 'match'
      ? review.filter((r) => r.correct).length
      : cardConfidentIds.length;
  const maxScoreValue = Math.max(1, tab === 'match' ? totalPairs : cardDeck.length);
  const ratio = scoreValue / maxScoreValue;
  const stars = ratio >= 0.85 ? 3 : ratio >= 0.6 ? 2 : scoreValue > 0 ? 1 : 0;

  return (
    <div className="overflow-hidden rounded-3xl border-2 border-[#D5A34A]/65 bg-gradient-to-b from-[#FFFDF7] to-[#FAF0DC] shadow-2xl">
      <TrainingShellHeader
        zh="词义工坊"
        pinyin="Cíyì gōngfáng"
        en="Vocabulary Bench"
        scope={scope}
        difficulty={difficulty}
        progressText={
          tab === 'match'
            ? `Round ${Math.min(roundIdx + 1, rounds.length)}/${rounds.length}`
            : `Card ${Math.min(cardIdx + 1, cardDeck.length)}/${cardDeck.length}`
        }
        onBackToHub={onBackToHub}
        onReset={handleRestart}
      />

      <div className="mx-auto max-w-4xl space-y-5 p-4 md:p-8">
        {done ? (
          <TrainingSessionSummary
            titleZh="词汇工坊完成！"
            titlePinyin="Cíhuì gōngfáng wánchéng!"
            titleEn="Vocabulary Bench Complete"
            score={scoreValue}
            maxScore={maxScoreValue}
            stars={stars}
            stats={[
              {
                label: tab === 'match' ? 'Clean Matches' : 'Confident Words',
                value: `${scoreValue} / ${maxScoreValue}`,
              },
              ...(tab === 'match'
                ? [{ label: 'Retries', value: `${mistakes}` }]
                : []),
            ]}
            reviewItems={review}
            difficulty={difficulty}
            muted={muted}
            onReplay={handleRestart}
            onBackToHub={onBackToHub}
            onNextDifficulty={onNextDifficulty}
          />
        ) : (
          <>
            {/* Friendly Panda Guide + Mode Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E6BE68]/70 bg-white/90 px-4 py-3 shadow-sm">
              <div className="flex items-center gap-3">
                <TravelerMascot size="sm" animated={false} />
                <div>
                  <p className="text-sm font-bold text-[#29231F]">
                    {tab === 'match'
                      ? 'Match the words!'
                      : 'Tap a card to reveal the meaning!'}
                  </p>
                  <p className="text-xs text-[#6B5A48]">
                    {tab === 'match'
                      ? 'Tap a Chinese word card, then tap its matching English meaning.'
                      : 'Hear each word aloud and mark the ones you know.'}
                  </p>
                </div>
              </div>

              <div
                className="inline-flex rounded-xl border border-[#D5A34A]/50 bg-[#FAF0DC] p-1"
                role="tablist"
                aria-label="Vocabulary bench mode"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'match'}
                  onClick={() => {
                    playChime('select', muted);
                    setTab('match');
                  }}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3.5 text-xs font-bold transition-colors ${
                    tab === 'match'
                      ? 'bg-[#8F2028] text-[#FFFDF7] shadow-sm'
                      : 'text-[#5A4735] hover:bg-white/70'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Match Pairs</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'cards'}
                  onClick={() => {
                    playChime('select', muted);
                    setTab('cards');
                  }}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3.5 text-xs font-bold transition-colors ${
                    tab === 'cards'
                      ? 'bg-[#8F2028] text-[#FFFDF7] shadow-sm'
                      : 'text-[#5A4735] hover:bg-white/70'
                  }`}
                >
                  <Layers className="h-3.5 w-3.5" />
                  <span>Picture Cards</span>
                </button>
              </div>
            </div>

            {tab === 'match' ? (
              <div className="space-y-4">
                {/* Round progress bar + feedback */}
                <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#7A5120]">
                    <span>
                      Matched {matchedIds.length} / {currentRound.length} pairs
                    </span>
                  </div>
                  {feedback && (
                    <span
                      className={`rounded-lg px-3 py-1 text-xs font-bold ${
                        feedback.startsWith('Nice')
                          ? 'bg-[#DDF3E8] text-[#17534C]'
                          : 'bg-[#FDE8D2] text-[#9A3F1C]'
                      }`}
                    >
                      {feedback}
                    </span>
                  )}
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  {/* Chinese + Pinyin + Picture Column */}
                  <div className="space-y-2.5">
                    {currentRound.map((word) => {
                      const isMatched = matchedIds.includes(word.id);
                      const isSelected = selectedLeftId === word.id;
                      return (
                        <button
                          key={word.id}
                          type="button"
                          disabled={isMatched}
                          onClick={() => handleSelectLeft(word.id)}
                          className={`flex min-h-[76px] w-full items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3 text-left transition-all ${
                            isMatched
                              ? 'border-[#7AC2B3] bg-[#E8F6F1] opacity-65'
                              : isSelected
                              ? 'border-[#8F2028] bg-[#FFF2EE] shadow-md scale-[1.01]'
                              : 'border-[#E6C58B] bg-white hover:border-[#C25934] hover:shadow-sm'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <VocabIllustration
                              id={word.id}
                              accent="imperial"
                              size="sm"
                            />
                            <ChineseText
                              zh={word.zh}
                              pinyin={word.pinyin}
                              size="md"
                              tone="dark"
                              align="left"
                            />
                          </div>
                          <div className="flex items-center gap-2">
                            {isMatched ? (
                              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#1F6E65] text-white">
                                <Check className="h-4 w-4" />
                              </span>
                            ) : (
                              <span className="rounded-lg bg-[#FAF0DC] px-2 py-1 text-[10px] font-bold text-[#8F5B1F]">
                                <Volume2 className="h-3.5 w-3.5" />
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* English Meaning Column */}
                  <div className="space-y-2.5">
                    {rightColumnWords.map((word) => {
                      const isMatched = matchedIds.includes(word.id);
                      const isSelected = selectedRightId === word.id;
                      return (
                        <button
                          key={word.id}
                          type="button"
                          disabled={isMatched}
                          onClick={() => handleSelectRight(word.id)}
                          className={`flex min-h-[76px] w-full items-center justify-between gap-3 rounded-2xl border-2 px-5 py-3 text-left transition-all ${
                            isMatched
                              ? 'border-[#7AC2B3] bg-[#E8F6F1] text-[#17534C] opacity-65'
                              : isSelected
                              ? 'border-[#8F2028] bg-[#FFF2EE] text-[#8F2028] shadow-md scale-[1.01]'
                              : 'border-[#D5B582] bg-white text-[#29231F] hover:border-[#1F6E65] hover:shadow-sm'
                          }`}
                        >
                          <span className="text-sm font-bold leading-snug md:text-base">
                            {word.en}
                          </span>
                          {isMatched && (
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1F6E65] text-white">
                              <Check className="h-4 w-4" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : currentCard ? (
              <div className="mx-auto max-w-xl space-y-5">
                <button
                  type="button"
                  onClick={() => {
                    playChime('select', muted);
                    setCardFlipped((f) => !f);
                  }}
                  className="flex min-h-[260px] w-full flex-col items-center justify-center gap-4 rounded-3xl border-2 border-[#D5A34A] bg-white p-8 text-center shadow-lg transition-transform hover:scale-[1.01]"
                >
                  <div className="flex items-center gap-2">
                    <SourceBadge kind={currentCard.source} tone="dark" />
                    <span className="rounded-md bg-[#FAF0DC] px-2 py-0.5 text-[10px] font-bold text-[#8F5B1F]">
                      {currentCard.lessonId === 'lesson-5' ? 'Lesson 5' : 'Lesson 6'}
                    </span>
                  </div>

                  <VocabIllustration
                    id={currentCard.id}
                    accent="imperial"
                    size="md"
                  />

                  <ChineseText
                    zh={currentCard.zh}
                    pinyin={currentCard.pinyin}
                    en={cardFlipped ? currentCard.en : undefined}
                    size="xl"
                    tone="dark"
                    align="center"
                  />

                  {cardFlipped && currentCard.exampleZh ? (
                    <div className="mt-1 w-full border-t border-[#E6D5B8] pt-3">
                      <ChineseText
                        zh={currentCard.exampleZh}
                        pinyin={currentCard.examplePinyin ?? ''}
                        en={currentCard.exampleEn}
                        size="sm"
                        tone="dark"
                        align="center"
                      />
                    </div>
                  ) : (
                    !cardFlipped && (
                      <span className="text-xs font-bold text-[#8F5B1F]">
                        Tap card to reveal English meaning &amp; example
                      </span>
                    )
                  )}
                </button>

                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => speakMandarin(currentCard.zh, muted)}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border-2 border-[#7AC2B3] bg-[#EEF8F5] px-5 py-2 text-xs font-bold text-[#17534C] hover:bg-[#D7F0E9]"
                  >
                    <Volume2 className="h-4 w-4" />
                    <span>Listen</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCardDecision(false)}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border-2 border-[#E6A77B] bg-[#FFF5EC] px-5 py-2 text-xs font-bold text-[#9A3F1C] hover:bg-[#FCE5D3]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Practice Again</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCardDecision(true)}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#8F2028] px-6 py-2 text-xs font-bold text-[#FFFDF7] shadow-md hover:bg-[#A92831]"
                  >
                    <Check className="h-4 w-4" />
                    <span>I Know This!</span>
                  </button>
                </div>
              </div>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
};
