import React, { useState } from 'react';
import { ArrowRight, Check, Eye, EyeOff, Volume2 } from 'lucide-react';
import { LessonWorldConfig } from '../../data/lessonWorlds';
import { playChime, speakMandarin } from '../../utils/audio';
import { AnnotatedProse } from '../AnnotatedProse';
import { ChineseText } from '../ChineseText';
import { SourceBadge } from '../SourceBadge';
import { AcademyStageEmblem } from './AcademyStageJourney';
import { GrammarWorkshopLab } from './GrammarWorkshopLab';
import { TextbookGrammarArchive } from './TextbookArchiveSection';

interface GrammarGardenProps {
  lesson: LessonWorldConfig;
  muted: boolean;
  isCompleted?: boolean;
  onZoneComplete?: () => void;
  onGoPractice: () => void;
  nextLabelEn?: string;
  nextLabelZh?: string;
  nextLabelPinyin?: string;
}

export const GrammarGarden: React.FC<GrammarGardenProps> = ({
  lesson,
  muted,
  isCompleted = false,
  onZoneComplete,
  onGoPractice,
  nextLabelEn,
  nextLabelZh,
  nextLabelPinyin,
}) => {
  const isLesson6 = lesson.id === 'lesson-6';
  const [expandedCards, setExpandedCards] = useState<Record<number, boolean>>({ 0: true });

  const toggleCard = (idx: number) => {
    playChime('select', muted);
    setExpandedCards((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  return (
    <div className="space-y-8">
      {/* Stage Hero Banner */}
      <div className="rounded-3xl border border-[#9CC5DE]/45 bg-gradient-to-br from-[#234357]/94 via-[#1A313E]/96 to-[#10201E]/98 p-6 shadow-2xl md:p-7">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <AcademyStageEmblem stage="grammar" size="lg" />
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-[#9CC5DE]">
                Stage 3 · {lesson.numberLabel} · Sentence Workshop
              </span>
              <ChineseText
                as="h2"
                zh={isLesson6 ? '街心书阁' : '语法园'}
                pinyin={isLesson6 ? 'Jiēxīn shūgé' : 'Yǔfǎ yuán'}
                en={isLesson6 ? 'Grammar Study' : 'Grammar Garden'}
                size="xl"
                tone="light"
                align="left"
                zhClassName="text-3xl md:text-4xl leading-none"
                pinyinClassName="text-sm text-[#E5C17B] mt-1 font-medium"
                enClassName="font-display text-sm tracking-[0.06em] text-[#FAF4E8]/85 mt-0.5"
              />
            </div>
          </div>

          {onZoneComplete && (
            <button
              type="button"
              onClick={() => {
                playChime('seal', muted);
                onZoneComplete();
              }}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-5 py-2 text-xs font-bold shadow-md transition-all ${
                isCompleted
                  ? 'border-[#95D5B2] bg-[#2D6A4F] text-[#FAF4E8]'
                  : 'border-[#E5C17B]/70 bg-[#8F2028] text-[#FAF4E8] hover:bg-[#A92831]'
              }`}
            >
              {isCompleted && <Check className="h-4 w-4 text-[#E5C17B]" />}
              <span>{isCompleted ? 'Grammar Studied' : 'Mark Grammar Studied'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Original Textbook Grammar & Reference Tables */}
      <TextbookGrammarArchive lessonId={lesson.id} muted={muted} />

      {/* Additional Learning Support Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
        <SourceBadge kind="additional" tone="light" label="Visual Sentence Workshop" />
      </div>

      {/* Interactive Visual Sentence Workshop */}
      <GrammarWorkshopLab
        lessonId={lesson.id}
        muted={muted}
        onComplete={onZoneComplete}
      />

      {/* Structured Grammar Workshop Cards with Progressive Reveal */}
      <div className="grid gap-5 md:grid-cols-2">
        {lesson.grammar.map((point, idx) => {
          const isOpen = Boolean(expandedCards[idx]);
          return (
            <article
              key={idx}
              className="flex flex-col justify-between rounded-3xl border border-[#D5A34A]/50 bg-[#FAF4E8] p-6 text-[#29231F] shadow-xl md:p-7"
            >
              <div className="space-y-4">
                {/* Color-Coded Pattern Blueprint Strip */}
                <div className="rounded-2xl border border-[#365D75]/25 bg-[#EBF3F8] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold text-[#365D75]">
                      Pattern #{idx + 1} · Sentence Blueprint
                    </span>
                    <button
                      type="button"
                      onClick={() => speakMandarin(point.pattern.replace(/[+/()]/g, ' '), muted)}
                      aria-label={`Hear pattern ${point.pattern}`}
                      className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FFFDF8] text-[#365D75] shadow-sm hover:bg-[#365D75] hover:text-[#FAF4E8]"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <ChineseText
                    zh={point.pattern}
                    pinyin={point.patternPinyin}
                    size="md"
                    tone="dark"
                    align="left"
                    className="mt-1.5"
                    zhClassName="text-lg font-bold text-[#8F2028]"
                    pinyinClassName="text-xs font-semibold text-[#8F5B1F]"
                  />
                </div>

                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-lg font-bold text-[#182D2B]">
                      {point.title}
                    </h3>
                    <button
                      type="button"
                      onClick={() => toggleCard(idx)}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-[#D5A34A]/50 bg-[#FFFDF8] px-3 py-1 text-[11px] font-bold text-[#8F5B1F] transition-colors hover:border-[#8F2028] hover:text-[#8F2028]"
                    >
                      {isOpen ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" />
                          <span>Hide Rule</span>
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5" />
                          <span>Reveal Rule</span>
                        </>
                      )}
                    </button>
                  </div>
                  {isOpen ? (
                    <p className="rounded-2xl border border-[#D5A34A]/30 bg-[#F4EAD5]/75 px-4 py-3 text-sm leading-relaxed text-[#5A4735]">
                      <AnnotatedProse text={point.explanation} tone="dark" />
                    </p>
                  ) : (
                    <p className="text-xs italic text-[#8F5B1F]/80">
                      Read the examples below first, then tap “Reveal Rule” to check your guess!
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-5 space-y-2.5 border-t border-[#D5A34A]/30 pt-4">
                <p className="text-[11px] font-bold text-[#5A4735]">
                  Examples — tap speaker to listen
                </p>
                {point.examples.map((ex, i) => (
                  <div
                    key={i}
                    className="flex items-start justify-between gap-3 rounded-2xl border border-[#D5A34A]/35 bg-[#FFFDF8] p-3.5 shadow-sm transition-colors hover:border-[#2D6A4F]/50"
                  >
                    <ChineseText
                      zh={ex.zh}
                      pinyin={ex.pinyin}
                      en={ex.en}
                      size="sm"
                      tone="dark"
                      align="left"
                      zhClassName="text-base font-semibold text-[#182D2B]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        playChime('select', muted);
                        speakMandarin(ex.zh, muted);
                      }}
                      aria-label={`Play example ${ex.zh}`}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FDF1EC] text-[#8F2028] transition-colors hover:bg-[#8F2028] hover:text-[#FAF4E8]"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </article>
          );
        })}
      </div>

      {/* Cultural Highlight & Next Stage CTA */}
      <div className="rounded-3xl border border-[#E5C17B]/45 bg-gradient-to-br from-[#182D2B] to-[#10201E] p-6 shadow-2xl md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="max-w-2xl space-y-2">
            <ChineseText
              zh={lesson.culturalHighlight.zh}
              pinyin={lesson.culturalHighlight.pinyin}
              size="xs"
              tone="light"
              align="left"
              zhClassName="text-sm font-bold text-[#E5C17B]"
              pinyinClassName="text-[11px] text-[#E5C17B]/85"
            />
            <h3 className="font-display text-xl font-bold text-[#FAF4E8]">
              {lesson.culturalHighlight.title}
            </h3>
            <p className="text-sm leading-relaxed text-[#FAF4E8]/85">
              <AnnotatedProse text={lesson.culturalHighlight.body} tone="light" />
            </p>
          </div>

          <button
            type="button"
            onClick={onGoPractice}
            className="inline-flex min-h-[52px] shrink-0 items-center gap-3 rounded-2xl border border-[#E5C17B]/80 bg-[#8F2028] px-6 py-3 text-sm font-bold text-[#FAF4E8] shadow-lg transition-all hover:-translate-y-0.5 hover:bg-[#A92831] whitespace-nowrap"
          >
            <span>{nextLabelEn ?? 'Next: Practice'}</span>
            <ChineseText
              zh={nextLabelZh ?? (isLesson6 ? '夜市驿场' : '练习庭')}
              pinyin={nextLabelPinyin ?? (isLesson6 ? 'Yèshì yìchǎng' : 'Liànxí tíng')}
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
    </div>
  );
};
