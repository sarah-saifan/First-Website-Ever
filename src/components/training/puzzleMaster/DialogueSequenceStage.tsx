import React, { useState } from 'react';
import { Check, Lock, Play, Volume2 } from 'lucide-react';
import {
  PuzzleChunk,
  PuzzleMasterItem,
  TrainingDifficulty,
} from '../../../data/trainingWorldTypes';
import { playChime, playGameSfx, speakMandarin, speakSequence } from '../../../utils/audio';
import { ChineseText } from '../../ChineseText';

interface DialogueSequenceStageProps {
  puzzle: PuzzleMasterItem;
  difficulty: TrainingDifficulty;
  slots: (string | null)[];
  trayOrder: string[];
  muted: boolean;
  isSolvedOrLocked: boolean;
  showAttemptFeedback: boolean;
  onUpdateSlots: (nextSlots: (string | null)[]) => void;
}

type DialogueDragPayload =
  | { source: 'pool'; chunkId: string }
  | { source: 'turn'; turnIdx: number; chunkId: string };

const ChatAvatar: React.FC<{ side: 'left' | 'right'; active?: boolean }> = ({
  side,
  active = false,
}) => {
  const isLeft = side === 'left';
  return (
    <div
      aria-hidden="true"
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 shadow-sm transition-transform duration-200 ${
        active ? 'scale-110 ring-4 ring-[#F5B841]/55' : ''
      } ${
        isLeft
          ? 'border-[#3B8D7B] bg-[#E3F5EE]'
          : 'border-[#C95149] bg-[#FDECEA]'
      }`}
    >
      {isLeft ? (
        /* Friendly Panda Face */
        <svg viewBox="0 0 40 40" className="h-8 w-8" fill="none">
          <circle cx="10" cy="11" r="5" fill="#29231F" />
          <circle cx="30" cy="11" r="5" fill="#29231F" />
          <circle cx="20" cy="21" r="13" fill="#FFFFFF" stroke="#29231F" strokeWidth="1.5" />
          <ellipse cx="15" cy="20" rx="3.4" ry="4" transform="rotate(-12 15 20)" fill="#29231F" />
          <ellipse cx="25" cy="20" rx="3.4" ry="4" transform="rotate(12 25 20)" fill="#29231F" />
          <circle cx="15.3" cy="19.3" r="1.4" fill="#FFFFFF" />
          <circle cx="24.7" cy="19.3" r="1.4" fill="#FFFFFF" />
          <circle cx="11.5" cy="24.5" r="2.1" fill="#F87171" opacity="0.55" />
          <circle cx="28.5" cy="24.5" r="2.1" fill="#F87171" opacity="0.55" />
          <ellipse cx="20" cy="23.5" rx="2" ry="1.4" fill="#29231F" />
          <path d="M18 26 Q20 28.5 22 26" stroke="#29231F" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      ) : (
        /* Friendly Tiger Cub / Explorer Face */
        <svg viewBox="0 0 40 40" className="h-8 w-8" fill="none">
          <circle cx="10" cy="12" r="5" fill="#E69A3A" stroke="#7C4410" strokeWidth="1.3" />
          <circle cx="30" cy="12" r="5" fill="#E69A3A" stroke="#7C4410" strokeWidth="1.3" />
          <circle cx="20" cy="21" r="13" fill="#FAD28B" stroke="#7C4410" strokeWidth="1.5" />
          <circle cx="15" cy="20" r="2" fill="#29231F" />
          <circle cx="25" cy="20" r="2" fill="#29231F" />
          <circle cx="15.6" cy="19.3" r="0.7" fill="#FFFFFF" />
          <circle cx="25.6" cy="19.3" r="0.7" fill="#FFFFFF" />
          <circle cx="11.5" cy="24" r="2.2" fill="#F87171" opacity="0.55" />
          <circle cx="28.5" cy="24" r="2.2" fill="#F87171" opacity="0.55" />
          <ellipse cx="20" cy="23" rx="2.1" ry="1.4" fill="#7C4410" />
          <path d="M18 25.5 Q20 28 22 25.5" stroke="#7C4410" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      )}
    </div>
  );
};

export const DialogueSequenceStage: React.FC<DialogueSequenceStageProps> = ({
  puzzle,
  difficulty,
  slots,
  trayOrder,
  muted,
  isSolvedOrLocked,
  showAttemptFeedback,
  onUpdateSlots,
}) => {
  const [focusedEmptyTurn, setFocusedEmptyTurn] = useState<number | null>(null);
  const [dragPayload, setDragPayload] = useState<DialogueDragPayload | null>(null);
  const [dragOverTurn, setDragOverTurn] = useState<number | null>(null);
  const [activeSpeakingTurn, setActiveSpeakingTurn] = useState<number | null>(null);

  const chunkById = (id: string | null | undefined): PuzzleChunk | undefined =>
    id ? puzzle.chunks.find((c) => c.id === id) : undefined;

  const placedIds = new Set(slots.filter((id): id is string => Boolean(id)));
  const poolIds = trayOrder.filter((id) => !placedIds.has(id));

  const nextOpenTurn = (): number => {
    if (
      focusedEmptyTurn !== null &&
      focusedEmptyTurn >= 0 &&
      focusedEmptyTurn < slots.length &&
      slots[focusedEmptyTurn] === null
    ) {
      return focusedEmptyTurn;
    }
    return slots.findIndex((s) => s === null);
  };

  const handlePlaceCard = (chunkId: string, targetIdx?: number) => {
    if (isSolvedOrLocked) return;
    const chunk = chunkById(chunkId);
    if (!chunk) return;
    const turnIdx = targetIdx ?? nextOpenTurn();
    if (turnIdx < 0 || turnIdx >= slots.length) return;
    if (chunkById(slots[turnIdx])?.isLocked) return;

    const next = [...slots];
    next[turnIdx] = chunkId;
    onUpdateSlots(next);
    setFocusedEmptyTurn(null);
    playGameSfx('dialogue', muted);
    speakMandarin(chunk.zh, muted);
  };

  const handleRemoveTurn = (turnIdx: number) => {
    if (isSolvedOrLocked) return;
    const chunk = chunkById(slots[turnIdx]);
    if (!chunk || chunk.isLocked) return;
    const next = [...slots];
    next[turnIdx] = null;
    onUpdateSlots(next);
    setFocusedEmptyTurn(turnIdx);
    playChime('select', muted);
  };

  const moveOrSwapTurns = (fromIdx: number, toIdx: number) => {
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
    setFocusedEmptyTurn(null);
    playGameSfx('dialogue', muted);
  };

  const handleTurnClick = (pos: number) => {
    if (isSolvedOrLocked) return;
    const id = slots[pos];
    const chunk = chunkById(id);
    if (chunk?.isLocked) return;

    if (!id) {
      setFocusedEmptyTurn((prev) => (prev === pos ? null : pos));
      playChime('select', muted);
    } else {
      handleRemoveTurn(pos);
    }
  };

  const handleDropOnTurn = (turnIdx: number) => {
    setDragOverTurn(null);
    if (!dragPayload || isSolvedOrLocked) return;
    if (chunkById(slots[turnIdx])?.isLocked) return;

    if (dragPayload.source === 'pool') {
      handlePlaceCard(dragPayload.chunkId, turnIdx);
    } else {
      moveOrSwapTurns(dragPayload.turnIdx, turnIdx);
    }
    setDragPayload(null);
  };

  const handlePlayConversation = () => {
    const lines = slots
      .map((id) => chunkById(id)?.zh ?? '')
      .filter((txt) => txt.length > 0);
    if (lines.length === 0) return;
    speakSequence(lines, muted, (stepIdx) => {
      setActiveSpeakingTurn(stepIdx);
    });
  };

  return (
    <div className="space-y-4">
      {/* Mini-Comic Chat Storyboard */}
      <div className="rounded-3xl border-2 border-[#E7C988] bg-[#FFF9ED]/96 p-5 shadow-lg md:p-6">
        {isSolvedOrLocked && (
          <div className="mb-4 flex justify-end">
            <button
              type="button"
              onClick={handlePlayConversation}
              className="inline-flex items-center gap-2 rounded-full bg-[#1B6B56] px-4 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#145342]"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>Hear Full Chat</span>
            </button>
          </div>
        )}

        <div className="space-y-3.5">
          {slots.map((id, pos) => {
            const chunk = chunkById(id);
            const isLeft = pos % 2 === 0;
            const isLocked = Boolean(chunk?.isLocked);
            const isFocusedEmpty = !chunk && focusedEmptyTurn === pos;
            const isDragTarget = dragOverTurn === pos && !isLocked;
            const isCorrectSpot = chunk && puzzle.correctOrder[pos] === chunk.id;
            const isSpeaking = activeSpeakingTurn === pos;

            let bubbleStyle = isLeft
              ? 'bg-white border-2 border-[#A6D9C5] border-b-4 border-b-[#3B8D7B] text-[#29231F]'
              : 'bg-white border-2 border-[#F1B6B0] border-b-4 border-b-[#C95149] text-[#29231F]';

            if (isSpeaking) {
              bubbleStyle =
                'bg-[#FFF8DE] border-2 border-[#E09132] border-b-4 border-b-[#C96B1B] ring-4 ring-[#F5B841]/45 text-[#29231F]';
            } else if (isLocked) {
              bubbleStyle =
                'bg-[#FDF3DC] border-2 border-[#D5A34A] border-b-4 border-b-[#B6832A] text-[#5C3D11]';
            } else if (isSolvedOrLocked) {
              bubbleStyle = isCorrectSpot
                ? 'bg-[#E8F7EE] border-2 border-[#34A853] border-b-4 border-b-[#237A3D] text-[#14533C]'
                : 'bg-[#FDECEC] border-2 border-[#D9534F] border-b-4 border-b-[#A92831] text-[#7A1C1C]';
            } else if (showAttemptFeedback) {
              bubbleStyle = isCorrectSpot
                ? 'bg-[#E8F7EE] border-2 border-[#34A853] border-b-4 border-b-[#237A3D] text-[#14533C]'
                : 'bg-[#FFF2DA] border-2 border-[#E09132] border-b-4 border-b-[#B96822] text-[#7A3E0A]';
            }

            return (
              <div
                key={`turn-${pos}`}
                onDragOver={(e) => {
                  if (isLocked || isSolvedOrLocked) return;
                  e.preventDefault();
                  setDragOverTurn(pos);
                }}
                onDragLeave={() => setDragOverTurn((prev) => (prev === pos ? null : prev))}
                onDrop={(e) => {
                  e.preventDefault();
                  handleDropOnTurn(pos);
                }}
                className={`flex items-end gap-3 ${
                  isLeft ? 'justify-start' : 'flex-row-reverse justify-start'
                }`}
              >
                <ChatAvatar side={isLeft ? 'left' : 'right'} active={isSpeaking} />

                {!chunk ? (
                  <button
                    type="button"
                    disabled={isSolvedOrLocked}
                    onClick={() => handleTurnClick(pos)}
                    className={`flex min-h-[64px] w-full max-w-[78%] items-center gap-3 rounded-2xl border-2 border-dashed px-4 py-3 text-left transition-all sm:max-w-[72%] ${
                      isDragTarget
                        ? 'scale-[1.02] border-[#D98245] bg-[#FFF0D6] text-[#9A3412]'
                        : isFocusedEmpty
                        ? 'border-[#B8323B] bg-[#FFF1F0] text-[#8F2028] ring-4 ring-[#B8323B]/20'
                        : isLeft
                        ? 'border-[#9AD0BC] bg-white/75 text-[#3B7060] hover:bg-white'
                        : 'border-[#E8B1AA] bg-white/75 text-[#9A423B] hover:bg-white'
                    }`}
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${
                        isLeft ? 'bg-[#3B8D7B]' : 'bg-[#C95149]'
                      }`}
                    >
                      {pos + 1}
                    </span>
                    <span className="text-xs font-semibold opacity-80">
                      Tap a reply card below
                    </span>
                  </button>
                ) : (
                  <div
                    draggable={!isLocked && !isSolvedOrLocked}
                    onDragStart={() =>
                      setDragPayload({ source: 'turn', turnIdx: pos, chunkId: chunk.id })
                    }
                    onDragEnd={() => {
                      setDragPayload(null);
                      setDragOverTurn(null);
                    }}
                    className={`relative flex w-full max-w-[78%] items-center justify-between gap-2 rounded-2xl px-4 py-3 transition-all sm:max-w-[72%] ${bubbleStyle}`}
                  >
                    <button
                      type="button"
                      disabled={isLocked || isSolvedOrLocked}
                      onClick={() => handleTurnClick(pos)}
                      className="flex flex-1 items-center gap-3 text-left"
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white ${
                          isLeft ? 'bg-[#3B8D7B]' : 'bg-[#C95149]'
                        }`}
                      >
                        {pos + 1}
                      </span>
                      <ChineseText
                        zh={chunk.zh}
                        pinyin={chunk.pinyin}
                        en={difficulty === 'easy' || isSolvedOrLocked ? chunk.en : undefined}
                        size="md"
                        tone="dark"
                        align="left"
                      />
                    </button>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => speakMandarin(chunk.zh, muted)}
                        aria-label={`Listen to ${chunk.zh}`}
                        className="rounded-full bg-black/5 p-2 text-[#8F2028] transition-colors hover:bg-[#8F2028] hover:text-white"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                      {isLocked && <Lock className="h-3.5 w-3.5 text-[#B6832A]" />}
                      {!isLocked && (isSolvedOrLocked || showAttemptFeedback) && isCorrectSpot && (
                        <Check className="h-4 w-4 text-[#237A3D]" />
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Separate Reply Cards Tray Underneath */}
      {poolIds.length > 0 && (
        <div className="rounded-3xl border-2 border-[#E3C68A]/80 bg-white/95 p-4 shadow-md md:p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            {poolIds.map((cid) => {
              const chunk = chunkById(cid);
              if (!chunk) return null;
              return (
                <div
                  key={cid}
                  draggable={!isSolvedOrLocked}
                  onDragStart={() => setDragPayload({ source: 'pool', chunkId: cid })}
                  onDragEnd={() => {
                    setDragPayload(null);
                    setDragOverTurn(null);
                  }}
                  className="flex items-center justify-between gap-3 rounded-2xl border-2 border-[#DFC389] border-b-4 border-b-[#B98D3E] bg-[#FFFDF7] p-3.5 transition-all hover:-translate-y-0.5 hover:shadow-md"
                >
                  <button
                    type="button"
                    disabled={isSolvedOrLocked}
                    onClick={() => handlePlaceCard(cid)}
                    className="flex-1 text-left"
                  >
                    <ChineseText
                      zh={chunk.zh}
                      pinyin={chunk.pinyin}
                      en={difficulty === 'easy' ? chunk.en : undefined}
                      size="md"
                      tone="dark"
                      align="left"
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() => speakMandarin(chunk.zh, muted)}
                    aria-label={`Listen to ${chunk.zh}`}
                    className="shrink-0 rounded-full bg-[#FDECEC] p-2.5 text-[#8F2028] transition-colors hover:bg-[#8F2028] hover:text-white"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
