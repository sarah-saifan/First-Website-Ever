import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Headphones,
  HelpCircle,
  MessageSquareText,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  Wand2,
} from 'lucide-react';
import { TRAINING_WORLD_ASSETS } from '../../../data/trainingWorldAssets';
import { generateBalloonSet } from '../../../data/trainingWorldContent';
import {
  BalloonChallengeKind,
  BalloonItem,
  ReviewRecord,
  SavedActivitySession,
  TrainingDifficulty,
  TrainingScope,
} from '../../../data/trainingWorldTypes';
import {
  getChineseSpeechStatus,
  playChime,
  speakMandarin,
  stopSpeech,
} from '../../../utils/audio';
import { AnnotatedProse } from '../../AnnotatedProse';
import { ChineseText } from '../../ChineseText';
import { SourceBadge } from '../../SourceBadge';
import { TravelerMascot } from '../../adventure/TravelerMascot';
import { TrainingSessionSummary } from '../shared/TrainingSessionSummary';
import { TrainingShellHeader } from '../shared/TrainingShellHeader';
import { VoiceCapabilityNotice } from '../shared/VoiceCapabilityNotice';

interface BalloonSessionPayload {
  items: BalloonItem[];
  poppedIds: string[];
  missedIds: string[];
  activeId: string | null;
  started: boolean;
  score: number;
  streak: number;
  bestStreak: number;
  hintsUsed: number;
  review: ReviewRecord[];
  wrongOptionIdsByItem?: Record<string, string[]>;
}

interface BalloonChallengeProps {
  scope: TrainingScope;
  difficulty: TrainingDifficulty;
  includeExtras: boolean;
  muted: boolean;
  savedSession?: SavedActivitySession<BalloonSessionPayload>;
  onSaveSession: (progressLabel: string, payload: BalloonSessionPayload) => void;
  onComplete: (score: number, maxScore: number) => void;
  onBackToHub: () => void;
  onNextDifficulty: (next: TrainingDifficulty) => void;
}

const OPTION_BALLOON_STYLES = [
  {
    topHex: '#E06043',
    bottomHex: '#A62D1F',
    rimHex: '#FFE2B3',
    knotHex: '#8F2028',
  },
  {
    topHex: '#3A8E6B',
    bottomHex: '#1F513E',
    rimHex: '#D9F5E5',
    knotHex: '#1F4A3A',
  },
  {
    topHex: '#E09A2B',
    bottomHex: '#9E5E12',
    rimHex: '#FFF0C2',
    knotHex: '#80480B',
  },
  {
    topHex: '#467FA3',
    bottomHex: '#254C66',
    rimHex: '#D4EEFF',
    knotHex: '#1E3F57',
  },
] as const;

interface MissionStyle {
  title: string;
  actionCue: string;
  badgeBg: string;
  icon: React.FC<{ className?: string }>;
}

const MISSION_STYLES: Record<BalloonChallengeKind, MissionStyle> = {
  'vocab-recall': {
    title: 'Word Hunt',
    actionCue: 'Pop the balloon with the matching Chinese word!',
    badgeBg: 'bg-[#2D6A4F]',
    icon: Sparkles,
  },
  'meaning-match': {
    title: 'Meaning Match',
    actionCue: 'Pop the balloon showing what this Chinese word means!',
    badgeBg: 'bg-[#C84B31]',
    icon: BookOpen,
  },
  'pinyin-match': {
    title: 'Pinyin Match',
    actionCue: 'Pop the balloon that matches this Pinyin reading!',
    badgeBg: 'bg-[#2E5A78]',
    icon: Volume2,
  },
  'sentence-complete': {
    title: 'Fill the Blank',
    actionCue: 'Pop the balloon that completes the sentence!',
    badgeBg: 'bg-[#B8781A]',
    icon: Wand2,
  },
  'grammar-check': {
    title: 'Grammar Pop',
    actionCue: 'Pop the balloon with the right grammar word!',
    badgeBg: 'bg-[#7A3446]',
    icon: Wand2,
  },
  listening: {
    title: 'Listening Pop',
    actionCue: 'Listen closely and pop the balloon you hear!',
    badgeBg: 'bg-[#236B63]',
    icon: Headphones,
  },
  comprehension: {
    title: 'Story Question',
    actionCue: 'Read the mini-dialogue and pop the right answer!',
    badgeBg: 'bg-[#9C4A33]',
    icon: MessageSquareText,
  },
};

function renderFilledSentence(
  promptZh: string,
  replacementZh: string,
  solved: boolean
): string {
  if (!solved) return promptZh;
  return promptZh.replace(/_____/g, replacementZh);
}

function renderFilledPinyin(
  promptPinyin: string,
  replacementPinyin: string,
  solved: boolean
): string {
  if (!solved) return promptPinyin;
  return promptPinyin.replace(/_____/g, replacementPinyin);
}

export const BalloonChallenge: React.FC<BalloonChallengeProps> = ({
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
  const canRestore =
    savedSession &&
    savedSession.scope === scope &&
    savedSession.difficulty === difficulty &&
    savedSession.includeOptionalExtras === includeExtras &&
    savedSession.payload.items.length > 0;

  const [items, setItems] = useState<BalloonItem[]>(() =>
    canRestore
      ? savedSession.payload.items
      : generateBalloonSet(scope, difficulty, includeExtras)
  );
  const [started, setStarted] = useState<boolean>(() =>
    canRestore ? savedSession.payload.started : false
  );
  const [poppedIds, setPoppedIds] = useState<string[]>(() =>
    canRestore ? savedSession.payload.poppedIds : []
  );
  const [missedIds, setMissedIds] = useState<string[]>(() =>
    canRestore ? savedSession.payload.missedIds : []
  );
  const [activeId, setActiveId] = useState<string | null>(() => {
    if (!canRestore) return null;
    const savedActive = savedSession.payload.activeId;
    if (
      savedActive &&
      savedSession.payload.items.some((i) => i.id === savedActive) &&
      !savedSession.payload.poppedIds.includes(savedActive)
    ) {
      return savedActive;
    }
    return (
      savedSession.payload.items.find(
        (i) => !savedSession.payload.poppedIds.includes(i.id)
      )?.id ?? savedSession.payload.items[0]?.id ?? null
    );
  });
  const [wrongOptionIdsByItem, setWrongOptionIdsByItem] = useState<
    Record<string, string[]>
  >(() =>
    canRestore && savedSession.payload.wrongOptionIdsByItem
      ? savedSession.payload.wrongOptionIdsByItem
      : {}
  );
  const [burstingOptId, setBurstingOptId] = useState<string | null>(null);
  const [solved, setSolved] = useState<boolean>(false);
  const [lastPoints, setLastPoints] = useState<number>(0);
  const [showHint, setShowHint] = useState<boolean>(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{
    tone: 'try-again' | 'success';
    text: string;
  } | null>(null);
  const [score, setScore] = useState<number>(() =>
    canRestore ? savedSession.payload.score : 0
  );
  const [streak, setStreak] = useState<number>(() =>
    canRestore ? savedSession.payload.streak : 0
  );
  const [bestStreak, setBestStreak] = useState<number>(() =>
    canRestore ? savedSession.payload.bestStreak : 0
  );
  const [hintsUsed, setHintsUsed] = useState<number>(() =>
    canRestore ? savedSession.payload.hintsUsed : 0
  );
  const [review, setReview] = useState<ReviewRecord[]>(() =>
    canRestore ? savedSession.payload.review : []
  );
  const restoredComplete = Boolean(
    canRestore &&
      savedSession.payload.started &&
      savedSession.payload.poppedIds.length >= savedSession.payload.items.length
  );
  const [done, setDone] = useState<boolean>(restoredComplete);

  const timersRef = useRef<number[]>([]);
  const completedRef = useRef<boolean>(restoredComplete);

  const speechStatus = useMemo(() => getChineseSpeechStatus(), []);
  const currentIdx = useMemo(() => {
    const found = items.findIndex((b) => b.id === activeId);
    if (found >= 0) return found;
    const nextUnpopped = items.findIndex((b) => !poppedIds.includes(b.id));
    return nextUnpopped >= 0 ? nextUnpopped : 0;
  }, [items, activeId, poppedIds]);
  const activeItem = items[currentIdx] ?? null;
  const maxScore = items.length * 10;
  const activeWrongIds = activeItem
    ? wrongOptionIdsByItem[activeItem.id] ?? []
    : [];
  const remainingBalloonsCount = activeItem
    ? Math.max(0, activeItem.options.length - activeWrongIds.length)
    : 0;
  const correctOpt = activeItem
    ? activeItem.options.find((o) => o.id === activeItem.correctOptionId) ?? null
    : null;
  const missionStyle = activeItem ? MISSION_STYLES[activeItem.kind] : null;
  const MissionIcon = missionStyle?.icon ?? Sparkles;

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearTimers();
      stopSpeech();
    };
  }, []);

  // Ensure started sessions always point to a valid mission item
  useEffect(() => {
    if (started && !done && items.length > 0 && !activeId) {
      const next = items.find((i) => !poppedIds.includes(i.id)) ?? items[0];
      if (next) setActiveId(next.id);
    }
  }, [started, done, items, activeId, poppedIds]);

  // Auto-speak audio on Listening Pop missions so kids hear the target right away
  useEffect(() => {
    if (!started || done || !activeItem || solved) return;
    if (activeItem.kind === 'listening' && activeItem.audioZh) {
      const t = window.setTimeout(() => {
        speakMandarin(activeItem.audioZh!, muted);
      }, 220);
      timersRef.current.push(t);
      return () => window.clearTimeout(t);
    }
  }, [started, done, activeItem?.id, solved, muted]);

  // Persist session smoothly using existing BalloonSessionPayload shape
  useEffect(() => {
    if (done) return;
    onSaveSession(`${poppedIds.length}/${items.length} missions`, {
      items,
      poppedIds,
      missedIds,
      activeId,
      started,
      score,
      streak,
      bestStreak,
      hintsUsed,
      review,
      wrongOptionIdsByItem,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    items,
    poppedIds,
    missedIds,
    activeId,
    started,
    score,
    streak,
    bestStreak,
    hintsUsed,
    review,
    wrongOptionIdsByItem,
    done,
  ]);

  const handleLaunchFestival = () => {
    clearTimers();
    stopSpeech();
    playChime('enter', muted);
    const first =
      items.find((i) => !poppedIds.includes(i.id)) ?? items[0] ?? null;
    setActiveId(first?.id ?? null);
    setSolved(false);
    setBurstingOptId(null);
    setFeedbackMsg(null);
    setShowHint(false);
    setStarted(true);
  };

  const handleFreshRun = () => {
    clearTimers();
    stopSpeech();
    completedRef.current = false;
    playChime('select', muted);
    const nextItems = generateBalloonSet(scope, difficulty, includeExtras);
    setItems(nextItems);
    setPoppedIds([]);
    setMissedIds([]);
    setWrongOptionIdsByItem({});
    setActiveId(nextItems[0]?.id ?? null);
    setBurstingOptId(null);
    setSolved(false);
    setLastPoints(0);
    setShowHint(false);
    setFeedbackMsg(null);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setHintsUsed(0);
    setReview([]);
    setDone(false);
    setStarted(true);
  };

  const handlePopOptionBalloon = (optId: string) => {
    if (!activeItem || solved || burstingOptId) return;
    if (activeWrongIds.includes(optId)) return;

    const isCorrect = optId === activeItem.correctOptionId;
    const pickedOpt = activeItem.options.find((o) => o.id === optId);

    setBurstingOptId(optId);

    if (isCorrect) {
      playChime('correct', muted);
      const wrongCount = activeWrongIds.length;
      const pts =
        wrongCount === 0 ? (showHint ? 7 : 10) : wrongCount === 1 ? 5 : 3;

      const t = window.setTimeout(() => {
        setBurstingOptId(null);
        setSolved(true);
        setLastPoints(pts);
        setScore((s) => s + pts);

        if (wrongCount === 0) {
          setStreak((st) => {
            const next = st + 1;
            setBestStreak((b) => Math.max(b, next));
            return next;
          });
        }

        setPoppedIds((prev) =>
          prev.includes(activeItem.id) ? prev : [...prev, activeItem.id]
        );
        setFeedbackMsg({
          tone: 'success',
          text: activeItem.explanation,
        });
        setReview((prev) => [
          ...prev.filter((r) => r.id !== activeItem.id),
          {
            id: activeItem.id,
            label: activeItem.kindLabel,
            promptZh: activeItem.promptZh,
            promptPinyin: activeItem.promptPinyin,
            promptEn: activeItem.promptEn,
            yourAnswerZh: pickedOpt?.zh,
            yourAnswerPinyin: pickedOpt?.pinyin,
            yourAnswerEn: pickedOpt?.en,
            correctZh: correctOpt?.zh ?? '',
            correctPinyin: correctOpt?.pinyin ?? '',
            correctEn: correctOpt?.en ?? '',
            correct: wrongCount === 0,
            explanation: activeItem.explanation,
            audioZh: activeItem.audioZh ?? correctOpt?.zh,
            source: activeItem.source,
          },
        ]);

        // Reinforce pronunciation on pop
        if (activeItem.audioZh && activeItem.kind !== 'meaning-match') {
          speakMandarin(activeItem.audioZh, muted);
        } else if (correctOpt?.zh && activeItem.kind !== 'meaning-match') {
          speakMandarin(correctOpt.zh, muted);
        }
      }, 260);
      timersRef.current.push(t);
    } else {
      playChime('wrong', muted);
      setStreak(0);
      const t = window.setTimeout(() => {
        setBurstingOptId(null);
        setWrongOptionIdsByItem((prev) => ({
          ...prev,
          [activeItem.id]: prev[activeItem.id]?.includes(optId)
            ? prev[activeItem.id]
            : [...(prev[activeItem.id] ?? []), optId],
        }));
        setMissedIds((prev) =>
          prev.includes(activeItem.id) ? prev : [...prev, activeItem.id]
        );
        setShowHint(true);
        setFeedbackMsg({
          tone: 'try-again',
          text: activeItem.hint,
        });
      }, 250);
      timersRef.current.push(t);
    }
  };

  const handleNextMission = () => {
    clearTimers();
    stopSpeech();
    setBurstingOptId(null);
    setSolved(false);
    setShowHint(false);
    setFeedbackMsg(null);

    const nextItem = items.find((b) => !poppedIds.includes(b.id));
    if (!nextItem) {
      if (!completedRef.current) {
        completedRef.current = true;
        playChime('seal', muted);
        setDone(true);
        onComplete(score, maxScore);
      }
      return;
    }

    playChime('select', muted);
    setActiveId(nextItem.id);
  };

  const handleRevealHint = () => {
    if (showHint || !activeItem) return;
    playChime('hint', muted);
    setShowHint(true);
    setHintsUsed((h) => h + 1);
  };

  const stars =
    score / Math.max(1, maxScore) >= 0.85
      ? 3
      : score / Math.max(1, maxScore) >= 0.6
      ? 2
      : 1;

  const pandaBubble = solved
    ? 'Great pop!'
    : activeWrongIds.length > 0
    ? 'Try again!'
    : activeItem?.kind === 'listening'
    ? 'Listen closely!'
    : 'Pop the match!';

  return (
    <div className="overflow-hidden border border-[#D5A34A]/55 bg-[#10201E] shadow-2xl">
      <TrainingShellHeader
        zh="气球挑战"
        pinyin="Qìqiú tiǎozhàn"
        en="Chinese Balloon Challenge"
        scope={scope}
        difficulty={difficulty}
        progressText={
          started && !done
            ? `Mission ${Math.min(items.length, poppedIds.length + (solved ? 0 : 1))} / ${items.length}`
            : `${items.length} Missions`
        }
        onBackToHub={() => {
          clearTimers();
          stopSpeech();
          onBackToHub();
        }}
        onReset={handleFreshRun}
        resetLabel="New Sky"
      />

      {/* Sunlit Illustrated Festival Sky Environment */}
      <div className="relative overflow-hidden">
        <img
          src={TRAINING_WORLD_ASSETS.balloonFestival}
          alt="Illustrated Chinese balloon festival over warm valley hills"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-45"
        />
        {/* Warm bright sunlit sky wash */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 82% 14%, rgba(255,244,199,0.75) 0%, rgba(255,233,173,0.28) 26%, transparent 55%), linear-gradient(180deg, rgba(196,227,242,0.82) 0%, rgba(244,234,205,0.78) 54%, rgba(213,227,208,0.88) 100%)',
          }}
        />
        {/* Soft illustrated clouds & rolling horizon hills */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1200 420"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <path
            d="M80 96 Q102 68 140 78 Q170 52 212 78 Q242 74 248 100 L80 100 Z"
            fill="#FFFFFF"
            opacity="0.72"
          />
          <path
            d="M860 126 Q886 96 926 106 Q962 82 1004 106 Q1038 104 1044 130 L860 130 Z"
            fill="#FFFFFF"
            opacity="0.65"
          />
          <path
            d="M0 320 Q220 255 470 305 T960 285 T1200 315 L1200 420 L0 420 Z"
            fill="#6E9A84"
            opacity="0.28"
          />
          <path
            d="M0 365 Q300 320 620 360 T1200 345 L1200 420 L0 420 Z"
            fill="#3F6B56"
            opacity="0.26"
          />
        </svg>

        <div className="relative z-10">
          {/* ---------------------------------------------------------------
              PHASE 1: Completion Summary (Existing Training World Rewards)
          --------------------------------------------------------------- */}
          {done ? (
            <div className="p-5 md:p-8">
              <TrainingSessionSummary
                titleZh="满天彩球，尽数揭晓！"
                titlePinyin="Mǎntiān cǎiqiú, jìnshù jiēxiǎo!"
                titleEn="Balloon Festival Complete!"
                score={score}
                maxScore={maxScore}
                stars={stars}
                stats={[
                  { label: 'Missions', value: `${items.length}` },
                  { label: 'Best Streak', value: `${bestStreak}` },
                  { label: 'Hints Used', value: `${hintsUsed}` },
                ]}
                reviewItems={review}
                difficulty={difficulty}
                muted={muted}
                onReplay={handleFreshRun}
                onBackToHub={onBackToHub}
                onNextDifficulty={onNextDifficulty}
              />
            </div>
          ) : !started ? (
            /* ---------------------------------------------------------------
               PHASE 2: Welcoming, Immediately Clear Intro Screen
            --------------------------------------------------------------- */
            <div className="mx-auto max-w-4xl space-y-6 px-5 py-8 md:px-8 md:py-10">
              {/* Decorative Floating Sample Balloons */}
              <div className="flex flex-wrap items-end justify-center gap-4 sm:gap-7">
                {OPTION_BALLOON_STYLES.slice(0, 3).map((pal, i) => {
                  const preview = [
                    { zh: '星期一', py: 'xīngqīyī' },
                    { zh: '饺子', py: 'jiǎozi' },
                    { zh: '牛奶', py: 'niúnǎi' },
                  ][i];
                  return (
                    <div
                      key={preview.zh}
                      className="animate-balloon-bob flex flex-col items-center"
                      style={{
                        animationDelay: `${i * 0.45}s`,
                        marginBottom: i === 1 ? '18px' : '0px',
                      }}
                    >
                      <div
                        className="relative flex h-28 w-24 flex-col items-center justify-center rounded-[52%_52%_44%_44%] border-2 px-2 shadow-xl"
                        style={{
                          borderColor: pal.rimHex,
                          background: `radial-gradient(circle at 30% 24%, rgba(255,255,255,0.42), transparent 44%), linear-gradient(180deg, ${pal.topHex} 0%, ${pal.bottomHex} 100%)`,
                        }}
                      >
                        <ChineseText
                          zh={preview.zh}
                          pinyin={preview.py}
                          size="xs"
                          tone="light"
                          align="center"
                          zhClassName="text-white text-sm"
                          pinyinClassName="text-[#FFF3CC]"
                        />
                        <span
                          aria-hidden="true"
                          className="absolute -bottom-1.5 h-2.5 w-3.5 rounded-b-sm"
                          style={{ backgroundColor: pal.knotHex }}
                        />
                      </div>
                      <span
                        aria-hidden="true"
                        className="mt-1 h-7 w-0.5 rounded-full bg-[#6E563B]/55"
                      />
                    </div>
                  );
                })}
              </div>

              {/* Friendly Intro Card with Panda Companion */}
              <div className="mx-auto max-w-2xl rounded-3xl border-2 border-[#D5A34A] bg-[#FAF4E8]/95 p-6 shadow-2xl md:p-7">
                <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
                  <TravelerMascot
                    size="lg"
                    animated={true}
                    showBubble={true}
                    bubbleText="Let's play!"
                  />
                  <div className="space-y-1.5">
                    <span className="inline-block rounded-full bg-[#2D6A4F] px-3 py-0.5 text-[10px] font-bold tracking-wider text-white uppercase">
                      Sunlit Sky Festival · {items.length} Missions
                    </span>
                    <h2 className="font-serif text-xl font-bold text-[#29231F] md:text-2xl">
                      Pop the Right Chinese Balloon!
                    </h2>
                    <p className="text-xs leading-relaxed text-[#5C4426] sm:text-sm">
                      Read or hear the clue, then tap the matching balloon!
                    </p>
                  </div>
                </div>

                {/* 3 Clear Visual Steps */}
                <div className="mt-5 grid gap-2.5 sm:grid-cols-3">
                  <div className="rounded-2xl border border-[#D9CBB2] bg-white px-3 py-2.5 text-center">
                    <span className="mx-auto flex h-6 w-6 items-center justify-center rounded-full bg-[#2D6A4F] text-xs font-bold text-white">
                      1
                    </span>
                    <p className="mt-1.5 text-xs font-bold text-[#29231F]">Read the Mission</p>
                    <p className="text-[11px] text-[#5C4426]">Word, sound, Pinyin, or blank</p>
                  </div>
                  <div className="rounded-2xl border border-[#D9CBB2] bg-white px-3 py-2.5 text-center">
                    <span className="mx-auto flex h-6 w-6 items-center justify-center rounded-full bg-[#C84B31] text-xs font-bold text-white">
                      2
                    </span>
                    <p className="mt-1.5 text-xs font-bold text-[#29231F]">Pop the Balloon</p>
                    <p className="text-[11px] text-[#5C4426]">Wrong pops give a gentle hint</p>
                  </div>
                  <div className="rounded-2xl border border-[#D9CBB2] bg-white px-3 py-2.5 text-center">
                    <span className="mx-auto flex h-6 w-6 items-center justify-center rounded-full bg-[#D48A21] text-xs font-bold text-white">
                      3
                    </span>
                    <p className="mt-1.5 text-xs font-bold text-[#29231F]">Earn Sky Stars</p>
                    <p className="text-[11px] text-[#5C4426]">Every Hanzi keeps Pinyin</p>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#E2D4BA] pt-4">
                  <span className="text-xs font-semibold text-[#8F5B1F]">
                    {difficulty.charAt(0).toUpperCase() + difficulty.slice(1)} ·{' '}
                    {difficulty === 'easy' ? '3 balloons' : '4 balloons'} per sky
                  </span>
                  <button
                    type="button"
                    onClick={handleLaunchFestival}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#C84B31] px-7 py-2.5 text-sm font-bold text-white shadow-lg transition-all hover:-translate-y-0.5 hover:bg-[#A92831] active:scale-95"
                  >
                    <Play className="h-4 w-4 fill-current text-[#FFE2B3]" />
                    <span>{poppedIds.length > 0 ? 'Continue Festival' : 'Start Festival'}</span>
                  </button>
                </div>
              </div>
            </div>
          ) : activeItem && missionStyle ? (
            /* ---------------------------------------------------------------
               PHASE 3: Playable Balloon-Popping Sky
            --------------------------------------------------------------- */
            <div className="mx-auto max-w-5xl space-y-4 px-4 py-5 sm:px-6 md:py-6">
              {!speechStatus.hasChineseVoice &&
                activeItem.kind === 'listening' && (
                  <VoiceCapabilityNotice kind="tts-unavailable" />
                )}

              {/* Compact Mission Progress Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D9CBB2] bg-[#FAF4E8]/92 px-4 py-2.5 shadow-sm">
                <div className="flex flex-wrap items-center gap-1.5" aria-label="Mission progress">
                  {items.map((it, idx) => {
                    const isDone = poppedIds.includes(it.id);
                    const isMissed = missedIds.includes(it.id);
                    const isCurr = idx === currentIdx && !solved;
                    return (
                      <span
                        key={it.id}
                        title={`Mission ${idx + 1}: ${it.kindLabel}`}
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold transition-all ${
                          isDone
                            ? isMissed
                              ? 'bg-[#D48A21] text-white'
                              : 'bg-[#2D6A4F] text-white'
                            : isCurr
                            ? 'scale-110 bg-[#C84B31] text-white ring-2 ring-[#C84B31]/35'
                            : 'bg-[#E5D7BC] text-[#5C4426]'
                        }`}
                      >
                        {isDone ? <Check className="h-3.5 w-3.5 stroke-[3]" /> : idx + 1}
                      </span>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-[#5C4426] tabular-nums">
                  {!solved && (
                    <span className="rounded-full bg-[#EFE2C6] px-2.5 py-0.5 text-[#7A4E16]">
                      {remainingBalloonsCount}{' '}
                      {remainingBalloonsCount === 1 ? 'balloon' : 'balloons'} left
                    </span>
                  )}
                  {streak > 0 && (
                    <span className="rounded-full bg-[#2D6A4F]/15 px-2.5 py-0.5 text-[#2D6A4F]">
                      Streak {streak}
                    </span>
                  )}
                  <span>Score: {score}</span>
                </div>
              </div>

              {/* Prominent Mission Prompt Banner */}
              <div className="rounded-3xl border-2 border-[#D5A34A] bg-[#FAF4E8]/96 p-4 shadow-xl sm:p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <div className="hidden shrink-0 sm:block">
                      <TravelerMascot
                        size="md"
                        animated={!solved}
                        showBubble={true}
                        bubbleText={pandaBubble}
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-bold tracking-wider text-white uppercase ${missionStyle.badgeBg}`}
                        >
                          <MissionIcon className="h-3.5 w-3.5" />
                          {missionStyle.title}
                        </span>
                        <span className="text-[11px] font-semibold text-[#8F5B1F]">
                          Mission {currentIdx + 1} of {items.length}
                        </span>
                        <SourceBadge kind={activeItem.source} tone="dark" />
                      </div>

                      <p className="text-xs font-bold text-[#2D6A4F]">
                        {missionStyle.actionCue}
                      </p>

                      {/* Question Prompt Adapted per Question Type */}
                      {activeItem.kind === 'listening' ? (
                        <div className="flex flex-wrap items-center gap-3 pt-0.5">
                          <button
                            type="button"
                            onClick={() =>
                              activeItem.audioZh &&
                              speakMandarin(activeItem.audioZh, muted)
                            }
                            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#236B63] px-5 py-2 text-sm font-bold text-white shadow-md transition-transform hover:-translate-y-0.5 hover:bg-[#1A524C] active:scale-95"
                          >
                            <Volume2 className="h-4 w-4" />
                            <span>Play Sound Again</span>
                          </button>
                          {!speechStatus.hasChineseVoice && correctOpt?.en && (
                            <span className="text-xs font-semibold text-[#8F5B1F]">
                              Clue: “{correctOpt.en}”
                            </span>
                          )}
                        </div>
                      ) : activeItem.kind === 'vocab-recall' ? (
                        <div className="inline-flex flex-wrap items-center gap-2 rounded-2xl border border-[#D9CBB2] bg-white px-4 py-2 shadow-inner">
                          <span className="text-xs font-semibold text-[#5C4426]">
                            Find the balloon for:
                          </span>
                          <span className="font-serif text-lg font-bold text-[#C84B31] md:text-xl">
                            <AnnotatedProse
                              text={activeItem.promptEn
                                .replace(/^Choose the Chinese word for\s*/i, '')
                                .replace(/:$/, '')}
                              tone="dark"
                            />
                          </span>
                        </div>
                      ) : activeItem.kind === 'pinyin-match' ? (
                        <div className="flex flex-wrap items-center gap-3">
                          <div className="rounded-2xl border-2 border-[#2E5A78]/35 bg-white px-4 py-2 shadow-inner">
                            <span className="block text-[9px] font-bold tracking-wider text-[#2E5A78] uppercase">
                              Target Pinyin
                            </span>
                            <span className="text-lg font-bold text-[#29231F] md:text-xl">
                              {correctOpt?.pinyin ?? activeItem.promptEn}
                            </span>
                          </div>
                          {activeItem.audioZh && (
                            <button
                              type="button"
                              onClick={() => speakMandarin(activeItem.audioZh!, muted)}
                              aria-label="Listen to Pinyin clue"
                              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border-2 border-[#2E5A78]/35 bg-white px-3.5 py-1.5 text-xs font-bold text-[#2E5A78] hover:border-[#2E5A78] hover:bg-[#EFF6FA]"
                            >
                              <Volume2 className="h-4 w-4" />
                              <span>Hear It</span>
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <p className="text-sm font-semibold text-[#29231F]">
                            <AnnotatedProse text={activeItem.promptEn} tone="dark" />
                          </p>
                          {activeItem.promptZh && (
                            <div className="inline-flex flex-wrap items-center gap-3 rounded-2xl border-l-4 border-[#C84B31] bg-white px-4 py-2.5 shadow-sm">
                              <ChineseText
                                zh={renderFilledSentence(
                                  activeItem.promptZh,
                                  correctOpt?.zh ?? '',
                                  solved
                                )}
                                pinyin={renderFilledPinyin(
                                  activeItem.promptPinyin ?? '',
                                  correctOpt?.pinyin ?? '',
                                  solved
                                )}
                                size="md"
                                tone="dark"
                                align="left"
                                zhClassName={solved ? 'text-[#2D6A4F]' : 'text-[#29231F]'}
                              />
                              {activeItem.audioZh &&
                                (solved ||
                                  (activeItem.kind !== 'sentence-complete' &&
                                    activeItem.kind !== 'grammar-check')) && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    speakMandarin(activeItem.audioZh!, muted)
                                  }
                                  aria-label={`Listen to ${activeItem.promptZh}`}
                                  className="shrink-0 rounded-full border border-[#D9CBB2] bg-[#FAF4E8] p-2 text-[#2D6A4F] hover:border-[#2D6A4F] hover:bg-[#EAF4EE]"
                                >
                                  <Volume2 className="h-4 w-4" />
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Subtle Hint Control (never crowds play area) */}
                  {!solved && (
                    <button
                      type="button"
                      onClick={handleRevealHint}
                      disabled={showHint}
                      className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 self-start rounded-full border-2 border-[#D5A34A] bg-white px-4 py-1.5 text-xs font-bold text-[#8F5B1F] transition-colors hover:bg-[#FFF6E0] disabled:opacity-65 sm:self-center"
                    >
                      <HelpCircle className="h-4 w-4" />
                      <span>{showHint ? 'Hint Shown' : 'Need a Hint?'}</span>
                    </button>
                  )}
                </div>

                {/* Friendly Hint / Wrong-Pop Coaching Card (never immediately reveals answer) */}
                {!solved && (showHint || feedbackMsg?.tone === 'try-again') && (
                  <div
                    role="status"
                    className="mt-3 flex items-start gap-2.5 rounded-2xl border border-[#D5A34A] bg-[#FFF8E6] px-4 py-2.5 text-xs font-semibold text-[#7A4E16]"
                  >
                    <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B8781A]" />
                    <div className="min-w-0">
                      {feedbackMsg?.tone === 'try-again' && (
                        <span className="mr-1.5 font-bold text-[#C84B31]">
                          Not that balloon!
                        </span>
                      )}
                      <AnnotatedProse
                        text={feedbackMsg?.text ?? activeItem.hint}
                        tone="dark"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* ---------------------------------------------------------------
                  THE ACTUAL PLAYABLE BALLOON SKY
                  Every option IS a large, colorful, readable popping balloon!
              --------------------------------------------------------------- */}
              <div
                className="relative min-h-[300px] rounded-3xl border-2 border-white/60 bg-white/15 px-3 py-6 backdrop-blur-[1px] sm:min-h-[330px] sm:px-6"
                aria-label="Floating answer balloons"
              >
                <div
                  className={`grid items-end justify-items-center gap-x-4 gap-y-8 sm:gap-x-6 ${
                    activeItem.options.length <= 3
                      ? 'grid-cols-1 sm:grid-cols-3'
                      : 'grid-cols-2 lg:grid-cols-4'
                  }`}
                >
                  {activeItem.options.map((opt, idx) => {
                    const pal = OPTION_BALLOON_STYLES[idx % OPTION_BALLOON_STYLES.length];
                    const isCorrectOpt = opt.id === activeItem.correctOptionId;
                    const isWrongPopped = activeWrongIds.includes(opt.id);
                    const isBursting = burstingOptId === opt.id;
                    const isWinner = solved && isCorrectOpt;
                    const isFadedOther = solved && !isCorrectOpt;

                    // Gentle vertical sky-wave variation (kept comfortable & readable)
                    const liftPx =
                      activeItem.options.length <= 3
                        ? [6, 30, 12][idx % 3]
                        : [8, 34, 14, 28][idx % 4];

                    // Ensure generous balloon width without horizontal overflow on 320px-375px viewports
                    const labelLen = opt.zh.length;
                    const sizeCls =
                      labelLen >= 9
                        ? 'min-h-[120px] w-full max-w-[220px] px-3 py-3.5 sm:min-h-[126px] sm:min-w-[164px] sm:px-4 sm:py-4'
                        : labelLen >= 4
                        ? 'min-h-[128px] w-full max-w-[196px] px-3 py-3.5 sm:min-h-[138px] sm:min-w-[152px] sm:px-4 sm:py-4'
                        : 'min-h-[136px] w-full max-w-[172px] px-3 py-3.5 sm:min-h-[146px] sm:min-w-[140px] sm:px-4 sm:py-4';

                    if (isWrongPopped) {
                      return (
                        <div
                          key={opt.id}
                          style={{ marginBottom: `${Math.round(liftPx * 0.4)}px` }}
                          className="flex min-h-[96px] flex-col items-center justify-center opacity-55"
                        >
                          <div className="rounded-full border border-dashed border-[#8F2028]/45 bg-[#FAF4E8]/80 px-3.5 py-2 text-center">
                            {activeItem.kind === 'meaning-match' ? (
                              <span className="text-xs font-semibold text-[#5C4426] line-through">
                                {opt.zh}
                              </span>
                            ) : (
                              <ChineseText
                                zh={opt.zh}
                                pinyin={opt.pinyin}
                                size="xs"
                                tone="dark"
                                align="center"
                                zhClassName="line-through text-[#5C4426]"
                              />
                            )}
                          </div>
                          <span className="mt-1 text-[10px] font-bold text-[#8F2028]">
                            Popped
                          </span>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={opt.id}
                        style={{ marginBottom: `${liftPx}px` }}
                        className={`relative flex flex-col items-center transition-all duration-300 ${
                          isFadedOther ? 'opacity-30 scale-90 pointer-events-none' : ''
                        }`}
                      >
                        {/* Confetti Sparkle Burst on Correct Pop */}
                        {isWinner && (
                          <svg
                            viewBox="0 0 160 160"
                            className="pointer-events-none absolute -top-6 h-44 w-44"
                            aria-hidden="true"
                          >
                            <circle cx="80" cy="18" r="5" fill="#F59E0B" />
                            <circle cx="132" cy="40" r="6" fill="#C84B31" />
                            <circle cx="142" cy="92" r="4.5" fill="#2D6A4F" />
                            <circle cx="28" cy="42" r="5.5" fill="#3B82F6" />
                            <circle cx="22" cy="96" r="5" fill="#F59E0B" />
                            <circle cx="52" cy="22" r="4" fill="#2D6A4F" />
                            <circle cx="110" cy="22" r="4" fill="#C84B31" />
                          </svg>
                        )}

                        <button
                          type="button"
                          disabled={solved || Boolean(burstingOptId)}
                          onClick={() => handlePopOptionBalloon(opt.id)}
                          aria-label={
                            activeItem.kind === 'meaning-match'
                              ? `Pop balloon: ${opt.zh}`
                              : `Pop balloon: ${opt.zh} (${opt.pinyin})`
                          }
                          className={`group relative flex flex-col items-center focus:outline-none ${
                            isBursting
                              ? 'animate-balloon-pop'
                              : !solved
                              ? 'animate-balloon-bob hover:-translate-y-2 hover:scale-105 focus-visible:scale-105 active:scale-95'
                              : ''
                          }`}
                          style={{
                            animationDelay: `${idx * 0.55}s`,
                            animationDuration: `${4.6 + (idx % 3) * 0.65}s`,
                          }}
                        >
                          {/* Plump Balloon Body */}
                          <div
                            className={`relative flex w-full flex-col items-center justify-center rounded-[52%_52%_45%_45%] border-[3px] shadow-[0_16px_28px_rgba(32,48,40,0.28)] transition-shadow group-hover:shadow-[0_22px_36px_rgba(32,48,40,0.38)] group-focus-visible:ring-4 group-focus-visible:ring-[#E5C17B] ${sizeCls} ${
                              isWinner ? 'ring-4 ring-[#2D6A4F]/55' : ''
                            }`}
                            style={{
                              borderColor: isWinner ? '#D9F5E5' : pal.rimHex,
                              background: isWinner
                                ? 'radial-gradient(circle at 30% 24%, rgba(255,255,255,0.45), transparent 45%), linear-gradient(180deg, #3FA179 0%, #1F5C43 100%)'
                                : `radial-gradient(circle at 30% 24%, rgba(255,255,255,0.42), transparent 46%), linear-gradient(180deg, ${pal.topHex} 0%, ${pal.bottomHex} 100%)`,
                            }}
                          >
                            {/* Glossy highlight sheen */}
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute left-4 top-4 h-7 w-3 rotate-[22deg] rounded-full bg-white/35"
                            />
                            {isWinner && (
                              <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-white/25 px-2.5 py-0.5 text-[10px] font-bold text-white">
                                <Check className="h-3 w-3 stroke-[3]" />
                                Popped!
                              </span>
                            )}

                            {/* Readable Label — Pinyin ALWAYS directly beneath every Hanzi */}
                            {activeItem.kind === 'meaning-match' ? (
                              <span className="text-center font-serif text-base font-bold leading-snug text-white drop-shadow-sm sm:text-lg">
                                {opt.zh}
                              </span>
                            ) : (
                              <ChineseText
                                zh={opt.zh}
                                pinyin={opt.pinyin}
                                en={
                                  (solved && isCorrectOpt) ||
                                  (difficulty === 'easy' &&
                                    activeItem.kind !== 'vocab-recall' &&
                                    activeItem.kind !== 'listening' &&
                                    activeItem.kind !== 'pinyin-match')
                                    ? opt.en
                                    : undefined
                                }
                                size="md"
                                tone="light"
                                align="center"
                                zhClassName="text-white text-xl sm:text-2xl drop-shadow-sm leading-tight"
                                pinyinClassName="text-[#FFF3C4] text-xs font-semibold leading-tight mt-0.5"
                                enClassName="text-white/90 text-[10px] mt-1 font-medium"
                              />
                            )}

                            {/* Balloon Knot / Basket Collar */}
                            <span
                              aria-hidden="true"
                              className="absolute -bottom-2 h-3 w-4 rounded-b-md border border-white/40"
                              style={{
                                backgroundColor: isWinner ? '#1F5C43' : pal.knotHex,
                              }}
                            />
                          </div>

                          {/* Gentle String */}
                          <svg
                            viewBox="0 0 18 44"
                            className="h-10 w-4 text-[#5C4426]/65"
                            aria-hidden="true"
                          >
                            <path
                              d="M9 0 C4 12 14 22 9 34 C7 38 9 42 9 44"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.8"
                              strokeLinecap="round"
                            />
                          </svg>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Celebration & Next Mission Footer */}
              {solved ? (
                <div className="animate-stage-in flex flex-wrap items-center justify-between gap-4 rounded-3xl border-2 border-[#2D6A4F] bg-[#F2FBF6] p-4 shadow-xl sm:px-6 sm:py-4">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#2D6A4F] px-2.5 py-0.5 text-[11px] font-bold text-white">
                        <Check className="h-3.5 w-3.5 stroke-[3]" />
                        +{lastPoints} pts
                      </span>
                      <p className="text-sm font-bold text-[#1F4A3A]">
                        Crisp pop! You found the right balloon.
                      </p>
                    </div>
                    <div className="text-xs leading-relaxed text-[#29231F] sm:text-sm">
                      <AnnotatedProse text={activeItem.explanation} tone="dark" />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleNextMission}
                    className="inline-flex min-h-[46px] shrink-0 items-center gap-2 rounded-full bg-[#C84B31] px-6 py-2.5 text-sm font-bold text-white shadow-lg transition-all hover:-translate-y-0.5 hover:bg-[#A92831] active:scale-95"
                  >
                    <span>
                      {poppedIds.length >= items.length ? 'See My Stars!' : 'Next Mission'}
                    </span>
                    <ArrowRight className="h-4 w-4 text-[#FFE2B3]" />
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs font-semibold text-[#29231F]/80">
                  <span>Tap the floating balloon that answers the mission above.</span>
                  <button
                    type="button"
                    onClick={handleFreshRun}
                    className="inline-flex items-center gap-1 rounded-full bg-white/75 px-3 py-1 text-[11px] font-bold text-[#5C4426] hover:bg-white"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Restart
                  </button>
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};
