import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCheck,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  MessageCircle,
  RotateCcw,
  Sparkles,
  Target,
  Users,
  Volume2,
  Wifi,
} from 'lucide-react';
import travelerAvatarUrl from '../../../assets/images/char_traveler_avatar_1798739049156.webp';
import { TRAINING_WORLD_ASSETS } from '../../../data/trainingWorldAssets';
import {
  buildChatTurnTarget,
  getPhoneChatScripts,
} from '../../../data/trainingWorldContent';
import { getChatScenarioMeta } from '../../../data/phoneChatScenarios';
import {
  ImeToken,
  resolvePinyinForText,
  validateChatReply,
} from '../../../data/trainingPinyinIme';
import {
  CanonicalDialogueScript,
  ReviewRecord,
  SavedActivitySession,
  TrainingDifficulty,
  TrainingScope,
} from '../../../data/trainingWorldTypes';
import { playChime, speakMandarin, stopSpeech } from '../../../utils/audio';
import { AnnotatedProse } from '../../AnnotatedProse';
import { ChineseText } from '../../ChineseText';
import { SourceBadge } from '../../SourceBadge';
import { TravelerMascot } from '../../adventure/TravelerMascot';
import { TrainingSessionSummary } from '../shared/TrainingSessionSummary';
import { TrainingShellHeader } from '../shared/TrainingShellHeader';
import { PinyinImeBar } from './PinyinImeBar';

interface ChatMessage {
  id: string;
  sender: 'partner' | 'me';
  speakerZh: string;
  speakerPinyin: string;
  speakerEn?: string;
  zh: string;
  pinyin: string;
  en: string;
  timeLabel: string;
  isReaction?: boolean;
  accepted?: boolean;
}

interface PhoneChatPayload {
  scriptId: string;
  lineIdx: number;
  messages: ChatMessage[];
  score: number;
  hintsUsed: number;
  review: ReviewRecord[];
  phase: 'select' | 'chat' | 'done';
}

interface PhoneChatSimulationProps {
  scope: TrainingScope;
  difficulty: TrainingDifficulty;
  muted: boolean;
  savedSession?: SavedActivitySession<PhoneChatPayload>;
  onSaveSession: (progressLabel: string, payload: PhoneChatPayload) => void;
  onComplete: (score: number, maxScore: number) => void;
  onBackToHub: () => void;
  onNextDifficulty: (next: TrainingDifficulty) => void;
}

const GROUP_AVATAR_STYLES: Record<string, string> = {
  王一雪: 'bg-[#2D6A4F] text-[#FAF4E8]',
  刘小雪: 'bg-[#B55442] text-[#FAF4E8]',
  刘小明: 'bg-[#456B8A] text-[#FAF4E8]',
  刘明: 'bg-[#8F5B1F] text-[#FAF4E8]',
};

function getSpeakerInitials(nameEnOrPinyin: string): string {
  const cleaned = nameEnOrPinyin.trim();
  if (!cleaned) return '?';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

function buildTokensPinyin(tokens: ImeToken[], isPhoneContext: boolean): string {
  const parts: string[] = [];
  for (const tok of tokens) {
    const clean = tok.pinyin.trim();
    if (!clean) continue;
    if (/^[.,?!]$/.test(clean) && parts.length > 0) {
      parts[parts.length - 1] += clean;
    } else {
      parts.push(clean);
    }
  }
  const joined = parts.join(' ').trim();
  if (joined) return joined;
  return resolvePinyinForText(tokens.map((t) => t.zh).join(''), isPhoneContext);
}

function makeTimeLabel(msgCount: number): string {
  const minutes = 10 + msgCount;
  return `09:${String(minutes % 60).padStart(2, '0')}`;
}

export const PhoneChatSimulation: React.FC<PhoneChatSimulationProps> = ({
  scope,
  difficulty,
  muted,
  savedSession,
  onSaveSession,
  onComplete,
  onBackToHub,
  onNextDifficulty,
}) => {
  const scripts = useMemo(() => getPhoneChatScripts(scope), [scope]);

  const canRestore =
    savedSession &&
    savedSession.scope === scope &&
    savedSession.difficulty === difficulty &&
    scripts.some((s) => s.id === savedSession.payload.scriptId);

  const [scriptId, setScriptId] = useState<string>(() =>
    canRestore ? savedSession.payload.scriptId : scripts[0]?.id ?? ''
  );
  const [phase, setPhase] = useState<'select' | 'chat' | 'done'>(() =>
    canRestore ? savedSession.payload.phase : 'select'
  );
  const [lineIdx, setLineIdx] = useState<number>(() =>
    canRestore ? savedSession.payload.lineIdx : 0
  );
  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    canRestore ? savedSession.payload.messages : []
  );
  const [tokens, setTokens] = useState<ImeToken[]>([]);
  const [feedback, setFeedback] = useState<{
    tone: 'error' | 'close' | 'ok';
    text: string;
  } | null>(null);
  const [hintTier, setHintTier] = useState<0 | 1 | 2>(0);
  const [typing, setTyping] = useState(false);
  const [typingSpeakerZh, setTypingSpeakerZh] = useState<string>('');
  const [typingSpeakerPinyin, setTypingSpeakerPinyin] = useState<string>('');
  const [revealedEnIds, setRevealedEnIds] = useState<Record<string, boolean>>({});
  const [showGuide, setShowGuide] = useState<boolean>(true);
  const [score, setScore] = useState<number>(() => (canRestore ? savedSession.payload.score : 0));
  const [hintsUsed, setHintsUsed] = useState<number>(() =>
    canRestore ? savedSession.payload.hintsUsed : 0
  );
  const [review, setReview] = useState<ReviewRecord[]>(() =>
    canRestore ? savedSession.payload.review : []
  );

  const threadScrollRef = useRef<HTMLDivElement | null>(null);
  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const timersRef = useRef<number[]>([]);
  const completedRef = useRef(false);
  const resumeAttemptedRef = useRef(false);

  const activeScript: CanonicalDialogueScript | undefined =
    scripts.find((s) => s.id === scriptId) ?? scripts[0];
  const scenarioMeta = activeScript ? getChatScenarioMeta(activeScript.id) : undefined;

  // Player replies as speakers[1] (in all Lesson 5 & 6 scripts, this gives meaningful back-and-forth)
  const mySpeaker = activeScript?.speakers[1] ?? activeScript?.speakers[0];
  const mySpeakerZh = mySpeaker?.zh ?? '';
  const partnerSpeaker = activeScript?.speakers[0];
  const currentLine = activeScript?.lines[lineIdx];
  const turnMeta = currentLine && scenarioMeta ? scenarioMeta.turns[currentLine.id] : undefined;
  const isMyTurn = Boolean(currentLine && currentLine.speakerZh === mySpeakerZh);

  const target = useMemo(
    () =>
      currentLine && activeScript
        ? buildChatTurnTarget(currentLine, activeScript.lines)
        : null,
    [currentLine, activeScript]
  );

  const myLines = useMemo(
    () => (activeScript ? activeScript.lines.filter((l) => l.speakerZh === mySpeakerZh) : []),
    [activeScript, mySpeakerZh]
  );
  const myTurnsCount = Math.max(1, myLines.length);
  const completedTurnsCount = useMemo(
    () => myLines.filter((l) => review.some((r) => r.id === l.id && r.correct)).length,
    [myLines, review]
  );
  const maxScore = myTurnsCount * 10;

  const clearScheduledTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearScheduledTimers();
      stopSpeech();
    };
  }, []);

  useEffect(() => {
    const el = threadScrollRef.current;
    if (el) {
      if (typeof el.scrollTo === 'function') {
        el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
      } else {
        el.scrollTop = el.scrollHeight;
      }
    }
  }, [messages.length, typing, feedback]);

  // Safeguard: if a saved session restores onto a partner line, resume partner delivery so input doesn't stay disabled
  useEffect(() => {
    if (resumeAttemptedRef.current) return;
    if (
      canRestore &&
      phase === 'chat' &&
      activeScript &&
      currentLine &&
      currentLine.speakerZh !== mySpeakerZh &&
      !typing &&
      timersRef.current.length === 0
    ) {
      resumeAttemptedRef.current = true;
      deliverPartnerSequence(activeScript, lineIdx, messages, score);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, activeScript?.id, lineIdx, typing]);

  useEffect(() => {
    if (!activeScript || phase === 'done') return;
    onSaveSession(`${activeScript.label} · ${messages.length} msgs`, {
      scriptId: activeScript.id,
      lineIdx,
      messages,
      score,
      hintsUsed,
      review,
      phase,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeScript?.id, lineIdx, messages, score, hintsUsed, review, phase]);

  const finishConversation = (finalScore: number, script: CanonicalDialogueScript) => {
    if (completedRef.current) return;
    completedRef.current = true;
    const totalTurns = Math.max(
      1,
      script.lines.filter((l) => l.speakerZh === (script.speakers[1]?.zh ?? script.speakers[0]?.zh)).length
    );
    const totalMax = totalTurns * 10;
    playChime('seal', muted);
    setPhase('done');
    onComplete(finalScore, totalMax);
  };

  const deliverPartnerSequence = (
    script: CanonicalDialogueScript,
    startIdx: number,
    baseMessages: ChatMessage[],
    latestScore: number,
    optionalReaction?: { zh: string; pinyin: string; en: string }
  ) => {
    const myZh = script.speakers[1]?.zh ?? script.speakers[0]?.zh ?? '';
    const meta = getChatScenarioMeta(script.id);
    const queued: ChatMessage[] = [];
    let cursor = startIdx;

    if (optionalReaction) {
      const lead = script.speakers[0];
      queued.push({
        id: `react-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sender: 'partner',
        speakerZh: lead?.zh ?? '',
        speakerPinyin: lead?.pinyin ?? '',
        speakerEn: lead?.en,
        zh: optionalReaction.zh,
        pinyin: optionalReaction.pinyin,
        en: optionalReaction.en,
        timeLabel: makeTimeLabel(baseMessages.length + queued.length),
        isReaction: true,
      });
    }

    while (cursor < script.lines.length && script.lines[cursor].speakerZh !== myZh) {
      const l = script.lines[cursor];
      queued.push({
        id: l.id,
        sender: 'partner',
        speakerZh: l.speakerZh,
        speakerPinyin: l.speakerPinyin,
        speakerEn: l.speakerEn,
        zh: l.zh,
        pinyin: l.pinyin,
        en: l.en,
        timeLabel: makeTimeLabel(baseMessages.length + queued.length),
      });
      cursor += 1;
    }

    const willFinish = cursor >= script.lines.length;

    if (willFinish && meta?.closingReaction) {
      const lead = script.speakers[0];
      queued.push({
        id: `close-${script.id}-${Date.now()}`,
        sender: 'partner',
        speakerZh: lead?.zh ?? '',
        speakerPinyin: lead?.pinyin ?? '',
        speakerEn: lead?.en,
        zh: meta.closingReaction.zh,
        pinyin: meta.closingReaction.pinyin,
        en: meta.closingReaction.en,
        timeLabel: makeTimeLabel(baseMessages.length + queued.length),
        isReaction: true,
      });
    }

    if (queued.length === 0) {
      setMessages(baseMessages);
      setLineIdx(cursor);
      if (willFinish) {
        finishConversation(latestScore, script);
      }
      return;
    }

    // Stream queued partner messages briskly with lightweight typing indicator
    let running = [...baseMessages];
    const stepDelay = (i: number) => (i === 0 ? 360 : 520);

    const scheduleNext = (idx: number) => {
      const msg = queued[idx];
      if (!msg) {
        setTyping(false);
        setTypingSpeakerZh('');
        setTypingSpeakerPinyin('');
        setLineIdx(cursor);
        if (willFinish) {
          const doneTimer = window.setTimeout(() => {
            finishConversation(latestScore, script);
          }, 850);
          timersRef.current.push(doneTimer);
        }
        return;
      }

      setTyping(true);
      setTypingSpeakerZh(msg.speakerZh);
      setTypingSpeakerPinyin(msg.speakerPinyin);

      const timer = window.setTimeout(() => {
        running = [...running, msg];
        setMessages(running);
        speakMandarin(msg.zh, muted);
        scheduleNext(idx + 1);
      }, stepDelay(idx));
      timersRef.current.push(timer);
    };

    setMessages(baseMessages);
    scheduleNext(0);
  };

  const handleOpenChat = (script: CanonicalDialogueScript) => {
    clearScheduledTimers();
    stopSpeech();
    completedRef.current = false;
    resumeAttemptedRef.current = true;
    playChime('enter', muted);
    setScriptId(script.id);
    setTokens([]);
    setFeedback(null);
    setHintTier(0);
    setRevealedEnIds({});
    setScore(0);
    setHintsUsed(0);
    setReview([]);
    setMessages([]);
    setLineIdx(0);
    setPhase('chat');
    deliverPartnerSequence(script, 0, [], 0);
  };

  const handleSubmitMessage = () => {
    if (!activeScript || !currentLine || !target || typing) return;
    const textToSubmit = tokens.map((t) => t.zh).join('').trim();
    const isPhone = Boolean(turnMeta?.isPhoneNumberTurn);
    const composedPinyin = buildTokensPinyin(tokens, isPhone);

    const res = validateChatReply(textToSubmit, target.acceptableAnswers, {
      branches: turnMeta?.branches,
      closeKeywords: turnMeta?.closeKeywords,
      missingHint: turnMeta?.missingHint,
      isPhoneContext: isPhone,
    });

    if (res.status === 'empty' || res.status === 'raw-pinyin') {
      playChime('wrong', muted);
      setFeedback({ tone: 'error', text: res.feedback });
      return;
    }

    if (res.status !== 'correct') {
      playChime('wrong', muted);
      setFeedback({ tone: res.status === 'close' ? 'close' : 'error', text: res.feedback });
      setReview((prev) =>
        prev.some((r) => r.id === currentLine.id)
          ? prev
          : [
              ...prev,
              {
                id: currentLine.id,
                label: `${activeScript.label} · Reply`,
                promptEn: turnMeta?.goalEn ?? target.intentCueEn,
                yourAnswerZh: textToSubmit,
                yourAnswerPinyin: composedPinyin || resolvePinyinForText(textToSubmit, isPhone),
                correctZh: currentLine.zh,
                correctPinyin: currentLine.pinyin,
                correctEn: currentLine.en,
                correct: false,
                explanation: res.feedback,
                audioZh: currentLine.zh,
                source: 'original',
              },
            ]
      );
      return;
    }

    // Accepted natural Chinese message!
    playChime('correct', muted);
    const pts = hintTier === 0 ? 10 : hintTier === 1 ? 8 : 6;
    const nextScore = score + pts;
    setScore(nextScore);
    setTokens([]);
    setHintTier(0);
    setFeedback({ tone: 'ok', text: res.praiseEn ?? res.feedback });

    // Clear the brief success banner smoothly so the thread stays clean
    const clearOkTimer = window.setTimeout(() => {
      setFeedback((prev) => (prev?.tone === 'ok' ? null : prev));
    }, 2400);
    timersRef.current.push(clearOkTimer);

    const matchedBranch = turnMeta?.branches.find((b) => b.id === res.branchId);
    const outgoingEn =
      res.branchId && res.branchId !== 'canonical'
        ? matchedBranch?.label ?? ''
        : currentLine.en;

    const nextMsg: ChatMessage = {
      id: `${currentLine.id}-me`,
      sender: 'me',
      speakerZh: currentLine.speakerZh,
      speakerPinyin: currentLine.speakerPinyin,
      speakerEn: currentLine.speakerEn,
      zh: textToSubmit,
      pinyin: composedPinyin || resolvePinyinForText(textToSubmit, isPhone),
      en: outgoingEn,
      timeLabel: makeTimeLabel(messages.length),
      accepted: true,
    };

    const nextMessages = [...messages, nextMsg];
    const nextReview: ReviewRecord[] = [
      ...review.filter((r) => r.id !== currentLine.id),
      {
        id: currentLine.id,
        label: `${activeScript.label} · Reply`,
        promptEn: turnMeta?.goalEn ?? target.intentCueEn,
        yourAnswerZh: textToSubmit,
        yourAnswerPinyin: composedPinyin || resolvePinyinForText(textToSubmit, isPhone),
        yourAnswerEn: outgoingEn || undefined,
        correctZh: currentLine.zh,
        correctPinyin: currentLine.pinyin,
        correctEn: currentLine.en,
        correct: true,
        audioZh: currentLine.zh,
        source: 'original',
      },
    ];
    setReview(nextReview);

    deliverPartnerSequence(
      activeScript,
      lineIdx + 1,
      nextMessages,
      nextScore,
      res.partnerReaction
    );
  };

  const handleRevealHint = () => {
    playChime('hint', muted);
    setHintsUsed((h) => h + 1);
    setHintTier((t) => (t < 2 ? ((t + 1) as 1 | 2) : 2));
  };

  const toggleEnglish = (msgId: string) => {
    setRevealedEnIds((prev) => ({ ...prev, [msgId]: !prev[msgId] }));
  };

  const getSpeakerPortrait = (speakerZh: string): string | undefined => {
    return activeScript?.speakers.find((s) => s.zh === speakerZh)?.portraitUrl;
  };

  const stars =
    score / Math.max(1, maxScore) >= 0.85
      ? 3
      : score / Math.max(1, maxScore) >= 0.6
      ? 2
      : 1;

  return (
    <div className="overflow-hidden border border-[#D5A34A]/55 bg-[#10201E] shadow-2xl">
      <TrainingShellHeader
        zh="手机对话"
        pinyin="Shǒujī duìhuà"
        en="Phone Chat Simulation"
        scope={scope}
        difficulty={difficulty}
        progressText={
          phase === 'chat' && activeScript
            ? `Turn ${Math.min(myTurnsCount, completedTurnsCount + 1)} / ${myTurnsCount}`
            : `${scripts.length} Chats`
        }
        onBackToHub={() => {
          clearScheduledTimers();
          stopSpeech();
          onBackToHub();
        }}
        onReset={
          phase === 'chat'
            ? () => {
                clearScheduledTimers();
                stopSpeech();
                setPhase('select');
              }
            : undefined
        }
        resetLabel="All Chats"
      />

      <div className="relative overflow-hidden">
        {/* Warm lantern dusk backdrop */}
        <img
          src={TRAINING_WORLD_ASSETS.phoneBackdrop}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_60%_38%,rgba(24,45,43,0.42),rgba(11,22,20,0.88)_65%,rgba(8,16,15,0.96)_100%)]"
          aria-hidden="true"
        />

        <div className="relative z-10 p-4 sm:p-5 md:p-7">
          {/* ---------------------------------------------------------------
              PHASE 1: Friendly Welcome Guide + Contact / Thread Picker
          --------------------------------------------------------------- */}
          {phase === 'select' && (
            <div className="animate-stage-in mx-auto max-w-5xl space-y-5">
              {/* Compact Friendly First-Visit Panda Guide */}
              <div className="rounded-3xl border-2 border-[#E5C17B]/65 bg-[#FAF4E8]/96 p-4 shadow-xl sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <TravelerMascot size="sm" animated={false} />
                    <div>
                      <h2 className="text-sm font-bold text-[#29231F] sm:text-base">
                        How to Play Phone Chat
                      </h2>
                      <p className="text-xs text-[#5C4426]">
                        {difficulty === 'easy'
                          ? 'Easy Mode: Tap words from the tray (or type Pinyin) · English shown.'
                          : difficulty === 'standard'
                          ? 'Standard Mode: Type Pinyin, pick Chinese words · Peek English anytime.'
                          : 'Challenge Mode: Type Pinyin independently · Use goals & hints if stuck.'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowGuide((prev) => !prev)}
                    className="inline-flex items-center gap-1 rounded-full border border-[#D9CBB2] bg-white px-3 py-1 text-[11px] font-bold text-[#5C4426] hover:border-[#2D6A4F] hover:text-[#2D6A4F]"
                  >
                    <span>{showGuide ? 'Hide steps' : 'Show steps'}</span>
                    {showGuide ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>

                {showGuide && (
                  <div className="mt-3.5 grid gap-3 border-t border-[#E2D4BA] pt-3.5 md:grid-cols-[1.35fr_1fr] md:items-center">
                    <ol className="grid gap-2 sm:grid-cols-2">
                      {[
                        'Read the incoming message.',
                        'Write your reply in Chinese.',
                        'Choose the correct Chinese words using the input bar.',
                        'Send your message and continue the conversation.',
                      ].map((stepText, idx) => (
                        <li
                          key={stepText}
                          className="flex items-start gap-2 rounded-2xl border border-[#E2D4BA] bg-white px-3 py-2 text-xs font-semibold text-[#29231F]"
                        >
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#2D6A4F] text-[10px] font-bold text-white tabular-nums">
                            {idx + 1}
                          </span>
                          <span className="leading-snug">{stepText}</span>
                        </li>
                      ))}
                    </ol>

                    {/* Tiny Illustrated Mini-Example */}
                    <div className="rounded-2xl border border-[#D5A34A]/60 bg-[#F4ECE0] p-3">
                      <span className="block text-[10px] font-bold tracking-wide text-[#8F5B1F] uppercase">
                        Quick Example
                      </span>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="rounded-xl border border-[#D9CBB2] bg-white px-2.5 py-1">
                          <ChineseText
                            zh="今天几号？"
                            pinyin="Jīntiān jǐ hào?"
                            size="xs"
                            tone="dark"
                            align="left"
                          />
                        </span>
                        <span className="font-bold text-[#8F5B1F]" aria-hidden="true">
                          →
                        </span>
                        <span className="rounded-xl border border-[#2D6A4F]/40 bg-[#F1FAF5] px-2 py-1 font-mono text-[11px] font-bold text-[#2D6A4F]">
                          jintian
                        </span>
                        <span className="font-bold text-[#8F5B1F]" aria-hidden="true">
                          →
                        </span>
                        <span className="rounded-xl bg-[#C84B31] px-2.5 py-1">
                          <ChineseText
                            zh="今天8号"
                            pinyin="Jīntiān bā hào"
                            size="xs"
                            tone="light"
                            align="left"
                            zhClassName="text-white"
                            pinyinClassName="text-[#FFE6B8]"
                          />
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-xs font-bold tracking-[0.16em] text-[#E5C17B] uppercase">
                    Choose a Chat to Start
                  </p>
                  <p className="text-sm text-[#F1E5CC]/85">
                    Pick any conversation below to jump right in.
                  </p>
                </div>
                <span className="text-[10px] font-semibold tracking-[0.12em] text-[#E5C17B]/90 uppercase">
                  {scripts.length} Chats · Lesson 5 &amp; 6
                </span>
              </div>

              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {scripts.map((sc) => {
                  const meta = getChatScenarioMeta(sc.id);
                  const lead = sc.speakers[0];
                  const playerTurns = sc.lines.filter(
                    (l) => l.speakerZh === (sc.speakers[1]?.zh ?? sc.speakers[0]?.zh)
                  ).length;

                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => handleOpenChat(sc)}
                      className="group flex flex-col justify-between gap-3 rounded-3xl border-2 border-[#E5C17B]/55 bg-[#FAF4E8] p-5 text-left shadow-xl transition-all hover:-translate-y-1 hover:border-[#C84B31] hover:bg-white"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-[#2D6A4F] px-2.5 py-0.5 text-[10px] font-bold text-[#FAF4E8]">
                          {sc.label}
                        </span>
                        {meta?.isGroupChat ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#D5A34A]/25 px-2 py-0.5 text-[10px] font-bold text-[#8F5B1F]">
                            <Users className="h-3 w-3" />
                            Group
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#2D6A4F]">
                            <span className="h-2 w-2 rounded-full bg-[#2D6A4F]" />
                            Online
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full border-2 border-[#D5A34A] bg-[#2D6A4F] shadow-sm">
                          {lead?.portraitUrl ? (
                            <img
                              src={lead.portraitUrl}
                              alt={lead.en}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover object-top"
                            />
                          ) : (
                            <span className="flex h-full w-full items-center justify-center text-xs font-bold tracking-wide text-white">
                              {getSpeakerInitials(lead?.en || lead?.pinyin || '')}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <ChineseText
                            zh={meta?.isGroupChat ? '家庭群聊' : lead?.zh ?? ''}
                            pinyin={meta?.isGroupChat ? 'Jiātíng qúnliáo' : lead?.pinyin ?? ''}
                            en={meta?.contactStatusEn ?? sc.settingEn}
                            size="sm"
                            tone="dark"
                            align="left"
                          />
                        </div>
                      </div>

                      <p className="text-xs leading-relaxed text-[#5C4426]">
                        {meta?.introEn ?? sc.settingEn}
                      </p>

                      {meta?.objectiveEn && (
                        <div className="rounded-2xl border border-[#D9CBB2] bg-white px-3 py-2">
                          <span className="inline-flex items-center gap-1 text-[9px] font-bold tracking-wider text-[#2D6A4F] uppercase">
                            <Target className="h-3 w-3" />
                            Your Goal
                          </span>
                          <p className="mt-0.5 text-[11px] font-semibold leading-snug text-[#29231F]">
                            {meta.objectiveEn}
                          </p>
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-2 border-t border-[#E2D4BA] pt-2.5 text-[11px] font-bold">
                        <div className="flex items-center gap-2">
                          <span className="text-[#8F5B1F]">
                            {playerTurns} replies
                          </span>
                          <SourceBadge kind={sc.source} tone="dark" />
                        </div>
                        <span className="inline-flex items-center gap-1 text-[#C84B31] transition-transform group-hover:translate-x-0.5">
                          <MessageCircle className="h-3.5 w-3.5" />
                          Start Chat
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ---------------------------------------------------------------
              PHASE 2: Realistic Child-Friendly Illustrated Smartphone Chat
          --------------------------------------------------------------- */}
          {phase === 'chat' && activeScript && (
            <div className="mx-auto grid max-w-5xl items-start gap-5 lg:grid-cols-[290px_1fr]">
              {/* Left Companion Card: Short Situation, Goal & Optional Hint */}
              <div className="order-2 space-y-3 lg:order-1">
                <div className="rounded-3xl border-2 border-[#D5A34A]/65 bg-[#FAF4E8] p-4 shadow-xl">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[#2D6A4F] px-2.5 py-0.5 text-[10px] font-bold text-[#FAF4E8]">
                      {activeScript.label}
                    </span>
                    <SourceBadge kind={activeScript.source} tone="dark" />
                  </div>

                  <div className="mt-3">
                    <ChineseText
                      zh={scenarioMeta?.contactStatusZh ?? activeScript.settingZh}
                      pinyin={scenarioMeta?.contactStatusPinyin ?? activeScript.settingPinyin}
                      en={scenarioMeta?.contactStatusEn ?? activeScript.settingEn}
                      size="xs"
                      tone="dark"
                      align="left"
                    />
                  </div>

                  {scenarioMeta?.objectiveEn && (
                    <div className="mt-2.5 rounded-2xl border border-[#2D6A4F]/25 bg-[#F1FAF5] px-3 py-2">
                      <span className="inline-flex items-center gap-1 text-[9px] font-bold tracking-wider text-[#2D6A4F] uppercase">
                        <Target className="h-3 w-3" />
                        Conversation Goal
                      </span>
                      <p className="mt-0.5 text-xs font-semibold leading-snug text-[#29231F]">
                        {scenarioMeta.objectiveEn}
                      </p>
                    </div>
                  )}

                  {difficulty !== 'challenge' && scenarioMeta?.example && (
                    <div className="mt-2.5 rounded-2xl border border-[#D9CBB2] bg-white px-3 py-2">
                      <span className="block text-[9px] font-bold tracking-wider text-[#8F5B1F] uppercase">
                        Example Reply
                      </span>
                      <div className="mt-1">
                        <ChineseText
                          zh={scenarioMeta.example.zh}
                          pinyin={scenarioMeta.example.pinyin}
                          en={scenarioMeta.example.en}
                          size="xs"
                          tone="dark"
                          align="left"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Live Turn Goal + Progressive Hints */}
                {isMyTurn && target && (
                  <div className="space-y-2.5 rounded-3xl border-2 border-[#E5C17B]/65 bg-[#182D2B]/92 p-4 shadow-xl backdrop-blur-sm">
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4 shrink-0 text-[#E5C17B]" />
                      <span className="text-[11px] font-bold tracking-wide text-[#E5C17B] uppercase">
                        Your Turn to Reply
                      </span>
                    </div>
                    <p className="text-sm font-semibold leading-snug text-[#FAF4E8]">
                      {turnMeta?.goalEn ?? target.intentCueEn}
                    </p>

                    {hintTier >= 1 && (
                      <div className="space-y-1.5 rounded-2xl border border-[#E5C17B]/50 bg-[#10201E] px-3 py-2.5 text-xs text-[#F1E5CC]">
                        <span className="block text-[10px] font-bold text-[#E5C17B] uppercase">
                          Hint 1 · Helpful Words
                        </span>
                        <ChineseText
                          zh={turnMeta?.hint1Zh ?? target.hintKeywords}
                          pinyin={turnMeta?.hint1Pinyin ?? target.pinyinGuide}
                          size="xs"
                          tone="light"
                          align="left"
                        />
                        {turnMeta?.hint1NoteEn && (
                          <div className="text-[11px] text-[#F1E5CC]/85">
                            <AnnotatedProse text={turnMeta.hint1NoteEn} tone="light" />
                          </div>
                        )}
                      </div>
                    )}

                    {hintTier >= 2 && (
                      <div className="space-y-1.5 rounded-2xl border border-[#9AD0C2]/55 bg-[#10201E] px-3 py-2.5 text-xs text-[#F1E5CC]">
                        <span className="block text-[10px] font-bold text-[#9AD0C2] uppercase">
                          Hint 2 · Pinyin Guide
                        </span>
                        <p className="font-semibold text-[#FAF4E8]">
                          {turnMeta?.hint2Pinyin ?? target.pinyinGuide}
                        </p>
                        {turnMeta?.hint2NoteEn && (
                          <div className="text-[11px] text-[#F1E5CC]/85">
                            <AnnotatedProse text={turnMeta.hint2NoteEn} tone="light" />
                          </div>
                        )}
                      </div>
                    )}

                    {hintTier < 2 && (
                      <button
                        type="button"
                        onClick={handleRevealHint}
                        className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-full border border-[#E5C17B]/60 bg-[#10201E] px-3.5 py-2 text-xs font-bold text-[#E5C17B] transition-colors hover:bg-[#223C39]"
                      >
                        <HelpCircle className="h-3.5 w-3.5" />
                        <span>{hintTier === 0 ? 'Need a Hint?' : 'Show Pinyin Pattern'}</span>
                      </button>
                    )}
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleOpenChat(activeScript)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#D5A34A]/45 bg-[#10201E]/85 px-3.5 py-1.5 text-xs font-semibold text-[#F1E5CC]/85 hover:border-[#E5C17B] hover:text-white"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Restart Chat</span>
                  </button>
                </div>
              </div>

              {/* Right: Hero Illustrated Smartphone Frame */}
              <div className="order-1 mx-auto flex w-full max-w-[460px] flex-col overflow-hidden rounded-[34px] border-[7px] border-[#3B2E26] bg-[#FAF4E8] shadow-[0_26px_65px_rgba(0,0,0,0.6),0_0_0_2px_rgba(229,193,123,0.45)] lg:order-2">
                {/* Smartphone Top Status Bar */}
                <div className="flex items-center justify-between bg-[#1F4A3A] px-5 py-1.5 text-[10px] font-bold text-[#FAF4E8]/85">
                  <span className="tabular-nums">09:12</span>
                  <div
                    className="h-3 w-16 rounded-full bg-[#132F25]"
                    aria-hidden="true"
                  />
                  <span className="inline-flex items-center gap-1">
                    <Wifi className="h-3 w-3 text-[#E5C17B]" />
                  </span>
                </div>

                {/* Friendly Contact Header */}
                <div className="flex items-center justify-between border-b-2 border-[#D9CBB2] bg-[#2D6A4F] px-4 py-2.5 text-[#FAF4E8] shadow-sm">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="relative h-10 w-10 shrink-0">
                      <div className="h-full w-full overflow-hidden rounded-full border-2 border-[#E5C17B] bg-[#1F4A3A]">
                        {partnerSpeaker?.portraitUrl ? (
                          <img
                            src={partnerSpeaker.portraitUrl}
                            alt={partnerSpeaker.en}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover object-top"
                          />
                        ) : (
                          <span className="flex h-full w-full items-center justify-center text-xs font-bold tracking-wide text-[#FAF4E8]">
                            {getSpeakerInitials(partnerSpeaker?.en || partnerSpeaker?.pinyin || '')}
                          </span>
                        )}
                      </div>
                      <span
                        className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[#2D6A4F] bg-[#7CE089]"
                        aria-hidden="true"
                      />
                    </div>
                    <div className="min-w-0">
                      <ChineseText
                        zh={scenarioMeta?.isGroupChat ? '家庭群聊' : partnerSpeaker?.zh ?? ''}
                        pinyin={scenarioMeta?.isGroupChat ? 'Jiātíng qúnliáo' : partnerSpeaker?.pinyin ?? ''}
                        size="xs"
                        tone="light"
                        align="left"
                        zhClassName="text-white text-sm"
                        pinyinClassName="text-[#F5DF9A] text-[10px]"
                      />
                      <p className="truncate text-[10px] font-medium text-[#FAF4E8]/85">
                        {scenarioMeta?.contactStatusEn ?? activeScript.settingEn}
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 rounded-full bg-[#1F4A3A] px-2.5 py-1 text-[10px] font-bold text-[#F5DF9A] tabular-nums">
                    {completedTurnsCount}/{myTurnsCount} done
                  </div>
                </div>

                {/* Compact In-Phone Situation & Goal Banner (Always visible at top of chat) */}
                {scenarioMeta?.objectiveEn && (
                  <div className="flex items-start gap-2 border-b border-[#E2D4BA] bg-[#F1FAF5] px-3.5 py-2 text-[#1F4A3A]">
                    <Target className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2D6A4F]" />
                    <p className="text-[11px] font-semibold leading-snug">
                      <span className="font-bold text-[#2D6A4F]">Goal: </span>
                      {scenarioMeta.objectiveEn}
                    </p>
                  </div>
                )}

                {/* Scrollable Warm Illustrated Message Thread */}
                <div
                  ref={threadScrollRef}
                  className="adventure-scroll flex h-[48dvh] min-h-[250px] max-h-[400px] flex-col gap-3 overflow-y-auto bg-[radial-gradient(circle_at_top,_#FFFFFF_0%,_#F5EFE2_62%,_#ECE2CC_100%)] px-3 py-3.5 sm:h-[395px] sm:px-4"
                >
                  {/* Small In-Thread Date / Context Chip */}
                  <div className="mx-auto max-w-[92%] rounded-full bg-[#E5D7BC]/80 px-3 py-1 text-center text-[10px] font-bold text-[#5C4426]">
                    {scenarioMeta?.introEn ?? scenarioMeta?.contactStatusEn ?? activeScript.settingEn}
                  </div>

                  {messages.map((msg) => {
                    const isMe = msg.sender === 'me';
                    const showEnglish =
                      difficulty === 'easy' || isMe || Boolean(revealedEnIds[msg.id]);
                    const avatarUrl = isMe
                      ? travelerAvatarUrl
                      : getSpeakerPortrait(msg.speakerZh);
                    const groupColor =
                      GROUP_AVATAR_STYLES[msg.speakerZh] ?? 'bg-[#2D6A4F] text-[#FAF4E8]';

                    return (
                      <div
                        key={msg.id}
                        className={`animate-stage-in flex items-end gap-2 ${
                          isMe ? 'flex-row-reverse' : 'flex-row'
                        }`}
                      >
                        {/* Small Illustrated Contact / Student Avatar */}
                        <div
                          className={`h-8 w-8 shrink-0 overflow-hidden rounded-full border border-[#D5A34A] shadow-xs ${groupColor}`}
                          aria-hidden="true"
                        >
                          {isMe ? (
                            <img
                              src={travelerAvatarUrl}
                              alt=""
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover object-top"
                            />
                          ) : scenarioMeta?.isGroupChat || !avatarUrl ? (
                            <span className="flex h-full w-full items-center justify-center text-[10px] font-bold tracking-wide">
                              {getSpeakerInitials(msg.speakerEn || msg.speakerPinyin)}
                            </span>
                          ) : (
                            <img
                              src={avatarUrl}
                              alt=""
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover object-top"
                            />
                          )}
                        </div>

                        <div
                          className={`flex max-w-[82%] flex-col ${
                            isMe ? 'items-end' : 'items-start'
                          }`}
                        >
                          {/* Speaker Name + Pinyin in Group Chats or You label */}
                          {!isMe && scenarioMeta?.isGroupChat && (
                            <div className="mb-0.5 px-1">
                              <ChineseText
                                zh={msg.speakerZh}
                                pinyin={msg.speakerPinyin}
                                size="seal"
                                tone="dark"
                                align="left"
                                zhClassName="text-[11px] font-bold text-[#2D6A4F]"
                                pinyinClassName="text-[9px] text-[#8F5B1F]"
                              />
                            </div>
                          )}

                          {/* Message Bubble */}
                          <div
                            className={`rounded-2xl px-3.5 py-2.5 shadow-sm ${
                              isMe
                                ? 'rounded-br-sm bg-[#C84B31] text-white'
                                : 'rounded-bl-sm border border-[#D9CBB2] bg-white text-[#29231F]'
                            }`}
                          >
                            <div className="flex items-start gap-2">
                              <ChineseText
                                zh={msg.zh}
                                pinyin={msg.pinyin}
                                en={showEnglish ? msg.en : undefined}
                                size="sm"
                                tone={isMe ? 'light' : 'dark'}
                                align="left"
                                zhClassName={isMe ? 'text-white' : 'text-[#29231F]'}
                                pinyinClassName={
                                  isMe ? 'text-[#FFE6B8]' : 'text-[#8F5B1F]'
                                }
                                enClassName={
                                  isMe ? 'text-white/90 italic' : 'text-[#5C4426]/80'
                                }
                              />
                              <button
                                type="button"
                                onClick={() => speakMandarin(msg.zh, muted)}
                                aria-label={`Listen to ${msg.zh}`}
                                className={`mt-0.5 shrink-0 rounded-full p-1 transition-colors ${
                                  isMe
                                    ? 'text-[#FFE6B8] hover:bg-white/15'
                                    : 'text-[#2D6A4F] hover:bg-[#EAF4EE]'
                                }`}
                              >
                                <Volume2 className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            {/* Optional Subtle English Peek for Standard Mode */}
                            {!isMe && difficulty === 'standard' && (
                              <button
                                type="button"
                                onClick={() => toggleEnglish(msg.id)}
                                className="mt-1 text-[10px] font-bold text-[#2D6A4F] underline decoration-dotted hover:text-[#1F4A3A]"
                              >
                                {showEnglish ? 'Hide English' : 'Show English'}
                              </button>
                            )}
                          </div>

                          {/* Timestamp & Read Receipt */}
                          <div className="mt-0.5 flex items-center gap-1 px-1 text-[9px] font-medium text-[#5C4426]/65 tabular-nums">
                            <span>{isMe ? `You · ${msg.timeLabel}` : msg.timeLabel}</span>
                            {isMe && msg.accepted && (
                              <span className="inline-flex items-center gap-0.5 text-[#2D6A4F]">
                                <CheckCheck className="h-3.5 w-3.5" />
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {/* Brief Lightweight Typing Indicator */}
                  {typing && (
                    <div
                      className="animate-stage-in flex items-end gap-2"
                      aria-label="Partner is typing"
                    >
                      <div
                        className={`h-8 w-8 shrink-0 overflow-hidden rounded-full border border-[#D5A34A] ${
                          GROUP_AVATAR_STYLES[typingSpeakerZh] ?? 'bg-[#2D6A4F] text-[#FAF4E8]'
                        }`}
                      >
                        {!scenarioMeta?.isGroupChat && getSpeakerPortrait(typingSpeakerZh) ? (
                          <img
                            src={getSpeakerPortrait(typingSpeakerZh)}
                            alt=""
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover object-top"
                          />
                        ) : (
                          <span className="flex h-full w-full items-center justify-center text-[10px] font-bold tracking-wide">
                            {getSpeakerInitials(typingSpeakerPinyin)}
                          </span>
                        )}
                      </div>
                      <div className="rounded-2xl rounded-bl-sm border border-[#D9CBB2] bg-white px-3.5 py-2.5 shadow-xs">
                        {scenarioMeta?.isGroupChat && typingSpeakerZh && (
                          <div className="mb-1">
                            <ChineseText
                              zh={typingSpeakerZh}
                              pinyin={typingSpeakerPinyin}
                              size="seal"
                              tone="dark"
                              align="left"
                              zhClassName="text-[10px] text-[#2D6A4F]"
                              pinyinClassName="text-[8px]"
                            />
                          </div>
                        )}
                        <div className="flex items-center gap-1.5">
                          <span
                            className="animate-typing-dot h-2 w-2 rounded-full bg-[#2D6A4F]"
                            style={{ animationDelay: '0ms' }}
                          />
                          <span
                            className="animate-typing-dot h-2 w-2 rounded-full bg-[#2D6A4F]"
                            style={{ animationDelay: '150ms' }}
                          />
                          <span
                            className="animate-typing-dot h-2 w-2 rounded-full bg-[#2D6A4F]"
                            style={{ animationDelay: '300ms' }}
                          />
                          <span className="ml-1 text-[10px] font-medium text-[#5C4426]/70">
                            typing…
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  <div ref={threadEndRef} />
                </div>

                {/* Inline Turn Reply Prompt + Mobile Hint Access directly above the input bar */}
                {isMyTurn && !typing && target && (
                  <div className="border-t border-[#E2D4BA] bg-[#FFF8EA] px-3.5 py-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold tracking-wide text-[#8F5B1F] uppercase">
                          <Sparkles className="h-3 w-3 text-[#D5A34A]" />
                          What to say next
                        </span>
                        <p className="text-xs font-bold leading-snug text-[#29231F]">
                          {turnMeta?.goalEn ?? target.intentCueEn}
                        </p>
                      </div>
                      {hintTier < 2 && (
                        <button
                          type="button"
                          onClick={handleRevealHint}
                          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#D5A34A] bg-white px-2.5 py-1 text-[10px] font-bold text-[#8F5B1F] hover:bg-[#FFF3D6] lg:hidden"
                        >
                          <HelpCircle className="h-3 w-3" />
                          <span>{hintTier === 0 ? 'Hint' : 'More Hint'}</span>
                        </button>
                      )}
                    </div>

                    {/* Mobile Inline Hints (since desktop shows Hints in left companion panel) */}
                    {hintTier >= 1 && (
                      <div className="mt-2 space-y-1.5 rounded-xl border border-[#D5A34A]/60 bg-white px-2.5 py-2 text-[11px] lg:hidden">
                        <ChineseText
                          zh={turnMeta?.hint1Zh ?? target.hintKeywords}
                          pinyin={turnMeta?.hint1Pinyin ?? target.pinyinGuide}
                          size="xs"
                          tone="dark"
                          align="left"
                        />
                        {turnMeta?.hint1NoteEn && (
                          <div className="text-[11px] text-[#5C4426]">
                            <AnnotatedProse text={turnMeta.hint1NoteEn} tone="dark" />
                          </div>
                        )}
                        {hintTier >= 2 && (
                          <div className="border-t border-[#E2D4BA] pt-1.5">
                            <p className="font-semibold text-[#2D6A4F]">
                              {turnMeta?.hint2Pinyin ?? target.pinyinGuide}
                            </p>
                            {turnMeta?.hint2NoteEn && (
                              <div className="text-[11px] text-[#5C4426]">
                                <AnnotatedProse text={turnMeta.hint2NoteEn} tone="dark" />
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Friendly Inline Coaching Banner (Accepted / Close / Needs Revision) */}
                {feedback && (
                  <div
                    role="status"
                    className={`flex items-center gap-2 border-t px-3.5 py-2 text-xs font-semibold ${
                      feedback.tone === 'ok'
                        ? 'border-[#2D6A4F]/30 bg-[#E6F4EC] text-[#1F4A3A]'
                        : feedback.tone === 'close'
                        ? 'border-[#D5A34A] bg-[#FFF6E0] text-[#7A4E16]'
                        : 'border-[#C84B31]/45 bg-[#FDECE8] text-[#8F2028]'
                    }`}
                  >
                    {feedback.tone === 'ok' ? (
                      <Check className="h-4 w-4 shrink-0 text-[#2D6A4F]" />
                    ) : (
                      <HelpCircle className="h-4 w-4 shrink-0" />
                    )}
                    <span className="leading-snug">
                      <AnnotatedProse text={feedback.text} tone="dark" />
                    </span>
                  </div>
                )}

                {/* Active Pinyin → Hanzi Messenger Composer */}
                <PinyinImeBar
                  tokens={tokens}
                  onChangeTokens={(next) => {
                    setTokens(next);
                    if (feedback && feedback.tone !== 'ok') setFeedback(null);
                  }}
                  onSubmit={handleSubmitMessage}
                  disabled={!isMyTurn || typing}
                  difficulty={difficulty}
                  isPhoneNumberTurn={Boolean(turnMeta?.isPhoneNumberTurn)}
                  showWordTray={difficulty === 'easy' && isMyTurn && !typing}
                  wordTray={turnMeta?.wordTray ?? []}
                />
              </div>
            </div>
          )}

          {/* ---------------------------------------------------------------
              PHASE 3: Completion Summary (Existing Training World Rewards!)
          --------------------------------------------------------------- */}
          {phase === 'done' && activeScript && (
            <TrainingSessionSummary
              titleZh="消息已达，对话流畅！"
              titlePinyin="Xiāoxi yǐ dá, duìhuà liúchàng!"
              titleEn={`Phone Chat Complete · ${activeScript.label}`}
              score={score}
              maxScore={maxScore}
              stars={stars}
              stats={[
                { label: 'Replies Sent', value: `${myTurnsCount}` },
                { label: 'Hints Used', value: `${hintsUsed}` },
              ]}
              reviewItems={review}
              difficulty={difficulty}
              muted={muted}
              onReplay={() => handleOpenChat(activeScript)}
              onBackToHub={onBackToHub}
              onNextDifficulty={onNextDifficulty}
            />
          )}
        </div>
      </div>
    </div>
  );
};
