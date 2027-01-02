import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  HelpCircle,
  Lock,
  MessageCircle,
  Play,
  ScrollText,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { TRAINING_WORLD_ASSETS } from '../../../data/trainingWorldAssets';
import { generateMysteryBoxSet } from '../../../data/trainingWorldContent';
import {
  MysteryBoxItem,
  MysteryBoxVisual,
  ReviewRecord,
  SavedActivitySession,
  TrainingDifficulty,
  TrainingScope,
} from '../../../data/trainingWorldTypes';
import {
  getChineseSpeechStatus,
  playChime,
  playGameSfx,
  speakMandarin,
  stopSpeech,
} from '../../../utils/audio';
import { TravelerMascot } from '../../adventure/TravelerMascot';
import { AnnotatedProse } from '../../AnnotatedProse';
import { ChineseText } from '../../ChineseText';
import { SourceBadge } from '../../SourceBadge';
import { TrainingSessionSummary } from '../shared/TrainingSessionSummary';
import { TrainingShellHeader } from '../shared/TrainingShellHeader';
import { VoiceCapabilityNotice } from '../shared/VoiceCapabilityNotice';
import { TreasureVesselArt } from './TreasureVesselArt';

interface MysteryBoxPayload {
  boxes: MysteryBoxItem[];
  openedIds: string[];
  solvedIds: string[];
  activeId: string | null;
  started: boolean;
  score: number;
  hintsUsed: number;
  review: ReviewRecord[];
  wrongOptionIdsByBox?: Record<string, string[]>;
  hintShownByBox?: Record<string, boolean>;
}

interface MysteryBoxProps {
  scope: TrainingScope;
  difficulty: TrainingDifficulty;
  includeExtras: boolean;
  muted: boolean;
  savedSession?: SavedActivitySession<MysteryBoxPayload>;
  onSaveSession: (progressLabel: string, payload: MysteryBoxPayload) => void;
  onComplete: (score: number, maxScore: number) => void;
  onBackToHub: () => void;
  onNextDifficulty: (next: TrainingDifficulty) => void;
}

const PEDESTAL_THEME: Record<
  MysteryBoxVisual,
  { card: string; badge: string; rim: string }
> = {
  'brocade-pouch': {
    card: 'from-[#6B1F24] via-[#4F171B] to-[#340F13]',
    badge: 'bg-[#A9343C]/90 text-[#FFF0CE]',
    rim: 'border-[#E9B872]/65 hover:border-[#FFE0A3]',
  },
  'jade-box': {
    card: 'from-[#224F41] via-[#18382E] to-[#10251F]',
    badge: 'bg-[#2E6B56]/90 text-[#E5F7EE]',
    rim: 'border-[#9AD0C2]/65 hover:border-[#D4F3E8]',
  },
  'crimson-chest': {
    card: 'from-[#7A2322] via-[#581919] to-[#391011]',
    badge: 'bg-[#C84B31]/90 text-[#FFF2D6]',
    rim: 'border-[#F0C173]/65 hover:border-[#FFE2A8]',
  },
  'bamboo-tube': {
    card: 'from-[#5A5226] via-[#403A1B] to-[#292512]',
    badge: 'bg-[#7A6F32]/90 text-[#F7F1CF]',
    rim: 'border-[#DCD087]/65 hover:border-[#F2E9B3]',
  },
  'porcelain-jar': {
    card: 'from-[#25455C] via-[#1B3244] to-[#12222F]',
    badge: 'bg-[#356485]/90 text-[#E9F5FC]',
    rim: 'border-[#9BC4DC]/65 hover:border-[#D2ECFA]',
  },
  'brass-coffer': {
    card: 'from-[#6E4D1B] via-[#4F3714] to-[#32230D]',
    badge: 'bg-[#9A6E26]/90 text-[#FFF2CC]',
    rim: 'border-[#E5C17B]/65 hover:border-[#FFE6A3]',
  },
  'imperial-seal': {
    card: 'from-[#8F2028] via-[#6B3B16] to-[#3D161A]',
    badge: 'bg-[#D5A34A] text-[#2B1B0B]',
    rim: 'border-[#FFE08A]/85 hover:border-[#FFF0BA]',
  },
};

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

const RELIC_ACCENTS = [
  'border-l-[#C84B31]',
  'border-l-[#2D6A4F]',
  'border-l-[#2E5A78]',
  'border-l-[#B5822B]',
];

function computePoints(wrongCount: number, hintUsed: boolean): number {
  if (wrongCount === 0) return hintUsed ? 7 : 10;
  if (wrongCount === 1) return 5;
  return 3;
}

function splitBlank(text: string | undefined): [string, string] | null {
  if (!text || !text.includes('_____')) return null;
  const parts = text.split('_____');
  if (parts.length !== 2) return null;
  return [parts[0].trim(), parts[1].replace(/^[\s，,]+/, '').trim()];
}

export const MysteryBox: React.FC<MysteryBoxProps> = ({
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
  const canRestore = Boolean(
    savedSession &&
      savedSession.scope === scope &&
      savedSession.difficulty === difficulty &&
      savedSession.includeOptionalExtras === includeExtras &&
      savedSession.payload.boxes.length > 0
  );

  const restoredComplete = Boolean(
    canRestore &&
      savedSession!.payload.started &&
      savedSession!.payload.openedIds.length >= savedSession!.payload.boxes.length
  );

  const [boxes, setBoxes] = useState<MysteryBoxItem[]>(() =>
    canRestore
      ? savedSession!.payload.boxes
      : generateMysteryBoxSet(scope, difficulty, includeExtras)
  );
  const [openedIds, setOpenedIds] = useState<string[]>(() =>
    canRestore ? savedSession!.payload.openedIds : []
  );
  const [solvedIds, setSolvedIds] = useState<string[]>(() =>
    canRestore ? savedSession!.payload.solvedIds : []
  );
  const [activeId, setActiveId] = useState<string | null>(() =>
    canRestore && !restoredComplete ? savedSession!.payload.activeId : null
  );
  const [started, setStarted] = useState<boolean>(() =>
    canRestore ? savedSession!.payload.started : false
  );
  const [wrongOptionIdsByBox, setWrongOptionIdsByBox] = useState<Record<string, string[]>>(() =>
    canRestore ? savedSession!.payload.wrongOptionIdsByBox ?? {} : {}
  );
  const [hintShownByBox, setHintShownByBox] = useState<Record<string, boolean>>(() =>
    canRestore ? savedSession!.payload.hintShownByBox ?? {} : {}
  );
  const [score, setScore] = useState<number>(() =>
    canRestore ? savedSession!.payload.score : 0
  );
  const [hintsUsed, setHintsUsed] = useState<number>(() =>
    canRestore ? savedSession!.payload.hintsUsed : 0
  );
  const [review, setReview] = useState<ReviewRecord[]>(() =>
    canRestore ? savedSession!.payload.review : []
  );
  const [done, setDone] = useState<boolean>(restoredComplete);

  const [openingId, setOpeningId] = useState<string | null>(null);
  const [lastEarnedPts, setLastEarnedPts] = useState<number | null>(null);
  const [speakingPulse, setSpeakingPulse] = useState(false);

  const completedRef = useRef<boolean>(restoredComplete);
  const openTimerRef = useRef<number | null>(null);
  const speakTimerRef = useRef<number | null>(null);

  const speechStatus = useMemo(() => getChineseSpeechStatus(), []);
  const activeBox = boxes.find((b) => b.id === activeId) ?? null;
  const maxScore = boxes.length * 10;
  const standardBoxes = boxes.filter((b) => b.rarity !== 'Imperial');
  const standardBoxesDone = standardBoxes.every((b) => openedIds.includes(b.id));
  const firstTryCount = review.filter((r) => r.correct).length;

  const activeWrongIds = activeBox ? wrongOptionIdsByBox[activeBox.id] ?? [] : [];
  const activeHintShown = activeBox
    ? Boolean(
        hintShownByBox[activeBox.id] ||
          (activeBox.kind === 'listening' && !speechStatus.hasChineseVoice)
      )
    : false;
  const activeSolved = activeBox ? solvedIds.includes(activeBox.id) : false;

  useEffect(() => {
    if (done) return;
    onSaveSession(`${openedIds.length}/${boxes.length} unsealed`, {
      boxes,
      openedIds,
      solvedIds,
      activeId,
      started,
      score,
      hintsUsed,
      review,
      wrongOptionIdsByBox,
      hintShownByBox,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    boxes,
    openedIds,
    solvedIds,
    activeId,
    started,
    score,
    hintsUsed,
    review,
    wrongOptionIdsByBox,
    hintShownByBox,
    done,
  ]);

  useEffect(() => {
    return () => {
      if (openTimerRef.current !== null) window.clearTimeout(openTimerRef.current);
      if (speakTimerRef.current !== null) window.clearTimeout(speakTimerRef.current);
      stopSpeech();
    };
  }, []);

  const triggerSpeak = (text: string) => {
    speakMandarin(text, muted);
    setSpeakingPulse(true);
    if (speakTimerRef.current !== null) window.clearTimeout(speakTimerRef.current);
    speakTimerRef.current = window.setTimeout(() => setSpeakingPulse(false), 1800);
  };

  const handleFreshRun = () => {
    if (openTimerRef.current !== null) window.clearTimeout(openTimerRef.current);
    if (speakTimerRef.current !== null) window.clearTimeout(speakTimerRef.current);
    stopSpeech();
    playChime('select', muted);
    const next = generateMysteryBoxSet(scope, difficulty, includeExtras);
    completedRef.current = false;
    setBoxes(next);
    setOpenedIds([]);
    setSolvedIds([]);
    setActiveId(null);
    setOpeningId(null);
    setWrongOptionIdsByBox({});
    setHintShownByBox({});
    setLastEarnedPts(null);
    setSpeakingPulse(false);
    setScore(0);
    setHintsUsed(0);
    setReview([]);
    setDone(false);
    setStarted(true);
  };

  const handleOpenBox = (box: MysteryBoxItem) => {
    if (openingId) return;
    if (box.rarity === 'Imperial' && !standardBoxesDone) return;
    if (openedIds.includes(box.id)) return;

    playGameSfx('quest', muted);
    setOpeningId(box.id);
    setLastEarnedPts(null);

    if (openTimerRef.current !== null) window.clearTimeout(openTimerRef.current);
    openTimerRef.current = window.setTimeout(() => {
      setOpeningId(null);
      setActiveId(box.id);
      if (box.audioZh && (box.kind === 'listening' || box.kind === 'dialogue-response')) {
        triggerSpeak(box.audioZh);
      }
    }, 300);
  };

  const handleBackToShelf = () => {
    stopSpeech();
    setSpeakingPulse(false);
    setLastEarnedPts(null);
    setActiveId(null);
  };

  const handleRevealHint = (boxId: string) => {
    if (hintShownByBox[boxId]) return;
    playChime('hint', muted);
    setHintShownByBox((prev) => ({ ...prev, [boxId]: true }));
    setHintsUsed((h) => h + 1);
  };

  const handleAnswer = (optId: string) => {
    if (!activeBox || activeSolved) return;
    const wrongSoFar = wrongOptionIdsByBox[activeBox.id] ?? [];
    if (wrongSoFar.includes(optId)) return;

    const isCorrect = optId === activeBox.correctOptionId;
    if (!isCorrect) {
      playChime('wrong', muted);
      setWrongOptionIdsByBox((prev) => ({
        ...prev,
        [activeBox.id]: [...(prev[activeBox.id] ?? []), optId],
      }));
      if (!hintShownByBox[activeBox.id]) {
        setHintShownByBox((prev) => ({ ...prev, [activeBox.id]: true }));
        setHintsUsed((h) => h + 1);
      }
      return;
    }

    const hintUsed = Boolean(hintShownByBox[activeBox.id]);
    const earned = computePoints(wrongSoFar.length, hintUsed);
    const correctOpt = activeBox.options.find((o) => o.id === activeBox.correctOptionId);
    const firstWrongOpt =
      wrongSoFar.length > 0
        ? activeBox.options.find((o) => o.id === wrongSoFar[0])
        : undefined;

    playChime('correct', muted);
    setLastEarnedPts(earned);
    setOpenedIds((prev) => (prev.includes(activeBox.id) ? prev : [...prev, activeBox.id]));
    setSolvedIds((prev) => (prev.includes(activeBox.id) ? prev : [...prev, activeBox.id]));
    setScore((s) => s + earned);

    setReview((prev) => [
      ...prev.filter((r) => r.id !== activeBox.id),
      {
        id: activeBox.id,
        label: `${activeBox.boxTitleEn} · ${activeBox.kindLabel}`,
        promptZh: activeBox.promptZh,
        promptPinyin: activeBox.promptPinyin,
        promptEn: activeBox.promptEn,
        yourAnswerZh: firstWrongOpt ? firstWrongOpt.zh : correctOpt?.zh,
        yourAnswerPinyin: firstWrongOpt ? firstWrongOpt.pinyin : correctOpt?.pinyin,
        yourAnswerEn: firstWrongOpt ? firstWrongOpt.en : correctOpt?.en,
        correctZh: correctOpt?.zh ?? '',
        correctPinyin: correctOpt?.pinyin ?? '',
        correctEn: correctOpt?.en ?? '',
        correct: wrongSoFar.length === 0,
        explanation: activeBox.explanation,
        audioZh: activeBox.audioZh ?? correctOpt?.zh,
        source: activeBox.source,
      },
    ]);
  };

  const handleCloseReveal = () => {
    stopSpeech();
    setSpeakingPulse(false);
    setLastEarnedPts(null);
    setActiveId(null);

    if (openedIds.length >= boxes.length) {
      playChime('seal', muted);
      setDone(true);
      if (!completedRef.current) {
        completedRef.current = true;
        onComplete(score, maxScore);
      }
    }
  };

  const stars =
    score / Math.max(1, maxScore) >= 0.85 ? 3 : score / Math.max(1, maxScore) >= 0.6 ? 2 : 1;

  const collectedCurios = boxes.filter((b) => solvedIds.includes(b.id));
  const correctOptForActive = activeBox
    ? activeBox.options.find((o) => o.id === activeBox.correctOptionId) ?? null
    : null;

  const renderChallengeBody = (box: MysteryBoxItem) => {
    const showEnglishGloss = difficulty === 'easy' || activeSolved;

    // 1. Vocabulary Surprise — Glowing Clue Ticket + Jewel Relic Cards
    if (box.kind === 'vocabulary') {
      return (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-[#E5C17B] bg-gradient-to-r from-[#FFF9E8] via-[#FFF4D4] to-[#FFF9E8] px-5 py-4 shadow-sm">
            <div className="space-y-1">
              <p className="text-[11px] font-bold tracking-[0.12em] text-[#9A6B1F] uppercase">
                Clue Ticket · Find This Artifact
              </p>
              <p className="text-base font-bold text-[#29231F] md:text-lg">{box.promptEn}</p>
            </div>
            {box.audioZh && (
              <button
                type="button"
                onClick={() => triggerSpeak(box.audioZh!)}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-[#8F2028]/30 bg-white px-4 py-2 text-xs font-semibold text-[#8F2028] shadow-sm transition-colors hover:bg-[#8F2028] hover:text-[#FFF8EC]"
              >
                <Volume2 className="h-4 w-4" />
                <span>Hear Sound Hint</span>
              </button>
            )}
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            {box.options.map((opt, idx) => {
              const isWrong = activeWrongIds.includes(opt.id);
              const isCorrect = opt.id === box.correctOptionId;
              const isRevealedCorrect = activeSolved && isCorrect;

              let cls = `${RELIC_ACCENTS[idx % RELIC_ACCENTS.length]} border-[#E5D6BC] bg-white hover:-translate-y-0.5 hover:border-[#C88A2E] hover:shadow-md`;
              if (isRevealedCorrect) {
                cls = 'border-[#1E5C45] bg-[#1E5C45] text-[#FFF8EC] shadow-md';
              } else if (isWrong) {
                cls = 'border-[#D9A7A7] bg-[#FDF1F0] opacity-60 line-through';
              } else if (activeSolved) {
                cls = 'border-[#E5D6BC]/60 bg-white/60 opacity-45';
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={activeSolved || isWrong}
                  onClick={() => handleAnswer(opt.id)}
                  className={`flex min-h-[72px] items-center justify-between gap-3 rounded-2xl border-2 border-l-4 px-4 py-3 text-left transition-all ${cls}`}
                >
                  <ChineseText
                    zh={opt.zh}
                    pinyin={opt.pinyin}
                    en={showEnglishGloss ? opt.en : undefined}
                    size="md"
                    tone={isRevealedCorrect ? 'light' : 'dark'}
                    align="left"
                  />
                  {isRevealedCorrect && <Check className="h-5 w-5 shrink-0 text-[#FFE299]" />}
                  {isWrong && <X className="h-4 w-4 shrink-0 text-[#A9343C]" />}
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    // 2. Listening Riddle — Sound Medallion + Wave Bars + Numbered Sound Tokens
    if (box.kind === 'listening') {
      return (
        <div className="space-y-5">
          <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-[#9BC4DC]/80 bg-gradient-to-b from-[#EDF6FB] to-[#FFFFFF] px-5 py-6 text-center">
            <p className="text-sm font-bold text-[#1F3A4D]">{box.promptEn}</p>
            <button
              type="button"
              onClick={() => box.audioZh && triggerSpeak(box.audioZh)}
              className={`group relative inline-flex h-20 w-20 items-center justify-center rounded-full border-4 border-[#FFE08A] bg-gradient-to-br from-[#C84B31] to-[#8F2028] text-[#FFF8EC] shadow-lg transition-transform hover:scale-105 active:scale-95 ${
                speakingPulse ? 'ring-4 ring-[#F4C95D]/65' : ''
              }`}
              aria-label="Play mystery sound"
            >
              <Volume2 className="h-8 w-8" />
            </button>
            <div className="flex h-5 items-end justify-center gap-1" aria-hidden="true">
              {[8, 14, 20, 12, 18, 10, 16].map((h, i) => (
                <span
                  key={i}
                  style={{ height: speakingPulse ? `${h}px` : '5px' }}
                  className="w-1.5 rounded-full bg-[#C88A2E] transition-all duration-300"
                />
              ))}
            </div>
            <span className="text-xs font-semibold text-[#356485]">
              Tap the golden medallion to replay anytime
            </span>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            {box.options.map((opt, idx) => {
              const isWrong = activeWrongIds.includes(opt.id);
              const isCorrect = opt.id === box.correctOptionId;
              const isRevealedCorrect = activeSolved && isCorrect;

              let cls = 'border-[#C9DDE8] bg-white hover:-translate-y-0.5 hover:border-[#356485] hover:shadow-md';
              if (isRevealedCorrect) {
                cls = 'border-[#1E5C45] bg-[#1E5C45] text-[#FFF8EC] shadow-md';
              } else if (isWrong) {
                cls = 'border-[#D9A7A7] bg-[#FDF1F0] opacity-60 line-through';
              } else if (activeSolved) {
                cls = 'border-[#E5D6BC]/60 bg-white/60 opacity-45';
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={activeSolved || isWrong}
                  onClick={() => handleAnswer(opt.id)}
                  className={`flex min-h-[70px] items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left transition-all ${cls}`}
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      isRevealedCorrect
                        ? 'bg-[#FFE299] text-[#1E5C45]'
                        : isWrong
                        ? 'bg-[#E9C4C4] text-[#8F2028]'
                        : 'bg-[#E8F2F8] text-[#25455C]'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <ChineseText
                      zh={opt.zh}
                      pinyin={opt.pinyin}
                      en={showEnglishGloss ? opt.en : undefined}
                      size="md"
                      tone={isRevealedCorrect ? 'light' : 'dark'}
                      align="left"
                    />
                  </div>
                  {isRevealedCorrect && <Check className="h-5 w-5 shrink-0 text-[#FFE299]" />}
                  {isWrong && <X className="h-4 w-4 shrink-0 text-[#A9343C]" />}
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    // 3. Hidden Reading Slip — Antique Unrolled Bamboo/Paper Scroll
    if (box.kind === 'reading') {
      return (
        <div className="space-y-5">
          <div className="mx-auto max-w-2xl overflow-hidden rounded-2xl border border-[#C9A86A] bg-[#FBF3DE] shadow-md">
            {/* Scroll Top Rod */}
            <div className="flex items-center justify-between bg-gradient-to-r from-[#7A5424] via-[#A97B3A] to-[#7A5424] px-4 py-1.5 text-[11px] font-bold tracking-[0.1em] text-[#FFF3D1] uppercase">
              <span className="inline-flex items-center gap-1.5">
                <ScrollText className="h-3.5 w-3.5" />
                Secret Bamboo Slip
              </span>
              {box.passageZh && (
                <button
                  type="button"
                  onClick={() => triggerSpeak(box.passageZh!)}
                  className="inline-flex items-center gap-1 rounded-full bg-black/20 px-2.5 py-0.5 text-[10px] font-semibold text-[#FFF3D1] hover:bg-black/35"
                >
                  <Volume2 className="h-3 w-3" />
                  <span>Read Aloud</span>
                </button>
              )}
            </div>
            <div className="px-5 py-5">
              {box.passageZh && (
                <ChineseText
                  zh={box.passageZh}
                  pinyin={box.passagePinyin ?? ''}
                  en={showEnglishGloss ? box.passageEn : undefined}
                  size="lg"
                  tone="dark"
                  align="left"
                />
              )}
            </div>
            <div className="h-2 bg-gradient-to-r from-[#7A5424] via-[#A97B3A] to-[#7A5424]" />
          </div>

          <p className="text-center text-sm font-bold text-[#29231F] md:text-base">{box.promptEn}</p>

          <div className="grid gap-3 sm:grid-cols-2">
            {box.options.map((opt) => {
              const isWrong = activeWrongIds.includes(opt.id);
              const isCorrect = opt.id === box.correctOptionId;
              const isRevealedCorrect = activeSolved && isCorrect;

              let cls = 'border-[#DECFA9] bg-white hover:-translate-y-0.5 hover:border-[#9A6E26] hover:shadow-md';
              if (isRevealedCorrect) {
                cls = 'border-[#1E5C45] bg-[#1E5C45] text-[#FFF8EC] shadow-md';
              } else if (isWrong) {
                cls = 'border-[#D9A7A7] bg-[#FDF1F0] opacity-60 line-through';
              } else if (activeSolved) {
                cls = 'border-[#E5D6BC]/60 bg-white/60 opacity-45';
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={activeSolved || isWrong}
                  onClick={() => handleAnswer(opt.id)}
                  className={`flex min-h-[68px] items-center justify-between gap-2 rounded-2xl border-2 px-4 py-3 text-left transition-all ${cls}`}
                >
                  <ChineseText
                    zh={opt.zh}
                    pinyin={opt.pinyin}
                    en={showEnglishGloss ? opt.en : undefined}
                    size="sm"
                    tone={isRevealedCorrect ? 'light' : 'dark'}
                    align="left"
                  />
                  {isRevealedCorrect && <Check className="h-5 w-5 shrink-0 text-[#FFE299]" />}
                  {isWrong && <X className="h-4 w-4 shrink-0 text-[#A9343C]" />}
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    // 4. Dialogue Response — Illustrated Mini Conversation Exchange + Reply Bubbles
    if (box.kind === 'dialogue-response') {
      return (
        <div className="space-y-5">
          <p className="text-sm font-bold text-[#29231F]">{box.promptEn}</p>

          {/* Conversation Exchange */}
          <div className="space-y-3 rounded-2xl border border-[#DFD2B8] bg-[#FAF4E8] p-4">
            {/* Partner Bubble */}
            <div className="flex items-start gap-2.5">
              <span className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2E5A78] text-[#FFF8EC] shadow-sm">
                <MessageCircle className="h-4 w-4" />
              </span>
              <div className="max-w-[85%] space-y-2 rounded-2xl rounded-tl-sm border border-[#B9D2E0] bg-white px-4 py-3 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[11px] font-bold tracking-[0.06em] text-[#2E5A78] uppercase">
                    Friend says
                  </span>
                  {box.audioZh && (
                    <button
                      type="button"
                      onClick={() => triggerSpeak(box.audioZh!)}
                      className="inline-flex items-center gap-1 rounded-full bg-[#EAF3F8] px-2.5 py-0.5 text-[11px] font-semibold text-[#2E5A78] hover:bg-[#2E5A78] hover:text-white"
                    >
                      <Volume2 className="h-3 w-3" />
                      <span>Listen</span>
                    </button>
                  )}
                </div>
                {box.promptZh && (
                  <ChineseText
                    zh={box.promptZh}
                    pinyin={box.promptPinyin ?? ''}
                    size="lg"
                    tone="dark"
                    align="left"
                  />
                )}
              </div>
            </div>

            {/* Student Reply Bubble */}
            <div className="flex items-start justify-end gap-2.5">
              <div
                className={`max-w-[85%] rounded-2xl rounded-tr-sm px-4 py-3 transition-all ${
                  activeSolved && correctOptForActive
                    ? 'border-2 border-[#1E5C45] bg-[#1E5C45] text-[#FFF8EC] shadow-sm'
                    : 'border-2 border-dashed border-[#C88A2E] bg-[#FFF8E4] text-[#8F5B1F]'
                }`}
              >
                <span
                  className={`block text-[10px] font-bold tracking-[0.08em] uppercase ${
                    activeSolved ? 'text-[#FFE299]' : 'text-[#9A6B1F]'
                  }`}
                >
                  Your Reply
                </span>
                {activeSolved && correctOptForActive ? (
                  <div className="mt-1">
                    <ChineseText
                      zh={correctOptForActive.zh}
                      pinyin={correctOptForActive.pinyin}
                      en={correctOptForActive.en}
                      size="md"
                      tone="light"
                      align="left"
                    />
                  </div>
                ) : (
                  <p className="mt-1 text-xs font-medium italic">
                    Choose the most natural reply bubble below...
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Candidate Reply Bubbles */}
          <div className="space-y-2.5">
            {box.options.map((opt) => {
              const isWrong = activeWrongIds.includes(opt.id);
              const isCorrect = opt.id === box.correctOptionId;
              const isRevealedCorrect = activeSolved && isCorrect;

              let cls =
                'border-[#DFD2B8] bg-white hover:border-[#8F2028] hover:bg-[#FFF9F2] hover:shadow-sm';
              if (isRevealedCorrect) {
                cls = 'border-[#1E5C45] bg-[#E8F6EE]';
              } else if (isWrong) {
                cls = 'border-[#D9A7A7] bg-[#FDF1F0] opacity-60 line-through';
              } else if (activeSolved) {
                cls = 'border-[#E5D6BC]/60 bg-white/50 opacity-45';
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={activeSolved || isWrong}
                  onClick={() => handleAnswer(opt.id)}
                  className={`flex w-full min-h-[60px] items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3 text-left transition-all ${cls}`}
                >
                  <ChineseText
                    zh={opt.zh}
                    pinyin={opt.pinyin}
                    en={showEnglishGloss ? opt.en : undefined}
                    size="sm"
                    tone="dark"
                    align="left"
                  />
                  {isRevealedCorrect && <Check className="h-5 w-5 shrink-0 text-[#1E5C45]" />}
                  {isWrong && <X className="h-4 w-4 shrink-0 text-[#A9343C]" />}
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    // 5. Grammar Scroll — Wax-Sealed Comparison Strips (AnnotatedProse for opt.en!)
    if (box.kind === 'grammar') {
      return (
        <div className="space-y-4">
          <div className="rounded-2xl border-l-4 border-[#8F2028] bg-[#FAF3E3] px-4 py-3">
            <p className="text-[11px] font-bold tracking-[0.1em] text-[#8F2028] uppercase">
              Grammar Inspection
            </p>
            <p className="mt-0.5 text-sm font-bold text-[#29231F] md:text-base">{box.promptEn}</p>
          </div>

          <div className="space-y-2.5">
            {box.options.map((opt, idx) => {
              const isWrong = activeWrongIds.includes(opt.id);
              const isCorrect = opt.id === box.correctOptionId;
              const isRevealedCorrect = activeSolved && isCorrect;

              let cls =
                'border-[#E2D4BC] bg-white hover:border-[#8F2028] hover:shadow-sm';
              if (isRevealedCorrect) {
                cls = 'border-[#1E5C45] bg-[#1E5C45] text-[#FFF8EC] shadow-md';
              } else if (isWrong) {
                cls = 'border-[#D9A7A7] bg-[#FDF1F0] opacity-65';
              } else if (activeSolved) {
                cls = 'border-[#E5D6BC]/60 bg-white/55 opacity-45';
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={activeSolved || isWrong}
                  onClick={() => handleAnswer(opt.id)}
                  className={`flex w-full min-h-[68px] items-center gap-3.5 rounded-2xl border-2 px-4 py-3 text-left transition-all ${cls}`}
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold shadow-sm ${
                      isRevealedCorrect
                        ? 'bg-[#FFE299] text-[#1E5C45]'
                        : isWrong
                        ? 'bg-[#E9C4C4] text-[#8F2028]'
                        : 'bg-[#8F2028] text-[#FFF3D8]'
                    }`}
                  >
                    {OPTION_LETTERS[idx] ?? idx + 1}
                  </span>
                  <div className="min-w-0 flex-1 space-y-1">
                    <ChineseText
                      zh={opt.zh}
                      pinyin={opt.pinyin}
                      size="md"
                      tone={isRevealedCorrect ? 'light' : 'dark'}
                      align="left"
                    />
                    {showEnglishGloss && opt.en && (
                      <div
                        className={`text-xs ${
                          isRevealedCorrect ? 'text-[#FFEAB3]' : 'text-[#5C4E3C]'
                        }`}
                      >
                        <AnnotatedProse
                          text={opt.en}
                          tone={isRevealedCorrect ? 'light' : 'dark'}
                        />
                      </div>
                    )}
                  </div>
                  {isRevealedCorrect && <Check className="h-5 w-5 shrink-0 text-[#FFE299]" />}
                  {isWrong && <X className="h-4 w-4 shrink-0 text-[#A9343C]" />}
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    // 6. Sentence Completion — Interactive Golden Blank + Calendar Date Tiles
    if (box.kind === 'sentence-completion') {
      const zhParts = splitBlank(box.promptZh);
      const pyParts = splitBlank(box.promptPinyin);

      return (
        <div className="space-y-5">
          <p className="text-center text-sm font-bold text-[#29231F] md:text-base">{box.promptEn}</p>

          {/* Interactive Fill-in-the-Blank Strip */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 rounded-2xl border-2 border-[#E5C17B] bg-gradient-to-b from-[#FFF9EA] to-[#FAF0D7] px-5 py-6 shadow-inner">
            {zhParts && pyParts ? (
              <>
                <ChineseText zh={zhParts[0]} pinyin={pyParts[0]} size="xl" tone="dark" align="center" />
                <span
                  className={`inline-flex min-h-[58px] min-w-[132px] items-center justify-center rounded-xl px-4 py-2 transition-all ${
                    activeSolved && correctOptForActive
                      ? 'border-2 border-[#1E5C45] bg-[#1E5C45] shadow-md'
                      : 'border-2 border-dashed border-[#C88A2E] bg-white'
                  }`}
                >
                  {activeSolved && correctOptForActive ? (
                    <ChineseText
                      zh={correctOptForActive.zh}
                      pinyin={correctOptForActive.pinyin}
                      size="md"
                      tone="light"
                      align="center"
                    />
                  ) : (
                    <span className="text-xs font-bold tracking-[0.08em] text-[#B5822B] uppercase">
                      Pick a Tile
                    </span>
                  )}
                </span>
                <span className="font-chinese text-xl text-[#29231F]">，</span>
                <ChineseText zh={zhParts[1]} pinyin={pyParts[1]} size="xl" tone="dark" align="center" />
              </>
            ) : (
              <ChineseText
                zh={box.promptZh ?? ''}
                pinyin={box.promptPinyin ?? ''}
                size="lg"
                tone="dark"
                align="center"
              />
            )}
          </div>

          {/* Miniature Calendar Date Tiles */}
          <div className="grid gap-3.5 sm:grid-cols-2">
            {box.options.map((opt) => {
              const isWrong = activeWrongIds.includes(opt.id);
              const isCorrect = opt.id === box.correctOptionId;
              const isRevealedCorrect = activeSolved && isCorrect;

              let cls =
                'border-[#DFD2B8] bg-white hover:-translate-y-0.5 hover:border-[#C84B31] hover:shadow-md';
              let topBar = 'bg-[#C84B31]';
              if (isRevealedCorrect) {
                cls = 'border-[#1E5C45] bg-[#E8F6EE] shadow-md';
                topBar = 'bg-[#1E5C45]';
              } else if (isWrong) {
                cls = 'border-[#D9A7A7] bg-[#FDF1F0] opacity-60 line-through';
                topBar = 'bg-[#B98080]';
              } else if (activeSolved) {
                cls = 'border-[#E5D6BC]/60 bg-white/55 opacity-45';
                topBar = 'bg-[#A69B8A]';
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={activeSolved || isWrong}
                  onClick={() => handleAnswer(opt.id)}
                  className={`overflow-hidden rounded-2xl border-2 text-center transition-all ${cls}`}
                >
                  <div className={`h-2.5 w-full ${topBar}`} aria-hidden="true" />
                  <div className="flex min-h-[68px] items-center justify-center gap-2 px-4 py-3">
                    <ChineseText
                      zh={opt.zh}
                      pinyin={opt.pinyin}
                      en={showEnglishGloss ? opt.en : undefined}
                      size="md"
                      tone="dark"
                      align="center"
                    />
                    {isRevealedCorrect && <Check className="h-5 w-5 shrink-0 text-[#1E5C45]" />}
                    {isWrong && <X className="h-4 w-4 shrink-0 text-[#A9343C]" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    // 7. Grand Imperial Synthesis — Ceremonial Vault Passage + Large Character Medals
    return (
      <div className="space-y-5">
        <div className="overflow-hidden rounded-2xl border-2 border-[#E5C17B] bg-gradient-to-br from-[#6B181E] via-[#4D1418] to-[#2B1214] p-5 text-[#FFF4DC] shadow-lg">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E5C17B] px-3 py-1 text-[11px] font-bold tracking-[0.08em] text-[#3B210B] uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              Grand Vault Decree
            </span>
            {box.passageZh && (
              <button
                type="button"
                onClick={() => triggerSpeak(box.passageZh!)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#FFE08A]/55 bg-black/25 px-3 py-1 text-xs font-semibold text-[#FFE6A3] hover:bg-black/45"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>Read Decree</span>
              </button>
            )}
          </div>
          {box.passageZh && (
            <ChineseText
              zh={box.passageZh}
              pinyin={box.passagePinyin ?? ''}
              en={showEnglishGloss ? box.passageEn : undefined}
              size="md"
              tone="light"
              align="left"
            />
          )}
        </div>

        <p className="text-center text-sm font-bold text-[#29231F] md:text-base">{box.promptEn}</p>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {box.options.map((opt) => {
            const isWrong = activeWrongIds.includes(opt.id);
            const isCorrect = opt.id === box.correctOptionId;
            const isRevealedCorrect = activeSolved && isCorrect;

            let cls =
              'border-[#D5A34A] bg-gradient-to-b from-[#FFFBF0] to-[#F7E7BD] hover:-translate-y-1 hover:border-[#8F2028] hover:shadow-lg';
            if (isRevealedCorrect) {
              cls = 'border-[#FFE299] bg-gradient-to-b from-[#1E5C45] to-[#123A2B] text-[#FFF8EC] shadow-lg';
            } else if (isWrong) {
              cls = 'border-[#D9A7A7] bg-[#FDF1F0] opacity-55';
            } else if (activeSolved) {
              cls = 'border-[#E5D6BC]/60 bg-white/55 opacity-45';
            }

            return (
              <button
                key={opt.id}
                type="button"
                disabled={activeSolved || isWrong}
                onClick={() => handleAnswer(opt.id)}
                className={`relative flex min-h-[120px] flex-col items-center justify-center rounded-2xl border-2 px-3 py-4 text-center transition-all ${cls}`}
              >
                {isRevealedCorrect && (
                  <Check className="absolute top-2.5 right-2.5 h-4 w-4 text-[#FFE299]" />
                )}
                {isWrong && (
                  <X className="absolute top-2.5 right-2.5 h-4 w-4 text-[#A9343C]" />
                )}
                <ChineseText
                  zh={opt.zh}
                  pinyin={opt.pinyin}
                  en={showEnglishGloss ? opt.en : undefined}
                  size="xl"
                  tone={isRevealedCorrect ? 'light' : 'dark'}
                  align="center"
                />
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="overflow-hidden rounded-3xl border border-[#D5A34A]/60 bg-[#142522] shadow-2xl">
      <TrainingShellHeader
        zh="锦囊百宝"
        pinyin="Jǐnnáng bǎibǎo"
        en="Mystery Box Cabinet"
        scope={scope}
        difficulty={difficulty}
        progressText={`Opened ${openedIds.length}/${boxes.length} · Curios ${solvedIds.length}`}
        onBackToHub={() => {
          stopSpeech();
          onBackToHub();
        }}
        onReset={handleFreshRun}
      />

      <div className="relative min-h-[540px] overflow-hidden">
        <img
          src={TRAINING_WORLD_ASSETS.treasureHall}
          alt="Warm lantern-lit Chinese imperial treasure hall"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-50"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(20,37,34,0.58) 0%, rgba(28,36,30,0.44) 48%, rgba(20,37,34,0.94) 100%)',
          }}
        />

        <div className="relative z-10 p-5 md:p-8">
          {done ? (
            <TrainingSessionSummary
              titleZh="百宝尽启，雅藏满柜！"
              titlePinyin="Bǎibǎo jìn qǐ, yǎcáng mǎn guì!"
              titleEn="Every Treasure Coffer Unsealed"
              score={score}
              maxScore={maxScore}
              stars={stars}
              stats={[
                { label: 'Curios Won', value: `${solvedIds.length}/${boxes.length}` },
                { label: 'First Try', value: `${firstTryCount}/${boxes.length}` },
                { label: 'Hints Used', value: `${hintsUsed}` },
              ]}
              reviewItems={review}
              difficulty={difficulty}
              muted={muted}
              onReplay={handleFreshRun}
              onBackToHub={onBackToHub}
              onNextDifficulty={onNextDifficulty}
            />
          ) : !started ? (
            <div className="mx-auto max-w-3xl py-6 md:py-10">
              <div className="silk-surface imperial-shadow space-y-6 rounded-3xl border-2 border-[#E5C17B] p-6 md:p-9">
                <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
                  <TravelerMascot size="lg" animated showBubble bubbleText="Let's explore!" />
                  <div className="space-y-1.5">
                    <p className="text-xs font-bold tracking-[0.12em] text-[#8F2028] uppercase">
                      Treasure Hall Discovery Game
                    </p>
                    <h2 className="font-display text-2xl font-bold text-[#29231F] md:text-3xl">
                      Open Every Mystery Box!
                    </h2>
                    <p className="text-sm leading-relaxed text-[#29231F]/85">
                      Each antique vessel hides a surprise Chinese learning challenge from Lessons 5 &amp; 6.
                      {difficulty === 'challenge' &&
                        ' Unseal all 6 vessels to unlock the Grand Imperial Vault!'}
                    </p>
                  </div>
                </div>

                {/* 3 Clear Mission Steps */}
                <div className="grid gap-3 sm:grid-cols-3">
                  {[
                    { step: '1', title: 'Pick a Box', desc: 'Tap any glowing vessel on the shelf' },
                    { step: '2', title: 'Break the Seal', desc: 'See the lid pop open with a surprise' },
                    { step: '3', title: 'Collect the Curio', desc: 'Solve it to fill your treasure shelf' },
                  ].map((item) => (
                    <div
                      key={item.step}
                      className="rounded-2xl border border-[#E5C17B]/70 bg-white/80 p-4 text-center"
                    >
                      <span className="mx-auto mb-2 flex h-8 w-8 items-center justify-center rounded-full bg-[#8F2028] text-xs font-bold text-[#FFE8A3]">
                        {item.step}
                      </span>
                      <p className="text-sm font-bold text-[#29231F]">{item.title}</p>
                      <p className="mt-0.5 text-xs text-[#5C4E3C]">{item.desc}</p>
                    </div>
                  ))}
                </div>

                <div className="flex justify-center sm:justify-start">
                  <button
                    type="button"
                    onClick={() => {
                      playChime('enter', muted);
                      setStarted(true);
                    }}
                    className="inline-flex min-h-[48px] items-center gap-2.5 rounded-full bg-[#8F2028] px-7 py-3 text-sm font-bold tracking-[0.06em] text-[#FFF4DC] shadow-lg transition-all hover:scale-[1.02] hover:bg-[#A92831]"
                  >
                    <Play className="h-4 w-4 fill-current text-[#FFE08A]" />
                    <span>Enter Treasure Room</span>
                  </button>
                </div>
              </div>
            </div>
          ) : activeBox ? (
            /* Active Unsealed Discovery Stage */
            <div className="animate-stage-in mx-auto max-w-3xl space-y-4">
              <div className="silk-surface imperial-shadow space-y-5 rounded-3xl border-2 border-[#E5C17B] p-5 md:p-7">
                {/* Stage Header with Opened Vessel */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#29231F]/12 pb-4">
                  <div className="flex items-center gap-3.5">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-[#E5C17B] bg-gradient-to-b from-[#FFF8E6] to-[#F3E2BA] shadow-sm">
                      <TreasureVesselArt visual={activeBox.visual} opened className="h-14 w-14" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#8F2028] px-3 py-0.5 text-[11px] font-bold text-[#FFF3D8]">
                          <Sparkles className="h-3 w-3 text-[#FFE08A]" />
                          {activeBox.kindLabel}
                        </span>
                        <SourceBadge kind={activeBox.source} tone="dark" />
                      </div>
                      <ChineseText
                        zh={activeBox.boxTitleZh}
                        pinyin={activeBox.boxTitlePinyin}
                        en={activeBox.boxTitleEn}
                        size="sm"
                        tone="dark"
                        align="left"
                      />
                    </div>
                  </div>

                  {!activeSolved && (
                    <button
                      type="button"
                      onClick={handleBackToShelf}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#29231F]/20 bg-white/85 px-3.5 py-1.5 text-xs font-semibold text-[#29231F] hover:border-[#8F2028] hover:text-[#8F2028]"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>Shelf</span>
                    </button>
                  )}
                </div>

                {!speechStatus.hasChineseVoice && activeBox.kind === 'listening' && (
                  <VoiceCapabilityNotice kind="tts-unavailable" />
                )}

                {/* Tailored Challenge Body */}
                {renderChallengeBody(activeBox)}

                {/* Forgiving Retry / Hint / Curio Discovered Footer */}
                {!activeSolved ? (
                  <div className="space-y-3 border-t border-[#29231F]/12 pt-4">
                    {activeWrongIds.length > 0 && (
                      <p className="text-xs font-bold text-[#8F2028]">
                        Not quite — try another choice! Check the helpful hint below.
                      </p>
                    )}

                    {activeHintShown ? (
                      <div className="flex items-start gap-2.5 rounded-2xl border border-[#E5C17B] bg-[#FFF8E4] px-4 py-3 text-xs text-[#29231F]/90">
                        <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#9A6B1F]" />
                        <div>
                          <span className="font-bold text-[#8F5B1F]">Hint: </span>
                          <AnnotatedProse text={activeBox.hint} tone="dark" />
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleRevealHint(activeBox.id)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#9A6B1F]/45 bg-white/90 px-4 py-1.5 text-xs font-semibold text-[#8F5B1F] hover:border-[#8F2028] hover:text-[#8F2028]"
                      >
                        <HelpCircle className="h-3.5 w-3.5" />
                        <span>Need a Hint?</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-4 rounded-2xl border-2 border-[#1E5C45]/45 bg-gradient-to-r from-[#EAF7F0] via-[#F4FBF7] to-[#FFF8E5] p-4 md:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-3.5">
                        <div className="rounded-2xl border-2 border-[#D5A34A] bg-white px-3.5 py-2 shadow-sm">
                          <ChineseText
                            zh={activeBox.curioZh}
                            pinyin={activeBox.curioPinyin}
                            en={activeBox.curioEn}
                            size="sm"
                            tone="dark"
                            align="center"
                          />
                        </div>
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-[#1E5C45]">
                              Curio Discovered!
                            </span>
                            {lastEarnedPts !== null && (
                              <span className="rounded-full bg-[#1E5C45] px-2.5 py-0.5 text-[11px] font-bold text-[#FFE299]">
                                +{lastEarnedPts} pts
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-[#29231F]/85">
                            <AnnotatedProse text={activeBox.explanation} tone="dark" />
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleCloseReveal}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#8F2028] px-6 py-2.5 text-xs font-bold tracking-[0.06em] text-[#FFF4DC] shadow-md transition-all hover:scale-[1.02] hover:bg-[#A92831]"
                      >
                        <span>
                          {openedIds.length >= boxes.length
                            ? 'See My Treasures!'
                            : 'Collect & Return'}
                        </span>
                        <ArrowRight className="h-4 w-4 text-[#FFE08A]" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Treasure Shelf Gallery */
            <div className="mx-auto max-w-5xl space-y-5">
              {/* Friendly Mission Strip */}
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E5C17B]/55 bg-[#11201D]/82 px-4 py-3 backdrop-blur-sm">
                <div className="flex items-center gap-3">
                  <TravelerMascot size="sm" animated showBubble={false} />
                  <div>
                    <p className="text-sm font-bold text-[#FFF2D4]">
                      {standardBoxesDone &&
                      boxes.some((b) => b.rarity === 'Imperial' && !openedIds.includes(b.id))
                        ? 'All 6 boxes open! The Grand Imperial Vault is unlocked!'
                        : 'Tap any sealed treasure vessel to break its seal!'}
                    </p>
                    <p className="text-xs text-[#E5C17B]/90">
                      {score} pts earned · {solvedIds.length}/{boxes.length} curios collected
                    </p>
                  </div>
                </div>

                {/* Collected Curios Shelf */}
                <div className="flex flex-wrap items-center gap-2">
                  {collectedCurios.length === 0 ? (
                    <span className="rounded-full border border-[#E5C17B]/30 bg-black/20 px-3 py-1 text-[11px] font-medium text-[#E5C17B]/80">
                      Curio shelf empty
                    </span>
                  ) : (
                    collectedCurios.map((c) => (
                      <div
                        key={`shelf-${c.id}`}
                        className="rounded-xl border border-[#E5C17B]/70 bg-[#1B332E]/95 px-2.5 py-1 shadow-sm"
                        title={c.curioEn}
                      >
                        <ChineseText
                          zh={c.curioZh}
                          pinyin={c.curioPinyin}
                          size="xs"
                          tone="light"
                          align="center"
                        />
                      </div>
                    ))
                  )}
                </div>
              </div>

              {!speechStatus.hasChineseVoice && <VoiceCapabilityNotice kind="tts-unavailable" />}

              {/* Pedestal Grid */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {boxes.map((box) => {
                  const isOpened = openedIds.includes(box.id);
                  const isSolved = solvedIds.includes(box.id);
                  const isOpening = openingId === box.id;
                  const isLockedImperial = box.rarity === 'Imperial' && !standardBoxesDone;
                  const theme = PEDESTAL_THEME[box.visual];

                  return (
                    <button
                      key={box.id}
                      type="button"
                      disabled={isOpened || isLockedImperial || Boolean(openingId)}
                      onClick={() => handleOpenBox(box)}
                      className={`group relative flex min-h-[212px] flex-col justify-between overflow-hidden rounded-3xl border-2 bg-gradient-to-br p-5 text-left shadow-[0_14px_30px_rgba(0,0,0,0.45)] transition-all duration-300 ${
                        theme.card
                      } ${
                        isOpening
                          ? 'scale-[1.03] border-[#FFF0BA] ring-4 ring-[#FFE08A]/60'
                          : isOpened
                          ? 'cursor-default border-[#D5A34A]/40 opacity-82'
                          : isLockedImperial
                          ? 'cursor-not-allowed border-[#D5A34A]/25 opacity-60'
                          : `${theme.rim} hover:-translate-y-1.5`
                      } ${box.rarity === 'Imperial' ? 'sm:col-span-2 lg:col-span-3' : ''}`}
                    >
                      {!isOpened && !isLockedImperial && (
                        <span
                          aria-hidden="true"
                          className="animate-glow-breathe pointer-events-none absolute -top-8 left-1/2 h-32 w-40 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,224,138,0.34),transparent_70%)]"
                        />
                      )}

                      <div className="relative z-10 flex items-start justify-between gap-2">
                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${theme.badge}`}>
                          {isOpened ? box.kindLabel : `Box ${box.boxNumber} · ${box.rarity}`}
                        </span>

                        {isLockedImperial ? (
                          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-black/35 text-[#FFE08A]">
                            <Lock className="h-4 w-4" />
                          </span>
                        ) : isOpened ? (
                          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1E5C45] text-[#FFE299] shadow">
                            <Check className="h-4 w-4" />
                          </span>
                        ) : (
                          <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#FFE08A]/85 bg-[#8F2028] shadow-md">
                            <ChineseText
                              zh="封"
                              pinyin="fēng"
                              size="seal"
                              tone="light"
                              align="center"
                              zhClassName="text-xs leading-none"
                              pinyinClassName="text-[7px] text-[#FFE08A]"
                            />
                          </span>
                        )}
                      </div>

                      {/* Illustrated Vessel Pedestal */}
                      <div className="relative z-10 my-2 flex flex-col items-center justify-center">
                        <div className="transition-transform duration-300 group-hover:scale-105">
                          <TreasureVesselArt
                            visual={box.visual}
                            opened={isOpened || isOpening}
                            locked={isLockedImperial}
                            className={box.rarity === 'Imperial' ? 'h-24 w-24' : 'h-20 w-20'}
                          />
                        </div>
                        <div
                          aria-hidden="true"
                          className="mt-1 h-1.5 w-24 rounded-full bg-black/30"
                        />
                      </div>

                      <div className="relative z-10 flex items-end justify-between gap-3">
                        <ChineseText
                          zh={box.boxTitleZh}
                          pinyin={box.boxTitlePinyin}
                          en={
                            isLockedImperial
                              ? 'Open all 6 boxes first'
                              : isOpening
                              ? 'Unsealing...'
                              : isOpened && isSolved
                              ? `Curio won: ${box.curioEn}`
                              : 'Tap to Unseal'
                          }
                          size="md"
                          tone="light"
                          align="left"
                        />
                        {isOpened && isSolved && (
                          <div className="rounded-xl border border-[#FFE08A]/65 bg-[#10201E]/85 px-2.5 py-1">
                            <ChineseText
                              zh={box.curioZh}
                              pinyin={box.curioPinyin}
                              size="xs"
                              tone="light"
                              align="center"
                            />
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
