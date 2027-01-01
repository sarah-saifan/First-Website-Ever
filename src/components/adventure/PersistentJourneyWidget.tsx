import React, { useState } from 'react';
import { Compass, X, ChevronUp, ChevronDown, Check, Lock, ArrowRight, Sparkles } from 'lucide-react';
import {
  AdventureState,
  getLessonCompletionSummary,
} from '../../data/adventureState';
import { GameScoresMap, loadGameScores } from '../../data/games';
import { MainDestinationId } from '../../data/destinations';
import { ChineseText } from '../ChineseText';
import { playChime } from '../../utils/audio';

type AppRoute = 'entrance' | 'map' | MainDestinationId;

interface PersistentJourneyWidgetProps {
  route: AppRoute;
  adventure: AdventureState;
  masteredVocab: string[];
  muted: boolean;
  onNavigate: (nextRoute: AppRoute) => void;
}

export const PersistentJourneyWidget: React.FC<PersistentJourneyWidgetProps> = ({
  route,
  adventure,
  masteredVocab,
  muted,
  onNavigate,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const scores: GameScoresMap = loadGameScores();

  const l5Summary = getLessonCompletionSummary('lesson-5', adventure.completedZones, masteredVocab, scores);
  const l6Summary = getLessonCompletionSummary('lesson-6', adventure.completedZones, masteredVocab, scores);
  const totalSteps = l5Summary.totalCorePavilions + l6Summary.totalCorePavilions;
  const doneSteps = l5Summary.completedCount + l6Summary.completedCount;
  const overallPct = Math.round((doneSteps / totalSteps) * 100);

  let currentStageTitle = {
    zh: '主城地图',
    pinyin: 'Zhǔchéng dìtú',
    en: 'Main Journey',
  };

  if (route === 'entrance') {
    currentStageTitle = { zh: '城门入口', pinyin: 'Chéngmén rùkǒu', en: 'Entrance Gate' };
  } else if (route === 'map') {
    currentStageTitle = { zh: '城市地图', pinyin: 'Chéngshì dìtú', en: 'City Map' };
  } else if (route === 'academy') {
    currentStageTitle = { zh: '中国书院', pinyin: 'Zhōngguó shūyuàn', en: 'Chinese Academy' };
  } else if (route === 'training-world') {
    currentStageTitle = { zh: '演练天地', pinyin: 'Yǎnliàn tiāndì', en: 'Training World' };
  } else if (route === 'adventure-gate') {
    currentStageTitle = { zh: '冒险之门', pinyin: 'Màoxiǎn zhī mén', en: 'Adventure Gate' };
  }

  const handleToggle = () => {
    playChime('select', muted);
    setIsOpen(!isOpen);
  };

  return (
    <>
      {/* Collapsed Persistent Floating Indicator (bottom-left) */}
      <aside
        aria-label="Journey Progress Widget"
        className="fixed bottom-5 left-5 z-40"
      >
        <button
          type="button"
          onClick={handleToggle}
          aria-label={isOpen ? 'Collapse journey map' : 'Expand journey map'}
          className="group lacquer-surface flex items-center gap-3 border border-[#D5A34A]/65 px-4 py-2.5 shadow-[0_8px_24px_rgba(0,0,0,0.65)] transition-all duration-200 hover:border-[#E5C17B] hover:scale-[1.02]"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center border border-[#D5A34A]/60 bg-[#8F2028] text-[#E5C17B]">
            <Compass className="h-4 w-4" />
          </span>

          <div className="flex flex-col items-start text-left">
            <div className="flex items-center gap-2">
              <ChineseText
                zh={currentStageTitle.zh}
                pinyin={currentStageTitle.pinyin}
                size="xs"
                tone="light"
                align="left"
                zhClassName="text-xs font-bold leading-none text-[#F1E5CC]"
                pinyinClassName="text-[8px] text-[#E5C17B]"
              />
              <span className="text-[10px] tabular-nums text-[#E5C17B] font-semibold">
                {overallPct}%
              </span>
            </div>
            <div className="mt-1 h-1 w-28 overflow-hidden bg-black/40">
              <div
                className="h-full bg-[#D5A34A] transition-all duration-500"
                style={{ width: `${overallPct}%` }}
              />
            </div>
          </div>

          <span className="ml-1 text-[#E5C17B]">
            {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
          </span>
        </button>
      </aside>

      {/* Expanded Journey Map Drawer / Modal */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#091312]/85 px-4 py-6 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Expanded Platform Journey Map"
        >
          <div className="silk-surface imperial-shadow relative max-h-[90vh] w-full max-w-4xl overflow-y-auto border-2 border-[#D5A34A] p-6 md:p-8 adventure-scroll">
            <button
              type="button"
              onClick={handleToggle}
              aria-label="Close journey map"
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center border border-[#29231F]/25 text-[#29231F] transition-colors hover:border-[#8F2028] hover:text-[#8F2028]"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Modal Header */}
            <div className="border-b border-[#29231F]/15 pb-5 pr-12">
              <p className="text-[11px] font-semibold tracking-[0.2em] text-[#8F2028] uppercase">
                Platform-Wide Learning Journey
              </p>
              <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
                <ChineseText
                  zh="学游总图"
                  pinyin="Xuéyóu zǒngtú"
                  en="Grand Learning Journey & Progress Map"
                  size="lg"
                  tone="dark"
                  align="left"
                  pinyinClassName="text-[#8F5B1F]"
                />
                <div className="text-right tabular-nums">
                  <p className="text-sm font-bold text-[#8F2028]">{overallPct}% Completed</p>
                  <p className="text-xs text-[#29231F]/70">
                    {doneSteps} / {totalSteps} core pavilions conquered
                  </p>
                </div>
              </div>
            </div>

            {/* Contextual Map Levels */}
            <div className="mt-6 space-y-6">
              {/* Level 1: Main Destinations Overview */}
              <div className="grid gap-4 md:grid-cols-3">
                {/* Academy Card */}
                <button
                  type="button"
                  onClick={() => {
                    playChime('select', muted);
                    onNavigate('academy');
                    setIsOpen(false);
                  }}
                  className={`group flex flex-col justify-between border p-4 text-left transition-all ${
                    route === 'academy'
                      ? 'border-[#8F2028] bg-[#182D2B] text-[#F1E5CC] shadow-md'
                      : 'border-[#29231F]/20 bg-white/80 text-[#29231F] hover:border-[#8F2028]'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[#8F2028]">
                        Stage 1
                      </span>
                      {l5Summary.isComplete && l6Summary.isComplete && (
                        <Check className="h-4 w-4 text-green-600" />
                      )}
                    </div>
                    <ChineseText
                      zh="中国书院"
                      pinyin="Zhōngguó shūyuàn"
                      en="Chinese Academy"
                      size="sm"
                      tone={route === 'academy' ? 'light' : 'dark'}
                      align="left"
                    />
                    <p className={`text-xs ${route === 'academy' ? 'text-[#F1E5CC]/80' : 'text-[#29231F]/70'}`}>
                      Lessons 5 &amp; 6 · Vocabulary, Dialogues, Grammar &amp; Practice
                    </p>
                  </div>
                  <div className="mt-4 flex items-center gap-1 text-xs font-semibold text-[#8F2028]">
                    <span>{route === 'academy' ? 'Current Destination' : 'Open Academy'}</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                  </div>
                </button>

                {/* Training World Card */}
                <button
                  type="button"
                  onClick={() => {
                    playChime('select', muted);
                    onNavigate('training-world');
                    setIsOpen(false);
                  }}
                  className={`group flex flex-col justify-between border p-4 text-left transition-all ${
                    route === 'training-world'
                      ? 'border-[#8F2028] bg-[#182D2B] text-[#F1E5CC] shadow-md'
                      : 'border-[#29231F]/20 bg-white/80 text-[#29231F] hover:border-[#8F2028]'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[#8F2028]">
                        Stage 2
                      </span>
                      <Sparkles className="h-4 w-4 text-[#E5C17B]" />
                    </div>
                    <ChineseText
                      zh="演练天地"
                      pinyin="Yǎnliàn tiāndì"
                      en="Training World"
                      size="sm"
                      tone={route === 'training-world' ? 'light' : 'dark'}
                      align="left"
                    />
                    <p className={`text-xs ${route === 'training-world' ? 'text-[#F1E5CC]/80' : 'text-[#29231F]/70'}`}>
                      6 signature experiences &amp; Supporting Practice Atelier
                    </p>
                  </div>
                  <div className="mt-4 flex items-center gap-1 text-xs font-semibold text-[#8F2028]">
                    <span>{route === 'training-world' ? 'Current Destination' : 'Open Training World'}</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                  </div>
                </button>

                {/* Adventure Gate Card */}
                <button
                  type="button"
                  onClick={() => {
                    playChime('select', muted);
                    onNavigate('adventure-gate');
                    setIsOpen(false);
                  }}
                  disabled={!l5Summary.isComplete || !l6Summary.isComplete}
                  className={`group flex flex-col justify-between border p-4 text-left transition-all ${
                    route === 'adventure-gate'
                      ? 'border-[#8F2028] bg-[#182D2B] text-[#F1E5CC] shadow-md'
                      : (!l5Summary.isComplete || !l6Summary.isComplete)
                      ? 'cursor-not-allowed border-[#29231F]/15 bg-[#29231F]/5 opacity-60'
                      : 'border-[#29231F]/20 bg-white/80 text-[#29231F] hover:border-[#8F2028]'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[#8F2028]">
                        Stage 3
                      </span>
                      {(!l5Summary.isComplete || !l6Summary.isComplete) ? (
                        <Lock className="h-4 w-4 text-[#29231F]/50" />
                      ) : (
                        <Check className="h-4 w-4 text-green-600" />
                      )}
                    </div>
                    <ChineseText
                      zh="冒险之门"
                      pinyin="Màoxiǎn zhī mén"
                      en="Adventure Gate"
                      size="sm"
                      tone={route === 'adventure-gate' ? 'light' : 'dark'}
                      align="left"
                    />
                    <p className={`text-xs ${route === 'adventure-gate' ? 'text-[#F1E5CC]/80' : 'text-[#29231F]/70'}`}>
                      Final comprehensive exam and final assessment
                    </p>
                  </div>
                  <div className="mt-4 flex items-center gap-1 text-xs font-semibold text-[#8F2028]">
                    <span>
                      {route === 'adventure-gate'
                        ? 'Current Destination'
                        : (!l5Summary.isComplete || !l6Summary.isComplete)
                        ? 'Locked (Finish Lessons 5 & 6)'
                        : 'Open Final Exam'}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                  </div>
                </button>
              </div>
            </div>

            {/* Footer action */}
            <div className="mt-8 flex items-center justify-between border-t border-[#29231F]/15 pt-4">
              <button
                type="button"
                onClick={() => {
                  playChime('select', muted);
                  onNavigate('map');
                  setIsOpen(false);
                }}
                className="inline-flex items-center gap-2 text-xs font-semibold text-[#8F2028] hover:underline"
              >
                <Compass className="h-4 w-4" />
                <span>Return to Main City Map</span>
              </button>

              <button
                type="button"
                onClick={handleToggle}
                className="bg-[#8F2028] px-5 py-2 text-xs font-semibold text-[#F1E5CC] hover:bg-[#A92831]"
              >
                Close Map
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
