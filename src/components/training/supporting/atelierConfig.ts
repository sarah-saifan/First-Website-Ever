import { SupportingModeId } from '../../../data/trainingWorldTypes';

export type AtelierId = SupportingModeId;

export interface AtelierBenchMeta {
  id: AtelierId;
  zh: string;
  pinyin: string;
  en: string;
  shortDesc: string;
  instruction: string;
  kindLabel: string;
  accentHex: string;
  softBgClass: string;
  borderClass: string;
  badgeClass: string;
  fallbackGradient: string;
}

export const ATELIER_BENCHES: AtelierBenchMeta[] = [
  {
    id: 'vocab',
    zh: '词义工坊',
    pinyin: 'Cíyì gōngfáng',
    en: 'Vocabulary Bench',
    shortDesc: 'Match picture words and flip story cards.',
    instruction: 'Match the words!',
    kindLabel: 'Match & Cards',
    accentHex: '#C25934',
    softBgClass: 'bg-[#FFF5EC]',
    borderClass: 'border-[#E6A77B]',
    badgeClass: 'bg-[#FCE5D3] text-[#9A3F1C]',
    fallbackGradient: 'from-[#FDE7D4] via-[#F7C9A4] to-[#E69A6B]',
  },
  {
    id: 'listening',
    zh: '听音工坊',
    pinyin: 'Tīngyīn gōngfáng',
    en: 'Listening Bench',
    shortDesc: 'Hear spoken Mandarin and tap the right answer.',
    instruction: 'Listen and choose!',
    kindLabel: 'Audio Practice',
    accentHex: '#1F6E65',
    softBgClass: 'bg-[#EEF8F5]',
    borderClass: 'border-[#7AC2B3]',
    badgeClass: 'bg-[#D7F0E9] text-[#17534C]',
    fallbackGradient: 'from-[#DFF4EE] via-[#B4E3D7] to-[#7CC0B1]',
  },
  {
    id: 'reading',
    zh: '阅读工坊',
    pinyin: 'Yuèdú gōngfáng',
    en: 'Reading Bench',
    shortDesc: 'Read short stories and answer friendly questions.',
    instruction: 'Read and find the answer!',
    kindLabel: 'Story Notes',
    accentHex: '#355C8C',
    softBgClass: 'bg-[#F0F5FC]',
    borderClass: 'border-[#91B2DB]',
    badgeClass: 'bg-[#DCE8F8] text-[#26466E]',
    fallbackGradient: 'from-[#E2ECFA] via-[#BAD1EE] to-[#87A8D4]',
  },
  {
    id: 'cloze',
    zh: '组句补全',
    pinyin: 'Zǔjù bǔquán',
    en: 'Completion Bench',
    shortDesc: 'Tap the missing word to complete each sentence.',
    instruction: 'Complete the sentence!',
    kindLabel: 'Fill the Blank',
    accentHex: '#9C6214',
    softBgClass: 'bg-[#FFF9EB]',
    borderClass: 'border-[#E6BE68]',
    badgeClass: 'bg-[#FAECD0] text-[#7D4C0A]',
    fallbackGradient: 'from-[#FFF1D2] via-[#F4D38B] to-[#DFAC4D]',
  },
  {
    id: 'grammar',
    zh: '语法运用',
    pinyin: 'Yǔfǎ yùnyòng',
    en: 'Grammar Bench',
    shortDesc: 'Pick the natural Chinese sentence pattern.',
    instruction: 'Choose the correct pattern!',
    kindLabel: 'Pattern Check',
    accentHex: '#6F4A8E',
    softBgClass: 'bg-[#F7F2FC]',
    borderClass: 'border-[#B89AD4]',
    badgeClass: 'bg-[#EADFF6] text-[#553373]',
    fallbackGradient: 'from-[#EFE6FA] via-[#D2BBEA] to-[#AC8BCE]',
  },
  {
    id: 'hanzi',
    zh: '汉字书写',
    pinyin: 'Hànzì shūxiě',
    en: 'Hanzi Writing',
    shortDesc: 'Trace stroke guides on the rice-grid canvas.',
    instruction: 'Trace the character!',
    kindLabel: 'Writing Pad',
    accentHex: '#8F2028',
    softBgClass: 'bg-[#FDF1F0]',
    borderClass: 'border-[#DF948F]',
    badgeClass: 'bg-[#FADAD8] text-[#7B1A22]',
    fallbackGradient: 'from-[#FBE3E0] via-[#F0B4AE] to-[#D67871]',
  },
];

export function getAtelierBenchMeta(id: AtelierId): AtelierBenchMeta {
  return ATELIER_BENCHES.find((b) => b.id === id) ?? ATELIER_BENCHES[0];
}
