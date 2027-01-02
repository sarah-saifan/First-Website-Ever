import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Lock,
  Sparkles,
  Volume2,
} from 'lucide-react';
import {
  PuzzleChunk,
  PuzzleMasterItem,
  TrainingDifficulty,
} from '../../../data/trainingWorldTypes';
import { playChime, playGameSfx, speakMandarin } from '../../../utils/audio';
import { ChineseText } from '../../ChineseText';
import {
  COMPOUND_FUSION_DEFS,
  isCompoundFusedInSlots,
  PuzzleMechanicMode,
  ROLE_COLORS,
} from './puzzleMasterConfig';

interface SentencePuzzleStagesProps {
  puzzle: PuzzleMasterItem;
  mode: Extract<PuzzleMechanicMode, 'sentence-build' | 'sentence-repair' | 'compound-fusion'>;
  difficulty: TrainingDifficulty;
  slots: (string | null)[];
  trayOrder: string[];
  muted: boolean;
  isSolvedOrLocked: boolean;
  showAttemptFeedback: boolean;
  onUpdateSlots: (nextSlots: (string | null)[]) => void;
}

type DragPayload =
  | { source: 'tray'; chunkId: string }
  | { source: 'board'; slotIndex: number; chunkId: string };

export const SentencePuzzleStages: React.FC<SentencePuzzleStagesProps> = ({
  puzzle,
  mode,
  difficulty,
  slots,
  trayOrder,
  muted,
  isSolvedOrLocked,
  showAttemptFeedback,
  onUpdateSlots,
}) => {
  const [selectedRepairSlot, setSelectedRepairSlot] = useState<number | null>(null);
  const [focusedEmptySlot, setFocusedEmptySlot] = useState<number | null>(null);
  const [dragPayload, setDragPayload] = useState<DragPayload | null>(null);
  const [dragOverSlot, setDragOverSlot] = useState<number | null>(null);

  const chunkById = (id: string | null | undefined): PuzzleChunk | undefined =>
    id ? puzzle.chunks.find((c) => c.id === id) : undefined;

  const placedIds = new Set(slots.filter((id): id is string => Boolean(id)));
  const availableTrayIds = trayOrder.filter((id) => !placedIds.has(id));
  const compoundDef = COMPOUND_FUSION_DEFS[puzzle.id];
  const compoundFused =
    mode === 'compound-fusion' && isCompoundFusedInSlots(slots, compoundDef);
  const compoundPartSet = new Set(compoundDef?.chunkIds ?? []);

  const nextOpenSlotIndex = (): number => {
    if (
      focusedEmptySlot !== null &&
      focusedEmptySlot >= 0 &&
      focusedEmptySlot < slots.length &&
      slots[focusedEmptySlot] === null
    ) {
      return focusedEmptySlot;
    }
    return slots.findIndex((s) => s === null);
  };

  const handlePlaceFromTray = (chunkId: string, targetSlotIdx?: number) => {
    if (isSolvedOrLocked) return;
    const chunk = chunkById(chunkId);
    if (!chunk) return;

    const slotIdx = targetSlotIdx ?? nextOpenSlotIndex();
    if (slotIdx < 0 || slotIdx >= slots.length) return;
    if (chunkById(slots[slotIdx])?.isLocked) return;

    const next = [...slots];
    next[slotIdx] = chunkId;
    onUpdateSlots(next);
    setFocusedEmptySlot(null);

    const willFuse =
      mode === 'compound-fusion' &&
      !compoundFused &&
      isCompoundFusedInSlots(next, compoundDef);
    playGameSfx(willFuse ? 'quest' : 'pickup', muted);
    speakMandarin(chunk.zh, muted);
  };

  const handleReturnToTray = (slotIdx: number) => {
    if (isSolvedOrLocked || mode === 'sentence-repair') return;
    const chunk = chunkById(slots[slotIdx]);
    if (!chunk || chunk.isLocked) return;
    const next = [...slots];
    next[slotIdx] = null;
    onUpdateSlots(next);
    setFocusedEmptySlot(slotIdx);
    playChime('select', muted);
  };

  const moveOrSwapBoardSlots = (fromIdx: number, toIdx: number) => {
    if (
      isSolvedOrLocked ||
      fromIdx === toIdx ||
      fromIdx < 0 ||
      toIdx < 0 ||
      fromIdx >= slots.length ||
      toIdx >= slots.length
    ) {
      return;
    }
    const fromId = slots[fromIdx];
    const toId = slots[toIdx];
    if (!fromId) return;
    if (chunkById(fromId)?.isLocked || chunkById(toId)?.isLocked) return;

    const next = [...slots];
    next[toIdx] = fromId;
    next[fromIdx] = toId;
    onUpdateSlots(next);
    setSelectedRepairSlot(null);
    setFocusedEmptySlot(null);

    const willFuse =
      mode === 'compound-fusion' &&
      !compoundFused &&
      isCompoundFusedInSlots(next, compoundDef);
    playGameSfx(willFuse ? 'quest' : 'pickup', muted);
  };

  const nudgeRepairSlot = (pos: number, dir: -1 | 1) => {
    if (isSolvedOrLocked) return;
    let target = pos + dir;
    while (
      target >= 0 &&
      target < slots.length &&
      chunkById(slots[target])?.isLocked
    ) {
      target += dir;
    }
    if (target >= 0 && target < slots.length) {
      moveOrSwapBoardSlots(pos, target);
    }
  };

  const handleBoardSlotClick = (pos: number) => {
    if (isSolvedOrLocked) return;
    const id = slots[pos];
    const chunk = chunkById(id);
    if (chunk?.isLocked) return;

    if (mode !== 'sentence-repair') {
      // Build & Fusion: tap empty slot to focus it, tap placed block to pop back to tray
      if (!id) {
        setFocusedEmptySlot((prev) => (prev === pos ? null : pos));
        playChime('select', muted);
      } else {
        handleReturnToTray(pos);
      }
      return;
    }

    // Repair mode: tap two blocks to swap smoothly
    if (!chunk) return;
    speakMandarin(chunk.zh, muted);

    if (selectedRepairSlot === null) {
      setSelectedRepairSlot(pos);
    } else if (selectedRepairSlot === pos) {
      setSelectedRepairSlot(null);
    } else {
      moveOrSwapBoardSlots(selectedRepairSlot, pos);
    }
  };

  const handleDropOnBoardSlot = (targetIdx: number) => {
    setDragOverSlot(null);
    if (!dragPayload || isSolvedOrLocked) return;
    if (chunkById(slots[targetIdx])?.isLocked) return;

    if (dragPayload.source === 'tray') {
      handlePlaceFromTray(dragPayload.chunkId, targetIdx);
    } else {
      moveOrSwapBoardSlots(dragPayload.slotIndex, targetIdx);
    }
    setDragPayload(null);
  };

  const handleDropOnTray = () => {
    if (!dragPayload || isSolvedOrLocked || mode === 'sentence-repair') return;
    if (dragPayload.source === 'board') {
      handleReturnToTray(dragPayload.slotIndex);
    }
    setDragPayload(null);
  };

  return (
    <div className="space-y-4">
      {/* Visual Compound Word Equation (Compound Fusion Mode Only) */}
      {mode === 'compound-fusion' && compoundDef && (
        <div
          className={`flex flex-wrap items-center justify-center gap-2.5 rounded-2xl border-2 px-4 py-3.5 shadow-sm transition-all duration-300 ${
            compoundFused
              ? 'border-[#34A853] bg-[#E8F7EE]'
              : 'border-[#F2B183] bg-[#FFF4E8]'
          }`}
        >
          {compoundDef.chunkIds.map((cid, idx) => {
            const part = chunkById(cid);
            if (!part) return null;
            return (
              <React.Fragment key={cid}>
                <span className="rounded-xl border border-[#E6B85C] bg-white px-3 py-1.5 shadow-xs">
                  <ChineseText
                    zh={part.zh}
                    pinyin={part.pinyin}
                    size="sm"
                    tone="dark"
                    align="center"
                  />
                </span>
                {idx < compoundDef.chunkIds.length - 1 && (
                  <span className="text-base font-bold text-[#C26D2D]">+</span>
                )}
              </React.Fragment>
            );
          })}

          <span className="text-base font-bold text-[#C26D2D]">=</span>

          {compoundFused ? (
            <button
              type="button"
              onClick={() => speakMandarin(compoundDef.fusedZh, muted)}
              className="inline-flex scale-105 items-center gap-2 rounded-xl border-2 border-[#34A853] bg-white px-3.5 py-1.5 shadow-md transition-transform hover:scale-110"
            >
              <Sparkles className="h-4 w-4 text-[#2B8A5B]" />
              <ChineseText
                zh={compoundDef.fusedZh}
                pinyin={compoundDef.fusedPinyin}
                en={compoundDef.fusedEn}
                size="sm"
                tone="dark"
                align="center"
              />
              <Volume2 className="h-4 w-4 text-[#2B8A5B]" />
            </button>
          ) : (
            <span className="rounded-xl border-2 border-dashed border-[#D98245]/60 bg-white/75 px-3.5 py-2 text-xs font-bold text-[#9A3412]">
              {compoundDef.fusedEn}
            </span>
          )}
        </div>
      )}

      {/* Bright Sentence Puzzle Board */}
      <div className="rounded-3xl border-2 border-[#E7C988] bg-[#FFF9ED]/96 p-5 shadow-lg md:p-6">
        <div className="flex flex-wrap items-center justify-center gap-3 py-2">
          {slots.map((id, pos) => {
            const chunk = chunkById(id);
            const isLocked = Boolean(chunk?.isLocked);
            const isSelected = mode === 'sentence-repair' && selectedRepairSlot === pos;
            const isFocusedEmpty = !chunk && focusedEmptySlot === pos;
            const isDragTarget = dragOverSlot === pos && !isLocked;
            const isCorrectSpot = chunk && puzzle.correctOrder[pos] === chunk.id;
            const isCompoundPiece = Boolean(
              chunk && mode === 'compound-fusion' && compoundPartSet.has(chunk.id)
            );
            const roleBar =
              chunk && difficulty === 'easy'
                ? ROLE_COLORS[chunk.role]
                : 'border-b-[#D5A34A]';

            if (!chunk) {
              return (
                <button
                  key={`empty-${pos}`}
                  type="button"
                  disabled={isSolvedOrLocked}
                  onClick={() => handleBoardSlotClick(pos)}
                  onDragOver={(e) => {
                    if (isSolvedOrLocked) return;
                    e.preventDefault();
                    setDragOverSlot(pos);
                  }}
                  onDragLeave={() => setDragOverSlot((prev) => (prev === pos ? null : prev))}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleDropOnBoardSlot(pos);
                  }}
                  className={`flex min-h-[82px] min-w-[94px] items-center justify-center rounded-2xl border-2 border-dashed px-4 py-3 transition-all ${
                    isDragTarget
                      ? 'scale-105 border-[#D98245] bg-[#FFF0D6] text-[#9A3412]'
                      : isFocusedEmpty
                      ? 'border-[#B8323B] bg-[#FFF1F0] text-[#8F2028] ring-4 ring-[#B8323B]/20'
                      : 'border-[#D5B577] bg-white/75 text-[#8F6B35]/70 hover:border-[#B8323B]/60 hover:bg-white'
                  }`}
                >
                  <span className="text-sm font-bold">{pos + 1}</span>
                </button>
              );
            }

            let tileStyle = `bg-white border-2 border-[#E3C68A] border-b-4 ${roleBar} text-[#29231F] hover:-translate-y-0.5 hover:shadow-md`;
            if (isLocked) {
              tileStyle =
                'bg-[#FDF3DC] border-2 border-[#D5A34A] border-b-4 border-b-[#B6832A] text-[#5C3D11]';
            } else if (isSolvedOrLocked) {
              tileStyle = isCorrectSpot
                ? 'bg-[#E8F7EE] border-2 border-[#34A853] border-b-4 border-b-[#237A3D] text-[#14533C]'
                : 'bg-[#FDECEC] border-2 border-[#D9534F] border-b-4 border-b-[#A92831] text-[#7A1C1C]';
            } else if (showAttemptFeedback) {
              tileStyle = isCorrectSpot
                ? 'bg-[#E8F7EE] border-2 border-[#34A853] border-b-4 border-b-[#237A3D] text-[#14533C]'
                : 'bg-[#FFF2DA] border-2 border-[#E09132] border-b-4 border-b-[#B96822] text-[#7A3E0A]';
            } else if (isSelected) {
              tileStyle =
                '-translate-y-1.5 bg-[#FFFDF5] border-2 border-[#E09132] border-b-4 border-b-[#C96B1B] ring-4 ring-[#F5B841]/45 shadow-md text-[#29231F]';
            } else if (isDragTarget) {
              tileStyle =
                'scale-105 bg-[#FFF6E3] border-2 border-[#D98245] border-b-4 border-b-[#B96842] text-[#29231F]';
            }

            return (
              <div
                key={`${chunk.id}-${pos}`}
                draggable={!isLocked && !isSolvedOrLocked}
                onDragStart={() =>
                  setDragPayload({ source: 'board', slotIndex: pos, chunkId: chunk.id })
                }
                onDragEnd={() => {
                  setDragPayload(null);
                  setDragOverSlot(null);
                }}
                onDragOver={(e) => {
                  if (isLocked || isSolvedOrLocked) return;
                  e.preventDefault();
                  setDragOverSlot(pos);
                }}
                onDragLeave={() => setDragOverSlot((prev) => (prev === pos ? null : prev))}
                onDrop={(e) => {
                  e.preventDefault();
                  handleDropOnBoardSlot(pos);
                }}
                className={`relative flex min-h-[82px] min-w-[94px] flex-col items-center justify-center rounded-2xl transition-all duration-200 ${tileStyle} ${
                  isCompoundPiece && !isLocked && !isSolvedOrLocked && !showAttemptFeedback
                    ? 'ring-2 ring-[#F2B183]/80'
                    : ''
                }`}
              >
                {/* Small Lock or Match indicator in top-right corner */}
                {isLocked && (
                  <Lock
                    aria-label="Locked piece"
                    className="absolute right-2 top-2 h-3 w-3 text-[#B6832A]"
                  />
                )}
                {!isLocked && (isSolvedOrLocked || showAttemptFeedback) && isCorrectSpot && (
                  <Check
                    aria-label="Correct spot"
                    className="absolute right-2 top-2 h-3.5 w-3.5 text-[#237A3D]"
                  />
                )}

                <button
                  type="button"
                  disabled={isLocked || isSolvedOrLocked}
                  onClick={() => handleBoardSlotClick(pos)}
                  className="flex w-full flex-1 flex-col items-center justify-center px-4 py-2.5 text-center"
                >
                  <ChineseText
                    zh={chunk.zh}
                    pinyin={chunk.pinyin}
                    en={difficulty === 'easy' || isSolvedOrLocked ? chunk.en : undefined}
                    size="lg"
                    tone="dark"
                    align="center"
                  />
                </button>

                {/* Clean Nudge Controls shown ONLY on the selected block in Repair mode */}
                {mode === 'sentence-repair' && isSelected && !isSolvedOrLocked && (
                  <div className="flex items-center gap-3 border-t border-[#E6C587]/50 px-3 py-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        nudgeRepairSlot(pos, -1);
                      }}
                      aria-label={`Move ${chunk.zh} left`}
                      className="rounded-lg bg-[#FFF2DA] p-1 text-[#9A5B13] hover:bg-[#F5B841]/40"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        nudgeRepairSlot(pos, 1);
                      }}
                      aria-label={`Move ${chunk.zh} right`}
                      className="rounded-lg bg-[#FFF2DA] p-1 text-[#9A5B13] hover:bg-[#F5B841]/40"
                    >
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}

          {puzzle.endingPunctuation && (
            <span className="px-1 font-chinese text-3xl font-bold text-[#8F2028]">
              {puzzle.endingPunctuation}
            </span>
          )}
        </div>

        {/* Simple helper line for Repair mode only when a block is selected */}
        {mode === 'sentence-repair' && !isSolvedOrLocked && (
          <p className="mt-2 text-center text-xs font-medium text-[#7A5D36]">
            {selectedRepairSlot !== null
              ? 'Now tap another piece to swap places!'
              : 'Tap any piece to swap it into place.'}
          </p>
        )}
      </div>

      {/* Word Piece Tray underneath (Build & Compound Fusion Modes) */}
      {mode !== 'sentence-repair' && availableTrayIds.length > 0 && (
        <div
          onDragOver={(e) => {
            if (isSolvedOrLocked) return;
            e.preventDefault();
          }}
          onDrop={(e) => {
            e.preventDefault();
            handleDropOnTray();
          }}
          className="rounded-3xl border-2 border-[#E3C68A]/80 bg-white/92 p-4 shadow-md md:p-5"
        >
          <div className="flex flex-wrap items-center justify-center gap-3">
            {availableTrayIds.map((cid) => {
              const chunk = chunkById(cid);
              if (!chunk) return null;
              const isCompoundPiece =
                mode === 'compound-fusion' && compoundPartSet.has(chunk.id);
              const roleBar =
                difficulty === 'easy'
                  ? ROLE_COLORS[chunk.role]
                  : 'border-b-[#D5A34A]';

              return (
                <button
                  key={cid}
                  type="button"
                  draggable={!isSolvedOrLocked}
                  disabled={isSolvedOrLocked}
                  onDragStart={() => setDragPayload({ source: 'tray', chunkId: cid })}
                  onDragEnd={() => {
                    setDragPayload(null);
                    setDragOverSlot(null);
                  }}
                  onClick={() => handlePlaceFromTray(cid)}
                  className={`flex min-w-[96px] flex-col items-center justify-center rounded-2xl border-2 border-b-4 px-4 py-3 text-center transition-all hover:-translate-y-1 hover:shadow-md ${
                    isCompoundPiece
                      ? 'border-[#E89B5E] border-b-[#C26D2D] bg-[#FFF4E8]'
                      : `border-[#DFC389] bg-[#FFFDF7] ${roleBar}`
                  }`}
                >
                  <ChineseText
                    zh={chunk.zh}
                    pinyin={chunk.pinyin}
                    en={difficulty === 'easy' ? chunk.en : undefined}
                    size="lg"
                    tone="dark"
                    align="center"
                  />
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
