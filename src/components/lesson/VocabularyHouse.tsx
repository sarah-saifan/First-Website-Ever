import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Headphones,
  Image as ImageIcon,
  LayoutGrid,
  LockOpen,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { LessonWorldConfig } from '../../data/lessonWorlds';
import { playChime, speakMandarin } from '../../utils/audio';
import { AnnotatedProse } from '../AnnotatedProse';
import { ChineseText } from '../ChineseText';
import { SourceBadge } from '../SourceBadge';
import { VocabIllustration } from '../VocabIllustration';
import { AcademyStageEmblem } from './AcademyStageJourney';
import { TextbookVocabSection } from './TextbookArchiveSection';
import { VocabDiscoveryLab, VocabPlayMode } from './VocabDiscoveryLab';

interface VocabularyHouseProps {
  lesson: LessonWorldConfig;
  muted: boolean;
  masteredVocab: string[];
  isCompleted?: boolean;
  onZoneComplete?: () => void;
  onToggleMastered: (id: string) => void;
  onGoDialogue: () => void;
}

type VocabHouseView = VocabPlayMode | 'grid' | 'spotlight';

export const VocabularyHouse: React.FC<VocabularyHouseProps> = ({
  lesson,
  muted,
  masteredVocab,
  isCompleted = false,
  onZoneComplete,
  onToggleMastered,
  onGoDialogue,
}) => {
  const isLesson6 = lesson.id === 'lesson-6';
  const [viewMode, setViewMode] = useState<VocabHouseView>('discover');
  const [spotlightIdx, setSpotlightIdx] = useState(0);

  const safeIdx = Math.min(spotlightIdx, Math.max(0, lesson.vocabulary.length - 1));
  const spotlightItem = lesson.vocabulary[safeIdx];

  const masteredCount = lesson.vocabulary.filter((v) =>
    masteredVocab.includes(v.id)
  ).length;
  const masteredPct =
    lesson.vocabulary.length > 0
      ? Math.round((masteredCount / lesson.vocabulary.length) * 100)
      : 0;

  return (
    <div className="space-y-8">
      {/* Stage Hero Banner */}
      <div className="rounded-3xl border border-[#74C69D]/45 bg-gradient-to-br from-[#1B4332]/94 via-[#182D2B]/96 to-[#10201E]/98 p-6 shadow-2xl md:p-7">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
          <div className="flex items-start gap-4">
            <AcademyStageEmblem stage="vocab" size="lg" />
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-[#95D5B2]">
                  Stage 1 · {lesson.numberLabel}
                </span>
                <SourceBadge
                  kind="additional"
                  tone="light"
                  label="Discover → Play → Collect"
                />
              </div>
              <ChineseText
                as="h2"
                zh={isLesson6 ? '词汇铺' : '词汇屋'}
                pinyin={isLesson6 ? 'Cíhuì pù' : 'Cíhuì wū'}
                en={isLesson6 ? 'Vocabulary Shop' : 'Vocabulary House'}
                size="xl"
                tone="light"
                align="left"
                zhClassName="text-3xl md:text-4xl leading-none"
                pinyinClassName="text-sm text-[#E5C17B] mt-1 font-medium"
                enClassName="font-display text-sm tracking-[0.06em] text-[#FAF4E8]/85 mt-0.5"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {onZoneComplete && (
              <button
                type="button"
                onClick={() => {
                  playChime('seal', muted);
                  onZoneComplete();
                }}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold shadow-md transition-all ${
                  isCompleted
                    ? 'border-[#95D5B2] bg-[#2D6A4F] text-[#FAF4E8]'
                    : 'border-[#E5C17B]/70 bg-[#8F2028] text-[#FAF4E8] hover:bg-[#A92831]'
                }`}
              >
                {isCompleted && <Check className="h-4 w-4 text-[#E5C17B]" />}
                <span>
                  {isCompleted ? 'Vocabulary Completed' : 'Mark Complete'}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Interactive Mode Switcher Bar: Discover → Play → Collect */}
        <div className="mt-5 flex flex-wrap items-center gap-2 rounded-2xl border border-[#FAF4E8]/12 bg-[#10201E]/65 p-1.5">
          {[
            { id: 'discover' as const, label: '1. Discover', icon: LockOpen },
            { id: 'picture-match' as const, label: '2. Picture Match', icon: ImageIcon },
            { id: 'listen-catch' as const, label: '3. Listen & Catch', icon: Headphones },
            { id: 'grid' as const, label: 'Word Book', icon: LayoutGrid },
            { id: 'spotlight' as const, label: 'Spotlight', icon: Sparkles },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = viewMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setViewMode(tab.id);
                  playChime('select', muted);
                }}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all whitespace-nowrap ${
                  active
                    ? 'bg-[#2D6A4F] text-[#FAF4E8] shadow-md ring-1 ring-[#95D5B2]/45'
                    : 'text-[#FAF4E8]/78 hover:bg-[#182D2B] hover:text-[#FAF4E8]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 text-[#E5C17B]" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Visual Word Mastery Progress Bar */}
        <div className="mt-4 flex flex-col gap-2 rounded-2xl border border-[#FAF4E8]/12 bg-[#10201E]/55 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-xs font-semibold text-[#FAF4E8]/90">
            Words Discovered &amp; Stamped Mastered
          </span>
          <div className="flex flex-1 items-center gap-3 sm:max-w-sm">
            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#FAF4E8]/15">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#74C69D] to-[#E5C17B] transition-[width] duration-500"
                style={{ width: `${masteredPct}%` }}
              />
            </div>
            <span className="shrink-0 tabular-nums text-xs font-bold text-[#E5C17B]">
              {masteredCount} / {lesson.vocabulary.length}
            </span>
          </div>
        </div>
      </div>

      {/* DISCOVER & MINI-CHALLENGE MODES */}
      {(viewMode === 'discover' ||
        viewMode === 'picture-match' ||
        viewMode === 'listen-catch') && (
        <VocabDiscoveryLab
          items={lesson.vocabulary}
          lessonId={lesson.id}
          mode={viewMode}
          muted={muted}
          masteredVocab={masteredVocab}
          onToggleMastered={onToggleMastered}
          onModeChange={(next) => setViewMode(next)}
        />
      )}

      {/* SPOTLIGHT FOCUS CARD VIEW */}
      {viewMode === 'spotlight' && spotlightItem ? (
        <div className="mx-auto max-w-2xl space-y-5">
          <div className="overflow-hidden rounded-3xl border-2 border-[#D5A34A]/65 bg-[#FAF4E8] p-6 text-[#29231F] shadow-2xl md:p-8">
            <div className="flex items-center justify-between gap-2 pb-4">
              <span className="rounded-lg bg-[#E9F5EE] px-3 py-1 text-xs font-bold text-[#2D6A4F] tabular-nums">
                Word {safeIdx + 1} of {lesson.vocabulary.length}
              </span>
              <span className="rounded-lg border border-[#D5A34A]/35 bg-[#F4EAD5] px-2.5 py-1 text-[11px] font-semibold capitalize text-[#5A4735]">
                {spotlightItem.partOfSpeech}
              </span>
            </div>

            <div className="flex flex-col items-center gap-5 py-4 text-center">
              <button
                type="button"
                onClick={() => {
                  playChime('select', muted);
                  speakMandarin(spotlightItem.hanzi.split('/')[0].trim(), muted);
                }}
                aria-label={`Tap picture to hear ${spotlightItem.hanzi}`}
                className="group relative rounded-3xl p-2 transition-transform hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8F2028]"
              >
                <div className="scale-125">
                  <VocabIllustration
                    id={spotlightItem.id}
                    accent={isLesson6 ? 'imperial' : 'jade'}
                  />
                </div>
                <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-[#E9F5EE] px-2.5 py-0.5 text-[10px] font-bold text-[#2D6A4F] shadow-sm">
                  <Volume2 className="h-3 w-3" />
                  Tap picture to hear
                </span>
              </button>

              <ChineseText
                zh={spotlightItem.hanzi}
                pinyin={spotlightItem.pinyin}
                en={spotlightItem.english}
                size="hero"
                tone="dark"
                align="center"
                zhClassName="text-4xl md:text-5xl font-bold text-[#182D2B]"
                pinyinClassName="text-lg md:text-xl font-semibold text-[#8F5B1F] tracking-normal"
                enClassName="text-base md:text-lg font-semibold text-[#29231F]"
              />

              <button
                type="button"
                onClick={() =>
                  speakMandarin(spotlightItem.hanzi.split('/')[0].trim(), muted)
                }
                className={`inline-flex min-h-[46px] items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold text-[#FAF4E8] shadow-md transition-transform hover:scale-105 ${
                  isLesson6 ? 'bg-[#8F2028] hover:bg-[#A92831]' : 'bg-[#2D6A4F] hover:bg-[#1E4F3A]'
                }`}
              >
                <Volume2 className="h-4 w-4 text-[#E5C17B]" />
                <span>Listen to Word</span>
              </button>
            </div>

            {/* Example Sentence Box */}
            <div className="mt-4 space-y-3 rounded-2xl border border-[#D5A34A]/40 bg-[#F4EAD5] p-4">
              <div className="flex items-start justify-between gap-3">
                <ChineseText
                  zh={spotlightItem.exampleZh}
                  pinyin={spotlightItem.examplePinyin}
                  en={spotlightItem.exampleEn}
                  size="md"
                  tone="dark"
                  align="left"
                  zhClassName="text-lg font-semibold text-[#182D2B]"
                  pinyinClassName="text-xs font-medium text-[#8F5B1F]"
                  enClassName="text-xs text-[#5A4735]"
                />
                <button
                  type="button"
                  onClick={() => speakMandarin(spotlightItem.exampleZh, muted)}
                  aria-label={`Play example sentence ${spotlightItem.exampleZh}`}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#8F2028]/30 bg-[#FFFDF8] text-[#8F2028] transition-colors hover:bg-[#8F2028] hover:text-[#FAF4E8]"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              </div>
              {spotlightItem.note && (
                <p className="border-t border-[#D5A34A]/30 pt-2.5 text-xs leading-relaxed text-[#8F5B1F]">
                  <AnnotatedProse
                    text={spotlightItem.note}
                    tone="dark"
                    zhClassName="text-[#8F5B1F]"
                    pinyinClassName="text-[#8F2028]"
                  />
                </p>
              )}
            </div>

            {/* Card Footer Actions */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                disabled={safeIdx === 0}
                onClick={() => {
                  setSpotlightIdx((i) => Math.max(0, i - 1));
                  playChime('select', muted);
                }}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#D5A34A]/50 bg-[#FFFDF8] px-4 py-2 text-xs font-bold text-[#29231F] transition-colors hover:border-[#8F2028] disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Previous</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onToggleMastered(spotlightItem.id);
                  playChime('select', muted);
                }}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-5 py-2 text-xs font-bold transition-all ${
                  masteredVocab.includes(spotlightItem.id)
                    ? 'border-[#2D6A4F] bg-[#2D6A4F] text-[#FAF4E8] shadow-md'
                    : 'border-[#D5A34A]/65 bg-[#FFFDF8] text-[#29231F] hover:border-[#2D6A4F]'
                }`}
              >
                {masteredVocab.includes(spotlightItem.id) && (
                  <Check className="h-4 w-4 text-[#E5C17B]" />
                )}
                <span>
                  {masteredVocab.includes(spotlightItem.id)
                    ? 'Mastered!'
                    : 'Stamp Mastered'}
                </span>
              </button>

              <button
                type="button"
                disabled={safeIdx >= lesson.vocabulary.length - 1}
                onClick={() => {
                  setSpotlightIdx((i) =>
                    Math.min(lesson.vocabulary.length - 1, i + 1)
                  );
                  playChime('select', muted);
                }}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#8F2028] px-4 py-2 text-xs font-bold text-[#FAF4E8] transition-colors hover:bg-[#A92831] disabled:opacity-40"
              >
                <span>Next</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Quick Jump Word Chips */}
          <div className="flex flex-wrap justify-center gap-2">
            {lesson.vocabulary.map((item, idx) => {
              const active = idx === safeIdx;
              const stamped = masteredVocab.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSpotlightIdx(idx);
                    playChime('select', muted);
                  }}
                  className={`inline-flex min-h-[38px] items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all ${
                    active
                      ? 'border-[#E5C17B] bg-[#8F2028] text-[#FAF4E8] shadow-md'
                      : stamped
                      ? 'border-[#74C69D]/60 bg-[#1B4332]/85 text-[#D8F3DC]'
                      : 'border-[#E5C17B]/30 bg-[#10201E]/80 text-[#FAF4E8]/85 hover:border-[#E5C17B]'
                  }`}
                >
                  {stamped && <Check className="h-3 w-3 text-[#74C69D]" />}
                  <span lang="zh-Hans" className="font-chinese">
                    {item.hanzi.split('/')[0].trim()}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        /* ILLUSTRATED VOCABULARY COLLECTION GRID */
        <div className="grid gap-5 md:grid-cols-2">
          {lesson.vocabulary.map((item) => {
            const isMastered = masteredVocab.includes(item.id);
            return (
              <article
                key={item.id}
                className={`group flex flex-col justify-between rounded-3xl border bg-[#FAF4E8] p-5 text-[#29231F] shadow-[0_14px_34px_-14px_rgba(0,0,0,0.5)] transition-all duration-200 hover:-translate-y-0.5 md:p-6 ${
                  isMastered
                    ? 'border-[#2D6A4F]/65 ring-1 ring-[#74C69D]/40'
                    : 'border-[#D5A34A]/55 hover:border-[#E5C17B]'
                }`}
              >
                {/* Top Row: Illustration + Hanzi/Pinyin/Meaning + Audio */}
                <div className="flex items-start gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      playChime('select', muted);
                      speakMandarin(item.hanzi.split('/')[0].trim(), muted);
                    }}
                    aria-label={`Tap picture to hear ${item.hanzi}`}
                    className="shrink-0 rounded-2xl transition-transform hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8F2028]"
                  >
                    <VocabIllustration
                      id={item.id}
                      accent={isLesson6 ? 'imperial' : 'jade'}
                    />
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <ChineseText
                        zh={item.hanzi}
                        pinyin={item.pinyin}
                        en={item.english}
                        size="lg"
                        tone="dark"
                        align="left"
                        zhClassName="text-2xl font-bold text-[#182D2B] leading-snug"
                        pinyinClassName="text-sm text-[#8F5B1F] font-semibold"
                        enClassName="text-sm font-medium text-[#29231F]/88 mt-0.5"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          speakMandarin(item.hanzi.split('/')[0].trim(), muted)
                        }
                        aria-label={`Play pronunciation for ${item.hanzi}`}
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border shadow-sm transition-all hover:scale-105 ${
                          isLesson6
                            ? 'border-[#C84B31]/35 bg-[#FDF1EC] text-[#8F2028] hover:bg-[#8F2028] hover:text-[#FAF4E8]'
                            : 'border-[#2D6A4F]/35 bg-[#E9F5EE] text-[#182D2B] hover:bg-[#2D6A4F] hover:text-[#FAF4E8]'
                        }`}
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                    </div>
                    <span className="mt-2 inline-block rounded-md bg-[#F4EAD5] px-2 py-0.5 text-[11px] font-semibold capitalize text-[#6B5A48]">
                      {item.partOfSpeech}
                    </span>
                  </div>
                </div>

                {/* Example Sentence & Cultural/Language Note */}
                <div className="mt-4 space-y-3 rounded-2xl border border-[#D5A34A]/30 bg-[#F4EAD5]/80 p-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <ChineseText
                      zh={item.exampleZh}
                      pinyin={item.examplePinyin}
                      en={item.exampleEn}
                      size="sm"
                      tone="dark"
                      align="left"
                      zhClassName="text-base font-semibold text-[#182D2B]"
                      pinyinClassName="text-xs text-[#8F5B1F]"
                      enClassName="text-xs text-[#5A4735]"
                    />
                    <button
                      type="button"
                      onClick={() => speakMandarin(item.exampleZh, muted)}
                      aria-label={`Play example sentence ${item.exampleZh}`}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FFFDF8] text-[#8F2028] shadow-sm transition-colors hover:bg-[#8F2028] hover:text-[#FAF4E8]"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {item.note && (
                    <p className="border-t border-[#D5A34A]/25 pt-2 text-xs leading-relaxed text-[#8F5B1F]">
                      <AnnotatedProse
                        text={item.note}
                        tone="dark"
                        zhClassName="text-[#8F5B1F]"
                        pinyinClassName="text-[#8F2028]"
                      />
                    </p>
                  )}
                </div>

                {/* Mastery Stamp Footer */}
                <div className="mt-4 flex items-center justify-between gap-3">
                  <span className="text-[11px] font-medium text-[#6B5A48]">
                    {isMastered ? 'Stamped in your word book' : 'Tap to stamp mastered'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onToggleMastered(item.id);
                      playChime('select', muted);
                    }}
                    className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-4 py-1.5 text-xs font-bold transition-all whitespace-nowrap ${
                      isMastered
                        ? 'border-[#2D6A4F] bg-[#2D6A4F] text-[#FAF4E8] shadow-sm'
                        : 'border-[#D5A34A]/55 bg-[#FFFDF8] text-[#29231F] hover:border-[#2D6A4F] hover:bg-[#E9F5EE]'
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
      )}

      {/* Original Textbook Vocabulary, Objectives & Warm-up */}
      <TextbookVocabSection
        lessonId={lesson.id}
        muted={muted}
        existingHanzi={new Set(lesson.vocabulary.map((v) => v.hanzi))}
        masteredVocab={masteredVocab}
        onToggleMastered={onToggleMastered}
      />

      {/* Continue to Dialogue Pavilion */}
      <div className="flex justify-end pt-2">
        <button
          type="button"
          onClick={onGoDialogue}
          className={`inline-flex min-h-[52px] items-center gap-3 rounded-2xl border border-[#E5C17B]/80 px-6 py-3 text-sm font-bold text-[#FAF4E8] shadow-lg transition-all hover:-translate-y-0.5 ${
            isLesson6
              ? 'bg-[#8F2028] hover:bg-[#A92831]'
              : 'bg-[#2D6A4F] hover:bg-[#1E4F3A]'
          }`}
        >
          <span>Next: Dialogues</span>
          <ChineseText
            zh={isLesson6 ? '茶楼驿站' : '对话亭'}
            pinyin={isLesson6 ? 'Chálóu yìzhàn' : 'Duìhuà tíng'}
            size="xs"
            tone="inherit"
            align="left"
            zhClassName="text-sm leading-none"
            pinyinClassName="text-[9px] text-[#E5C17B]"
          />
          <ArrowRight className="h-4 w-4 text-[#E5C17B]" />
        </button>
      </div>
    </div>
  );
};
