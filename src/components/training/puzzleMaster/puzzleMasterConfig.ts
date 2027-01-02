import { shuffle } from '../../../data/dynamicExercises';
import { PuzzleMasterItem, SyntaxRole } from '../../../data/trainingWorldTypes';

export type PuzzleMechanicMode =
  | 'sentence-build'
  | 'sentence-repair'
  | 'dialogue-order'
  | 'compound-fusion';

export interface CompoundFusionDef {
  chunkIds: string[];
  fusedZh: string;
  fusedPinyin: string;
  fusedEn: string;
}

export const COMPOUND_FUSION_DEFS: Record<string, CompoundFusionDef> = {
  'pm-l5-4': {
    chunkIds: ['c4', 'c5'],
    fusedZh: '电脑',
    fusedPinyin: 'diànnǎo',
    fusedEn: 'computer',
  },
  'pm-l5-fx-1': {
    chunkIds: ['c4', 'c5'],
    fusedZh: '面条儿',
    fusedPinyin: 'miàntiáor',
    fusedEn: 'noodles',
  },
  'pm-l6-4': {
    chunkIds: ['c2', 'c3'],
    fusedZh: '包子',
    fusedPinyin: 'bāozi',
    fusedEn: 'steamed buns',
  },
  'pm-l6-fx-1': {
    chunkIds: ['c3', 'c4', 'c5'],
    fusedZh: '出租车',
    fusedPinyin: 'chūzūchē',
    fusedEn: 'taxi',
  },
  'pm-mix-fx-1': {
    chunkIds: ['c5', 'c6'],
    fusedZh: '牛奶',
    fusedPinyin: 'niúnǎi',
    fusedEn: 'milk',
  },
};

export function getPuzzleMode(puzzle: PuzzleMasterItem): PuzzleMechanicMode {
  if (
    puzzle.id.includes('-dlg-') ||
    puzzle.puzzleKindLabel?.toLowerCase().includes('dialogue')
  ) {
    return 'dialogue-order';
  }
  if (puzzle.isCompoundFusion || COMPOUND_FUSION_DEFS[puzzle.id]) {
    return 'compound-fusion';
  }
  if (puzzle.category === 'reworked') {
    return 'sentence-repair';
  }
  return 'sentence-build';
}

export interface PuzzleModeMeta {
  badgeLabel: string;
  badgeStyle: string;
  instructionEn: string;
  checkLabel: string;
  successMessage: string;
}

export const PUZZLE_MODE_META: Record<PuzzleMechanicMode, PuzzleModeMeta> = {
  'sentence-build': {
    badgeLabel: 'Build Sentence',
    badgeStyle: 'bg-[#FFF3D6] text-[#9A5B13] border-[#E6B85C]',
    instructionEn: 'Put the words in the right order!',
    checkLabel: 'Check',
    successMessage: 'Great job!',
  },
  'sentence-repair': {
    badgeLabel: 'Fix Sentence',
    badgeStyle: 'bg-[#FDE8E8] text-[#9B1C1C] border-[#F3B4B4]',
    instructionEn: 'Fix the mixed-up sentence!',
    checkLabel: 'Check',
    successMessage: 'You did it!',
  },
  'dialogue-order': {
    badgeLabel: 'Chat Order',
    badgeStyle: 'bg-[#E3F5EE] text-[#14533C] border-[#86CBB0]',
    instructionEn: 'Put the conversation in order!',
    checkLabel: 'Check',
    successMessage: 'Great job!',
  },
  'compound-fusion': {
    badgeLabel: 'Join Words',
    badgeStyle: 'bg-[#FCEFE6] text-[#9A3412] border-[#F2B183]',
    instructionEn: 'Join the pieces to make one word!',
    checkLabel: 'Check',
    successMessage: 'Awesome!',
  },
};

export interface PuzzlePreviewCard {
  mode: PuzzleMechanicMode;
  title: string;
  sampleZh: string;
  samplePinyin: string;
  summary: string;
  chipClass: string;
}

export const PUZZLE_TYPE_PREVIEWS: PuzzlePreviewCard[] = [
  {
    mode: 'sentence-build',
    title: 'Build',
    sampleZh: '我会做饭。',
    samplePinyin: 'Wǒ huì zuò fàn.',
    summary: 'Tap words to fill the empty spots.',
    chipClass: 'bg-[#FFF6E0] border-[#E8C16D]',
  },
  {
    mode: 'sentence-repair',
    title: 'Fix',
    sampleZh: '明天我不想去',
    samplePinyin: 'míngtiān wǒ bù xiǎng qù',
    summary: 'Swap mixed-up blocks into order.',
    chipClass: 'bg-[#FDF0EE] border-[#E7A8A1]',
  },
  {
    mode: 'dialogue-order',
    title: 'Chat',
    sampleZh: '今天星期几？',
    samplePinyin: 'Jīntiān xīngqī jǐ?',
    summary: 'Put mini-chat bubbles in order.',
    chipClass: 'bg-[#EAF7F1] border-[#96D0B8]',
  },
  {
    mode: 'compound-fusion',
    title: 'Join',
    sampleZh: '电 + 脑 → 电脑',
    samplePinyin: 'diàn + nǎo → diànnǎo',
    summary: 'Snap characters into one word.',
    chipClass: 'bg-[#FDF2EA] border-[#EBB589]',
  },
];

export const ROLE_COLORS: Record<SyntaxRole, string> = {
  time: 'border-b-[#D97736]',
  subject: 'border-b-[#2563EB]',
  modal: 'border-b-[#D9A326]',
  verb: 'border-b-[#C93B3B]',
  place: 'border-b-[#1F8A70]',
  object: 'border-b-[#7C4D9E]',
  adj: 'border-b-[#C48224]',
  particle: 'border-b-[#6B7280]',
};

/**
 * Generates a guaranteed scrambled full-board ordering for Sentence Repair,
 * keeping any pinned anchor blocks locked in their original positions.
 */
export function makeInitialRepairOrder(puzzle: PuzzleMasterItem): string[] {
  const locked = new Map<number, string>();
  const movable: string[] = [];

  puzzle.correctOrder.forEach((id, idx) => {
    const chunk = puzzle.chunks.find((c) => c.id === id);
    if (chunk?.isLocked) locked.set(idx, id);
    else movable.push(id);
  });

  let shuffled = shuffle(movable);
  if (movable.length >= 2 && shuffled.every((v, i) => v === movable[i])) {
    shuffled = [...movable.slice(1), movable[0]];
  }

  let ptr = 0;
  return puzzle.correctOrder.map((_, idx) => {
    if (locked.has(idx)) return locked.get(idx)!;
    return shuffled[ptr++];
  });
}

/**
 * Generates initial slot contents for any puzzle mode:
 * - `sentence-repair`: all slots filled in a scrambled starting order.
 * - `sentence-build`, `compound-fusion`, `dialogue-order`: only `isLocked` anchors start placed;
 *   all other slots begin `null`.
 */
export function makeInitialSlots(puzzle: PuzzleMasterItem): (string | null)[] {
  const mode = getPuzzleMode(puzzle);
  if (mode === 'sentence-repair') {
    return makeInitialRepairOrder(puzzle);
  }
  return puzzle.correctOrder.map((id) => {
    const chunk = puzzle.chunks.find((c) => c.id === id);
    return chunk?.isLocked ? id : null;
  });
}

/**
 * Generates a deterministic shuffled list of movable chunk IDs for the tray/pool.
 */
export function makeScrambledMovableIds(puzzle: PuzzleMasterItem): string[] {
  const movable = puzzle.correctOrder.filter((id) => {
    const chunk = puzzle.chunks.find((c) => c.id === id);
    return !chunk?.isLocked;
  });

  let shuffled = shuffle(movable);
  if (movable.length >= 2 && shuffled.every((v, i) => v === movable[i])) {
    shuffled = [...movable.slice(1), movable[0]];
  }
  return shuffled;
}

/**
 * Detects whether a compound word's split pieces sit adjacently in exact order in `slots`.
 */
export function isCompoundFusedInSlots(
  slots: (string | null)[],
  fusion: CompoundFusionDef | undefined
): boolean {
  if (!fusion || fusion.chunkIds.length < 2) return false;
  const target = fusion.chunkIds;
  for (let i = 0; i <= slots.length - target.length; i++) {
    if (target.every((cid, offset) => slots[i + offset] === cid)) {
      return true;
    }
  }
  return false;
}
