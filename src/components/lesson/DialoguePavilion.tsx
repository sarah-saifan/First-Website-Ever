import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Eye,
  EyeOff,
  HelpCircle,
  ListOrdered,
  Play,
  RotateCcw,
  Square,
  Volume2,
} from 'lucide-react';
import { LessonWorldConfig } from '../../data/lessonWorlds';
import { playChime, speakMandarin, speakSequence, stopSpeech } from '../../utils/audio';
import { AnnotatedProse } from '../AnnotatedProse';
import { ChineseText } from '../ChineseText';
import { SourceBadge } from '../SourceBadge';
import { PracticeMistake } from '../../data/adventureState';
import { TravelerMascot } from '../adventure/TravelerMascot';
import { AcademyStageEmblem } from './AcademyStageJourney';
import { DialoguePlayStage } from './DialoguePlayStage';
import { TextbookTextsReader } from './TextbookArchiveSection';

interface DialoguePavilionProps {
  lesson: LessonWorldConfig;
  muted: boolean;
  onZoneComplete?: () => void;
  onMistake?: (mistake: Omit<PracticeMistake, 'id' | 'createdAt' | 'reviewed'>) => void;
  onGoGrammar: () => void;
}

const SpeakingWaves: React.FC<{ active: boolean; tone?: 'light' | 'dark' }> = ({
  active,
  tone = 'light',
}) => {
  if (!active) return null;
  const barCls = tone === 'light' ? 'bg-[#E5C17B]' : 'bg-[#8F2028]';
  return (
    <span className="inline-flex h-3.5 items-end gap-0.5" aria-hidden="true">
      <span className={`w-0.5 h-2 rounded-full animate-wave ${barCls}`} />
      <span
        className={`w-0.5 h-3.5 rounded-full animate-wave ${barCls}`}
        style={{ animationDelay: '0.15s' }}
      />
      <span
        className={`w-0.5 h-2.5 rounded-full animate-wave ${barCls}`}
        style={{ animationDelay: '0.3s' }}
      />
    </span>
  );
};

export const DialoguePavilion: React.FC<DialoguePavilionProps> = ({
  lesson,
  muted,
  onZoneComplete,
  onMistake,
  onGoGrammar,
}) => {
  const isLesson6 = lesson.id === 'lesson-6';
  const [mode, setMode] = useState<'textbook' | 'listen' | 'sequence' | 'who-said-it' | 'practice'>('textbook');
  const [activeLineIdx, setActiveLineIdx] = useState<number | null>(null);
  const [showEnglish, setShowEnglish] = useState(true);
  const cancelSeqRef = useRef<(() => void) | null>(null);
  const speakerCursorRef = useRef<{ a: number; b: number }>({ a: 0, b: 0 });

  // Interactive practice turn state
  const [turnIndex, setTurnIndex] = useState(0);
  const [selectedChoiceIdx, setSelectedChoiceIdx] = useState<number | null>(null);

  useEffect(() => {
    setActiveLineIdx(null);
    setTurnIndex(0);
    setSelectedChoiceIdx(null);
    return () => {
      if (cancelSeqRef.current) cancelSeqRef.current();
      stopSpeech();
    };
  }, [lesson.id]);

  const [charA, charB] = lesson.characters;

  const activeSpeakerKey =
    activeLineIdx !== null && lesson.fullDialogue[activeLineIdx]
      ? lesson.fullDialogue[activeLineIdx].speakerKey
      : null;

  const handleTogglePlayAll = () => {
    if (activeLineIdx !== null) {
      if (cancelSeqRef.current) cancelSeqRef.current();
      stopSpeech();
      setActiveLineIdx(null);
      return;
    }
    const cancel = speakSequence(
      lesson.fullDialogue.map((l) => l.zh),
      muted,
      (idx) => {
        setActiveLineIdx(idx);
        if (idx === null) {
          onZoneComplete?.();
        }
      }
    );
    cancelSeqRef.current = cancel || null;
  };

  const handlePlayLine = (idx: number, zh: string) => {
    if (cancelSeqRef.current) cancelSeqRef.current();
    setActiveLineIdx(idx);
    speakMandarin(zh, muted);
    if (idx === lesson.fullDialogue.length - 1) {
      onZoneComplete?.();
    }
  };

  const handleTapCharacter = (key: 'a' | 'b') => {
    const indices = lesson.fullDialogue
      .map((l, idx) => (l.speakerKey === key ? idx : -1))
      .filter((idx) => idx >= 0);
    if (indices.length === 0) return;
    const cursor = speakerCursorRef.current[key] % indices.length;
    const targetIdx = indices[cursor];
    speakerCursorRef.current[key] = cursor + 1;
    playChime('select', muted);
    handlePlayLine(targetIdx, lesson.fullDialogue[targetIdx].zh);
  };

  const currentTurn = lesson.interactiveTurns[turnIndex];
  const chosenReply =
    selectedChoiceIdx !== null && currentTurn
      ? currentTurn.choices[selectedChoiceIdx]
      : null;

  const handleSelectChoice = (idx: number) => {
    if (!currentTurn || selectedChoiceIdx !== null) return;
    setSelectedChoiceIdx(idx);
    const choice = currentTurn.choices[idx];
    playChime(choice.correct ? 'correct' : 'wrong', muted);
    speakMandarin(choice.npcReplyZh, muted);
    if (turnIndex === lesson.interactiveTurns.length - 1) {
      onZoneComplete?.();
    }
  };

  const turnPct =
    lesson.interactiveTurns.length > 0
      ? Math.round(
          ((turnIndex + (selectedChoiceIdx !== null ? 1 : 0)) /
            lesson.interactiveTurns.length) *
            100
        )
      : 0;

  return (
    <div className="space-y-7">
      {/* Stage Hero Banner */}
      <div className="rounded-3xl border border-[#F4C28E]/45 bg-gradient-to-br from-[#6E3B28]/92 via-[#4A2B21]/95 to-[#1D1B1A]/98 p-6 shadow-2xl md:p-7">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="flex items-start gap-4">
            <AcademyStageEmblem stage="dialogue" size="lg" />
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-[#F4C28E]">
                Stage 2 · {lesson.numberLabel} · Two-Character Scene
              </span>
              <ChineseText
                as="h2"
                zh={isLesson6 ? '茶楼驿站' : '对话亭'}
                pinyin={isLesson6 ? 'Chálóu yìzhàn' : 'Duìhuà tíng'}
                en={isLesson6 ? 'Dialogue Teahouse' : 'Dialogue Pavilion'}
                size="xl"
                tone="light"
                align="left"
                zhClassName="text-3xl md:text-4xl leading-none"
                pinyinClassName="text-sm text-[#E5C17B] mt-1 font-medium"
                enClassName="font-display text-sm tracking-[0.06em] text-[#FAF4E8]/85 mt-0.5"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex flex-wrap items-center gap-1 rounded-2xl border border-[#E5C17B]/30 bg-[#10201E]/65 p-1">
              <button
                type="button"
                onClick={() => {
                  if (cancelSeqRef.current) cancelSeqRef.current();
                  stopSpeech();
                  setActiveLineIdx(null);
                  setMode('textbook');
                  playChime('select', muted);
                }}
                className={`min-h-[40px] rounded-xl px-4 py-2 text-xs font-semibold transition-all whitespace-nowrap ${
                  mode === 'textbook'
                    ? 'bg-[#FAF4E8] text-[#29231F] shadow-sm'
                    : 'text-[#FAF4E8]/82 hover:text-[#FAF4E8]'
                }`}
              >
                Textbook (Texts 1–3)
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('listen');
                  playChime('select', muted);
                }}
                className={`min-h-[40px] rounded-xl px-4 py-2 text-xs font-semibold transition-all whitespace-nowrap ${
                  mode === 'listen'
                    ? 'bg-[#B96842] text-[#FAF4E8] shadow-sm'
                    : 'text-[#FAF4E8]/82 hover:text-[#FAF4E8]'
                }`}
              >
                Story Scene · Listen
              </button>
              <button
                type="button"
                onClick={() => {
                  if (cancelSeqRef.current) cancelSeqRef.current();
                  setActiveLineIdx(null);
                  setMode('practice');
                  playChime('select', muted);
                }}
                className={`min-h-[40px] rounded-xl px-4 py-2 text-xs font-semibold transition-all whitespace-nowrap ${
                  mode === 'practice'
                    ? 'bg-[#8F2028] text-[#FAF4E8] shadow-sm'
                    : 'text-[#FAF4E8]/82 hover:text-[#FAF4E8]'
                }`}
              >
                Respond in Scene
              </button>
              <button
                type="button"
                onClick={() => {
                  if (cancelSeqRef.current) cancelSeqRef.current();
                  stopSpeech();
                  setActiveLineIdx(null);
                  setMode('sequence');
                  playChime('select', muted);
                }}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap ${
                  mode === 'sequence'
                    ? 'bg-[#2D6A4F] text-[#FAF4E8] shadow-sm'
                    : 'text-[#FAF4E8]/82 hover:text-[#FAF4E8]'
                }`}
              >
                <ListOrdered className="h-3.5 w-3.5 text-[#E5C17B]" />
                <span>Order Scene</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (cancelSeqRef.current) cancelSeqRef.current();
                  stopSpeech();
                  setActiveLineIdx(null);
                  setMode('who-said-it');
                  playChime('select', muted);
                }}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap ${
                  mode === 'who-said-it'
                    ? 'bg-[#365D75] text-[#FAF4E8] shadow-sm'
                    : 'text-[#FAF4E8]/82 hover:text-[#FAF4E8]'
                }`}
              >
                <HelpCircle className="h-3.5 w-3.5 text-[#E5C17B]" />
                <span>Who Said It?</span>
              </button>
            </div>
          </div>
        </div>

        {/* Sub-toolbar for Listen Mode */}
        {mode === 'listen' && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#FAF4E8]/15 bg-[#10201E]/55 px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <SourceBadge kind="additional" tone="light" label="Story Scene" />
              <span className="text-xs text-[#FAF4E8]/80">
                Tap any speech bubble to hear that line.
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowEnglish((v) => !v)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#E5C17B]/35 bg-[#182D2B]/70 px-3 py-1.5 text-xs font-semibold text-[#FAF4E8] transition-colors hover:border-[#E5C17B]"
              >
                {showEnglish ? (
                  <EyeOff className="h-3.5 w-3.5 text-[#E5C17B]" />
                ) : (
                  <Eye className="h-3.5 w-3.5 text-[#E5C17B]" />
                )}
                <span>{showEnglish ? 'Hide English' : 'Show English'}</span>
              </button>

              <button
                type="button"
                onClick={handleTogglePlayAll}
                className="inline-flex min-h-[38px] items-center gap-2 rounded-xl bg-[#8F2028] px-4 py-1.5 text-xs font-bold text-[#FAF4E8] shadow-md transition-colors hover:bg-[#A92831] whitespace-nowrap"
              >
                {activeLineIdx !== null ? (
                  <>
                    <Square className="h-3.5 w-3.5 fill-current text-[#E5C17B]" />
                    <span>Stop</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 fill-current text-[#E5C17B]" />
                    <span>Play Conversation</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ORIGINAL TEXTBOOK DIALOGUES (Texts 1–3) */}
      {mode === 'textbook' && (
        <TextbookTextsReader
          lessonId={lesson.id}
          muted={muted}
          onZoneComplete={onZoneComplete}
          onMistake={onMistake}
        />
      )}

      {/* Interactive Play Stages: Order the Scene & Who Said It? */}
      {(mode === 'sequence' || mode === 'who-said-it') && (
        <DialoguePlayStage
          lesson={lesson}
          mode={mode}
          muted={muted}
          onComplete={onZoneComplete}
          onGoGrammar={onGoGrammar}
        />
      )}

      {/* Two Illustrated Character Stage Cards (Listen & Practice modes) */}
      {(mode === 'listen' || mode === 'practice') && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {[charA, charB].map((ch, idx) => {
            const isSpeaking = activeSpeakerKey === ch.key;
            const isFirst = idx === 0;
            const canTap = mode === 'listen';
            return (
              <button
                key={ch.key}
                type="button"
                disabled={!canTap}
                onClick={() => {
                  if (canTap) handleTapCharacter(isFirst ? 'a' : 'b');
                }}
                className={`flex items-center gap-4 rounded-2xl border p-4 text-left transition-all duration-200 ${
                  canTap ? 'cursor-pointer hover:-translate-y-0.5 hover:border-[#E5C17B]' : 'cursor-default'
                } ${
                  isSpeaking
                    ? 'scale-[1.01] border-[#E5C17B] bg-[#182D2B] shadow-[0_0_24px_rgba(229,193,123,0.3)] ring-2 ring-[#E5C17B]/40'
                    : isFirst
                    ? 'border-[#74C69D]/35 bg-[#10201E]/86'
                    : 'border-[#F4C28E]/35 bg-[#2A1D1B]/86'
                }`}
              >
                <div
                  className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-full border-2 shadow-md sm:h-18 sm:w-18 ${
                    isFirst ? 'border-[#74C69D]' : 'border-[#F4C28E]'
                  }`}
                >
                  <img
                    src={ch.portraitUrl}
                    alt={`${ch.en} (${ch.zh}, ${ch.pinyin})`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-top"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                        isFirst
                          ? 'bg-[#2D6A4F] text-[#D8F3DC]'
                          : 'bg-[#B96842] text-[#FDEBD0]'
                      }`}
                    >
                      Speaker {isFirst ? 'A' : 'B'}
                    </span>
                    {canTap && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-[#FAF4E8]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#E5C17B]">
                        <Volume2 className="h-2.5 w-2.5" />
                        Tap to hear
                      </span>
                    )}
                    <SpeakingWaves active={isSpeaking} tone="light" />
                  </div>
                  <ChineseText
                    zh={ch.zh}
                    pinyin={ch.pinyin}
                    en={ch.en}
                    size="sm"
                    tone="light"
                    align="left"
                    className="mt-1.5"
                    zhClassName="text-base sm:text-lg leading-none"
                    pinyinClassName="text-[11px] text-[#E5C17B]"
                    enClassName="text-xs text-[#FAF4E8]/80"
                  />
                  <p className="mt-0.5 text-[11px] text-[#FAF4E8]/60">{ch.role}</p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* LISTEN & READ CONVERSATION SPEECH BUBBLES */}
      {mode === 'listen' && (
        <div className="space-y-4 rounded-3xl border border-[#D5A34A]/35 bg-[#10201E]/65 p-4 backdrop-blur-sm md:p-6">
          {lesson.fullDialogue.map((line, idx) => {
            const isA = line.speakerKey === 'a';
            const speaker = isA ? charA : charB;
            const isActive = activeLineIdx === idx;

            return (
              <div
                key={line.id}
                className={`flex items-end gap-3 ${isA ? 'justify-start' : 'justify-end'}`}
              >
                {isA && (
                  <div className="hidden h-12 w-12 shrink-0 overflow-hidden rounded-full border-2 border-[#74C69D] bg-[#182D2B] shadow-md sm:block">
                    <img
                      src={speaker.portraitUrl}
                      alt={speaker.en}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                )}

                <div
                  className={`flex w-full max-w-2xl items-start gap-4 border p-5 shadow-md transition-all duration-200 md:p-6 ${
                    isA
                      ? 'rounded-3xl rounded-bl-md'
                      : 'rounded-3xl rounded-br-md'
                  } ${
                    isActive
                      ? 'scale-[1.01] border-[#E5C17B] bg-[#FFFDF7] ring-2 ring-[#E5C17B]/60'
                      : isA
                      ? 'border-[#74C69D]/50 bg-[#F4FAF6]'
                      : 'border-[#E5C17B]/55 bg-[#FDF5E6]'
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <ChineseText
                        zh={speaker.zh}
                        pinyin={speaker.pinyin}
                        en={speaker.en}
                        size="xs"
                        tone="dark"
                        align="left"
                        zhClassName={`text-xs font-bold ${
                          isA ? 'text-[#2D6A4F]' : 'text-[#8F2028]'
                        }`}
                        pinyinClassName="text-[10px] text-[#8F5B1F]"
                        enClassName="text-[10px] text-[#5A4735]"
                      />
                      <SpeakingWaves active={isActive} tone="dark" />
                    </div>

                    <ChineseText
                      zh={line.zh}
                      pinyin={line.pinyin}
                      en={showEnglish ? line.en : undefined}
                      size="lg"
                      tone="dark"
                      align="left"
                      zhClassName="text-xl md:text-2xl font-bold text-[#182D2B] leading-snug"
                      pinyinClassName="text-sm font-medium text-[#8F5B1F]"
                      enClassName="text-sm text-[#5A4735] mt-1"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => handlePlayLine(idx, line.zh)}
                    aria-label={`Play line ${idx + 1}: ${line.zh}`}
                    className={`mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border shadow-sm transition-all hover:scale-105 ${
                      isActive
                        ? 'border-[#8F2028] bg-[#8F2028] text-[#FAF4E8]'
                        : isA
                        ? 'border-[#2D6A4F]/35 bg-[#E6F4EC] text-[#2D6A4F] hover:bg-[#2D6A4F] hover:text-[#FAF4E8]'
                        : 'border-[#8F2028]/35 bg-[#FDF1EC] text-[#8F2028] hover:bg-[#8F2028] hover:text-[#FAF4E8]'
                    }`}
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>

                {!isA && (
                  <div className="hidden h-12 w-12 shrink-0 overflow-hidden rounded-full border-2 border-[#F4C28E] bg-[#2A1D1B] shadow-md sm:block">
                    <img
                      src={speaker.portraitUrl}
                      alt={speaker.en}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* INTERACTIVE RESPOND MODE */}
      {mode === 'practice' && currentTurn && (
        <div className="space-y-6 rounded-3xl border border-[#D5A34A]/55 bg-[#FAF4E8] p-6 text-[#29231F] shadow-2xl md:p-8">
          {/* Action Cue Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D5A34A]/30 pb-4">
            <div className="flex flex-1 items-center gap-3">
              <TravelerMascot size="xs" animated showBubble={false} className="shrink-0" />
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="shrink-0 text-xs font-bold text-[#8F2028] tabular-nums">
                    Turn {turnIndex + 1} of {lesson.interactiveTurns.length}
                  </span>
                  <span className="text-[11px] font-medium text-[#6B5A48]">
                    · Listen &amp; pick the best reply
                  </span>
                </div>
                <div className="h-2 max-w-[200px] overflow-hidden rounded-full bg-[#E5D7BC]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#B96842] to-[#8F2028] transition-[width] duration-400"
                    style={{ width: `${turnPct}%` }}
                  />
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setTurnIndex(0);
                setSelectedChoiceIdx(null);
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#D5A34A]/45 bg-[#FFFDF8] px-3 py-1.5 text-xs font-semibold text-[#5A4735] hover:border-[#8F2028] hover:text-[#8F2028]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Restart</span>
            </button>
          </div>

          {/* Character Speech Prompt Bubble */}
          <div className="flex items-end gap-3">
            <div className="hidden h-14 w-14 shrink-0 overflow-hidden rounded-full border-2 border-[#D5A34A] shadow-md sm:block">
              <img
                src={turnIndex % 2 === 0 ? charA.portraitUrl : charB.portraitUrl}
                alt={currentTurn.speakerEn}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-top"
              />
            </div>

            <div className="flex flex-1 items-start justify-between gap-4 rounded-3xl rounded-bl-md border border-[#D5A34A]/45 bg-[#F4EAD5] p-5 shadow-sm">
              <div className="space-y-2">
                <ChineseText
                  zh={currentTurn.speakerZh}
                  pinyin={currentTurn.speakerPinyin}
                  en={currentTurn.speakerEn}
                  size="xs"
                  tone="dark"
                  align="left"
                  zhClassName="text-xs font-bold text-[#8F2028]"
                  pinyinClassName="text-[10px] text-[#8F5B1F]"
                />
                <ChineseText
                  zh={currentTurn.zh}
                  pinyin={currentTurn.pinyin}
                  en={currentTurn.en}
                  size="xl"
                  tone="dark"
                  align="left"
                  zhClassName="text-2xl md:text-3xl font-bold text-[#182D2B]"
                  pinyinClassName="text-sm font-medium text-[#8F5B1F]"
                  enClassName="text-sm text-[#5A4735]"
                />
              </div>
              <button
                type="button"
                onClick={() => speakMandarin(currentTurn.zh, muted)}
                aria-label="Listen to line"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#8F2028]/35 bg-[#FFFDF8] text-[#8F2028] shadow-sm transition-all hover:bg-[#8F2028] hover:text-[#FAF4E8]"
              >
                <Volume2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          <p className="text-xs font-semibold text-[#5A4735]">
            Choose your best reply:
          </p>

          {/* Response Bubbles Grid */}
          <div className="grid gap-3 md:grid-cols-2">
            {currentTurn.choices.map((choice, idx) => {
              const selected = selectedChoiceIdx === idx;
              const disabled = selectedChoiceIdx !== null;
              const isDarkBg = selected && choice.correct;

              let cls =
                'border-[#D5A34A]/45 bg-[#FFFDF8] hover:-translate-y-0.5 hover:border-[#8F2028] text-[#29231F] shadow-sm';
              if (isDarkBg) {
                cls = 'border-[#2D6A4F] bg-[#2D6A4F] text-[#FAF4E8] shadow-md';
              } else if (selected && !choice.correct) {
                cls = 'border-[#8F2028] bg-[#FDF1EC] text-[#29231F]';
              } else if (disabled && choice.correct) {
                cls = 'border-[#2D6A4F]/60 bg-[#E9F5EE] text-[#29231F]';
              } else if (disabled) {
                cls = 'border-[#29231F]/10 bg-[#FAF4E8]/60 opacity-60 text-[#29231F]';
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={disabled}
                  onClick={() => handleSelectChoice(idx)}
                  className={`flex items-start justify-between gap-3 rounded-2xl border p-5 text-left transition-all ${cls}`}
                >
                  <ChineseText
                    zh={choice.zh}
                    pinyin={choice.pinyin}
                    en={choice.en}
                    size="md"
                    tone={isDarkBg ? 'light' : 'dark'}
                    align="left"
                  />
                  <span
                    onClick={(e) => {
                      e.stopPropagation();
                      speakMandarin(choice.zh, muted);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        e.stopPropagation();
                        speakMandarin(choice.zh, muted);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    aria-label={`Listen to ${choice.zh}`}
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${
                      isDarkBg
                        ? 'border-[#FAF4E8]/40 text-[#E5C17B]'
                        : 'border-[#D5A34A]/45 bg-[#F4EAD5] text-[#8F2028]'
                    }`}
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                  </span>
                </button>
              );
            })}
          </div>

          {chosenReply && (
            <div className="space-y-4 rounded-2xl border border-[#D5A34A]/45 bg-[#F4EAD5] p-5">
              <p className="text-sm text-[#29231F]">
                <span
                  className={`mr-2 font-bold ${
                    chosenReply.correct ? 'text-[#2D6A4F]' : 'text-[#8F2028]'
                  }`}
                >
                  {chosenReply.correct ? 'Well spoken —' : 'Language note —'}
                </span>
                <AnnotatedProse text={chosenReply.feedback} tone="dark" />
              </p>

              <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#D5A34A]/35 bg-[#FFFDF8] p-4 md:flex-row md:items-center">
                <ChineseText
                  zh={chosenReply.npcReplyZh}
                  pinyin={chosenReply.npcReplyPinyin}
                  en={chosenReply.npcReplyEn}
                  size="md"
                  tone="dark"
                  align="left"
                />

                <button
                  type="button"
                  onClick={() => {
                    playChime('select', muted);
                    if (turnIndex < lesson.interactiveTurns.length - 1) {
                      setTurnIndex((t) => t + 1);
                      setSelectedChoiceIdx(null);
                    } else {
                      onGoGrammar();
                    }
                  }}
                  className="inline-flex min-h-[46px] shrink-0 items-center gap-2 rounded-xl bg-[#8F2028] px-6 py-2.5 text-xs font-bold text-[#FAF4E8] shadow-md transition-colors hover:bg-[#A92831] whitespace-nowrap"
                >
                  <span>
                    {turnIndex < lesson.interactiveTurns.length - 1
                      ? 'Next Exchange'
                      : 'Next: Grammar Workshop'}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#E5C17B]" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Next destination CTA */}
      {(mode === 'listen' || mode === 'textbook') && (
        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={onGoGrammar}
            className={`inline-flex min-h-[52px] items-center gap-3 rounded-2xl border border-[#E5C17B]/80 px-6 py-3 text-sm font-bold text-[#FAF4E8] shadow-lg transition-all hover:-translate-y-0.5 ${
              isLesson6
                ? 'bg-[#8F2028] hover:bg-[#A92831]'
                : 'bg-[#2D6A4F] hover:bg-[#1E4F3A]'
            }`}
          >
            <span>Next: Grammar</span>
            <ChineseText
              zh={isLesson6 ? '街心书阁' : '语法园'}
              pinyin={isLesson6 ? 'Jiēxīn shūgé' : 'Yǔfǎ yuán'}
              size="xs"
              tone="inherit"
              align="left"
              zhClassName="text-sm leading-none"
              pinyinClassName="text-[9px] text-[#E5C17B]"
            />
            <ArrowRight className="h-4 w-4 text-[#E5C17B]" />
          </button>
        </div>
      )}
    </div>
  );
};
