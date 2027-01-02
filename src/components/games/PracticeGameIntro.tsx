import React from 'react';
import { HelpCircle, Play, Sparkles } from 'lucide-react';
import { GameKind } from '../../data/games';
import { ChineseText } from '../ChineseText';
import { TravelerMascot } from '../adventure/TravelerMascot';
import { GameActivityPreview } from './GameActivityPreview';

export interface PracticeGameIntroProps {
  titleZh: string;
  titlePinyin: string;
  titleEn: string;
  badge?: string;
  objective: string;
  steps: string[];
  preview?: React.ReactNode;
  mascotTip?: string;
  meta?: string;
  startLabel?: string;
  secondaryLabel?: string;
  accent?: 'jade' | 'imperial' | 'indigo';
  onStart: () => void;
  onSecondary?: () => void;
}

const ACCENT_STYLES: Record<
  'jade' | 'imperial' | 'indigo',
  {
    headerBg: string;
    badgeBg: string;
    stepBg: string;
    ctaBg: string;
  }
> = {
  jade: {
    headerBg: 'from-[#1B4332] via-[#182D2B] to-[#10201E]',
    badgeBg: 'border-[#E5C17B]/60 bg-[#10201E]/65 text-[#E5C17B]',
    stepBg: 'bg-[#1B4332] text-[#FAF4E8]',
    ctaBg: 'bg-[#8F2028] hover:bg-[#A92831] border-[#E5C17B]',
  },
  imperial: {
    headerBg: 'from-[#6B1D24] via-[#4D171C] to-[#1F1718]',
    badgeBg: 'border-[#E5C17B]/65 bg-[#2A1013]/65 text-[#E5C17B]',
    stepBg: 'bg-[#8F2028] text-[#FAF4E8]',
    ctaBg: 'bg-[#8F2028] hover:bg-[#A92831] border-[#E5C17B]',
  },
  indigo: {
    headerBg: 'from-[#283B66] via-[#1E2C4D] to-[#141D33]',
    badgeBg: 'border-[#E5C17B]/65 bg-[#121B2E]/65 text-[#E5C17B]',
    stepBg: 'bg-[#283B66] text-[#FAF4E8]',
    ctaBg: 'bg-[#8F2028] hover:bg-[#A92831] border-[#E5C17B]',
  },
};

export const PracticeGameIntro: React.FC<PracticeGameIntroProps> = ({
  titleZh,
  titlePinyin,
  titleEn,
  badge = 'How to Play',
  objective,
  steps,
  preview,
  mascotTip,
  meta,
  startLabel = 'Start Activity',
  secondaryLabel,
  accent = 'jade',
  onStart,
  onSecondary,
}) => {
  const theme = ACCENT_STYLES[accent];

  return (
    <div className="animate-scene-arrive overflow-hidden rounded-3xl border-2 border-[#E5C17B]/65 bg-[#FAF4E8] text-[#29231F] shadow-2xl">
      {/* Friendly Illustrated Header Band */}
      <div
        className={`relative flex flex-col gap-4 bg-gradient-to-r px-6 py-6 text-[#FAF4E8] sm:flex-row sm:items-center sm:justify-between md:px-8 ${theme.headerBg}`}
      >
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold tracking-[0.04em] ${theme.badgeBg}`}
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{badge}</span>
            </span>
            {meta && (
              <span className="rounded-full border border-[#FAF4E8]/20 bg-[#FAF4E8]/10 px-3 py-1 text-[11px] font-semibold text-[#FAF4E8]/90">
                {meta}
              </span>
            )}
          </div>

          <ChineseText
            zh={titleZh}
            pinyin={titlePinyin}
            en={titleEn}
            size="lg"
            tone="light"
            align="left"
            zhClassName="text-2xl md:text-3xl leading-none"
            pinyinClassName="text-xs md:text-sm text-[#E5C17B] mt-1 font-medium"
            enClassName="font-display text-sm md:text-base font-bold text-[#FAF4E8]/95 mt-0.5"
          />
        </div>

        <div className="flex items-center gap-3 self-start sm:self-center">
          {mascotTip && (
            <div className="max-w-[210px] rounded-2xl border border-[#E5C17B]/40 bg-[#FFFDF8] px-3.5 py-2.5 text-xs font-medium leading-snug text-[#29231F] shadow-md">
              {mascotTip}
            </div>
          )}
          <TravelerMascot
            size="sm"
            animated
            showBubble={false}
            className="shrink-0"
          />
        </div>
      </div>

      {/* Clear Objective + Preview + 3 Short Steps */}
      <div className="grid gap-6 p-6 md:grid-cols-[1.25fr_0.95fr] md:items-center md:p-8">
        <div className="space-y-5">
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold tracking-[0.12em] text-[#8F2028] uppercase">
              Your Goal
            </p>
            <p className="text-base font-semibold leading-snug text-[#182D2B] md:text-lg">
              {objective}
            </p>
          </div>

          <ol className="space-y-2.5">
            {steps.map((step, i) => (
              <li
                key={step}
                className="flex items-center gap-3 rounded-2xl border border-[#D5A34A]/35 bg-[#FFFDF8] px-4 py-3 shadow-sm"
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums shadow-sm ${theme.stepBg}`}
                >
                  {i + 1}
                </span>
                <span className="text-sm font-medium leading-snug text-[#29231F]">
                  {step}
                </span>
              </li>
            ))}
          </ol>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onStart}
              className={`inline-flex min-h-[50px] flex-1 items-center justify-center gap-2.5 rounded-2xl border-2 px-7 py-3 text-sm font-bold tracking-[0.04em] text-[#FAF4E8] shadow-lg transition-all hover:scale-[1.02] active:scale-[0.98] sm:flex-none ${theme.ctaBg}`}
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              <span>{startLabel}</span>
            </button>

            {onSecondary && secondaryLabel && (
              <button
                type="button"
                onClick={onSecondary}
                className="inline-flex min-h-[50px] items-center justify-center rounded-2xl border border-[#D5A34A]/55 bg-[#FFFDF8] px-5 py-3 text-xs font-bold text-[#182D2B] shadow-sm transition-colors hover:border-[#8F2028] hover:text-[#8F2028]"
              >
                {secondaryLabel}
              </button>
            )}
          </div>
        </div>

        {/* Visual Mechanic Preview */}
        {preview && (
          <div className="space-y-2.5 rounded-3xl border border-[#D5A34A]/45 bg-[#FFFDF8] p-4 shadow-inner md:p-5">
            <p className="text-center text-[11px] font-bold tracking-[0.12em] text-[#8F5B1F] uppercase">
              Quick Preview
            </p>
            <div className="overflow-hidden rounded-2xl">{preview}</div>
          </div>
        )}
      </div>
    </div>
  );
};

export interface PracticeIntroConfig {
  titleZh: string;
  titlePinyin: string;
  titleEn: string;
  badge: string;
  objective: string;
  steps: string[];
  mascotTip: string;
  startLabel: string;
  hasNativeIntro: boolean;
}

export const PRACTICE_GAME_INTROS: Record<GameKind, PracticeIntroConfig> = {
  explore: {
    titleZh: '探索寻宝',
    titlePinyin: 'Tànsuǒ xúnbǎo',
    titleEn: 'Explore & Collect',
    badge: 'Scene Adventure',
    objective: 'Find the hidden Chinese clue inside the illustrated scene.',
    steps: [
      'Read the target clue shown at the top.',
      'Look around the scene and tap glowing objects.',
      'Collect the matching word to unlock the next clue.',
    ],
    mascotTip: 'Tap any shiny object to hear its Mandarin name!',
    startLabel: 'Start Exploring',
    hasNativeIntro: false,
  },
  'word-match': {
    titleZh: '词语连线',
    titlePinyin: 'Cíyǔ liánxiàn',
    titleEn: 'Word Matching',
    badge: 'Match Pairs',
    objective: 'Connect every Chinese word to its English meaning.',
    steps: [
      'Tap a Chinese card on the left side.',
      'Tap the matching English card on the right side.',
      'Clear all pairs to finish the round.',
    ],
    mascotTip: 'Listen to each word as you match it!',
    startLabel: 'Start Matching',
    hasNativeIntro: true,
  },
  'sentence-builder': {
    titleZh: '组句工坊',
    titlePinyin: 'Zǔ jù gōngfáng',
    titleEn: 'Sentence Builder',
    badge: 'Word Order',
    objective: 'Put the Chinese word blocks in the right order.',
    steps: [
      'Read the English sentence clue.',
      'Tap or drag Chinese tiles into the numbered slots.',
      'Tap Check to see your sentence light up.',
    ],
    mascotTip: 'Notice how time words come near the start!',
    startLabel: 'Start Building',
    hasNativeIntro: true,
  },
  listening: {
    titleZh: '听力侦探',
    titlePinyin: 'Tīnglì zhēntàn',
    titleEn: 'Listening Detective',
    badge: 'Audio Game',
    objective: 'Listen carefully to the Mandarin clue and pick what it means.',
    steps: [
      'Tap Play Spoken Clue (or Slow 0.7×).',
      'Pick the matching card from the choices.',
      'Tap Check Answer to see the full Chinese line.',
    ],
    mascotTip: 'Use Slow (0.7×) whenever you want to hear each tone clearly.',
    startLabel: 'Start Listening',
    hasNativeIntro: false,
  },
  memory: {
    titleZh: '记忆翻牌',
    titlePinyin: 'Jìyì fānpái',
    titleEn: 'Memory Flip',
    badge: 'Card Match',
    objective: 'Flip two cards to match each Chinese word with its meaning.',
    steps: [
      'Tap any closed card to reveal it.',
      'Remember where each word and meaning sits.',
      'Match every pair to clear the board.',
    ],
    mascotTip: 'Say each word out loud when you flip it!',
    startLabel: 'Start Flipping',
    hasNativeIntro: false,
  },
  timed: {
    titleZh: '限时挑战',
    titlePinyin: 'Xiànshí tiǎozhàn',
    titleEn: 'Quick Timed Round',
    badge: 'Beat the Clock',
    objective: 'Listen or read quickly and solve each mini-task before time runs out.',
    steps: [
      'Wait for the timer — it starts only when you press Start.',
      'Pick the date, dial the digits, or grab the right items.',
      'Submit your answer before the bar empties.',
    ],
    mascotTip: 'Take a breath first — you can pause anytime!',
    startLabel: 'Start Timer Round',
    hasNativeIntro: true,
  },
  missions: {
    titleZh: '互动任务',
    titlePinyin: 'Hùdòng rènwù',
    titleEn: 'Interactive Missions',
    badge: 'Real-Life Tasks',
    objective: 'Use dates, shopping items, and phone numbers in real situations.',
    steps: [
      'Read your short mission goal.',
      'Interact with the calendar, market basket, or phone pad.',
      'Check your answer to complete the mission.',
    ],
    mascotTip: 'Each mission uses words straight from this lesson!',
    startLabel: 'Start Missions',
    hasNativeIntro: false,
  },
  roleplay: {
    titleZh: '情景对话',
    titlePinyin: 'Qíngjǐng duìhuà',
    titleEn: 'Dialogue Roleplay',
    badge: 'Speak & Reply',
    objective: 'Choose the best Mandarin reply to keep the conversation going.',
    steps: [
      'Tap Play to hear what your friend says.',
      'Pick the reply that fits the moment.',
      'Finish all lines to complete the scene.',
    ],
    mascotTip: 'Think about how you would answer in real life!',
    startLabel: 'Start Roleplay',
    hasNativeIntro: false,
  },
};

export const PracticeGameKindIntro: React.FC<{
  kind: GameKind;
  accent?: 'jade' | 'imperial' | 'indigo';
  onStart: () => void;
}> = ({ kind, accent = 'jade', onStart }) => {
  const cfg = PRACTICE_GAME_INTROS[kind];
  return (
    <PracticeGameIntro
      titleZh={cfg.titleZh}
      titlePinyin={cfg.titlePinyin}
      titleEn={cfg.titleEn}
      badge={cfg.badge}
      objective={cfg.objective}
      steps={cfg.steps}
      mascotTip={cfg.mascotTip}
      startLabel={cfg.startLabel}
      accent={accent}
      preview={<GameActivityPreview kind={kind} />}
      onStart={onStart}
    />
  );
};

export const HowToPlayButton: React.FC<{
  onClick: () => void;
  label?: string;
  tone?: 'dark' | 'light';
}> = ({ onClick, label = 'How to Play', tone = 'light' }) => (
  <button
    type="button"
    onClick={onClick}
    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors ${
      tone === 'light'
        ? 'border-[#E5C17B]/50 bg-[#182D2B] text-[#E5C17B] hover:border-[#E5C17B] hover:bg-[#1B4332]'
        : 'border-[#D5A34A]/55 bg-[#FFFDF8] text-[#182D2B] hover:border-[#8F2028] hover:text-[#8F2028]'
    }`}
  >
    <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
    <span>{label}</span>
  </button>
);
