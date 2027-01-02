import {
  formatChineseDate,
  generatePhoneNumber,
  generateValidDate,
  getDaysInMonth,
  getWeekdaySun0,
  intToZh,
  shuffle,
  yearToZh,
} from './dynamicExercises';
import { LESSON_WORLDS } from './lessonWorlds';
import { TEXTBOOK_CURRICULUM, TEXTBOOK_WEEKDAYS } from './textbookCurriculum';
import { buildAcceptableChatVariants } from './trainingPinyinIme';
import {
  PHONE_CHAT_APPLIED_SCRIPTS,
  filterAppliedScripts,
} from './trainingScenarioScripts';
import {
  BalloonChallengeKind,
  BalloonItem,
  CanonicalDialogueScript,
  ChatTurnTarget,
  MysteryBoxItem,
  MysteryBoxKind,
  MysteryBoxVisual,
  PuzzleChunk,
  PuzzleMasterItem,
  TimeEraId,
  TimeEraTask,
  TrainingDifficulty,
  TrainingOption,
  TrainingScope,
} from './trainingWorldTypes';

const MONTH_EN = [
  '', 'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const;

const WEEKDAY_EN = [
  'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday',
] as const;

const WEEKDAY_ZH = [
  '星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六',
] as const;

const WEEKDAY_PY = [
  'xīngqīrì', 'xīngqīyī', 'xīngqī’èr', 'xīngqīsān', 'xīngqīsì', 'xīngqīwǔ', 'xīngqīliù',
] as const;

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function lessonsForScope(scope: TrainingScope): ('lesson-5' | 'lesson-6')[] {
  if (scope === 'lesson-5') return ['lesson-5'];
  if (scope === 'lesson-6') return ['lesson-6'];
  return ['lesson-5', 'lesson-6'];
}

export interface UnifiedVocabEntry {
  id: string;
  zh: string;
  pinyin: string;
  en: string;
  lessonId: 'lesson-5' | 'lesson-6';
  exampleZh?: string;
  examplePinyin?: string;
  exampleEn?: string;
  source: 'original' | 'additional' | 'optional-extra';
}

const OPTIONAL_EXTRAS_VOCAB: UnifiedVocabEntry[] = [
  {
    id: 'extra-shijian',
    zh: '时间',
    pinyin: 'shíjiān',
    en: 'time (optional extra)',
    lessonId: 'lesson-5',
    exampleZh: '星期天我有时间休息。',
    examplePinyin: 'Xīngqītiān wǒ yǒu shíjiān xiūxi.',
    exampleEn: 'On Sunday I have time to rest.',
    source: 'optional-extra',
  },
  {
    id: 'extra-kafei',
    zh: '咖啡',
    pinyin: 'kāfēi',
    en: 'coffee (optional extra)',
    lessonId: 'lesson-6',
    exampleZh: '我想去超市买咖啡。',
    examplePinyin: 'Wǒ xiǎng qù chāoshì mǎi kāfēi.',
    exampleEn: 'I want to go to the supermarket to buy coffee.',
    source: 'optional-extra',
  },
];

export function getCanonicalVocabPool(
  scope: TrainingScope,
  includeExtras = false
): UnifiedVocabEntry[] {
  const allowed = new Set(lessonsForScope(scope));
  const seen = new Set<string>();
  const out: UnifiedVocabEntry[] = [];

  for (const lessonId of ['lesson-5', 'lesson-6'] as const) {
    if (!allowed.has(lessonId)) continue;
    const tb = TEXTBOOK_CURRICULUM[lessonId];
    for (const nw of tb.newWords) {
      if (seen.has(nw.hanzi)) continue;
      seen.add(nw.hanzi);
      out.push({
        id: nw.id,
        zh: nw.hanzi,
        pinyin: nw.pinyin,
        en: nw.english,
        lessonId,
        exampleZh: nw.exampleZh,
        examplePinyin: nw.examplePinyin,
        exampleEn: nw.exampleEn,
        source: 'original',
      });
    }
    for (const v of LESSON_WORLDS[lessonId].vocabulary) {
      if (seen.has(v.hanzi)) continue;
      seen.add(v.hanzi);
      out.push({
        id: v.id,
        zh: v.hanzi,
        pinyin: v.pinyin,
        en: v.english,
        lessonId,
        exampleZh: v.exampleZh,
        examplePinyin: v.examplePinyin,
        exampleEn: v.exampleEn,
        source: 'original',
      });
    }
  }

  if (includeExtras) {
    for (const ex of OPTIONAL_EXTRAS_VOCAB) {
      if (allowed.has(ex.lessonId) && !seen.has(ex.zh)) {
        out.push(ex);
      }
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// A. Chinese Balloon Challenge Generator
// ---------------------------------------------------------------------------

const BALLOON_PALETTES = [
  { colorHex: '#8F2028', accentHex: '#E5C17B', sealChar: '词', sealPinyin: 'cí' },
  { colorHex: '#182D2B', accentHex: '#D5A34A', sealChar: '音', sealPinyin: 'yīn' },
  { colorHex: '#B96842', accentHex: '#F1E5CC', sealChar: '意', sealPinyin: 'yì' },
  { colorHex: '#6B2A35', accentHex: '#E5C17B', sealChar: '句', sealPinyin: 'jù' },
  { colorHex: '#23423E', accentHex: '#E5C17B', sealChar: '法', sealPinyin: 'fǎ' },
  { colorHex: '#9E6E24', accentHex: '#10201E', sealChar: '听', sealPinyin: 'tīng' },
] as const;

const BALLOON_KIND_LABELS: Record<BalloonChallengeKind, string> = {
  'vocab-recall': 'Vocabulary Recall',
  'meaning-match': 'Meaning Match',
  'pinyin-match': 'Pinyin Check',
  'sentence-complete': 'Sentence Completion',
  'grammar-check': 'Grammar Check',
  listening: 'Listening Pop',
  comprehension: 'Quick Comprehension',
};

function makeVocabOptions(
  target: UnifiedVocabEntry,
  pool: UnifiedVocabEntry[],
  optCount: number
): TrainingOption[] {
  const distractors = shuffle(pool.filter((v) => v.zh !== target.zh)).slice(0, optCount - 1);
  return shuffle([
    { id: target.id, zh: target.zh, pinyin: target.pinyin, en: target.en },
    ...distractors.map((d) => ({ id: d.id, zh: d.zh, pinyin: d.pinyin, en: d.en })),
  ]);
}

export function generateBalloonSet(
  scope: TrainingScope,
  difficulty: TrainingDifficulty,
  includeExtras = false
): BalloonItem[] {
  const count = difficulty === 'easy' ? 6 : difficulty === 'standard' ? 8 : 10;
  const optCount = difficulty === 'easy' ? 3 : 4;
  const pool = getCanonicalVocabPool(scope, includeExtras);
  const shuffledPool = shuffle(pool);
  const allowedLessons = lessonsForScope(scope);

  // Balanced mix: ~25% direct vocab/listening, ~75% situational, odd-one-out, grammar, & comprehension
  const kindCycle: BalloonChallengeKind[] =
    difficulty === 'easy'
      ? ['meaning-match', 'listening', 'grammar-check', 'comprehension', 'vocab-recall', 'sentence-complete']
      : difficulty === 'standard'
      ? ['grammar-check', 'comprehension', 'listening', 'sentence-complete', 'meaning-match', 'pinyin-match', 'comprehension', 'grammar-check']
      : ['comprehension', 'grammar-check', 'listening', 'sentence-complete', 'comprehension', 'grammar-check', 'pinyin-match', 'vocab-recall', 'listening', 'comprehension'];

  const grammarTemplatesAll: {
    lessonId: 'lesson-5' | 'lesson-6';
    category: 'reinforcement' | 'reworked' | 'application' | 'integrated';
    promptEn: string;
    promptZh: string;
    promptPinyin: string;
    options: TrainingOption[];
    correctId: string;
    hint: string;
    explanation: string;
  }[] = [
    // Direct reinforcement
    {
      lessonId: 'lesson-5',
      category: 'reinforcement',
      promptEn: 'Choose the modal verb for a learned skill:',
      promptZh: '杨同乐 _____ 做饺子和面条儿。',
      promptPinyin: 'Yáng Tónglè _____ zuò jiǎozi hé miàntiáor.',
      options: [
        { id: 'c', zh: '会', pinyin: 'huì', en: 'knows how to / can' },
        { id: 'w1', zh: '吗', pinyin: 'ma', en: 'question particle' },
        { id: 'w2', zh: '的', pinyin: 'de', en: 'possessive particle' },
        { id: 'w3', zh: '哪儿', pinyin: 'nǎr', en: 'where' },
      ],
      correctId: 'c',
      hint: 'Use the modal verb for learned abilities before 做 (zuò).',
      explanation: '会 (huì) expresses a skill learned through practice, placed right before 做 (zuò).',
    },
    {
      lessonId: 'lesson-5',
      category: 'reinforcement',
      promptEn: 'Pop the correct Sunday word in Chinese:',
      promptZh: '今天 _____ ，我休息。',
      promptPinyin: 'Jīntiān _____, wǒ xiūxi.',
      options: [
        { id: 'c', zh: '星期日', pinyin: 'xīngqīrì', en: 'Sunday' },
        { id: 'w1', zh: '星期七', pinyin: 'xīngqī qī', en: 'invalid form' },
        { id: 'w2', zh: '七月', pinyin: 'qīyuè', en: 'July' },
        { id: 'w3', zh: '八号', pinyin: 'bā hào', en: 'the 8th' },
      ],
      correctId: 'c',
      hint: 'Sunday uses 日 (rì) or 天 (tiān), never a number.',
      explanation: 'Chinese never says *星期七 (xīngqī qī) — Sunday is always 星期日 (xīngqīrì) or 星期天 (xīngqītiān).',
    },
    {
      lessonId: 'lesson-6',
      category: 'reinforcement',
      promptEn: 'Pick the right question word for a mobile phone number:',
      promptZh: '你的手机号是 _____ ？',
      promptPinyin: 'Nǐ de shǒujī hào shì _____?',
      options: [
        { id: 'c', zh: '多少', pinyin: 'duōshao', en: 'what (number) / how many' },
        { id: 'w1', zh: '怎么', pinyin: 'zěnme', en: 'how (manner)' },
        { id: 'w2', zh: '哪儿', pinyin: 'nǎr', en: 'where' },
        { id: 'w3', zh: '什么', pinyin: 'shénme', en: 'what (thing)' },
      ],
      correctId: 'c',
      hint: 'Multi-digit phone numbers do not use 几 (jǐ).',
      explanation: 'Use 多少 (duōshao) to ask for phone numbers and long numbers.',
    },
    // Reworked / confusion-pair items
    {
      lessonId: 'lesson-5',
      category: 'reworked',
      promptEn: 'Pop the correct verb meaning “to cook / make”:',
      promptZh: '星期六我想 _____ 一些中国菜。',
      promptPinyin: 'Xīngqīliù wǒ xiǎng _____ yìxiē Zhōngguó cài.',
      options: [
        { id: 'c', zh: '做', pinyin: 'zuò', en: 'make / cook' },
        { id: 'w1', zh: '坐', pinyin: 'zuò', en: 'ride / sit' },
        { id: 'w2', zh: '吃', pinyin: 'chī', en: 'eat' },
        { id: 'w3', zh: '买', pinyin: 'mǎi', en: 'buy' },
      ],
      correctId: 'c',
      hint: 'Compare the two zuò characters: one means make, the other means ride.',
      explanation: '做 (zuò) means make or cook; 坐 (zuò) is only for sitting or taking transport like a taxi.',
    },
    {
      lessonId: 'lesson-6',
      category: 'reworked',
      promptEn: 'Pop the correct verb to say “take a taxi”:',
      promptZh: '我们 _____ 出租车去超市。',
      promptPinyin: 'Wǒmen _____ chūzūchē qù chāoshì.',
      options: [
        { id: 'c', zh: '坐', pinyin: 'zuò', en: 'take / ride' },
        { id: 'w1', zh: '做', pinyin: 'zuò', en: 'make / cook' },
        { id: 'w2', zh: '去', pinyin: 'qù', en: 'go' },
        { id: 'w3', zh: '买', pinyin: 'mǎi', en: 'buy' },
      ],
      correctId: 'c',
      hint: 'Choose the zuò character used with vehicles.',
      explanation: '坐 (zuò) is used before 出租车 (chūzūchē, taxi). 做 (zuò) is for making food.',
    },
    {
      lessonId: 'lesson-6',
      category: 'reworked',
      promptEn: 'Your friend is asking WHERE the milk is. Pop the right pronoun:',
      promptZh: '牛奶在 _____ ？',
      promptPinyin: 'Niúnǎi zài _____?',
      options: [
        { id: 'c', zh: '哪儿', pinyin: 'nǎr', en: 'where (3rd tone)' },
        { id: 'w1', zh: '那儿', pinyin: 'nàr', en: 'there (4th tone)' },
        { id: 'w2', zh: '多少', pinyin: 'duōshao', en: 'how many' },
        { id: 'w3', zh: '什么', pinyin: 'shénme', en: 'what' },
      ],
      correctId: 'c',
      hint: 'Listen to the tone: 3rd tone asks a question; 4th tone points to a place.',
      explanation: '哪儿 (nǎr, 3rd tone) asks “where”; 那儿 (nàr, 4th tone) means “there.”',
    },
    {
      lessonId: 'lesson-5',
      category: 'reworked',
      promptEn: 'Say “I do NOT know how to make noodles.” Pop the right start:',
      promptZh: '我 _____ 做面条儿。',
      promptPinyin: 'Wǒ _____ zuò miàntiáor.',
      options: [
        { id: 'c', zh: '不会', pinyin: 'bú huì', en: 'cannot / do not know how' },
        { id: 'w1', zh: '会不', pinyin: 'huì bù', en: 'incorrect order' },
        { id: 'w2', zh: '没会', pinyin: 'méi huì', en: 'wrong negation' },
        { id: 'w3', zh: '不想', pinyin: 'bù xiǎng', en: 'do not want to' },
      ],
      correctId: 'c',
      hint: 'Negate the skill verb 会 (huì) directly with 不 (bù).',
      explanation: 'Negate 会 (huì) directly as 不会 (bú huì) — “do not know how to.”',
    },
    {
      lessonId: 'lesson-6',
      category: 'reworked',
      promptEn: 'Ask HOW your classmates are going to Xi’an Restaurant:',
      promptZh: '我们 _____ 去西安饭店？',
      promptPinyin: 'Wǒmen _____ qù Xī’ān Fàndiàn?',
      options: [
        { id: 'c', zh: '怎么', pinyin: 'zěnme', en: 'how' },
        { id: 'w1', zh: '哪儿', pinyin: 'nǎr', en: 'where' },
        { id: 'w2', zh: '几号', pinyin: 'jǐ hào', en: 'what date' },
        { id: 'w3', zh: '什么', pinyin: 'shénme', en: 'what' },
      ],
      correctId: 'c',
      hint: 'Ask about the method of transportation right before 去 (qù).',
      explanation: '怎么 (zěnme) asks about manner or means of travel.',
    },
    // Creative application: Odd-One-Out context pops!
    {
      lessonId: 'lesson-5',
      category: 'application',
      promptEn: 'Odd one out! Pop the balloon that does NOT belong in a kitchen menu:',
      promptZh: '哪一个不是吃的？',
      promptPinyin: 'Nǎ yí gè bú shì chī de?',
      options: [
        { id: 'c', zh: '电脑', pinyin: 'diànnǎo', en: 'computer' },
        { id: 'w1', zh: '饺子', pinyin: 'jiǎozi', en: 'dumplings' },
        { id: 'w2', zh: '面条儿', pinyin: 'miàntiáor', en: 'noodles' },
        { id: 'w3', zh: '菜', pinyin: 'cài', en: 'dishes / vegetables' },
      ],
      correctId: 'c',
      hint: 'Three balloons are foods you can cook and eat.',
      explanation: '电脑 (diànnǎo, computer) is a device, not food like 饺子 (jiǎozi), 面条儿 (miàntiáor), or 菜 (cài).',
    },
    {
      lessonId: 'lesson-5',
      category: 'application',
      promptEn: 'Odd one out! Pop the balloon that is NOT a valid weekday:',
      promptZh: '哪一个不是星期？',
      promptPinyin: 'Nǎ yí gè bú shì xīngqī?',
      options: [
        { id: 'c', zh: '星期七', pinyin: 'xīngqī qī', en: 'not a real weekday' },
        { id: 'w1', zh: '星期一', pinyin: 'xīngqīyī', en: 'Monday' },
        { id: 'w2', zh: '星期六', pinyin: 'xīngqīliù', en: 'Saturday' },
        { id: 'w3', zh: '星期天', pinyin: 'xīngqītiān', en: 'Sunday' },
      ],
      correctId: 'c',
      hint: 'Six days use numbers 一 (yī) through 六 (liù), and Sunday is special.',
      explanation: '星期七 (xīngqī qī) does not exist in Chinese — Sunday is 星期日 (xīngqīrì) or 星期天 (xīngqītiān).',
    },
    {
      lessonId: 'lesson-6',
      category: 'application',
      promptEn: 'Odd one out! Pop the item that is NOT a place to visit:',
      promptZh: '哪一个不是地方？',
      promptPinyin: 'Nǎ yí gè bú shì dìfang?',
      options: [
        { id: 'c', zh: '牛奶', pinyin: 'niúnǎi', en: 'milk' },
        { id: 'w1', zh: '超市', pinyin: 'chāoshì', en: 'supermarket' },
        { id: 'w2', zh: '西安饭店', pinyin: 'Xī’ān Fàndiàn', en: 'Xi’an Restaurant' },
        { id: 'w3', zh: '公司', pinyin: 'gōngsī', en: 'company / office' },
      ],
      correctId: 'c',
      hint: 'You can go to three of these places — one you buy and drink!',
      explanation: '牛奶 (niúnǎi, milk) is a drink, while 超市 (chāoshì), 西安饭店 (Xī’ān Fàndiàn), and 公司 (gōngsī) are places.',
    },
    {
      lessonId: 'lesson-6',
      category: 'application',
      promptEn: 'Spot the digit mistake! Which sound says “1” inside a phone number?',
      promptZh: '手机号：138-0102',
      promptPinyin: 'Shǒujī hào: digit 1 clarity rule',
      options: [
        { id: 'c', zh: '幺', pinyin: 'yāo', en: 'phone digit 1' },
        { id: 'w1', zh: '七', pinyin: 'qī', en: 'digit 7' },
        { id: 'w2', zh: '一', pinyin: 'yī', en: 'ordinary counting 1' },
        { id: 'w3', zh: '零', pinyin: 'líng', en: 'digit 0' },
      ],
      correctId: 'c',
      hint: 'People use a special reading so digit 1 never sounds like 7.',
      explanation: 'Inside phone numbers, digit 1 is read 幺 (yāo) so it is never confused with 七 (qī).',
    },
    // Integrated L5 + L6
    {
      lessonId: 'lesson-6',
      category: 'integrated',
      promptEn: 'Combine weekday + rest + dining: pick the best verb to complete the plan:',
      promptZh: '明天星期日，我休息，想 _____ 西安饭店吃晚饭。',
      promptPinyin: 'Míngtiān xīngqīrì, wǒ xiūxi, xiǎng _____ Xī’ān Fàndiàn chī wǎnfàn.',
      options: [
        { id: 'c', zh: '去', pinyin: 'qù', en: 'go to' },
        { id: 'w1', zh: '做', pinyin: 'zuò', en: 'cook / make' },
        { id: 'w2', zh: '买', pinyin: 'mǎi', en: 'buy' },
        { id: 'w3', zh: '几', pinyin: 'jǐ', en: 'how many' },
      ],
      correctId: 'c',
      hint: 'Serial verb pattern: motion verb + restaurant + 吃晚饭 (chī wǎnfàn).',
      explanation: '去 (qù) connects 想 (xiǎng) to the destination 西安饭店 (Xī’ān Fàndiàn) before 吃晚饭 (chī wǎnfàn).',
    },
    {
      lessonId: 'lesson-5',
      category: 'integrated',
      promptEn: 'Notice the contrast! She is off work, cannot cook, so she will buy dinner:',
      promptZh: '下班了！我不会做饭，我想去超市 _____ 包子。',
      promptPinyin: 'Xiàbān le! Wǒ bú huì zuò fàn, wǒ xiǎng qù chāoshì _____ bāozi.',
      options: [
        { id: 'c', zh: '买', pinyin: 'mǎi', en: 'buy' },
        { id: 'w1', zh: '做', pinyin: 'zuò', en: 'cook / make' },
        { id: 'w2', zh: '坐', pinyin: 'zuò', en: 'ride' },
        { id: 'w3', zh: '问', pinyin: 'wèn', en: 'ask' },
      ],
      correctId: 'c',
      hint: 'Since she cannot cook, what do you do at a supermarket?',
      explanation: 'After going to 超市 (chāoshì, supermarket), the purpose verb is 买 (mǎi, buy).',
    },
  ];
  const grammarTemplates = grammarTemplatesAll.filter((t) => allowedLessons.includes(t.lessonId));

  const compTemplatesAll: {
    lessonId: 'lesson-5' | 'lesson-6';
    category: 'reinforcement' | 'reworked' | 'application' | 'integrated';
    promptEn: string;
    promptZh: string;
    promptPinyin: string;
    options: TrainingOption[];
    correctId: string;
    hint: string;
    explanation: string;
  }[] = [
    // Direct reinforcement
    {
      lessonId: 'lesson-5',
      category: 'reinforcement',
      promptEn: 'Read the remark. What is Wang Yixue complimenting?',
      promptZh: '同乐，这是你的新电脑吗？真好看！',
      promptPinyin: 'Tónglè, zhè shì nǐ de xīn diànnǎo ma? Zhēn hǎokàn!',
      options: [
        { id: 'c', zh: '新电脑', pinyin: 'xīn diànnǎo', en: 'a new computer' },
        { id: 'w1', zh: '饺子', pinyin: 'jiǎozi', en: 'dumplings' },
        { id: 'w2', zh: '面条儿', pinyin: 'miàntiáor', en: 'noodles' },
        { id: 'w3', zh: '出租车', pinyin: 'chūzūchē', en: 'a taxi' },
      ],
      correctId: 'c',
      hint: 'Notice 新 (xīn, new) and 电脑 (diànnǎo, computer).',
      explanation: 'She is praising Yang Tongle’s 新电脑 (xīn diànnǎo, new computer).',
    },
    // Reworked / Situational Response pops!
    {
      lessonId: 'lesson-5',
      category: 'application',
      promptEn: 'A coworker asks this on Saturday morning. Pop the most natural reply:',
      promptZh: '你今天工作吗？',
      promptPinyin: 'Nǐ jīntiān gōngzuò ma?',
      options: [
        { id: 'c', zh: '今天星期六，我休息。', pinyin: 'Jīntiān xīngqīliù, wǒ xiūxi.', en: 'Today is Saturday, I am off.' },
        { id: 'w1', zh: '坐出租车去。', pinyin: 'Zuò chūzūchē qù.', en: 'Take a taxi.' },
        { id: 'w2', zh: '真好看！', pinyin: 'Zhēn hǎokàn!', en: 'Really nice!' },
        { id: 'w3', zh: '我想买牛奶。', pinyin: 'Wǒ xiǎng mǎi niúnǎi.', en: 'I want to buy milk.' },
      ],
      correctId: 'c',
      hint: 'Answer about work or rest today.',
      explanation: '今天星期六，我休息 (jīntiān xīngqīliù, wǒ xiūxi) directly answers whether you work today.',
    },
    {
      lessonId: 'lesson-5',
      category: 'reworked',
      promptEn: 'Read the kitchen note. What can Li Wen make?',
      promptZh: '李文：我不会做饺子，我会做面条儿和一些菜。',
      promptPinyin: 'Lǐ Wén: Wǒ bú huì zuò jiǎozi, wǒ huì zuò miàntiáor hé yìxiē cài.',
      options: [
        { id: 'c', zh: '面条儿和菜', pinyin: 'miàntiáor hé cài', en: 'noodles and dishes' },
        { id: 'w1', zh: '饺子', pinyin: 'jiǎozi', en: 'dumplings' },
        { id: 'w2', zh: '包子', pinyin: 'bāozi', en: 'steamed buns' },
        { id: 'w3', zh: '牛奶', pinyin: 'niúnǎi', en: 'milk' },
      ],
      correctId: 'c',
      hint: 'Watch the negation 不会 (bú huì) before 饺子 (jiǎozi)!',
      explanation: 'Li Wen says 不会做饺子 (cannot make dumplings), and 会做面条儿和一些菜 (can make noodles and some dishes).',
    },
    {
      lessonId: 'lesson-5',
      category: 'reworked',
      promptEn: 'Your friend points to your new phone and asks if it is yours. Best reply:',
      promptZh: '这是你的新手机吗？真好看！',
      promptPinyin: 'Zhè shì nǐ de xīn shǒujī ma? Zhēn hǎokàn!',
      options: [
        { id: 'c', zh: '是的，我也很喜欢它！', pinyin: 'Shì de, wǒ yě hěn xǐhuan tā!', en: 'Yes, I really like it too!' },
        { id: 'w1', zh: '今天八号。', pinyin: 'Jīntiān bā hào.', en: 'Today is the 8th.' },
        { id: 'w2', zh: '不会做饭。', pinyin: 'Bú huì zuò fàn.', en: 'Cannot cook.' },
        { id: 'w3', zh: '坐出租车去。', pinyin: 'Zuò chūzūchē qù.', en: 'Take a taxi.' },
      ],
      correctId: 'c',
      hint: 'Confirm with 是的 (shì de) and respond to the compliment.',
      explanation: '是的，我也很喜欢它！ (shì de, wǒ yě hěn xǐhuan tā!) confirms ownership and uses 它 (tā, it) for the phone.',
    },
    {
      lessonId: 'lesson-6',
      category: 'application',
      promptEn: 'Someone texts this before dinner. Pop the reply that fits best:',
      promptZh: '晚饭你想吃包子还是米饭？',
      promptPinyin: 'Wǎnfàn nǐ xiǎng chī bāozi háishi mǐfàn?',
      options: [
        { id: 'c', zh: '我想吃米饭，不想吃包子。', pinyin: 'Wǒ xiǎng chī mǐfàn, bù xiǎng chī bāozi.', en: 'I want rice, not buns.' },
        { id: 'w1', zh: '我的手机号是多少？', pinyin: 'Wǒ de shǒujī hào shì duōshao?', en: 'What is my phone number?' },
        { id: 'w2', zh: '今天星期日。', pinyin: 'Jīntiān xīngqīrì.', en: 'Today is Sunday.' },
        { id: 'w3', zh: '下班了。', pinyin: 'Xiàbān le.', en: 'Off work now.' },
      ],
      correctId: 'c',
      hint: 'Pick one food option politely using 想吃 (xiǎng chī).',
      explanation: '我想吃米饭，不想吃包子 (wǒ xiǎng chī mǐfàn, bù xiǎng chī bāozi) clearly chooses between the two options.',
    },
    {
      lessonId: 'lesson-6',
      category: 'reworked',
      promptEn: 'Read the shopping note. What is NOT on the shopping list?',
      promptZh: '明天去超市买牛奶、包子，不买菜。',
      promptPinyin: 'Míngtiān qù chāoshì mǎi niúnǎi, bāozi, bù mǎi cài.',
      options: [
        { id: 'c', zh: '菜', pinyin: 'cài', en: 'vegetables / dishes' },
        { id: 'w1', zh: '牛奶', pinyin: 'niúnǎi', en: 'milk' },
        { id: 'w2', zh: '包子', pinyin: 'bāozi', en: 'steamed buns' },
        { id: 'w3', zh: '超市', pinyin: 'chāoshì', en: 'supermarket' },
      ],
      correctId: 'c',
      hint: 'Look directly after 不买 (bù mǎi, do not buy).',
      explanation: 'The note says 不买菜 (bù mǎi cài) — do not buy vegetables/dishes.',
    },
    {
      lessonId: 'lesson-6',
      category: 'application',
      promptEn: 'Read the message. What does 那边的 (nàbiān de) refer to?',
      promptZh: '星期日我们去西安饭店。那边的包子非常好吃！',
      promptPinyin: 'Xīngqīrì wǒmen qù Xī’ān Fàndiàn. Nàbiān de bāozi fēicháng hǎochī!',
      options: [
        { id: 'c', zh: '西安饭店', pinyin: 'Xī’ān Fàndiàn', en: 'Xi’an Restaurant' },
        { id: 'w1', zh: '公司', pinyin: 'gōngsī', en: 'office / company' },
        { id: 'w2', zh: '出租车', pinyin: 'chūzūchē', en: 'taxi' },
        { id: 'w3', zh: '新电脑', pinyin: 'xīn diànnǎo', en: 'new computer' },
      ],
      correctId: 'c',
      hint: 'Look at the place named in the first sentence.',
      explanation: '那边 (nàbiān, over there) points back to 西安饭店 (Xī’ān Fàndiàn).',
    },
    {
      lessonId: 'lesson-6',
      category: 'integrated',
      promptEn: 'Combine both clues! Why are they going to Xi’an Restaurant on Sunday?',
      promptZh: '星期日我休息，也不会做饭。我们坐出租车去西安饭店吃晚饭。',
      promptPinyin: 'Xīngqīrì wǒ xiūxi, yě bú huì zuò fàn. Wǒmen zuò chūzūchē qù Xī’ān Fàndiàn chī wǎnfàn.',
      options: [
        { id: 'c', zh: '不会做饭', pinyin: 'bú huì zuò fàn', en: 'does not know how to cook' },
        { id: 'w1', zh: '买新电脑', pinyin: 'mǎi xīn diànnǎo', en: 'to buy a new computer' },
        { id: 'w2', zh: '去公司上班', pinyin: 'qù gōngsī shàngbān', en: 'to go to work' },
        { id: 'w3', zh: '买牛奶', pinyin: 'mǎi niúnǎi', en: 'to buy milk' },
      ],
      correctId: 'c',
      hint: 'Check what the speaker says after 星期日我休息 (xīngqīrì wǒ xiūxi).',
      explanation: 'They are off on Sunday and 不会做饭 (bú huì zuò fàn, cannot cook), so they go out for dinner by taxi.',
    },
  ];
  const compTemplates = compTemplatesAll.filter((t) => allowedLessons.includes(t.lessonId));

  // Practical short listening phrases mixed with single vocabulary items
  const listeningPhrasesAll: {
    id: string;
    lessonId: 'lesson-5' | 'lesson-6';
    zh: string;
    pinyin: string;
    en: string;
    clue: string;
  }[] = [
    { id: 'lp-1', lessonId: 'lesson-5', zh: '下班了', pinyin: 'xiàbān le', en: 'I am off work', clue: 'Leaving the office at the end of the day' },
    { id: 'lp-2', lessonId: 'lesson-5', zh: '我不会做饭', pinyin: 'wǒ bú huì zuò fàn', en: 'I cannot cook', clue: 'Saying you lack a kitchen skill' },
    { id: 'lp-3', lessonId: 'lesson-5', zh: '真好看', pinyin: 'zhēn hǎokàn', en: 'Really nice-looking', clue: 'Complimenting a new computer or phone' },
    { id: 'lp-4', lessonId: 'lesson-6', zh: '坐出租车去', pinyin: 'zuò chūzūchē qù', en: 'Go by taxi', clue: 'Answering how to travel' },
    { id: 'lp-5', lessonId: 'lesson-6', zh: '我想吃米饭', pinyin: 'wǒ xiǎng chī mǐfàn', en: 'I want to eat rice', clue: 'Picking rice at dinner' },
    { id: 'lp-6', lessonId: 'lesson-6', zh: '非常好吃', pinyin: 'fēicháng hǎochī', en: 'Extremely delicious', clue: 'Praising the steamed buns' },
  ];
  const listeningPhrases = listeningPhrasesAll.filter((p) => allowedLessons.includes(p.lessonId));

  // Contextual clue prompts for vocab-recall (prevents pure English-to-Hanzi boredom)
  const VOCAB_CONTEXT_CLUES: Record<string, string> = {
    '饺子': 'You fold and cook these crescent dumplings on Sunday — pop the word:',
    '面条儿': 'Long flour strips you can make in the kitchen — pop the word:',
    '电脑': 'A shiny new desk tool people compliment with 真好看 (zhēn hǎokàn):',
    '休息': 'What you do on Sunday when you do not work:',
    '下班': 'What you have done when the workday finishes:',
    '超市': 'The place where you go to buy milk and things:',
    '牛奶': 'A cold drink people often buy at the supermarket:',
    '出租车': 'A car you ride (坐 zuò) to get to a restaurant:',
    '包子': 'Warm steamed stuffed buns that taste delicious at Xi’an Restaurant:',
    '米饭': 'Cooked grain Xiaoming wants instead of steamed buns:',
    '手机号': 'A long number where digit 1 is read 幺 (yāo):',
    '晚饭': 'The meal you eat in the evening at Xi’an Restaurant:',
  };

  const items: BalloonItem[] = [];
  const shuffledGrammar = shuffle(grammarTemplates);
  const shuffledComp = shuffle(compTemplates);
  const shuffledPhrases = shuffle(listeningPhrases);
  let gramPtr = 0;
  let compPtr = 0;
  let phrasePtr = 0;

  for (let i = 0; i < count; i++) {
    const kind = kindCycle[i % kindCycle.length];
    const palette = BALLOON_PALETTES[i % BALLOON_PALETTES.length];
    const word = shuffledPool[i % shuffledPool.length];

    if (kind === 'grammar-check' || kind === 'sentence-complete') {
      const tpl = shuffledGrammar[gramPtr % shuffledGrammar.length];
      gramPtr += 1;
      const trimmedOpts = shuffle(tpl.options.slice(0, optCount));
      if (!trimmedOpts.some((o) => o.id === tpl.correctId)) {
        const correctObj = tpl.options.find((o) => o.id === tpl.correctId)!;
        trimmedOpts[0] = correctObj;
      }
      items.push({
        id: `bal-${i}-${tpl.lessonId}-${kind}-${Math.random().toString(36).slice(2, 6)}`,
        kind,
        kindLabel:
          tpl.category === 'application'
            ? 'Context Challenge'
            : tpl.category === 'integrated'
            ? 'L5 + L6 Combo'
            : BALLOON_KIND_LABELS[kind],
        ...palette,
        sealChar: kind === 'grammar-check' ? '法' : '句',
        sealPinyin: kind === 'grammar-check' ? 'fǎ' : 'jù',
        lessonId: tpl.lessonId,
        source: tpl.category === 'reinforcement' ? 'original' : 'additional',
        category: tpl.category,
        promptEn: tpl.promptEn,
        promptZh: tpl.promptZh,
        promptPinyin: tpl.promptPinyin,
        audioZh: tpl.promptZh.replace(/_____/g, tpl.options.find((o) => o.id === tpl.correctId)?.zh ?? ''),
        options: shuffle(trimmedOpts),
        correctOptionId: tpl.correctId,
        explanation: tpl.explanation,
        hint: tpl.hint,
      });
    } else if (kind === 'comprehension') {
      const tpl = shuffledComp[compPtr % shuffledComp.length];
      compPtr += 1;
      const trimmedOpts = shuffle(tpl.options.slice(0, optCount));
      if (!trimmedOpts.some((o) => o.id === tpl.correctId)) {
        trimmedOpts[0] = tpl.options.find((o) => o.id === tpl.correctId)!;
      }
      items.push({
        id: `bal-${i}-${tpl.lessonId}-comp-${Math.random().toString(36).slice(2, 6)}`,
        kind,
        kindLabel:
          tpl.category === 'application'
            ? 'Situation Reply'
            : tpl.category === 'integrated'
            ? 'L5 + L6 Inference'
            : BALLOON_KIND_LABELS[kind],
        ...palette,
        sealChar: '读',
        sealPinyin: 'dú',
        lessonId: tpl.lessonId,
        source: tpl.category === 'reinforcement' ? 'original' : 'additional',
        category: tpl.category,
        promptEn: tpl.promptEn,
        promptZh: tpl.promptZh,
        promptPinyin: tpl.promptPinyin,
        audioZh: tpl.promptZh,
        options: shuffle(trimmedOpts),
        correctOptionId: tpl.correctId,
        explanation: tpl.explanation,
        hint: tpl.hint,
      });
    } else if (kind === 'listening') {
      // Alternate between short practical phrases (reworked) and single words (reinforcement)
      const usePhrase = i % 2 === 0 && shuffledPhrases.length > 0;
      if (usePhrase) {
        const phr = shuffledPhrases[phrasePtr % shuffledPhrases.length];
        phrasePtr += 1;
        const dists = shuffle(listeningPhrases.filter((x) => x.id !== phr.id)).slice(0, optCount - 1);
        items.push({
          id: `bal-${i}-${phr.id}-listen`,
          kind,
          kindLabel: 'Listening Phrase',
          ...palette,
          sealChar: '听',
          sealPinyin: 'tīng',
          lessonId: phr.lessonId,
          source: 'additional',
          category: 'reworked',
          promptEn: 'Listen closely to the short phrase and pop the matching Chinese:',
          audioZh: phr.zh,
          options: shuffle([
            { id: phr.id, zh: phr.zh, pinyin: phr.pinyin, en: phr.en },
            ...dists.map((d) => ({ id: d.id, zh: d.zh, pinyin: d.pinyin, en: d.en })),
          ]),
          correctOptionId: phr.id,
          explanation: `The voice said ${phr.zh} (${phr.pinyin}) — “${phr.en}.”`,
          hint: `Situation clue: ${phr.clue}.`,
        });
      } else {
        const options = makeVocabOptions(word, pool, optCount);
        items.push({
          id: `bal-${i}-${word.id}-listen`,
          kind,
          kindLabel: BALLOON_KIND_LABELS[kind],
          ...palette,
          sealChar: '听',
          sealPinyin: 'tīng',
          lessonId: word.lessonId,
          source: word.source,
          category: 'reinforcement',
          promptEn: 'Listen to the spoken word and pop the matching Chinese expression:',
          audioZh: word.zh,
          options,
          correctOptionId: word.id,
          explanation: `${word.zh} (${word.pinyin}) means “${word.en}”.`,
          hint: `This word means “${word.en}”.`,
        });
      }
    } else if (kind === 'pinyin-match') {
      const options = makeVocabOptions(word, pool, optCount);
      items.push({
        id: `bal-${i}-${word.id}-py`,
        kind,
        kindLabel: BALLOON_KIND_LABELS[kind],
        ...palette,
        sealChar: '音',
        sealPinyin: 'yīn',
        lessonId: word.lessonId,
        source: word.source,
        category: 'reinforcement',
        promptEn: `Which Hanzi matches the Pinyin reading “${word.pinyin}”?`,
        audioZh: word.zh,
        options,
        correctOptionId: word.id,
        explanation: `${word.zh} is read ${word.pinyin} — “${word.en}”.`,
        hint: `Meaning: “${word.en}”.`,
      });
    } else if (kind === 'vocab-recall') {
      const options = makeVocabOptions(word, pool, optCount);
      const clue = VOCAB_CONTEXT_CLUES[word.zh];
      items.push({
        id: `bal-${i}-${word.id}-recall`,
        kind,
        kindLabel: clue ? 'Context Clue' : BALLOON_KIND_LABELS[kind],
        ...palette,
        sealChar: '词',
        sealPinyin: 'cí',
        lessonId: word.lessonId,
        source: clue ? 'additional' : word.source,
        category: clue ? 'reworked' : 'reinforcement',
        promptEn: clue ?? `Pop the Chinese word for “${word.en}”:`,
        audioZh: word.zh,
        options,
        correctOptionId: word.id,
        explanation: `${word.zh} (${word.pinyin}) means “${word.en}”.`,
        hint: `Starts with the sound “${word.pinyin.slice(0, 2)}”.`,
      });
    } else {
      const options = makeVocabOptions(word, pool, optCount);
      items.push({
        id: `bal-${i}-${word.id}-mean`,
        kind: 'meaning-match',
        kindLabel: BALLOON_KIND_LABELS['meaning-match'],
        ...palette,
        sealChar: '意',
        sealPinyin: 'yì',
        lessonId: word.lessonId,
        source: word.source,
        category: 'reinforcement',
        promptEn: 'What does this Chinese word mean?',
        promptZh: word.zh,
        promptPinyin: word.pinyin,
        audioZh: word.zh,
        options: options.map((o) => ({
          id: o.id,
          zh: o.en,
          pinyin: '',
          en: '',
        })),
        correctOptionId: word.id,
        explanation: `${word.zh} (${word.pinyin}) means “${word.en}”.`,
        hint: word.exampleEn
          ? `Example clue: ${word.exampleEn}`
          : word.exampleZh && word.examplePinyin
          ? `Example clue: ${word.exampleZh} (${word.examplePinyin})`
          : `Focus on the core ${word.lessonId === 'lesson-5' ? 'Lesson 5' : 'Lesson 6'} topic.`,
      });
    }
  }

  return items;
}

// ---------------------------------------------------------------------------
// B. Time Traveler Generator (Past, Present, Future — mathematically exact)
// ---------------------------------------------------------------------------

function makeWeekdayOptions(targetSun0: number, optCount: number): TrainingOption[] {
  const indices = new Set<number>([targetSun0]);
  const pool = shuffle([0, 1, 2, 3, 4, 5, 6].filter((i) => i !== targetSun0));
  for (const idx of pool) {
    if (indices.size >= optCount) break;
    indices.add(idx);
  }
  return shuffle(
    Array.from(indices).map((i) => ({
      id: `wd-${i}`,
      zh: i === 0 ? '星期日 / 星期天' : WEEKDAY_ZH[i],
      pinyin: i === 0 ? 'xīngqīrì / xīngqītiān' : WEEKDAY_PY[i],
      en: WEEKDAY_EN[i],
    }))
  );
}

function addDaysUtc(year: number, month: number, day: number, delta: number) {
  const dt = new Date(Date.UTC(year, month - 1, day + delta));
  return {
    year: dt.getUTCFullYear(),
    month: dt.getUTCMonth() + 1,
    day: dt.getUTCDate(),
    weekdaySun0: dt.getUTCDay(),
  };
}

export function generateTimeTravelerTasks(
  scope: TrainingScope,
  difficulty: TrainingDifficulty
): TimeEraTask[] {
  const avoidKeys = new Set<string>();
  const eras: TimeEraId[] = ['past', 'present', 'future'];
  const tasksPerEra = difficulty === 'easy' ? 1 : 2;
  const optCount = difficulty === 'easy' ? 3 : 4;
  const tasks: TimeEraTask[] = [];

  for (const era of eras) {
    for (let t = 0; t < tasksPerEra; t++) {
      // Pick era-appropriate mathematically valid year (including leap years in Challenge!)
      const eraYears =
        era === 'past'
          ? difficulty === 'challenge'
            ? [2016, 2020, 2024]
            : [2020, 2022, 2023, 2024]
          : era === 'present'
          ? [2026, 2027]
          : difficulty === 'challenge'
          ? [2028, 2032]
          : [2028, 2029, 2030];

      const forceLeap = difficulty === 'challenge' && era === 'past' && t === 0;
      let year = pick(eraYears);
      let month = forceLeap ? 2 : Math.floor(Math.random() * 12) + 1;
      let day = forceLeap ? 29 : Math.floor(Math.random() * getDaysInMonth(year, month)) + 1;
      let key = `${year}-${month}-${day}`;
      let tries = 0;
      while ((avoidKeys.has(key) || (month === 10 && day === 12)) && tries < 25) {
        year = pick(eraYears);
        month = Math.floor(Math.random() * 12) + 1;
        day = Math.floor(Math.random() * getDaysInMonth(year, month)) + 1;
        key = `${year}-${month}-${day}`;
        tries += 1;
      }
      avoidKeys.add(key);

      const dt = formatChineseDate(year, month, day, t % 2 === 1, era === 'future');

      // Rotate distinct temporal reasoning tasks across eras
      const shouldMixedFuture = era === 'future' && t === tasksPerEra - 1;

      if (shouldMixedFuture) {
        const variant = scope === 'lesson-5' ? 2 : Math.floor(Math.random() * 3);

        if (variant === 0) {
          // Integrated phone-reading + dinner schedule confirmation
          const ph = generatePhoneNumber(difficulty, new Set());
          const wrongPhone = generatePhoneNumber(difficulty, new Set([ph.digits]));
          const wrongPhone2 = generatePhoneNumber(difficulty, new Set([ph.digits, wrongPhone.digits]));
          const phoneOpts = shuffle([
            { id: 'c', zh: ph.spokenZh, pinyin: ph.spokenPinyin, en: `Call ${ph.displayGrouped}` },
            { id: 'w1', zh: wrongPhone.spokenZh, pinyin: wrongPhone.spokenPinyin, en: `Call ${wrongPhone.displayGrouped}` },
            { id: 'w2', zh: wrongPhone2.spokenZh, pinyin: wrongPhone2.spokenPinyin, en: `Call ${wrongPhone2.displayGrouped}` },
            ...(optCount === 4
              ? [
                  {
                    id: 'w3',
                    zh: `${dt.zhShort}，星期七`,
                    pinyin: `${dt.pinyinShort}, xīngqī qī`,
                    en: 'Invalid weekday form',
                  },
                ]
              : []),
          ]);
          tasks.push({
            id: `tt-${era}-${t}-mix-${ph.digits.slice(-4)}`,
            era,
            taskKind: 'mixed-schedule',
            kindLabel: 'Future Schedule & Phone',
            lessonId: 'lesson-6',
            source: 'additional',
            category: 'integrated',
            year,
            month,
            day,
            targetYear: year,
            targetMonth: month,
            targetDay: day,
            weekdaySun0: dt.weekdaySun0,
            anchorLabelZh: dt.zhFull,
            anchorLabelPinyin: dt.pinyinFull,
            anchorLabelEn: dt.enFull,
            promptEn: `Before confirming dinner on ${dt.enFull}, read this phone number correctly (remember 1 is 幺 yāo):`,
            promptZh: `${dt.zhShort}去吃晚饭！手机号：${ph.displayGrouped}`,
            promptPinyin: `${dt.pinyinShort} qù chī wǎnfàn! Shǒujī hào: digit-by-digit`,
            hint: 'Every digit 1 in a phone number is read 幺 (yāo), not 一 (yī).',
            explanation: `${ph.displayGrouped} is read ${ph.spokenZh} (${ph.spokenPinyin}).`,
            options: phoneOpts,
            correctOptionId: 'c',
            answerZh: ph.spokenZh,
            answerPinyin: ph.spokenPinyin,
            answerEn: ph.displayGrouped,
          });
        } else if (variant === 1) {
          // Dialogue-to-Timeline verification (combining weekday + place + transport)
          const wrongDay = (dt.weekdaySun0 + 2) % 7;
          const wrongWkZh = WEEKDAY_ZH[wrongDay];
          const wrongWkPy = WEEKDAY_PY[wrongDay];
          tasks.push({
            id: `tt-${era}-${t}-tl-${key}`,
            era,
            taskKind: 'mixed-schedule',
            kindLabel: 'Timeline Check',
            lessonId: 'lesson-6',
            source: 'additional',
            category: 'integrated',
            year,
            month,
            day,
            targetYear: year,
            targetMonth: month,
            targetDay: day,
            weekdaySun0: dt.weekdaySun0,
            promptEn: 'Match the short message to the plan that gets ALL details right (day, place, and transport):',
            promptZh: `${dt.weekdayZh}我休息，想坐出租车去西安饭店吃晚饭。`,
            promptPinyin: `${dt.weekdayPinyin} wǒ xiūxi, xiǎng zuò chūzūchē qù Xī’ān Fàndiàn chī wǎnfàn.`,
            hint: 'Check the weekday, destination, and travel verb carefully.',
            explanation: `The message confirms ${dt.weekdayZh} (${dt.weekdayPinyin}), Xi’an Restaurant, and taking a taxi (坐出租车 zuò chūzūchē).`,
            options: shuffle([
              {
                id: 'c',
                zh: `${dt.weekdayZh} · 西安饭店 · 出租车`,
                pinyin: `${dt.weekdayPinyin} · Xī’ān Fàndiàn · chūzūchē`,
                en: `${dt.weekdayEn}, Xi’an Restaurant, taxi`,
              },
              {
                id: 'w1',
                zh: `${wrongWkZh} · 西安饭店 · 出租车`,
                pinyin: `${wrongWkPy} · Xī’ān Fàndiàn · chūzūchē`,
                en: `${WEEKDAY_EN[wrongDay]}, Xi’an Restaurant, taxi`,
              },
              {
                id: 'w2',
                zh: `${dt.weekdayZh} · 超市 · 买牛奶`,
                pinyin: `${dt.weekdayPinyin} · chāoshì · mǎi niúnǎi`,
                en: `${dt.weekdayEn}, supermarket, buy milk`,
              },
              ...(optCount === 4
                ? [
                    {
                      id: 'w3',
                      zh: `${dt.weekdayZh} · 在家 · 做饭`,
                      pinyin: `${dt.weekdayPinyin} · zài jiā · zuò fàn`,
                      en: `${dt.weekdayEn}, at home, cook`,
                    },
                  ]
                : []),
            ]),
            correctOptionId: 'c',
            answerZh: `${dt.weekdayZh}，坐出租车去西安饭店`,
            answerPinyin: `${dt.weekdayPinyin}, zuò chūzūchē qù Xī’ān Fàndiàn`,
            answerEn: `${dt.weekdayEn} at Xi’an Restaurant by taxi`,
          });
        } else {
          // Formal 日 vs Spoken 号 & Sunday synonym schedule matching (works for Lesson 5 too!)
          const mZh = intToZh(month);
          const dZh = intToZh(day);
          const formal = `${mZh.zh}月${dZh.zh}日`;
          const formalPy = `${mZh.pinyin} yuè ${dZh.pinyin} rì`;
          const spoken = `${mZh.zh}月${dZh.zh}号`;
          const spokenPy = `${mZh.pinyin} yuè ${dZh.pinyin} hào`;
          const rev = `${dZh.zh}号${mZh.zh}月`;
          const revPy = `${dZh.pinyin} hào ${mZh.pinyin} yuè`;
          const wrongMonth = ((month + 1) % 12) + 1;
          const wmZh = intToZh(wrongMonth);
          tasks.push({
            id: `tt-${era}-${t}-fmt-${key}`,
            era,
            taskKind: 'mixed-schedule',
            kindLabel: 'Written vs Spoken Date',
            lessonId: 'lesson-5',
            source: 'additional',
            category: 'application',
            year,
            month,
            day,
            targetYear: year,
            targetMonth: month,
            targetDay: day,
            weekdaySun0: dt.weekdaySun0,
            promptEn: `Your calendar card shows the written date below. Which spoken date matches the exact same day?`,
            promptZh: `写：${formal}，我要做饭。`,
            promptPinyin: `Xiě: ${formalPy}, wǒ yào zuò fàn.`,
            hint: 'Spoken dates replace 日 (rì) with 号 (hào), keeping Month before Day.',
            explanation: `Written ${formal} (${formalPy}) equals spoken ${spoken} (${spokenPy}).`,
            options: shuffle([
              { id: 'c', zh: spoken, pinyin: spokenPy, en: `${MONTH_EN[month]} ${day} (spoken)` },
              { id: 'w1', zh: rev, pinyin: revPy, en: 'Reversed day/month order' },
              {
                id: 'w2',
                zh: `${wmZh.zh}月${dZh.zh}号`,
                pinyin: `${wmZh.pinyin} yuè ${dZh.pinyin} hào`,
                en: `${MONTH_EN[wrongMonth]} ${day}`,
              },
              ...(optCount === 4
                ? [
                    {
                      id: 'w3',
                      zh: `${mZh.zh}号${dZh.zh}月`,
                      pinyin: `${mZh.pinyin} hào ${dZh.pinyin} yuè`,
                      en: 'Swapped units',
                    },
                  ]
                : []),
            ]),
            correctOptionId: 'c',
            answerZh: spoken,
            answerPinyin: spokenPy,
            answerEn: `${MONTH_EN[month]} ${day}`,
          });
        }
      } else if (t === 0 && era === 'past') {
        const yObj = yearToZh(year);
        const mObj = intToZh(month);
        const dObj = intToZh(day);
        tasks.push({
          id: `tt-${era}-${t}-wk-${key}`,
          era,
          taskKind: 'weekday',
          kindLabel: forceLeap ? 'Leap-Year Weekday' : 'Exact Weekday',
          lessonId: 'lesson-5',
          source: 'additional',
          category: forceLeap ? 'application' : 'reinforcement',
          year,
          month,
          day,
          targetYear: year,
          targetMonth: month,
          targetDay: day,
          weekdaySun0: dt.weekdaySun0,
          anchorLabelZh: dt.zhFull.split('，')[0],
          anchorLabelPinyin: dt.pinyinFull.split(',')[0],
          anchorLabelEn: `${MONTH_EN[month]} ${day}, ${year}`,
          promptEn: forceLeap
            ? `Leap-year checkpoint! Which exact day of the week is February 29, ${year}?`
            : `Travel back to ${MONTH_EN[month]} ${day}, ${year}. Which exact day of the week is it?`,
          promptZh: `${yObj.zh}${mObj.zh}月${dObj.zh}${dt.useFormalRi ? '日' : '号'}是星期几？`,
          promptPinyin: `${yObj.pinyin} ${mObj.pinyin} yuè ${dObj.pinyin} ${dt.useFormalRi ? 'rì' : 'hào'} shì xīngqī jǐ?`,
          hint: 'Sunday uses 日 (rì) or 天 (tiān). Monday–Saturday use 一 (yī) through 六 (liù).',
          explanation: `${MONTH_EN[month]} ${day}, ${year} is mathematically verified as ${dt.weekdayEn} (${dt.weekdayZh} · ${dt.weekdayPinyin}).`,
          options: makeWeekdayOptions(dt.weekdaySun0, optCount),
          correctOptionId: `wd-${dt.weekdaySun0}`,
          answerZh: dt.weekdayZh,
          answerPinyin: dt.weekdayPinyin,
          answerEn: dt.weekdayEn,
        });
      } else if (t === 1 && era === 'present') {
        const relDelta = Math.random() < 0.5 ? 1 : -1;
        const shifted = addDaysUtc(year, month, day, relDelta);
        const targetFmt = formatChineseDate(shifted.year, shifted.month, shifted.day, false, false);
        const anchorWord =
          relDelta === 1
            ? { zh: '明天', py: 'Míngtiān', en: 'tomorrow' }
            : { zh: '昨天', py: 'Zuótiān', en: 'yesterday' };
        const useScenario = scope !== 'lesson-5' && relDelta === 1;
        tasks.push({
          id: `tt-${era}-${t}-rel-${key}`,
          era,
          taskKind: 'relative-date',
          kindLabel: useScenario ? 'Plan Shift Inference' : 'Relative Date Shift',
          lessonId: useScenario ? 'lesson-6' : 'lesson-5',
          source: 'additional',
          category: useScenario ? 'integrated' : 'reworked',
          year,
          month,
          day,
          targetYear: shifted.year,
          targetMonth: shifted.month,
          targetDay: shifted.day,
          weekdaySun0: shifted.weekdaySun0,
          anchorLabelZh: `今天是${dt.zhShort}`,
          anchorLabelPinyin: `Jīntiān shì ${dt.pinyinShort}`,
          anchorLabelEn: `Today is ${dt.enFull}`,
          promptEn: useScenario
            ? `Your friend writes: “I’m going to the supermarket tomorrow.” If today is ${dt.enFull}, what weekday is that shopping trip?`
            : `If today is ${dt.enFull}, what exact weekday is ${anchorWord.en}?`,
          promptZh: useScenario
            ? `今天${dt.zhShort}（${dt.weekdayZh}）。明天我想去超市买牛奶！`
            : `今天${dt.zhShort}（${dt.weekdayZh}），${anchorWord.zh}星期几？`,
          promptPinyin: useScenario
            ? `Jīntiān ${dt.pinyinShort} (${dt.weekdayPinyin}). Míngtiān wǒ xiǎng qù chāoshì mǎi niúnǎi!`
            : `Jīntiān ${dt.pinyinShort} (${dt.weekdayPinyin}), ${anchorWord.py} xīngqī jǐ?`,
          hint: relDelta === 1 ? 'Shift forward by +1 calendar day.' : 'Shift backward by -1 calendar day.',
          explanation: `${anchorWord.en} is ${targetFmt.enFull}, which is ${targetFmt.weekdayZh} (${targetFmt.weekdayPinyin}).`,
          options: makeWeekdayOptions(shifted.weekdaySun0, optCount),
          correctOptionId: `wd-${shifted.weekdaySun0}`,
          answerZh: targetFmt.weekdayZh,
          answerPinyin: targetFmt.weekdayPinyin,
          answerEn: targetFmt.weekdayEn,
        });
      } else if (era === 'future' && t === 0) {
        const yOpts = shuffle([year, year - 1, year + 1]).map((yVal) => {
          const yz = yearToZh(yVal);
          return { id: `y-${yVal}`, zh: yz.zh, pinyin: yz.pinyin, en: String(yVal) };
        });
        const mPool = shuffle([month, ((month + 2) % 12) + 1, ((month + 5) % 12) + 1]);
        const mOpts = mPool.map((mVal) => {
          const mz = intToZh(mVal);
          return { id: `m-${mVal}`, zh: `${mz.zh}月`, pinyin: `${mz.pinyin} yuè`, en: MONTH_EN[mVal] };
        });
        const maxD = getDaysInMonth(year, month);
        const d1 = ((day + 3) % maxD) + 1;
        const d2 = ((day + 8) % maxD) + 1;
        const dSet = Array.from(new Set([day, d1, d2]));
        const dOpts = shuffle(dSet).map((dVal) => {
          const dz = intToZh(dVal);
          return { id: `d-${dVal}`, zh: `${dz.zh}日`, pinyin: `${dz.pinyin} rì`, en: `Day ${dVal}` };
        });
        const wOpts = makeWeekdayOptions(dt.weekdaySun0, 3);

        tasks.push({
          id: `tt-${era}-${t}-build-${key}`,
          era,
          taskKind: 'date-build',
          kindLabel: 'Temporal Dial Assembly',
          lessonId: 'lesson-5',
          source: 'additional',
          category: 'reworked',
          year,
          month,
          day,
          targetYear: year,
          targetMonth: month,
          targetDay: day,
          weekdaySun0: dt.weekdaySun0,
          promptEn:
            scope === 'lesson-5'
              ? `Lock the four Chinese dials for the cooking day on your note: ${dt.enFull}`
              : `Lock the four Chinese dials for your dinner plan at Xi’an Restaurant: ${dt.enFull}`,
          promptZh: '请调好年、月、日、星期。',
          promptPinyin: 'Qǐng tiáo hǎo nián, yuè, rì, xīngqī.',
          hint: 'Chinese dates always lock in order: Year → Month → Day → Weekday.',
          explanation: `Exact locked date: ${dt.zhFull} (${dt.pinyinFull}).`,
          buildTiles: {
            yearOptions: yOpts,
            monthOptions: mOpts,
            dayOptions: dOpts,
            weekdayOptions: wOpts,
            correctYearId: `y-${year}`,
            correctMonthId: `m-${month}`,
            correctDayId: `d-${day}`,
            correctWeekdayId: `wd-${dt.weekdaySun0}`,
          },
          answerZh: dt.zhFull,
          answerPinyin: dt.pinyinFull,
          answerEn: dt.enFull,
        });
      } else {
        const calDays = getDaysInMonth(year, month);
        const firstW = getWeekdaySun0(year, month, 1);
        // Context-driven calendar pin on shifted target!
        const useShiftPin = era === 'present' && day < calDays;
        const pinDay = useShiftPin ? day + 1 : day;
        const pinDt = formatChineseDate(year, month, pinDay, false, false);
        tasks.push({
          id: `tt-${era}-${t}-cal-${key}`,
          era,
          taskKind: 'calendar-pick',
          kindLabel: useShiftPin ? 'Tomorrow Calendar Pin' : 'Calendar Relic Pin',
          lessonId: 'lesson-5',
          source: 'additional',
          category: useShiftPin ? 'application' : 'reinforcement',
          year,
          month,
          day,
          targetYear: year,
          targetMonth: month,
          targetDay: pinDay,
          weekdaySun0: pinDt.weekdaySun0,
          promptEn: useShiftPin
            ? `Today is ${MONTH_EN[month]} ${day}. Your note says “明天我休息！” — pin the day you are off on the ${MONTH_EN[month]} ${year} calendar:`
            : `Pin the requested day on the ${MONTH_EN[month]} ${year} relic calendar:`,
          promptZh: useShiftPin
            ? `今天${dt.zhShort}，明天我休息！`
            : `请找：${pinDt.zhShort}`,
          promptPinyin: useShiftPin
            ? `Jīntiān ${dt.pinyinShort}, míngtiān wǒ xiūxi!`
            : `Qǐng zhǎo: ${pinDt.pinyinShort}`,
          hint: useShiftPin
            ? `Add +1 day to ${MONTH_EN[month]} ${day} → ${MONTH_EN[month]} ${pinDay} (${pinDt.weekdayEn}).`
            : `Look for ${MONTH_EN[month]} ${pinDay} (${pinDt.weekdayEn}).`,
          explanation: `${pinDt.zhShort} (${pinDt.pinyinShort}) is ${pinDt.enFull}.`,
          calendar: {
            year,
            month,
            targetDay: pinDay,
            firstWeekdaySun0: firstW,
            daysInMonth: calDays,
          },
          answerZh: pinDt.zhFull,
          answerPinyin: pinDt.pinyinFull,
          answerEn: pinDt.enFull,
        });
      }
    }
  }

  return tasks;
}

// ---------------------------------------------------------------------------
// C. Chinese Puzzle Master Generator (Role-coded woodblock rail + anchors)
// ---------------------------------------------------------------------------

interface RawPuzzleSpec {
  id: string;
  lessonId: 'lesson-5' | 'lesson-6';
  minDiff: TrainingDifficulty;
  english: string;
  structureLabel: string;
  endingPunctuation: string;
  orderExplanation: string;
  hint: string;
  isCompoundFusion?: boolean;
  puzzleKindLabel?: string;
  category?: 'reinforcement' | 'reworked' | 'application' | 'integrated';
  source?: 'original' | 'additional';
  mixedOnly?: boolean;
  chunks: Omit<PuzzleChunk, 'roleLabel'>[];
  distractors?: Omit<PuzzleChunk, 'roleLabel'>[];
  anchorIndex?: number;
}

const ROLE_LABELS = {
  time: 'Time',
  subject: 'Subject',
  modal: 'Modal',
  verb: 'Verb',
  place: 'Place',
  object: 'Object',
  adj: 'Adjective',
  particle: 'Particle',
} as const;

const PUZZLE_SPECS: RawPuzzleSpec[] = [
  // ---- Direct Reinforcement (6 textbook classics) ----
  {
    id: 'pm-l5-1',
    lessonId: 'lesson-5',
    minDiff: 'easy',
    source: 'original',
    category: 'reinforcement',
    puzzleKindLabel: 'Classic Syntax Rail',
    english: 'Today is Sunday, I am off.',
    structureLabel: 'Time → Weekday → Subject → Verb',
    endingPunctuation: '。',
    orderExplanation: 'Chinese sets the time frame first (今天星期日 (jīntiān xīngqīrì)), then states the action (我休息 (wǒ xiūxi)).',
    hint: 'Start with 今天 (jīntiān) and close with 休息 (xiūxi).',
    anchorIndex: 1,
    chunks: [
      { id: 'c1', zh: '今天', pinyin: 'jīntiān', en: 'today', role: 'time' },
      { id: 'c2', zh: '星期日，', pinyin: 'xīngqīrì,', en: 'Sunday,', role: 'time' },
      { id: 'c3', zh: '我', pinyin: 'wǒ', en: 'I', role: 'subject' },
      { id: 'c4', zh: '休息', pinyin: 'xiūxi', en: 'rest / am off', role: 'verb' },
    ],
  },
  {
    id: 'pm-l5-2',
    lessonId: 'lesson-5',
    minDiff: 'easy',
    source: 'original',
    category: 'reinforcement',
    puzzleKindLabel: 'Classic Syntax Rail',
    english: 'Do you know how to cook?',
    structureLabel: 'Subject → Modal → Verb-Object → 吗',
    endingPunctuation: '？',
    orderExplanation: 'Yes/no questions keep statement word order and lock 吗 (ma) at the very end.',
    hint: 'Place the question particle 吗 (ma) at the end.',
    anchorIndex: 1,
    chunks: [
      { id: 'c1', zh: '你', pinyin: 'nǐ', en: 'you', role: 'subject' },
      { id: 'c2', zh: '会', pinyin: 'huì', en: 'can', role: 'modal' },
      { id: 'c3', zh: '做饭', pinyin: 'zuò fàn', en: 'cook', role: 'verb' },
      { id: 'c4', zh: '吗', pinyin: 'ma', en: '(question)', role: 'particle' },
    ],
  },
  {
    id: 'pm-l5-3',
    lessonId: 'lesson-5',
    minDiff: 'standard',
    source: 'original',
    category: 'reinforcement',
    puzzleKindLabel: 'Classic Syntax Rail',
    english: 'On Sunday I also make dumplings.',
    structureLabel: 'Time → Subject → Adverb/Verb → Object',
    endingPunctuation: '。',
    orderExplanation: 'Time opens the sentence, and 也 (yě, also) stays tightly before the verb 做 (zuò).',
    hint: 'Put 星期天 (xīngqītiān) first and 饺子 (jiǎozi) last.',
    anchorIndex: 2,
    chunks: [
      { id: 'c1', zh: '星期天', pinyin: 'xīngqītiān', en: 'Sunday', role: 'time' },
      { id: 'c2', zh: '我', pinyin: 'wǒ', en: 'I', role: 'subject' },
      { id: 'c3', zh: '也', pinyin: 'yě', en: 'also', role: 'modal' },
      { id: 'c4', zh: '做', pinyin: 'zuò', en: 'make', role: 'verb' },
      { id: 'c5', zh: '饺子', pinyin: 'jiǎozi', en: 'dumplings', role: 'object' },
    ],
  },
  {
    id: 'pm-l6-1',
    lessonId: 'lesson-6',
    minDiff: 'easy',
    source: 'original',
    category: 'reinforcement',
    puzzleKindLabel: 'Classic Syntax Rail',
    english: 'What is your mobile phone number?',
    structureLabel: 'Subject (phone number) → 是 → 多少',
    endingPunctuation: '？',
    orderExplanation: 'Long multi-digit sequences always ask with 多少 (duōshao) at the end.',
    hint: 'Start with 你的 (nǐ de) and end with 多少 (duōshao).',
    anchorIndex: 2,
    chunks: [
      { id: 'c1', zh: '你的', pinyin: 'nǐ de', en: 'your', role: 'subject' },
      { id: 'c2', zh: '手机号', pinyin: 'shǒujī hào', en: 'mobile number', role: 'object' },
      { id: 'c3', zh: '是', pinyin: 'shì', en: 'is', role: 'verb' },
      { id: 'c4', zh: '多少', pinyin: 'duōshao', en: 'what number', role: 'particle' },
    ],
  },
  {
    id: 'pm-l6-2',
    lessonId: 'lesson-6',
    minDiff: 'standard',
    source: 'original',
    category: 'reinforcement',
    puzzleKindLabel: 'Classic Syntax Rail',
    english: 'Tomorrow I want to go to the supermarket to buy milk.',
    structureLabel: 'Time → Subject → 想 → 去 + Place → 买 + Object',
    endingPunctuation: '。',
    orderExplanation: 'In serial verb sentences, destination 去超市 (qù chāoshì) precedes the purpose action 买牛奶 (mǎi niúnǎi).',
    hint: 'Put 明天 (míngtiān) before 我想 (wǒ xiǎng), and 去超市 (qù chāoshì) before 买牛奶 (mǎi niúnǎi).',
    anchorIndex: 2,
    chunks: [
      { id: 'c1', zh: '明天', pinyin: 'míngtiān', en: 'tomorrow', role: 'time' },
      { id: 'c2', zh: '我', pinyin: 'wǒ', en: 'I', role: 'subject' },
      { id: 'c3', zh: '想', pinyin: 'xiǎng', en: 'want to', role: 'modal' },
      { id: 'c4', zh: '去超市', pinyin: 'qù chāoshì', en: 'go to supermarket', role: 'place' },
      { id: 'c5', zh: '买牛奶', pinyin: 'mǎi niúnǎi', en: 'buy milk', role: 'verb' },
    ],
  },
  {
    id: 'pm-l6-3',
    lessonId: 'lesson-6',
    minDiff: 'standard',
    source: 'original',
    category: 'reinforcement',
    puzzleKindLabel: 'Classic Syntax Rail',
    english: 'We take a taxi to go to Xi’an Restaurant.',
    structureLabel: 'Subject → 坐 + Transport → 去 + Place',
    endingPunctuation: '。',
    orderExplanation: 'Means of travel 坐出租车 (zuò chūzūchē) comes before the destination verb phrase 去西安饭店 (qù Xī’ān Fàndiàn).',
    hint: 'Put transport 坐出租车 (zuò chūzūchē) first, destination second.',
    anchorIndex: 1,
    chunks: [
      { id: 'c1', zh: '我们', pinyin: 'wǒmen', en: 'we', role: 'subject' },
      { id: 'c2', zh: '坐出租车', pinyin: 'zuò chūzūchē', en: 'take a taxi', role: 'verb' },
      { id: 'c3', zh: '去', pinyin: 'qù', en: 'go to', role: 'verb' },
      { id: 'c4', zh: '西安饭店', pinyin: 'Xī’ān Fàndiàn', en: 'Xi’an Restaurant', role: 'place' },
    ],
  },

  // ---- Reworked Curriculum Sentences (6 fresh combinations) ----
  {
    id: 'pm-l5-rw-1',
    lessonId: 'lesson-5',
    minDiff: 'standard',
    source: 'additional',
    category: 'reworked',
    puzzleKindLabel: 'Reworked Syntax Rail',
    english: 'Does Wang Yixue not know how to make dumplings?',
    structureLabel: 'Subject → 不会 → Verb → Object → 吗',
    endingPunctuation: '？',
    orderExplanation: 'Negate 会 (huì) directly with 不 (bù → bú), keeping 吗 (ma) anchored at the very end.',
    hint: 'Keep 不会 (bú huì) together right after 王一雪 (Wáng Yīxuě).',
    anchorIndex: 1,
    chunks: [
      { id: 'c1', zh: '王一雪', pinyin: 'Wáng Yīxuě', en: 'Wang Yixue', role: 'subject' },
      { id: 'c2', zh: '不会', pinyin: 'bú huì', en: 'cannot / does not know how', role: 'modal' },
      { id: 'c3', zh: '做', pinyin: 'zuò', en: 'make', role: 'verb' },
      { id: 'c4', zh: '饺子', pinyin: 'jiǎozi', en: 'dumplings', role: 'object' },
      { id: 'c5', zh: '吗', pinyin: 'ma', en: '(question)', role: 'particle' },
    ],
  },
  {
    id: 'pm-l5-rw-2',
    lessonId: 'lesson-5',
    minDiff: 'easy',
    source: 'additional',
    category: 'reworked',
    puzzleKindLabel: 'Reworked Syntax Rail',
    english: 'Liu Ming also works on Saturday.',
    structureLabel: 'Subject → Time → 也 → Verb',
    endingPunctuation: '。',
    orderExplanation: 'Time words like 星期六 (xīngqīliù) can follow the subject, and 也 (yě) always goes right before 上班 (shàngbān).',
    hint: 'Place 也 (yě) directly before 上班 (shàngbān).',
    anchorIndex: 2,
    chunks: [
      { id: 'c1', zh: '刘明', pinyin: 'Liú Míng', en: 'Liu Ming', role: 'subject' },
      { id: 'c2', zh: '星期六', pinyin: 'xīngqīliù', en: 'Saturday', role: 'time' },
      { id: 'c3', zh: '也', pinyin: 'yě', en: 'also', role: 'modal' },
      { id: 'c4', zh: '上班', pinyin: 'shàngbān', en: 'go to work', role: 'verb' },
    ],
  },
  {
    id: 'pm-l5-rw-3',
    lessonId: 'lesson-5',
    minDiff: 'easy',
    source: 'additional',
    category: 'reworked',
    puzzleKindLabel: 'Reworked Syntax Rail',
    english: 'Your new computer looks really nice!',
    structureLabel: 'Modifier + Noun → 真 + Adjective',
    endingPunctuation: '！',
    orderExplanation: '真 (zhēn, really) sits directly before the adjective 好看 (hǎokàn) without needing 是 (shì).',
    hint: 'Start with 你的 (nǐ de) and finish with 真好看 (zhēn hǎokàn).',
    anchorIndex: 1,
    chunks: [
      { id: 'c1', zh: '你的', pinyin: 'nǐ de', en: 'your', role: 'subject' },
      { id: 'c2', zh: '新电脑', pinyin: 'xīn diànnǎo', en: 'new computer', role: 'object' },
      { id: 'c3', zh: '真', pinyin: 'zhēn', en: 'really', role: 'modal' },
      { id: 'c4', zh: '好看', pinyin: 'hǎokàn', en: 'good-looking', role: 'adj' },
    ],
  },
  {
    id: 'pm-l6-rw-1',
    lessonId: 'lesson-6',
    minDiff: 'standard',
    source: 'additional',
    category: 'reworked',
    puzzleKindLabel: 'Reworked Syntax Rail',
    english: 'Tomorrow I do not want to go to the supermarket.',
    structureLabel: 'Time → Subject → 不想 → 去 + Place',
    endingPunctuation: '。',
    orderExplanation: 'To decline a plan politely, place 不 (bù) immediately before 想 (xiǎng): 不想去超市 (bù xiǎng qù chāoshì).',
    hint: 'Set 明天 (míngtiān) first, then 不想 (bù xiǎng) before 去超市 (qù chāoshì).',
    anchorIndex: 2,
    chunks: [
      { id: 'c1', zh: '明天', pinyin: 'míngtiān', en: 'tomorrow', role: 'time' },
      { id: 'c2', zh: '我', pinyin: 'wǒ', en: 'I', role: 'subject' },
      { id: 'c3', zh: '不想', pinyin: 'bù xiǎng', en: 'do not want', role: 'modal' },
      { id: 'c4', zh: '去', pinyin: 'qù', en: 'go to', role: 'verb' },
      { id: 'c5', zh: '超市', pinyin: 'chāoshì', en: 'supermarket', role: 'place' },
    ],
  },
  {
    id: 'pm-l6-rw-2',
    lessonId: 'lesson-6',
    minDiff: 'standard',
    source: 'additional',
    category: 'reworked',
    puzzleKindLabel: 'Reworked Syntax Rail',
    english: 'How are they going to Xi’an Restaurant?',
    structureLabel: 'Subject → 怎么 → 去 + Place',
    endingPunctuation: '？',
    orderExplanation: '怎么 (zěnme, how) always stands right before the action verb 去 (qù) to ask about transport or method.',
    hint: 'Put 怎么 (zěnme) immediately before 去 (qù).',
    anchorIndex: 1,
    chunks: [
      { id: 'c1', zh: '他们', pinyin: 'tāmen', en: 'they', role: 'subject' },
      { id: 'c2', zh: '怎么', pinyin: 'zěnme', en: 'how', role: 'modal' },
      { id: 'c3', zh: '去', pinyin: 'qù', en: 'go to', role: 'verb' },
      { id: 'c4', zh: '西安饭店', pinyin: 'Xī’ān Fàndiàn', en: 'Xi’an Restaurant', role: 'place' },
    ],
  },
  {
    id: 'pm-l6-rw-3',
    lessonId: 'lesson-6',
    minDiff: 'challenge',
    source: 'additional',
    category: 'reworked',
    puzzleKindLabel: 'Reworked Syntax Rail',
    english: 'I want to buy some things, and I also want to eat steamed buns.',
    structureLabel: 'Subject → 想买 → Object → 也想吃 → Object',
    endingPunctuation: '。',
    orderExplanation: 'When linking two wishes, 也 (yě, also) slides directly before the second 想 (xiǎng).',
    hint: 'Put 想买 (xiǎng mǎi) before 也想吃 (yě xiǎng chī).',
    chunks: [
      { id: 'c1', zh: '我', pinyin: 'wǒ', en: 'I', role: 'subject' },
      { id: 'c2', zh: '想买', pinyin: 'xiǎng mǎi', en: 'want to buy', role: 'verb' },
      { id: 'c3', zh: '一些东西，', pinyin: 'yìxiē dōngxi,', en: 'some things,', role: 'object' },
      { id: 'c4', zh: '也想', pinyin: 'yě xiǎng', en: 'also want', role: 'modal' },
      { id: 'c5', zh: '吃包子', pinyin: 'chī bāozi', en: 'eat steamed buns', role: 'verb' },
    ],
  },

  // ---- Dialogue-Turn Sequencing Puzzles (6 mini-conversations) ----
  {
    id: 'pm-l5-dlg-1',
    lessonId: 'lesson-5',
    minDiff: 'standard',
    source: 'additional',
    category: 'application',
    puzzleKindLabel: 'Dialogue Sequence Rail',
    english: 'Order this 4-turn chat about what day it is and resting:',
    structureLabel: 'Greeting / Ask Date → Reply Date → Follow-up → Answer',
    endingPunctuation: '',
    orderExplanation: 'A natural check-in asks the date first, confirms the weekday, then follows up with whether someone works or rests.',
    hint: 'Open with the question 今天星期几？ (Jīntiān xīngqī jǐ?).',
    anchorIndex: 0,
    chunks: [
      { id: 'c1', zh: '今天星期几？', pinyin: 'Jīntiān xīngqī jǐ?', en: 'What day is today?', role: 'time' },
      { id: 'c2', zh: '今天星期日。', pinyin: 'Jīntiān xīngqīrì.', en: 'Today is Sunday.', role: 'time' },
      { id: 'c3', zh: '你今天上班吗？', pinyin: 'Nǐ jīntiān shàngbān ma?', en: 'Do you work today?', role: 'verb' },
      { id: 'c4', zh: '不上班，我休息！', pinyin: 'Bú shàngbān, wǒ xiūxi!', en: 'Not working, I’m off!', role: 'verb' },
    ],
  },
  {
    id: 'pm-l5-dlg-2',
    lessonId: 'lesson-5',
    minDiff: 'standard',
    source: 'additional',
    category: 'application',
    puzzleKindLabel: 'Dialogue Sequence Rail',
    english: 'Order this 4-turn chat about cooking dumplings and noodles:',
    structureLabel: 'Ask Skill → Answer → Ask More → Clarify',
    endingPunctuation: '',
    orderExplanation: 'Ask the general skill 会做饭吗 (huì zuò fàn ma) first, answer, ask about a specific food, then reply with 也 (yě).',
    hint: 'Begin with 你会做饭吗？ (Nǐ huì zuò fàn ma?).',
    anchorIndex: 0,
    chunks: [
      { id: 'c1', zh: '你会做饭吗？', pinyin: 'Nǐ huì zuò fàn ma?', en: 'Can you cook?', role: 'verb' },
      { id: 'c2', zh: '我会做面条儿。', pinyin: 'Wǒ huì zuò miàntiáor.', en: 'I can make noodles.', role: 'object' },
      { id: 'c3', zh: '你会做饺子吗？', pinyin: 'Nǐ huì zuò jiǎozi ma?', en: 'Can you make dumplings?', role: 'object' },
      { id: 'c4', zh: '不会，我会做菜。', pinyin: 'Bú huì, wǒ huì zuò cài.', en: 'No, I can cook dishes.', role: 'verb' },
    ],
  },
  {
    id: 'pm-l5-dlg-3',
    lessonId: 'lesson-5',
    minDiff: 'easy',
    source: 'additional',
    category: 'application',
    puzzleKindLabel: 'Dialogue Sequence Rail',
    english: 'Order this 4-turn compliment chat about a new computer:',
    structureLabel: 'Identify → Confirm → Compliment → Agree',
    endingPunctuation: '',
    orderExplanation: 'Identify the object first, confirm with 是的 (shì de), compliment with 真好看 (zhēn hǎokàn), then agree with 我也很喜欢它 (wǒ yě hěn xǐhuan tā).',
    hint: 'Look for 它 (tā) — it can only appear after 电脑 (diànnǎo) is named.',
    anchorIndex: 0,
    chunks: [
      { id: 'c1', zh: '这是你的新电脑吗？', pinyin: 'Zhè shì nǐ de xīn diànnǎo ma?', en: 'Is this your new computer?', role: 'subject' },
      { id: 'c2', zh: '是的，是我的。', pinyin: 'Shì de, shì wǒ de.', en: 'Yes, it’s mine.', role: 'verb' },
      { id: 'c3', zh: '真好看！', pinyin: 'Zhēn hǎokàn!', en: 'Really nice!', role: 'adj' },
      { id: 'c4', zh: '我也很喜欢它！', pinyin: 'Wǒ yě hěn xǐhuan tā!', en: 'I really like it too!', role: 'adj' },
    ],
  },
  {
    id: 'pm-l6-dlg-1',
    lessonId: 'lesson-6',
    minDiff: 'standard',
    source: 'additional',
    category: 'application',
    puzzleKindLabel: 'Dialogue Sequence Rail',
    english: 'Order this 4-turn supermarket invitation chat:',
    structureLabel: 'Ask Destination → Answer → Ask Item → Answer',
    endingPunctuation: '',
    orderExplanation: 'First ask 去哪儿 (qù nǎr), name 超市 (chāoshì), ask 买什么 (mǎi shénme), then specify 牛奶 (niúnǎi).',
    hint: 'Start with 明天你去哪儿？ (Míngtiān nǐ qù nǎr?).',
    anchorIndex: 0,
    chunks: [
      { id: 'c1', zh: '明天你去哪儿？', pinyin: 'Míngtiān nǐ qù nǎr?', en: 'Where are you going tomorrow?', role: 'place' },
      { id: 'c2', zh: '我想去超市。', pinyin: 'Wǒ xiǎng qù chāoshì.', en: 'I want to go to the supermarket.', role: 'place' },
      { id: 'c3', zh: '你想买什么？', pinyin: 'Nǐ xiǎng mǎi shénme?', en: 'What do you want to buy?', role: 'object' },
      { id: 'c4', zh: '我想买一些牛奶。', pinyin: 'Wǒ xiǎng mǎi yìxiē niúnǎi.', en: 'I want to buy some milk.', role: 'object' },
    ],
  },
  {
    id: 'pm-l6-dlg-2',
    lessonId: 'lesson-6',
    minDiff: 'standard',
    source: 'additional',
    category: 'application',
    puzzleKindLabel: 'Dialogue Sequence Rail',
    english: 'Order this 4-turn dinner & taxi planning chat:',
    structureLabel: 'Suggest Food → Contrast Preference → Ask How → Answer Transport',
    endingPunctuation: '',
    orderExplanation: 'Suggest eating 包子 (bāozi), state preference for 米饭 (mǐfàn), ask 怎么去 (zěnme qù), and answer 坐出租车去 (zuò chūzūchē qù).',
    hint: 'Put the transport answer 坐出租车去。 (Zuò chūzūchē qù.) last.',
    anchorIndex: 0,
    chunks: [
      { id: 'c1', zh: '那边的包子非常好吃！', pinyin: 'Nàbiān de bāozi fēicháng hǎochī!', en: 'The buns there are delicious!', role: 'adj' },
      { id: 'c2', zh: '我想吃米饭，不想吃包子。', pinyin: 'Wǒ xiǎng chī mǐfàn, bù xiǎng chī bāozi.', en: 'I want rice, not buns.', role: 'object' },
      { id: 'c3', zh: '好，我们怎么去？', pinyin: 'Hǎo, wǒmen zěnme qù?', en: 'Okay, how do we go?', role: 'modal' },
      { id: 'c4', zh: '坐出租车去！', pinyin: 'Zuò chūzūchē qù!', en: 'Let’s take a taxi!', role: 'verb' },
    ],
  },
  {
    id: 'pm-mix-dlg-1',
    lessonId: 'lesson-6',
    mixedOnly: true,
    minDiff: 'challenge',
    source: 'additional',
    category: 'integrated',
    puzzleKindLabel: 'Integrated L5 + L6 Dialogue',
    english: 'Order this 4-turn L5+L6 chat linking work, dinner, and phone number:',
    structureLabel: 'Off Work (L5) → Dinner Plan (L6) → Ask Number (L6) → Reply with 幺 (L6)',
    endingPunctuation: '',
    orderExplanation: 'It opens with today’s work status (L5), sets the dinner plan (L6), asks for the mobile number, and gives it with 幺 (yāo).',
    hint: 'Start with 今天下班了 (Jīntiān xiàbān le) and end with the phone number.',
    chunks: [
      { id: 'c1', zh: '今天下班了，你想去西安饭店吗？', pinyin: 'Jīntiān xiàbān le, nǐ xiǎng qù Xī’ān Fàndiàn ma?', en: 'Off work today — want to go to Xi’an Restaurant?', role: 'time' },
      { id: 'c2', zh: '想！我们星期日去吃晚饭。', pinyin: 'Xiǎng! Wǒmen xīngqīrì qù chī wǎnfàn.', en: 'Yes! Let’s go Sunday for dinner.', role: 'time' },
      { id: 'c3', zh: '你的手机号是多少？', pinyin: 'Nǐ de shǒujī hào shì duōshao?', en: 'What is your phone number?', role: 'object' },
      { id: 'c4', zh: '139-0107-4821，坐出租车再见！', pinyin: 'Yāo sān jiǔ, líng yāo líng qī, sì bā èr yāo, zuò chūzūchē zàijiàn!', en: '139-0107-4821, see you by taxi!', role: 'particle' },
    ],
  },

  // ---- Compound-Fusion & Integrated L5+L6 Rails (6 puzzles) ----
  {
    id: 'pm-l5-4',
    lessonId: 'lesson-5',
    minDiff: 'challenge',
    source: 'original',
    category: 'reinforcement',
    puzzleKindLabel: 'Compound Fusion Rail',
    english: 'Is this your new computer?',
    structureLabel: 'Subject → Verb → Modifier + Compound Noun → 吗',
    endingPunctuation: '？',
    orderExplanation: 'Notice the split compound 电脑 (diàn + nǎo, computer) sitting after 新 (xīn, new).',
    hint: 'Fuse 电 (diàn) + 脑 (nǎo) in that order before 吗 (ma).',
    isCompoundFusion: true,
    chunks: [
      { id: 'c1', zh: '这是', pinyin: 'zhè shì', en: 'this is', role: 'subject' },
      { id: 'c2', zh: '你的', pinyin: 'nǐ de', en: 'your', role: 'subject' },
      { id: 'c3', zh: '新', pinyin: 'xīn', en: 'new', role: 'adj' },
      { id: 'c4', zh: '电', pinyin: 'diàn', en: 'electric', role: 'object' },
      { id: 'c5', zh: '脑', pinyin: 'nǎo', en: 'brain', role: 'object' },
      { id: 'c6', zh: '吗', pinyin: 'ma', en: '(question)', role: 'particle' },
    ],
  },
  {
    id: 'pm-l5-fx-1',
    lessonId: 'lesson-5',
    minDiff: 'standard',
    source: 'additional',
    category: 'application',
    puzzleKindLabel: 'Compound Fusion Rail',
    english: 'I do not know how to make noodles.',
    structureLabel: 'Subject → 不会 → 做 + Compound (面+条儿)',
    endingPunctuation: '。',
    orderExplanation: 'Fuse 面 (miàn, flour/dough) + 条儿 (tiáor, strips) to build 面条儿 (miàntiáor, noodles).',
    hint: 'Keep 不会 (bú huì) before 做 (zuò), then fuse 面 (miàn) + 条儿 (tiáor).',
    isCompoundFusion: true,
    chunks: [
      { id: 'c1', zh: '我', pinyin: 'wǒ', en: 'I', role: 'subject' },
      { id: 'c2', zh: '不会', pinyin: 'bú huì', en: 'cannot', role: 'modal' },
      { id: 'c3', zh: '做', pinyin: 'zuò', en: 'make', role: 'verb' },
      { id: 'c4', zh: '面', pinyin: 'miàn', en: 'dough / noodle', role: 'object' },
      { id: 'c5', zh: '条儿', pinyin: 'tiáor', en: 'strips', role: 'object' },
    ],
  },
  {
    id: 'pm-l6-4',
    lessonId: 'lesson-6',
    minDiff: 'challenge',
    source: 'original',
    category: 'reinforcement',
    puzzleKindLabel: 'Compound Fusion Rail',
    english: 'The steamed buns over there are extremely delicious.',
    structureLabel: 'Location + 的 + Food → 非常 + Adjective',
    endingPunctuation: '。',
    orderExplanation: 'Fuse 包 (bāo) + 子 (zi) after 那边的 (nàbiān de), then lock 非常 (fēicháng) right before 好吃 (hǎochī).',
    hint: '那边的 (nàbiān de) modifies 包子 (bāozi); 非常 (fēicháng) intensifies 好吃 (hǎochī).',
    isCompoundFusion: true,
    chunks: [
      { id: 'c1', zh: '那边的', pinyin: 'nàbiān de', en: 'over there’s', role: 'place' },
      { id: 'c2', zh: '包', pinyin: 'bāo', en: 'wrap/bun', role: 'object' },
      { id: 'c3', zh: '子', pinyin: 'zi', en: '(noun suffix)', role: 'object' },
      { id: 'c4', zh: '非常', pinyin: 'fēicháng', en: 'extremely', role: 'modal' },
      { id: 'c5', zh: '好吃', pinyin: 'hǎochī', en: 'delicious', role: 'adj' },
    ],
  },
  {
    id: 'pm-l6-fx-1',
    lessonId: 'lesson-6',
    minDiff: 'challenge',
    source: 'additional',
    category: 'application',
    puzzleKindLabel: 'Compound Fusion Rail',
    english: 'They take a taxi to the restaurant.',
    structureLabel: 'Subject → 坐 + Compound (出+租+车) → 去 + Place',
    endingPunctuation: '。',
    orderExplanation: 'Fuse 出 (chū, go out) + 租 (zū, rent) + 车 (chē, vehicle) into 出租车 (chūzūchē, taxi) after 坐 (zuò).',
    hint: 'Build 出 (chū) + 租 (zū) + 车 (chē) right after 坐 (zuò).',
    isCompoundFusion: true,
    chunks: [
      { id: 'c1', zh: '他们', pinyin: 'tāmen', en: 'they', role: 'subject' },
      { id: 'c2', zh: '坐', pinyin: 'zuò', en: 'take', role: 'verb' },
      { id: 'c3', zh: '出', pinyin: 'chū', en: 'out', role: 'object' },
      { id: 'c4', zh: '租', pinyin: 'zū', en: 'rent', role: 'object' },
      { id: 'c5', zh: '车', pinyin: 'chē', en: 'car', role: 'object' },
      { id: 'c6', zh: '去西安饭店', pinyin: 'qù Xī’ān Fàndiàn', en: 'go to Xi’an Restaurant', role: 'place' },
    ],
  },
  {
    id: 'pm-mix-fx-1',
    lessonId: 'lesson-6',
    mixedOnly: true,
    minDiff: 'challenge',
    source: 'additional',
    category: 'integrated',
    puzzleKindLabel: 'Integrated L5 + L6 Fusion',
    english: 'On Sunday I want to buy some milk.',
    structureLabel: 'Weekday (L5) → Subject → 想买 → 一些 → Compound (牛+奶)',
    endingPunctuation: '。',
    orderExplanation: 'Combines the Lesson 5 weekday frame 星期日 (xīngqīrì) with the Lesson 6 wish 想买一些牛奶 (xiǎng mǎi yìxiē niúnǎi) and fuses 牛 (niú) + 奶 (nǎi).',
    hint: 'Open with 星期日 (xīngqīrì) and fuse 牛 (niú) + 奶 (nǎi) at the end.',
    isCompoundFusion: true,
    chunks: [
      { id: 'c1', zh: '星期日', pinyin: 'xīngqīrì', en: 'Sunday', role: 'time' },
      { id: 'c2', zh: '我', pinyin: 'wǒ', en: 'I', role: 'subject' },
      { id: 'c3', zh: '想买', pinyin: 'xiǎng mǎi', en: 'want to buy', role: 'verb' },
      { id: 'c4', zh: '一些', pinyin: 'yìxiē', en: 'some', role: 'modal' },
      { id: 'c5', zh: '牛', pinyin: 'niú', en: 'cow', role: 'object' },
      { id: 'c6', zh: '奶', pinyin: 'nǎi', en: 'milk', role: 'object' },
    ],
  },
  {
    id: 'pm-mix-1',
    lessonId: 'lesson-6',
    mixedOnly: true,
    minDiff: 'challenge',
    source: 'additional',
    category: 'integrated',
    puzzleKindLabel: 'Integrated L5 + L6 Rail',
    english: 'Tomorrow is Saturday; I do not want to cook, I want to go to Xi’an Restaurant to eat steamed buns.',
    structureLabel: 'Time (L5) → Negated Skill/Wish (L5+L6) → Place (L6) → Purpose (L6)',
    endingPunctuation: '。',
    orderExplanation: 'Links a Lesson 5 weekend frame 明天星期六 (míngtiān xīngqīliù) and cooking 做饭 (zuò fàn) with a Lesson 6 restaurant outing 去西安饭店吃包子 (qù Xī’ān Fàndiàn chī bāozi).',
    hint: 'Set 明天星期六， (míngtiān xīngqīliù,) first and 吃包子 (chī bāozi) last.',
    chunks: [
      { id: 'c1', zh: '明天星期六，', pinyin: 'míngtiān xīngqīliù,', en: 'Tomorrow is Saturday,', role: 'time' },
      { id: 'c2', zh: '我不想', pinyin: 'wǒ bù xiǎng', en: 'I don’t want', role: 'modal' },
      { id: 'c3', zh: '做饭，', pinyin: 'zuò fàn,', en: 'to cook,', role: 'verb' },
      { id: 'c4', zh: '想去', pinyin: 'xiǎng qù', en: 'want to go to', role: 'verb' },
      { id: 'c5', zh: '西安饭店', pinyin: 'Xī’ān Fàndiàn', en: 'Xi’an Restaurant', role: 'place' },
      { id: 'c6', zh: '吃包子', pinyin: 'chī bāozi', en: 'eat steamed buns', role: 'object' },
    ],
  },
];

export function generatePuzzleMasterSet(
  scope: TrainingScope,
  difficulty: TrainingDifficulty
): PuzzleMasterItem[] {
  const allowed = new Set(lessonsForScope(scope));
  let candidates = PUZZLE_SPECS.filter(
    (p) => allowed.has(p.lessonId) && (scope === 'mixed' || !p.mixedOnly)
  );

  if (difficulty === 'easy') {
    candidates = candidates.filter((p) => p.minDiff !== 'challenge');
  }

  // Build a balanced set across categories so students don't get 5 of the same style
  const pickByCat = (cat: RawPuzzleSpec['category']) =>
    shuffle(candidates.filter((p) => p.category === cat));

  const targetCount = difficulty === 'easy' ? 5 : 6;
  const ordered: RawPuzzleSpec[] = [];
  const usedIds = new Set<string>();
  const addFrom = (arr: RawPuzzleSpec[], limit: number) => {
    let added = 0;
    for (const item of arr) {
      if (ordered.length >= targetCount || added >= limit) break;
      if (!usedIds.has(item.id)) {
        ordered.push(item);
        usedIds.add(item.id);
        added++;
      }
    }
  };

  if (scope === 'mixed') {
    addFrom(pickByCat('integrated'), 2);
    addFrom(pickByCat('application'), 2);
    addFrom(pickByCat('reworked'), 1);
    addFrom(pickByCat('reinforcement'), 1);
  } else {
    addFrom(pickByCat('application'), 2);
    addFrom(pickByCat('reworked'), 2);
    addFrom(pickByCat('reinforcement'), 2);
  }
  addFrom(shuffle(candidates), targetCount);

  return shuffle(ordered).map((spec) => {
    const withRoles: PuzzleChunk[] = spec.chunks.map((c, idx) => ({
      ...c,
      roleLabel: ROLE_LABELS[c.role],
      isLocked:
        difficulty !== 'challenge' && spec.anchorIndex === idx,
    }));

    return {
      id: spec.id,
      lessonId: spec.lessonId,
      source: spec.source ?? 'original',
      category: spec.category,
      puzzleKindLabel:
        spec.puzzleKindLabel ??
        (spec.isCompoundFusion ? 'Compound Fusion Rail' : 'Syntax Woodblock Rail'),
      difficulty,
      english: spec.english,
      structureLabel: spec.structureLabel,
      chunks: withRoles,
      correctOrder: withRoles.map((c) => c.id),
      endingPunctuation: spec.endingPunctuation,
      orderExplanation: spec.orderExplanation,
      hint: spec.hint,
      answerZh: `${withRoles.map((c) => c.zh).join('')}${spec.endingPunctuation}`,
      answerPinyin: withRoles.map((c) => c.pinyin).join(' '),
      isCompoundFusion: spec.isCompoundFusion,
    };
  });
}

// ---------------------------------------------------------------------------
// D. Mystery Box Cabinet Generator
// ---------------------------------------------------------------------------

const BOX_STYLES: {
  visual: MysteryBoxVisual;
  titleZh: string;
  titlePinyin: string;
  titleEn: string;
  curioZh: string;
  curioPinyin: string;
  curioEn: string;
}[] = [
  { visual: 'brocade-pouch', titleZh: '锦囊', titlePinyin: 'Jǐnnáng', titleEn: 'Brocade Pouch', curioZh: '福印', curioPinyin: 'Fú yìn', curioEn: 'Fortune Seal' },
  { visual: 'jade-box', titleZh: '玉匣', titlePinyin: 'Yù xiá', titleEn: 'Carved Jade Box', curioZh: '玉佩', curioPinyin: 'Yùpèi', curioEn: 'Jade Pendant' },
  { visual: 'crimson-chest', titleZh: '朱漆箱', titlePinyin: 'Zhūqī xiāng', titleEn: 'Crimson Lacquer Chest', curioZh: '灯符', curioPinyin: 'Dēng fú', curioEn: 'Lantern Charm' },
  { visual: 'bamboo-tube', titleZh: '竹筒', titlePinyin: 'Zhútǒng', titleEn: 'Bamboo Scroll Tube', curioZh: '书卷', curioPinyin: 'Shūjuàn', curioEn: 'Mini Scroll' },
  { visual: 'porcelain-jar', titleZh: '青花罐', titlePinyin: 'Qīnghuā guàn', titleEn: 'Porcelain Jar', curioZh: '茶盏', curioPinyin: 'Cházhǎn', curioEn: 'Porcelain Cup' },
  { visual: 'brass-coffer', titleZh: '铜盒', titlePinyin: 'Tóng hé', titleEn: 'Brass Seal Coffer', curioZh: '古币', curioPinyin: 'Gǔbì', curioEn: 'Antique Coin' },
];

export function generateMysteryBoxSet(
  scope: TrainingScope,
  difficulty: TrainingDifficulty,
  includeExtras = false
): MysteryBoxItem[] {
  const pool = getCanonicalVocabPool(scope, includeExtras);
  const allowed = lessonsForScope(scope);
  const allowedSet = new Set(allowed);
  const boxCount = difficulty === 'easy' ? 4 : 6;
  const kindOrder = shuffle<MysteryBoxKind>([
    'vocabulary',
    'grammar',
    'listening',
    'sentence-completion',
    'reading',
    'dialogue-response',
  ]).slice(0, boxCount);

  // ---- Multi-clue Object & Concept Riddles ----
  const vocabRiddlesAll: {
    id: string;
    lessonId: 'lesson-5' | 'lesson-6';
    source: 'original' | 'additional';
    category: 'reinforcement' | 'reworked' | 'application';
    promptEn: string;
    audioZh: string;
    correct: TrainingOption;
    distractors: TrainingOption[];
    hint: string;
    explanation: string;
  }[] = [
    {
      id: 'rid-l5-1',
      lessonId: 'lesson-5',
      source: 'additional',
      category: 'application',
      promptEn: 'Riddle: It sits on a desk, it is new, and friends say it looks 真好看 (zhēn hǎokàn). What is it?',
      audioZh: '电脑',
      correct: { id: 'c', zh: '电脑', pinyin: 'diànnǎo', en: 'computer' },
      distractors: [
        { id: 'w1', zh: '饺子', pinyin: 'jiǎozi', en: 'dumplings' },
        { id: 'w2', zh: '星期日', pinyin: 'xīngqīrì', en: 'Sunday' },
        { id: 'w3', zh: '面条儿', pinyin: 'miàntiáor', en: 'noodles' },
      ],
      hint: 'It combines 电 (diàn, electric) and 脑 (nǎo, brain).',
      explanation: '电脑 (diànnǎo) means computer — the shiny new item praised in Lesson 5.',
    },
    {
      id: 'rid-l5-2',
      lessonId: 'lesson-5',
      source: 'additional',
      category: 'application',
      promptEn: 'Riddle: It is a Chinese food you make with 会做 (huì zuò), and it is NOT long strips of noodles. What is it?',
      audioZh: '饺子',
      correct: { id: 'c', zh: '饺子', pinyin: 'jiǎozi', en: 'dumplings' },
      distractors: [
        { id: 'w1', zh: '面条儿', pinyin: 'miàntiáor', en: 'noodles' },
        { id: 'w2', zh: '电脑', pinyin: 'diànnǎo', en: 'computer' },
        { id: 'w3', zh: '休息', pinyin: 'xiūxi', en: 'rest' },
      ],
      hint: 'Ends with the noun suffix 子 (zi).',
      explanation: '饺子 (jiǎozi) means dumplings — a classic Lesson 5 dish!',
    },
    {
      id: 'rid-l5-3',
      lessonId: 'lesson-5',
      source: 'additional',
      category: 'reworked',
      promptEn: 'Riddle: You do this on Sunday when you are NOT at work (不上班 (bú shàngbān)). What word fits?',
      audioZh: '休息',
      correct: { id: 'c', zh: '休息', pinyin: 'xiūxi', en: 'rest / day off' },
      distractors: [
        { id: 'w1', zh: '上班', pinyin: 'shàngbān', en: 'go to work' },
        { id: 'w2', zh: '做饭', pinyin: 'zuò fàn', en: 'cook' },
        { id: 'w3', zh: '好看', pinyin: 'hǎokàn', en: 'good-looking' },
      ],
      hint: 'Means relaxing or taking a break.',
      explanation: '休息 (xiūxi) means to rest or be off work.',
    },
    {
      id: 'rid-l6-1',
      lessonId: 'lesson-6',
      source: 'additional',
      category: 'application',
      promptEn: 'Riddle: It has three characters, starts with 出 (chū), and you ride it with 坐 (zuò) to reach a restaurant.',
      audioZh: '出租车',
      correct: { id: 'c', zh: '出租车', pinyin: 'chūzūchē', en: 'taxi' },
      distractors: [
        { id: 'w1', zh: '超市', pinyin: 'chāoshì', en: 'supermarket' },
        { id: 'w2', zh: '手机', pinyin: 'shǒujī', en: 'mobile phone' },
        { id: 'w3', zh: '西安饭店', pinyin: 'Xī’ān Fàndiàn', en: 'Xi’an Restaurant' },
      ],
      hint: 'Look for the vehicle ending in 车 (chē).',
      explanation: '出租车 (chūzūchē) means taxi, paired with the verb 坐 (zuò).',
    },
    {
      id: 'rid-l6-2',
      lessonId: 'lesson-6',
      source: 'additional',
      category: 'application',
      promptEn: 'Riddle: You visit a supermarket to buy this white drink (想买一些... (xiǎng mǎi yìxiē...)). What is it?',
      audioZh: '牛奶',
      correct: { id: 'c', zh: '牛奶', pinyin: 'niúnǎi', en: 'milk' },
      distractors: [
        { id: 'w1', zh: '包子', pinyin: 'bāozi', en: 'steamed buns' },
        { id: 'w2', zh: '米饭', pinyin: 'mǐfàn', en: 'cooked rice' },
        { id: 'w3', zh: '手机号', pinyin: 'shǒujī hào', en: 'mobile number' },
      ],
      hint: 'Starts with 牛 (niú, cow).',
      explanation: '牛奶 (niúnǎi) means milk — the exact item bought at 超市 (chāoshì) in Lesson 6.',
    },
    {
      id: 'rid-l6-3',
      lessonId: 'lesson-6',
      source: 'additional',
      category: 'reworked',
      promptEn: 'Riddle: It sounds like digit 1’s special phone twin so nobody confuses it with 七 (qī). Which character is it?',
      audioZh: '幺',
      correct: { id: 'c', zh: '幺', pinyin: 'yāo', en: 'one (phone digit)' },
      distractors: [
        { id: 'w1', zh: '零', pinyin: 'líng', en: 'zero' },
        { id: 'w2', zh: '九', pinyin: 'jiǔ', en: 'nine' },
        { id: 'w3', zh: '多少', pinyin: 'duōshao', en: 'how many' },
      ],
      hint: 'Pronounced yāo (1st tone).',
      explanation: '幺 (yāo) replaces 一 (yī) in phone numbers to avoid confusion with 七 (qī).',
    },
  ];

  // ---- Short-phrase Listening Riddles ----
  const listenRiddlesAll: {
    id: string;
    lessonId: 'lesson-5' | 'lesson-6';
    source: 'original' | 'additional';
    category: 'reworked' | 'application';
    audioZh: string;
    promptEn: string;
    correct: TrainingOption;
    distractors: TrainingOption[];
    hint: string;
    explanation: string;
  }[] = [
    {
      id: 'mlis-l5-1',
      lessonId: 'lesson-5',
      source: 'additional',
      category: 'application',
      audioZh: '我不会做饺子。',
      promptEn: 'Listen to the mystery voice. What is the speaker admitting?',
      correct: { id: 'c', zh: '不会做饺子', pinyin: 'bú huì zuò jiǎozi', en: 'Cannot make dumplings' },
      distractors: [
        { id: 'w1', zh: '会做面条儿', pinyin: 'huì zuò miàntiáor', en: 'Can make noodles' },
        { id: 'w2', zh: '今天休息', pinyin: 'jīntiān xiūxi', en: 'Resting today' },
        { id: 'w3', zh: '喜欢新电脑', pinyin: 'xǐhuan xīn diànnǎo', en: 'Likes the new computer' },
      ],
      hint: 'Listen for the negative 不会 (bú huì).',
      explanation: 'The voice said 我不会做饺子 (Wǒ bú huì zuò jiǎozi) — “I can’t make dumplings.”',
    },
    {
      id: 'mlis-l5-2',
      lessonId: 'lesson-5',
      source: 'additional',
      category: 'reworked',
      audioZh: '今天下班了，我很喜欢。',
      promptEn: 'Listen to the mystery voice. Which situation matches the speaker?',
      correct: { id: 'c', zh: '下班了', pinyin: 'xiàbān le', en: 'Finished work for the day' },
      distractors: [
        { id: 'w1', zh: '明天上班', pinyin: 'míngtiān shàngbān', en: 'Working tomorrow' },
        { id: 'w2', zh: '会做菜', pinyin: 'huì zuò cài', en: 'Knows how to cook dishes' },
        { id: 'w3', zh: '星期三', pinyin: 'xīngqīsān', en: 'Wednesday' },
      ],
      hint: 'Listen for 下班 (xiàbān) + 了 (le).',
      explanation: '下班了 (xiàbān le) signals work is finished for the day.',
    },
    {
      id: 'mlis-l6-1',
      lessonId: 'lesson-6',
      source: 'additional',
      category: 'application',
      audioZh: '我想吃米饭，不想吃包子。',
      promptEn: 'Listen closely! What does the speaker want to order?',
      correct: { id: 'c', zh: '米饭', pinyin: 'mǐfàn', en: 'Rice (not buns)' },
      distractors: [
        { id: 'w1', zh: '包子', pinyin: 'bāozi', en: 'Steamed buns' },
        { id: 'w2', zh: '牛奶', pinyin: 'niúnǎi', en: 'Milk' },
        { id: 'w3', zh: '出租车', pinyin: 'chūzūchē', en: 'Taxi' },
      ],
      hint: 'Listen to the dish right after 我想吃 (wǒ xiǎng chī).',
      explanation: 'The speaker wants 米饭 (mǐfàn, rice) and does NOT want 包子 (bāozi, buns).',
    },
    {
      id: 'mlis-l6-2',
      lessonId: 'lesson-6',
      source: 'additional',
      category: 'reworked',
      audioZh: '我们坐出租车去超市。',
      promptEn: 'Listen to the travel plan. Where are they going and how?',
      correct: { id: 'c', zh: '坐出租车去超市', pinyin: 'zuò chūzūchē qù chāoshì', en: 'Take a taxi to the supermarket' },
      distractors: [
        { id: 'w1', zh: '去西安饭店', pinyin: 'qù Xī’ān Fàndiàn', en: 'Go to Xi’an Restaurant' },
        { id: 'w2', zh: '买一些牛奶', pinyin: 'mǎi yìxiē niúnǎi', en: 'Buy some milk' },
        { id: 'w3', zh: '吃晚饭', pinyin: 'chī wǎnfàn', en: 'Eat dinner' },
      ],
      hint: 'Listen for both the transport and the place at the end.',
      explanation: '我们坐出租车去超市 (Wǒmen zuò chūzūchē qù chāoshì) means “We’re taking a taxi to the supermarket.”',
    },
  ];

  // ---- Inference-Based Reading Slips ----
  const readingSlipsAll: {
    id: string;
    lessonId: 'lesson-5' | 'lesson-6';
    source: 'original' | 'additional';
    category: 'reinforcement' | 'application' | 'integrated';
    passageZh: string;
    passagePinyin: string;
    passageEn: string;
    promptEn: string;
    correct: TrainingOption;
    distractors: TrainingOption[];
    hint: string;
    explanation: string;
  }[] = [
    {
      id: 'mread-l5-1',
      lessonId: 'lesson-5',
      source: 'original',
      category: 'reinforcement',
      passageZh: '我会做面条儿、饺子，也会做一些菜。星期天我也做饭。',
      passagePinyin: 'Wǒ huì zuò miàntiáor, jiǎozi, yě huì zuò yìxiē cài. Xīngqītiān wǒ yě zuò fàn.',
      passageEn: 'I can make noodles and dumplings, and also some dishes. On Sundays I also cook.',
      promptEn: 'When does the speaker say they also cook?',
      correct: { id: 'c', zh: '星期天', pinyin: 'xīngqītiān', en: 'Sunday' },
      distractors: [
        { id: 'w1', zh: '星期一', pinyin: 'xīngqīyī', en: 'Monday' },
        { id: 'w2', zh: '星期三', pinyin: 'xīngqīsān', en: 'Wednesday' },
        { id: 'w3', zh: '星期五', pinyin: 'xīngqīwǔ', en: 'Friday' },
      ],
      hint: 'Check the final sentence.',
      explanation: 'The slip states 星期天我也做饭 (xīngqītiān wǒ yě zuò fàn, I also cook on Sundays).',
    },
    {
      id: 'mread-l5-2',
      lessonId: 'lesson-5',
      source: 'additional',
      category: 'application',
      passageZh: '今天星期六，杨同乐下班了。这是他的新电脑，王一雪说真好看，杨同乐也很喜欢它。',
      passagePinyin: 'Jīntiān xīngqīliù, Yáng Tónglè xiàbān le. Zhè shì tā de xīn diànnǎo, Wáng Yīxuě shuō zhēn hǎokàn, Yáng Tónglè yě hěn xǐhuan tā.',
      passageEn: 'Today is Saturday; Yang Tongle finished work. This is his new computer; Wang Yixue says it looks really nice, and Yang Tongle likes it too.',
      promptEn: 'What does 它 (tā) stand for at the end of the slip?',
      correct: { id: 'c', zh: '新电脑', pinyin: 'xīn diànnǎo', en: 'the new computer' },
      distractors: [
        { id: 'w1', zh: '星期六', pinyin: 'xīngqīliù', en: 'Saturday' },
        { id: 'w2', zh: '王一雪', pinyin: 'Wáng Yīxuě', en: 'Wang Yixue' },
        { id: 'w3', zh: '饺子', pinyin: 'jiǎozi', en: 'dumplings' },
      ],
      hint: '它 (tā) only refers to objects, never people.',
      explanation: '它 (tā) refers back to the object 新电脑 (xīn diànnǎo, new computer).',
    },
    {
      id: 'mread-l6-1',
      lessonId: 'lesson-6',
      source: 'original',
      category: 'reinforcement',
      passageZh: '星期日我们去西安饭店吃晚饭。那边的包子非常好吃，我们坐出租车去。',
      passagePinyin: 'Xīngqīrì wǒmen qù Xī’ān Fàndiàn chī wǎnfàn. Nàbiān de bāozi fēicháng hǎochī, wǒmen zuò chūzūchē qù.',
      passageEn: 'On Sunday we go to Xi’an Restaurant for dinner. The buns there are delicious; we go by taxi.',
      promptEn: 'How does the family plan to get to Xi’an Restaurant?',
      correct: { id: 'c', zh: '坐出租车去', pinyin: 'zuò chūzūchē qù', en: 'Take a taxi' },
      distractors: [
        { id: 'w1', zh: '去超市', pinyin: 'qù chāoshì', en: 'Go to supermarket' },
        { id: 'w2', zh: '吃米饭', pinyin: 'chī mǐfàn', en: 'Eat rice' },
        { id: 'w3', zh: '买牛奶', pinyin: 'mǎi niúnǎi', en: 'Buy milk' },
      ],
      hint: 'Look at the phrase starting with 坐 (zuò).',
      explanation: 'The family travels by taxi: 坐出租车去 (zuò chūzūchē qù).',
    },
    {
      id: 'mread-l6-2',
      lessonId: 'lesson-6',
      source: 'additional',
      category: 'application',
      passageZh: '明天陈天中想去超市买牛奶，他不想吃包子，想吃米饭。',
      passagePinyin: 'Míngtiān Chén Tiānzhōng xiǎng qù chāoshì mǎi niúnǎi, tā bù xiǎng chī bāozi, xiǎng chī mǐfàn.',
      passageEn: 'Tomorrow Chen Tianzhong wants to go to the supermarket to buy milk. He does not want steamed buns; he wants rice.',
      promptEn: 'Which food does Chen Tianzhong want to AVOID?',
      correct: { id: 'c', zh: '包子', pinyin: 'bāozi', en: 'steamed buns' },
      distractors: [
        { id: 'w1', zh: '牛奶', pinyin: 'niúnǎi', en: 'milk' },
        { id: 'w2', zh: '米饭', pinyin: 'mǐfàn', en: 'rice' },
        { id: 'w3', zh: '超市', pinyin: 'chāoshì', en: 'supermarket' },
      ],
      hint: 'Check what immediately follows 不想吃 (bù xiǎng chī).',
      explanation: 'He says 不想吃包子 (bù xiǎng chī bāozi) — so steamed buns are what he wants to avoid!',
    },
  ];

  // ---- Situational Dialogue Replies & Repairs ----
  const dlgSlipsAll: {
    id: string;
    lessonId: 'lesson-5' | 'lesson-6';
    source: 'original' | 'additional';
    category: 'reinforcement' | 'application';
    promptEn: string;
    promptZh: string;
    promptPinyin: string;
    correct: TrainingOption;
    distractors: TrainingOption[];
    hint: string;
    explanation: string;
  }[] = [
    {
      id: 'mdlg-l5-1',
      lessonId: 'lesson-5',
      source: 'original',
      category: 'reinforcement',
      promptEn: 'Pick the most natural reply to this line:',
      promptZh: '今天星期几？',
      promptPinyin: 'Jīntiān xīngqī jǐ?',
      correct: { id: 'c', zh: '今天星期日，我休息。', pinyin: 'Jīntiān xīngqīrì, wǒ xiūxi.', en: 'Today is Sunday; I am off.' },
      distractors: [
        { id: 'w1', zh: '是的，这是我的新电脑。', pinyin: 'Shì de, zhè shì wǒ de xīn diànnǎo.', en: 'Yes, this is my new computer.' },
        { id: 'w2', zh: '坐出租车去。', pinyin: 'Zuò chūzūchē qù.', en: 'Let’s take a taxi.' },
        { id: 'w3', zh: '我的手机号是13552721160。', pinyin: 'Wǒ de shǒujī hào shì yāo sān wǔ wǔ èr qī èr yāo yāo liù líng.', en: 'My phone number is 13552721160.' },
      ],
      hint: 'Answer with a weekday.',
      explanation: '星期几 (xīngqī jǐ) asks for the day of the week — answer 今天星期日 (jīntiān xīngqīrì).',
    },
    {
      id: 'mdlg-l5-2',
      lessonId: 'lesson-5',
      source: 'additional',
      category: 'application',
      promptEn: 'Your friend compliments your new computer. Pick the warmest natural reply:',
      promptZh: '你的新电脑真好看！',
      promptPinyin: 'Nǐ de xīn diànnǎo zhēn hǎokàn!',
      correct: { id: 'c', zh: '是的，我也很喜欢它！', pinyin: 'Shì de, wǒ yě hěn xǐhuan tā!', en: 'Yes, I really like it too!' },
      distractors: [
        { id: 'w1', zh: '我不会做饺子。', pinyin: 'Wǒ bú huì zuò jiǎozi.', en: 'I can’t make dumplings.' },
        { id: 'w2', zh: '今天星期五。', pinyin: 'Jīntiān xīngqīwǔ.', en: 'Today is Friday.' },
        { id: 'w3', zh: '明天5月1号。', pinyin: 'Míngtiān wǔ yuè yī hào.', en: 'Tomorrow is May 1st.' },
      ],
      hint: 'Use 也 (yě) to echo the positive feeling.',
      explanation: '我也很喜欢它 (Wǒ yě hěn xǐhuan tā) naturally echoes the compliment using 它 (tā) for the computer.',
    },
    {
      id: 'mdlg-l6-1',
      lessonId: 'lesson-6',
      source: 'original',
      category: 'reinforcement',
      promptEn: 'Pick the most natural reply to this question:',
      promptZh: '你去超市买什么？',
      promptPinyin: 'Nǐ qù chāoshì mǎi shénme?',
      correct: { id: 'c', zh: '我想买一些牛奶。', pinyin: 'Wǒ xiǎng mǎi yìxiē niúnǎi.', en: 'I want to buy some milk.' },
      distractors: [
        { id: 'w1', zh: '今天8号。', pinyin: 'Jīntiān bā hào.', en: 'Today is the 8th.' },
        { id: 'w2', zh: '下班了。', pinyin: 'Xiàbān le.', en: 'I am off work.' },
        { id: 'w3', zh: '真好看！', pinyin: 'Zhēn hǎokàn!', en: 'It looks really nice!' },
      ],
      hint: 'Answer with what you want to buy.',
      explanation: '买什么 (mǎi shénme) asks what you are buying — answer 我想买一些牛奶 (wǒ xiǎng mǎi yìxiē niúnǎi).',
    },
    {
      id: 'mdlg-l6-2',
      lessonId: 'lesson-6',
      source: 'additional',
      category: 'application',
      promptEn: 'Repair the mix-up! Your friend thought you wanted steamed buns, but you want rice:',
      promptZh: '你想吃包子吗？',
      promptPinyin: 'Nǐ xiǎng chī bāozi ma?',
      correct: { id: 'c', zh: '不想吃包子，我想吃米饭。', pinyin: 'Bù xiǎng chī bāozi, wǒ xiǎng chī mǐfàn.', en: 'Not buns — I want rice.' },
      distractors: [
        { id: 'w1', zh: '坐出租车去。', pinyin: 'Zuò chūzūchē qù.', en: 'Go by taxi.' },
        { id: 'w2', zh: '我的手机号是13901074821。', pinyin: 'Wǒ de shǒujī hào shì yāo sān jiǔ líng yāo líng qī sì bā èr yāo.', en: 'My phone number is 13901074821.' },
        { id: 'w3', zh: '星期六我也上班。', pinyin: 'Xīngqīliù wǒ yě shàngbān.', en: 'I also work on Saturday.' },
      ],
      hint: 'Politely negate 想 (xiǎng) first, then state what you want.',
      explanation: 'Contrasting 不想吃包子 (bù xiǎng chī bāozi) with 我想吃米饭 (wǒ xiǎng chī mǐfàn) repairs the order clearly.',
    },
  ];

  // ---- Hidden-Mistake Detective Grammar Scrolls (NO option spoilers!) ----
  const gramSlipsAll: {
    id: string;
    lessonId: 'lesson-5' | 'lesson-6';
    source: 'additional';
    category: 'reworked' | 'application';
    promptEn: string;
    options: TrainingOption[];
    hint: string;
    explanation: string;
  }[] = [
    {
      id: 'mgram-l5-1',
      lessonId: 'lesson-5',
      source: 'additional',
      category: 'reworked',
      promptEn: 'Detective Check: Which scroll correctly says “I do not know how to cook”?',
      options: [
        { id: 'c', zh: '我不会做饭。', pinyin: 'Wǒ bú huì zuò fàn.', en: 'Option A' },
        { id: 'w1', zh: '我会不做饭。', pinyin: 'Wǒ huì bú zuò fàn.', en: 'Option B' },
        { id: 'w2', zh: '我做饭不会。', pinyin: 'Wǒ zuò fàn bú huì.', en: 'Option C' },
        { id: 'w3', zh: '我没会做饭。', pinyin: 'Wǒ méi huì zuò fàn.', en: 'Option D' },
      ],
      hint: 'Negate 会 (huì) directly with 不 (bù) right before it.',
      explanation: 'Always negate 会 (huì) directly with 不 (bù): 我不会做饭 (Wǒ bú huì zuò fàn).',
    },
    {
      id: 'mgram-l5-2',
      lessonId: 'lesson-5',
      source: 'additional',
      category: 'application',
      promptEn: 'Detective Check: Three scrolls contain a date mistake. Spot the ONLY valid Chinese date!',
      options: [
        { id: 'c', zh: '今天2025年5月16日，星期五。', pinyin: 'Jīntiān èr líng èr wǔ nián wǔ yuè shíliù rì, xīngqīwǔ.', en: 'Option A' },
        { id: 'w1', zh: '今天16日5月2025年，星期五。', pinyin: 'Jīntiān shíliù rì wǔ yuè èr líng èr wǔ nián, xīngqīwǔ.', en: 'Option B' },
        { id: 'w2', zh: '今天2025年5月16日，星期七。', pinyin: 'Jīntiān èr líng èr wǔ nián wǔ yuè shíliù rì, xīngqī qī.', en: 'Option C' },
        { id: 'w3', zh: '今天5月2025年16日，星期五。', pinyin: 'Jīntiān wǔ yuè èr líng èr wǔ nián shíliù rì, xīngqīwǔ.', en: 'Option D' },
      ],
      hint: 'Check Year → Month → Day order and avoid *星期七 (xīngqī qī).',
      explanation: 'Dates always follow big-to-small: 年 (nián) → 月 (yuè) → 日 (rì) / 号 (hào), and Sunday is 星期日 (xīngqīrì) / 星期天 (xīngqītiān).',
    },
    {
      id: 'mgram-l6-1',
      lessonId: 'lesson-6',
      source: 'additional',
      category: 'reworked',
      promptEn: 'Detective Check: Which scroll correctly asks “How are we going to the supermarket?”',
      options: [
        { id: 'c', zh: '我们怎么去超市？', pinyin: 'Wǒmen zěnme qù chāoshì?', en: 'Option A' },
        { id: 'w1', zh: '我们去超市怎么？', pinyin: 'Wǒmen qù chāoshì zěnme?', en: 'Option B' },
        { id: 'w2', zh: '我们多少去超市？', pinyin: 'Wǒmen duōshao qù chāoshì?', en: 'Option C' },
        { id: 'w3', zh: '我们几号去超市？', pinyin: 'Wǒmen jǐ hào qù chāoshì?', en: 'Option D' },
      ],
      hint: '怎么 (zěnme) sits directly before the verb 去 (qù).',
      explanation: '怎么 (zěnme) precedes the action verb: 我们怎么去超市？ (Wǒmen zěnme qù chāoshì?).',
    },
    {
      id: 'mgram-l6-2',
      lessonId: 'lesson-6',
      source: 'additional',
      category: 'application',
      promptEn: 'Detective Check: Only ONE scroll mixes 想 (xiǎng), 去 (qù), and 买 (mǎi) in proper order:',
      options: [
        { id: 'c', zh: '明天我想去超市买牛奶。', pinyin: 'Míngtiān wǒ xiǎng qù chāoshì mǎi niúnǎi.', en: 'Option A' },
        { id: 'w1', zh: '明天我买牛奶去超市想。', pinyin: 'Míngtiān wǒ mǎi niúnǎi qù chāoshì xiǎng.', en: 'Option B' },
        { id: 'w2', zh: '明天我想买牛奶去超市。', pinyin: 'Míngtiān wǒ xiǎng mǎi niúnǎi qù chāoshì.', en: 'Option C' },
        { id: 'w3', zh: '明天去超市我想牛奶买。', pinyin: 'Míngtiān qù chāoshì wǒ xiǎng niúnǎi mǎi.', en: 'Option D' },
      ],
      hint: 'In serial-verb sentences, destination comes before the purpose action.',
      explanation: 'Place 想 (xiǎng) before 去超市 (qù chāoshì), followed by the purpose 买牛奶 (mǎi niúnǎi).',
    },
  ];

  // ---- Applied Sentence Completions (dynamic date + 会/想/做/坐 rotations) ----
  const compBuilders: (() => {
    id: string;
    lessonId: 'lesson-5' | 'lesson-6';
    promptEn: string;
    promptZh: string;
    promptPinyin: string;
    options: TrainingOption[];
    hint: string;
    explanation: string;
  })[] = [
    () => {
      const dt = generateValidDate(difficulty, new Set());
      return {
        id: `comp-dt-${dt.month}-${dt.day}`,
        lessonId: 'lesson-5',
        promptEn: `Complete the date sentence for ${dt.enShort}:`,
        promptZh: `今天 _____ ，${dt.weekdayZh}。`,
        promptPinyin: `Jīntiān _____, ${dt.weekdayPinyin}.`,
        options: shuffle([
          { id: 'c', zh: dt.zhShort, pinyin: dt.pinyinShort, en: dt.enShort },
          {
            id: 'w1',
            zh: `${intToZh(dt.day).zh}号${intToZh(dt.month).zh}月`,
            pinyin: `${intToZh(dt.day).pinyin} hào ${intToZh(dt.month).pinyin} yuè`,
            en: 'Day before month',
          },
          { id: 'w2', zh: '星期七', pinyin: 'xīngqī qī', en: 'Invalid weekday' },
          { id: 'w3', zh: '怎么去', pinyin: 'zěnme qù', en: 'How to go' },
        ]),
        hint: 'Month 月 (yuè) always comes before day 号 (hào) or 日 (rì).',
        explanation: `Standard Chinese order puts 月 (yuè) before 号 (hào) or 日 (rì): ${dt.zhShort} (${dt.pinyinShort}).`,
      };
    },
    () => ({
      id: 'comp-zuo-cook',
      lessonId: 'lesson-5',
      promptEn: 'Choose the exact character to complete “My mom can cook Chinese dishes”:',
      promptZh: '妈妈会 _____ 中国菜。',
      promptPinyin: 'Māma huì _____ Zhōngguó cài.',
      options: shuffle([
        { id: 'c', zh: '做', pinyin: 'zuò', en: 'make / cook' },
        { id: 'w1', zh: '坐', pinyin: 'zuò', en: 'sit / take transport' },
        { id: 'w2', zh: '买', pinyin: 'mǎi', en: 'buy' },
        { id: 'w3', zh: '去', pinyin: 'qù', en: 'go' },
      ]),
      hint: 'Both are read zuò (4th tone) — pick the one for making food.',
      explanation: '做 (zuò) means to make or cook food; 坐 (zuò) is for sitting or riding transport.',
    }),
    () => ({
      id: 'comp-zuo-taxi',
      lessonId: 'lesson-6',
      promptEn: 'Complete the trip sentence to mean “Take a taxi to Xi’an Restaurant”:',
      promptZh: '我们 _____ 出租车去西安饭店。',
      promptPinyin: 'Wǒmen _____ chūzūchē qù Xī’ān Fàndiàn.',
      options: shuffle([
        { id: 'c', zh: '坐', pinyin: 'zuò', en: 'ride / take' },
        { id: 'w1', zh: '做', pinyin: 'zuò', en: 'make / cook' },
        { id: 'w2', zh: '喜欢', pinyin: 'xǐhuan', en: 'like' },
        { id: 'w3', zh: '会', pinyin: 'huì', en: 'know how' },
      ]),
      hint: 'Pick the zuò character that means sitting inside a vehicle.',
      explanation: 'Use 坐 (zuò) before 出租车 (chūzūchē, taxi).',
    }),
    () => ({
      id: 'comp-xiang-milk',
      lessonId: 'lesson-6',
      promptEn: 'Complete “I want to go to the supermarket to buy some milk”:',
      promptZh: '我 _____ 去超市买一些牛奶。',
      promptPinyin: 'Wǒ _____ qù chāoshì mǎi yìxiē niúnǎi.',
      options: shuffle([
        { id: 'c', zh: '想', pinyin: 'xiǎng', en: 'want to' },
        { id: 'w1', zh: '是', pinyin: 'shì', en: 'is / am' },
        { id: 'w2', zh: '很', pinyin: 'hěn', en: 'very' },
        { id: 'w3', zh: '吗', pinyin: 'ma', en: '(question)' },
      ]),
      hint: 'Expresses a personal wish or plan.',
      explanation: '想 (xiǎng) expresses wanting or planning to do something: 我想去超市 (wǒ xiǎng qù chāoshì).',
    }),
  ];

  const items: MysteryBoxItem[] = kindOrder.map((kind, idx) => {
    const style = BOX_STYLES[idx % BOX_STYLES.length];
    const lessonId = allowed[idx % allowed.length];

    if (kind === 'vocabulary') {
      const rPool = vocabRiddlesAll.filter((r) => allowedSet.has(r.lessonId));
      const r = shuffle(rPool)[0] ?? vocabRiddlesAll[0];
      return {
        id: `mb-${idx}-${r.id}`,
        boxNumber: idx + 1,
        visual: style.visual,
        rarity: idx < 2 ? 'Common' : 'Scholar',
        boxTitleZh: style.titleZh,
        boxTitlePinyin: style.titlePinyin,
        boxTitleEn: style.titleEn,
        curioZh: style.curioZh,
        curioPinyin: style.curioPinyin,
        curioEn: style.curioEn,
        kind,
        kindLabel: 'Mystery Word Riddle',
        lessonId: r.lessonId,
        source: r.source,
        category: r.category,
        promptEn: r.promptEn,
        audioZh: r.audioZh,
        options: shuffle([r.correct, ...r.distractors]),
        correctOptionId: 'c',
        hint: r.hint,
        explanation: r.explanation,
      };
    }

    if (kind === 'listening') {
      const lPool = listenRiddlesAll.filter((r) => allowedSet.has(r.lessonId));
      if (lPool.length > 0 && (difficulty !== 'easy' || idx % 2 === 0)) {
        const lr = shuffle(lPool)[0];
        return {
          id: `mb-${idx}-${lr.id}`,
          boxNumber: idx + 1,
          visual: style.visual,
          rarity: 'Scholar',
          boxTitleZh: style.titleZh,
          boxTitlePinyin: style.titlePinyin,
          boxTitleEn: style.titleEn,
          curioZh: style.curioZh,
          curioPinyin: style.curioPinyin,
          curioEn: style.curioEn,
          kind,
          kindLabel: 'Listening Voice Riddle',
          lessonId: lr.lessonId,
          source: lr.source,
          category: lr.category,
          promptEn: lr.promptEn,
          audioZh: lr.audioZh,
          options: shuffle([lr.correct, ...lr.distractors]),
          correctOptionId: 'c',
          hint: lr.hint,
          explanation: lr.explanation,
        };
      }
      const word = shuffle(pool)[0];
      return {
        id: `mb-${idx}-listen-${word.id}`,
        boxNumber: idx + 1,
        visual: style.visual,
        rarity: 'Scholar',
        boxTitleZh: style.titleZh,
        boxTitlePinyin: style.titlePinyin,
        boxTitleEn: style.titleEn,
        curioZh: style.curioZh,
        curioPinyin: style.curioPinyin,
        curioEn: style.curioEn,
        kind,
        kindLabel: 'Listening Riddle',
        lessonId: word.lessonId,
        source: word.source,
        category: 'reinforcement',
        promptEn: 'Listen closely to the mystery voice and identify the spoken word:',
        audioZh: word.zh,
        options: makeVocabOptions(word, pool, 4),
        correctOptionId: word.id,
        hint: `Meaning clue: ${word.en}.`,
        explanation: `The audio played ${word.zh} (${word.pinyin}) — “${word.en}”.`,
      };
    }

    if (kind === 'reading') {
      const rp = shuffle(readingSlipsAll.filter((r) => allowedSet.has(r.lessonId)))[0] ?? readingSlipsAll[0];
      return {
        id: `mb-${idx}-${rp.id}`,
        boxNumber: idx + 1,
        visual: style.visual,
        rarity: 'Scholar',
        boxTitleZh: style.titleZh,
        boxTitlePinyin: style.titlePinyin,
        boxTitleEn: style.titleEn,
        curioZh: style.curioZh,
        curioPinyin: style.curioPinyin,
        curioEn: style.curioEn,
        kind,
        kindLabel: 'Hidden Reading Slip',
        lessonId: rp.lessonId,
        source: rp.source,
        category: rp.category,
        passageZh: rp.passageZh,
        passagePinyin: rp.passagePinyin,
        passageEn: rp.passageEn,
        promptEn: rp.promptEn,
        options: shuffle([rp.correct, ...rp.distractors]),
        correctOptionId: 'c',
        hint: rp.hint,
        explanation: rp.explanation,
      };
    }

    if (kind === 'dialogue-response') {
      const dp = shuffle(dlgSlipsAll.filter((r) => allowedSet.has(r.lessonId)))[0] ?? dlgSlipsAll[0];
      return {
        id: `mb-${idx}-${dp.id}`,
        boxNumber: idx + 1,
        visual: style.visual,
        rarity: 'Scholar',
        boxTitleZh: style.titleZh,
        boxTitlePinyin: style.titlePinyin,
        boxTitleEn: style.titleEn,
        curioZh: style.curioZh,
        curioPinyin: style.curioPinyin,
        curioEn: style.curioEn,
        kind,
        kindLabel: 'Dialogue Response',
        lessonId: dp.lessonId,
        source: dp.source,
        category: dp.category,
        promptEn: dp.promptEn,
        promptZh: dp.promptZh,
        promptPinyin: dp.promptPinyin,
        audioZh: dp.promptZh,
        options: shuffle([dp.correct, ...dp.distractors]),
        correctOptionId: 'c',
        hint: dp.hint,
        explanation: dp.explanation,
      };
    }

    if (kind === 'grammar') {
      const gp = shuffle(gramSlipsAll.filter((r) => allowedSet.has(r.lessonId)))[0] ?? gramSlipsAll[0];
      return {
        id: `mb-${idx}-${gp.id}`,
        boxNumber: idx + 1,
        visual: style.visual,
        rarity: 'Common',
        boxTitleZh: style.titleZh,
        boxTitlePinyin: style.titlePinyin,
        boxTitleEn: style.titleEn,
        curioZh: style.curioZh,
        curioPinyin: style.curioPinyin,
        curioEn: style.curioEn,
        kind,
        kindLabel: 'Detective Grammar Scroll',
        lessonId: gp.lessonId,
        source: gp.source,
        category: gp.category,
        promptEn: gp.promptEn,
        options: shuffle(gp.options),
        correctOptionId: 'c',
        hint: gp.hint,
        explanation: gp.explanation,
      };
    }

    // sentence-completion
    const availableBuilders = compBuilders.filter((_, bi) =>
      allowedSet.has(bi === 0 || bi === 1 ? 'lesson-5' : 'lesson-6')
    );
    const chosen = shuffle(availableBuilders)[0]?.() ?? compBuilders[0]();
    return {
      id: `mb-${idx}-${chosen.id}-${lessonId}`,
      boxNumber: idx + 1,
      visual: style.visual,
      rarity: 'Common',
      boxTitleZh: style.titleZh,
      boxTitlePinyin: style.titlePinyin,
      boxTitleEn: style.titleEn,
      curioZh: style.curioZh,
      curioPinyin: style.curioPinyin,
      curioEn: style.curioEn,
      kind: 'sentence-completion',
      kindLabel: 'Sentence Completion',
      lessonId: chosen.lessonId,
      source: 'additional',
      category: 'reworked',
      promptEn: chosen.promptEn,
      promptZh: chosen.promptZh,
      promptPinyin: chosen.promptPinyin,
      options: chosen.options,
      correctOptionId: 'c',
      hint: chosen.hint,
      explanation: chosen.explanation,
    };
  });

  // Grand Imperial Vault (3 rotating integrated L5+L6 riddles for Challenge mode)
  if (difficulty === 'challenge') {
    const dt = generateValidDate('challenge', new Set());
    const ph = generatePhoneNumber('challenge', new Set());
    const vaults: Omit<MysteryBoxItem, 'boxNumber' | 'visual' | 'rarity' | 'boxTitleZh' | 'boxTitlePinyin' | 'boxTitleEn' | 'curioZh' | 'curioPinyin' | 'curioEn' | 'kind' | 'kindLabel' | 'source' | 'category'>[] = [
      {
        id: `mb-imperial-phone-${dt.month}-${dt.day}`,
        lessonId: 'lesson-6',
        passageZh: `${dt.zhFull}。我休息，想坐出租车去西安饭店吃晚饭。我的手机号是 ${ph.displayGrouped}。`,
        passagePinyin: `${dt.pinyinFull}. Wǒ xiūxi, xiǎng zuò chūzūchē qù Xī’ān Fàndiàn chī wǎnfàn. Wǒ de shǒujī hào shì ${ph.spokenPinyin}.`,
        passageEn: `${dt.enFull}. I am off and want to take a taxi to Xi’an Restaurant for dinner. My number is ${ph.displayGrouped}.`,
        promptEn: 'Grand Vault: How must you pronounce the digit “1” inside the phone number above?',
        options: shuffle([
          { id: 'c', zh: '幺', pinyin: 'yāo', en: 'Phone digit reading for 1' },
          { id: 'w1', zh: '一', pinyin: 'yī', en: 'Ordinary counting reading' },
          { id: 'w2', zh: '七', pinyin: 'qī', en: 'Digit 7' },
          { id: 'w3', zh: '日', pinyin: 'rì', en: 'Formal date unit' },
        ]),
        correctOptionId: 'c',
        hint: 'Remember the phone clarity rule from Lesson 6 Text 1.',
        explanation: `In phone numbers, digit 1 is pronounced 幺 (yāo) to avoid confusion with 七 (qī). The full reading is ${ph.spokenPinyin}.`,
      },
      {
        id: `mb-imperial-plan-${dt.month}-${dt.day}`,
        lessonId: 'lesson-6',
        passageZh: `${dt.zhFull}。王一雪今天不上班，她不会做饺子，想坐出租车去西安饭店吃包子，不想吃米饭。`,
        passagePinyin: `${dt.pinyinFull}. Wáng Yīxuě jīntiān bú shàngbān, tā bú huì zuò jiǎozi, xiǎng zuò chūzūchē qù Xī’ān Fàndiàn chī bāozi, bù xiǎng chī mǐfàn.`,
        passageEn: `${dt.enFull}. Wang Yixue is not working today. She cannot make dumplings; she wants to take a taxi to Xi’an Restaurant to eat steamed buns, not rice.`,
        promptEn: 'Grand Vault: Which statement matches EVERY clue in the imperial scroll?',
        options: shuffle([
          { id: 'c', zh: '她休息，坐出租车去吃包子。', pinyin: 'Tā xiūxi, zuò chūzūchē qù chī bāozi.', en: 'Off work; taxi for buns' },
          { id: 'w1', zh: '她上班，会做饺子。', pinyin: 'Tā shàngbān, huì zuò jiǎozi.', en: 'Working; makes dumplings' },
          { id: 'w2', zh: '她想去超市吃米饭。', pinyin: 'Tā xiǎng qù chāoshì chī mǐfàn.', en: 'Supermarket for rice' },
          { id: 'w3', zh: '她非常想吃米饭。', pinyin: 'Tā fēicháng xiǎng chī mǐfàn.', en: 'Really wants rice' },
        ]),
        correctOptionId: 'c',
        hint: 'Check both negations: 不上班 (bú shàngbān) and 不想吃米饭 (bù xiǎng chī mǐfàn).',
        explanation: 'She is off work (休息 (xiūxi)), takes a taxi (坐出租车 (zuò chūzūchē)), and eats steamed buns (包子 (bāozi)).',
      },
      {
        id: `mb-imperial-shop-${dt.month}-${dt.day}`,
        lessonId: 'lesson-6',
        passageZh: `${dt.zhShort}，${dt.weekdayZh}。杨同乐下班了，他想去超市买牛奶，再坐出租车去西安饭店吃包子。`,
        passagePinyin: `${dt.pinyinShort}, ${dt.weekdayPinyin}. Yáng Tónglè xiàbān le, tā xiǎng qù chāoshì mǎi niúnǎi, zài zuò chūzūchē qù Xī’ān Fàndiàn chī bāozi.`,
        passageEn: `${dt.enShort}, ${dt.weekdayEn}. Yang Tongle finished work. He wants to go to the supermarket to buy milk, then take a taxi to Xi’an Restaurant to eat steamed buns.`,
        promptEn: 'Grand Vault: What does Yang Tongle plan to do BEFORE going to Xi’an Restaurant?',
        options: shuffle([
          { id: 'c', zh: '去超市买牛奶', pinyin: 'qù chāoshì mǎi niúnǎi', en: 'Go buy milk at the supermarket' },
          { id: 'w1', zh: '做面条儿', pinyin: 'zuò miàntiáor', en: 'Cook noodles' },
          { id: 'w2', zh: '坐出租车去西安饭店', pinyin: 'zuò chūzūchē qù Xī’ān Fàndiàn', en: 'Take a taxi to Xi’an Restaurant' },
          { id: 'w3', zh: '星期一上班', pinyin: 'xīngqīyī shàngbān', en: 'Go to work Monday' },
        ]),
        correctOptionId: 'c',
        hint: 'Look at the plan written right before 再 (zài, then).',
        explanation: '再 (zài, then) links the two plans: first 去超市买牛奶 (qù chāoshì mǎi niúnǎi), then take a taxi to Xi’an Restaurant.',
      },
    ];
    const pickedVault = shuffle(vaults)[0];
    items.push({
      ...pickedVault,
      boxNumber: items.length + 1,
      visual: 'imperial-seal',
      rarity: 'Imperial',
      boxTitleZh: '御玺宝盒',
      boxTitlePinyin: 'Yùxǐ bǎohé',
      boxTitleEn: 'Grand Imperial Box',
      curioZh: '金印',
      curioPinyin: 'Jīn yìn',
      curioEn: 'Golden Seal',
      kind: 'imperial-synthesis',
      kindLabel: 'Grand L5 + L6 Synthesis',
      source: 'additional',
      category: 'integrated',
    } as MysteryBoxItem);
  }

  return items;
}

// ---------------------------------------------------------------------------
// E & F. Canonical Textbook Dialogues Adapter (ZERO ocrNote exposed!)
// ---------------------------------------------------------------------------

export function getCanonicalDialogueScripts(scope: TrainingScope): CanonicalDialogueScript[] {
  const allowed = lessonsForScope(scope);
  const portraitLookup = new Map<string, string>();
  // Map lesson avatars gently for visual richness when available
  const fallbackPortraits = {
    'lesson-5': [
      LESSON_WORLDS['lesson-5'].characters[0].portraitUrl,
      LESSON_WORLDS['lesson-5'].characters[1].portraitUrl,
    ],
    'lesson-6': [
      LESSON_WORLDS['lesson-6'].characters[0].portraitUrl,
      LESSON_WORLDS['lesson-6'].characters[1].portraitUrl,
    ],
  };

  const scripts: CanonicalDialogueScript[] = [];
  for (const lessonId of allowed) {
    const tb = TEXTBOOK_CURRICULUM[lessonId];
    for (const text of tb.texts) {
      const seenSpeakers = new Map<string, { zh: string; pinyin: string; en: string; portraitUrl?: string }>();
      text.lines.forEach((l) => {
        if (!seenSpeakers.has(l.speakerZh)) {
          const idx = seenSpeakers.size % 2;
          seenSpeakers.set(l.speakerZh, {
            zh: l.speakerZh,
            pinyin: l.speakerPinyin,
            en: l.speakerEn,
            portraitUrl: portraitLookup.get(l.speakerZh) ?? fallbackPortraits[lessonId][idx],
          });
        }
      });

      scripts.push({
        id: text.id,
        lessonId,
        label: `Lesson ${tb.lessonNumber} · ${text.label}`,
        audioTrack: text.audioTrack,
        settingZh: text.settingZh,
        settingPinyin: text.settingPinyin,
        settingEn: text.settingEn,
        speakers: Array.from(seenSpeakers.values()),
        lines: text.lines.map((l) => ({
          id: l.id,
          speakerZh: l.speakerZh,
          speakerPinyin: l.speakerPinyin,
          speakerEn: l.speakerEn,
          zh: l.zh,
          pinyin: l.pinyin,
          en: l.en,
        })),
        source: 'original',
      });
    }
  }
  return scripts;
}

export function getPhoneChatScripts(scope: TrainingScope): CanonicalDialogueScript[] {
  return [
    ...getCanonicalDialogueScripts(scope),
    ...filterAppliedScripts(PHONE_CHAT_APPLIED_SCRIPTS, scope),
  ];
}

export function buildChatTurnTarget(
  line: CanonicalDialogueScript['lines'][number],
  allLines: CanonicalDialogueScript['lines']
): ChatTurnTarget {
  const distractors = shuffle(
    allLines.filter((other) => other.id !== line.id && other.zh !== line.zh)
  ).slice(0, 2);

  const fillOpts: TrainingOption[] = shuffle([
    { id: line.id, zh: line.zh, pinyin: line.pinyin, en: line.en },
    ...distractors.map((d) => ({ id: d.id, zh: d.zh, pinyin: d.pinyin, en: d.en })),
  ]);

  return {
    lineId: line.id,
    acceptableAnswers: buildAcceptableChatVariants(line.zh),
    fillBlankOptions: fillOpts,
    correctFillOptionId: line.id,
    intentCueEn: line.en,
    hintKeywords: line.zh.replace(/[。？！]/g, '').slice(0, Math.max(2, Math.floor(line.zh.length / 2))) + '…',
    pinyinGuide: line.pinyin,
  };
}

// ---------------------------------------------------------------------------
// Supporting Practice Generators (Vocab, Reading, Listening, Cloze, Grammar)
// ---------------------------------------------------------------------------

export interface QuickPracticeQuestion {
  id: string;
  lessonId: 'lesson-5' | 'lesson-6';
  source: 'original' | 'additional' | 'optional-extra';
  skillTag?: string;
  promptEn: string;
  promptZh?: string;
  promptPinyin?: string;
  passageZh?: string;
  passagePinyin?: string;
  passageEn?: string;
  audioZh?: string;
  options: TrainingOption[];
  correctOptionId: string;
  explanation: string;
}

export function generateQuickPracticeSet(
  mode: 'reading' | 'listening' | 'cloze' | 'grammar',
  scope: TrainingScope,
  includeExtras = false
): QuickPracticeQuestion[] {
  const allowed = new Set(lessonsForScope(scope));
  const pool = getCanonicalVocabPool(scope, includeExtras);

  if (mode === 'listening') {
    const phraseListening: QuickPracticeQuestion[] = [
      {
        id: 'qp-lis-ph-l5-1',
        lessonId: 'lesson-5',
        source: 'additional',
        skillTag: 'Full Sentence',
        promptEn: 'Listen to the full sentence. Which meaning matches what you heard?',
        audioZh: '今天星期日，我休息。',
        options: shuffle([
          { id: 'c', zh: '星期日休息', pinyin: 'xīngqīrì xiūxi', en: 'Today is Sunday, I’m off' },
          { id: 'w1', zh: '星期六上班', pinyin: 'xīngqīliù shàngbān', en: 'Saturday, working' },
          { id: 'w2', zh: '会做饺子', pinyin: 'huì zuò jiǎozi', en: 'Can make dumplings' },
        ]),
        correctOptionId: 'c',
        explanation: 'The voice said 今天星期日，我休息 (Jīntiān xīngqīrì, wǒ xiūxi).',
      },
      {
        id: 'qp-lis-ph-l5-2',
        lessonId: 'lesson-5',
        source: 'additional',
        skillTag: 'Minimal Pair',
        promptEn: 'Listen closely to the action phrase. Did the speaker say COOK or SIT/RIDE?',
        audioZh: '我会做饭。',
        options: shuffle([
          { id: 'c', zh: '做饭', pinyin: 'zuò fàn', en: 'Cook a meal' },
          { id: 'w1', zh: '坐出租车', pinyin: 'zuò chūzūchē', en: 'Take a taxi' },
          { id: 'w2', zh: '下班了', pinyin: 'xiàbān le', en: 'Finished work' },
        ]),
        correctOptionId: 'c',
        explanation: '做饭 (zuò fàn) uses 做 (zuò, cook) instead of 坐 (zuò, ride transport).',
      },
      {
        id: 'qp-lis-ph-l5-3',
        lessonId: 'lesson-5',
        source: 'additional',
        skillTag: 'Negation Check',
        promptEn: 'Listen carefully — CAN the speaker make dumplings?',
        audioZh: '我不会做饺子，我会做面条儿。',
        options: shuffle([
          { id: 'c', zh: '不会做饺子', pinyin: 'bú huì zuò jiǎozi', en: 'No — noodles only' },
          { id: 'w1', zh: '会做饺子', pinyin: 'huì zuò jiǎozi', en: 'Yes — dumplings too' },
          { id: 'w2', zh: '不休息', pinyin: 'bù xiūxi', en: 'Not resting' },
        ]),
        correctOptionId: 'c',
        explanation: 'They say 不会做饺子 (bú huì zuò jiǎozi) — only 面条儿 (miàntiáor, noodles).',
      },
      {
        id: 'qp-lis-ph-l6-1',
        lessonId: 'lesson-6',
        source: 'additional',
        skillTag: 'Full Sentence',
        promptEn: 'Listen to the message. Where is the speaker heading tomorrow?',
        audioZh: '明天我想去超市买一些牛奶。',
        options: shuffle([
          { id: 'c', zh: '去超市买牛奶', pinyin: 'qù chāoshì mǎi niúnǎi', en: 'Supermarket for milk' },
          { id: 'w1', zh: '去西安饭店吃包子', pinyin: 'qù Xī’ān Fàndiàn chī bāozi', en: 'Restaurant for buns' },
          { id: 'w2', zh: '坐出租车去西安饭店', pinyin: 'zuò chūzūchē qù Xī’ān Fàndiàn', en: 'Taxi to Xi’an Restaurant' },
        ]),
        correctOptionId: 'c',
        explanation: 'The voice said 明天我想去超市买一些牛奶 (Míngtiān wǒ xiǎng qù chāoshì mǎi yìxiē niúnǎi).',
      },
      {
        id: 'qp-lis-ph-l6-2',
        lessonId: 'lesson-6',
        source: 'additional',
        skillTag: 'Minimal Pair',
        promptEn: 'Listen carefully! Is the speaker asking WHERE or pointing THERE?',
        audioZh: '明天你去哪儿？',
        options: shuffle([
          { id: 'c', zh: '去哪儿？', pinyin: 'qù nǎr?', en: 'Where (question)?' },
          { id: 'w1', zh: '去那儿。', pinyin: 'qù nàr.', en: 'Go there (statement).' },
          { id: 'w2', zh: '去超市。', pinyin: 'qù chāoshì.', en: 'Go to supermarket.' },
        ]),
        correctOptionId: 'c',
        explanation: 'Rising-dipping 哪儿 (nǎr, 3rd tone) asks “where?” whereas falling 那儿 (nàr, 4th tone) means “there.”',
      },
      {
        id: 'qp-lis-ph-l6-3',
        lessonId: 'lesson-6',
        source: 'additional',
        skillTag: 'Digit Clarity',
        promptEn: 'Listen to the short number snippet. What digit do you hear repeated?',
        audioZh: '幺幺零七',
        options: shuffle([
          { id: 'c', zh: '1107', pinyin: 'yāo yāo líng qī', en: 'Repeated digit 1 (幺)' },
          { id: 'w1', zh: '7701', pinyin: 'qī qī líng yāo', en: 'Repeated digit 7' },
          { id: 'w2', zh: '1007', pinyin: 'yāo líng líng qī', en: 'Repeated digit 0' },
        ]),
        correctOptionId: 'c',
        explanation: '幺幺 (yāo yāo) means two 1s in a phone number: 1107!',
      },
    ];
    const wordListening: QuickPracticeQuestion[] = shuffle(pool).slice(0, 4).map((word) => ({
      id: `qp-lis-${word.id}`,
      lessonId: word.lessonId,
      source: word.source,
      skillTag: 'Word Audio',
      promptEn: 'Listen to the spoken Chinese word and select the matching item:',
      audioZh: word.zh,
      options: makeVocabOptions(word, pool, 4),
      correctOptionId: word.id,
      explanation: `${word.zh} (${word.pinyin}) means “${word.en}”.`,
    }));
    return shuffle([
      ...phraseListening.filter((q) => allowed.has(q.lessonId)),
      ...wordListening,
    ]);
  }

  if (mode === 'reading') {
    const readingBank: QuickPracticeQuestion[] = [
      {
        id: 'qp-rd-l5-1',
        lessonId: 'lesson-5',
        source: 'original',
        skillTag: 'Schedule Note',
        passageZh: '今天8号，星期日。王一雪休息，杨同乐下班了。',
        passagePinyin: 'Jīntiān bā hào, xīngqīrì. Wáng Yīxuě xiūxi, Yáng Tónglè xiàbān le.',
        passageEn: 'Today is the 8th, Sunday. Wang Yixue is off, and Yang Tongle is off work.',
        promptEn: 'What day of the week is it in the note?',
        options: shuffle([
          { id: 'c', zh: '星期日', pinyin: 'xīngqīrì', en: 'Sunday' },
          { id: 'w1', zh: '星期六', pinyin: 'xīngqīliù', en: 'Saturday' },
          { id: 'w2', zh: '星期一', pinyin: 'xīngqīyī', en: 'Monday' },
        ]),
        correctOptionId: 'c',
        explanation: 'The note opens with 今天8号，星期日 (jīntiān bā hào, xīngqīrì — Sunday, the 8th).',
      },
      {
        id: 'qp-rd-l5-2',
        lessonId: 'lesson-5',
        source: 'original',
        skillTag: 'Pronoun Reference',
        passageZh: '这是杨同乐的新电脑。王一雪说：“真好看！” 杨同乐说：“我也很喜欢它。”',
        passagePinyin: 'Zhè shì Yáng Tónglè de xīn diànnǎo. Wáng Yīxuě shuō: “Zhēn hǎokàn!” Yáng Tónglè shuō: “Wǒ yě hěn xǐhuan tā.”',
        passageEn: 'This is Yang Tongle’s new computer. Wang Yixue says: “Really nice!” Yang Tongle says: “I like it very much too.”',
        promptEn: 'What does 它 (tā) refer to here?',
        options: shuffle([
          { id: 'c', zh: '新电脑', pinyin: 'xīn diànnǎo', en: 'the new computer' },
          { id: 'w1', zh: '饺子', pinyin: 'jiǎozi', en: 'dumplings' },
          { id: 'w2', zh: '手机', pinyin: 'shǒujī', en: 'mobile phone' },
        ]),
        correctOptionId: 'c',
        explanation: '它 (tā) refers to inanimate objects — here, 杨同乐的新电脑 (Yáng Tónglè de xīn diànnǎo).',
      },
      {
        id: 'qp-rd-l5-3',
        lessonId: 'lesson-5',
        source: 'additional',
        skillTag: 'Negation Inference',
        passageZh: '刘明会做面条儿，不会做饺子。星期天他做面条儿，也做一些中国菜。',
        passagePinyin: 'Liú Míng huì zuò miàntiáor, bú huì zuò jiǎozi. Xīngqītiān tā zuò miàntiáor, yě zuò yìxiē Zhōngguó cài.',
        passageEn: 'Liu Ming can make noodles, not dumplings. On Sundays he makes noodles and also some Chinese dishes.',
        promptEn: 'Which dish will Liu Ming NOT cook on Sunday?',
        options: shuffle([
          { id: 'c', zh: '饺子', pinyin: 'jiǎozi', en: 'dumplings' },
          { id: 'w1', zh: '面条儿', pinyin: 'miàntiáor', en: 'noodles' },
          { id: 'w2', zh: '中国菜', pinyin: 'Zhōngguó cài', en: 'Chinese dishes' },
        ]),
        correctOptionId: 'c',
        explanation: 'The note explicitly says 不会做饺子 (bú huì zuò jiǎozi, cannot make dumplings).',
      },
      {
        id: 'qp-rd-l5-4',
        lessonId: 'lesson-5',
        source: 'additional',
        skillTag: 'Calendar Check',
        passageZh: '明天是5月17日，星期六。今天王一雪上班，明天她休息。',
        passagePinyin: 'Míngtiān shì wǔ yuè shíqī rì, xīngqīliù. Jīntiān Wáng Yīxuě shàngbān, míngtiān tā xiūxi.',
        passageEn: 'Tomorrow is Saturday, May 17. Today Wang Yixue works; tomorrow she is off.',
        promptEn: 'When does Wang Yixue get a day off?',
        options: shuffle([
          { id: 'c', zh: '星期六', pinyin: 'xīngqīliù', en: 'Saturday (tomorrow)' },
          { id: 'w1', zh: '星期五', pinyin: 'xīngqīwǔ', en: 'Friday (today)' },
          { id: 'w2', zh: '星期一', pinyin: 'xīngqīyī', en: 'Monday' },
        ]),
        correctOptionId: 'c',
        explanation: '明天 (míngtiān) is Saturday May 17, when 她休息 (tā xiūxi, she rests).',
      },
      {
        id: 'qp-rd-l5-5',
        lessonId: 'lesson-5',
        source: 'additional',
        skillTag: 'Also / 也 Check',
        passageZh: '妈妈喜欢做中国菜，王一雪也喜欢做菜。今天她们休息。',
        passagePinyin: 'Māma xǐhuan zuò Zhōngguó cài, Wáng Yīxuě yě xǐhuan zuò cài. Jīntiān tāmen xiūxi.',
        passageEn: 'Mom likes cooking Chinese dishes, and Wang Yixue also likes cooking. Today they are off.',
        promptEn: 'What do Mom and Wang Yixue have in common?',
        options: shuffle([
          { id: 'c', zh: '喜欢做菜', pinyin: 'xǐhuan zuò cài', en: 'Both like cooking dishes' },
          { id: 'w1', zh: '买新电脑', pinyin: 'mǎi xīn diànnǎo', en: 'Buying new computers' },
          { id: 'w2', zh: '今天上班', pinyin: 'jīntiān shàngbān', en: 'Both work today' },
        ]),
        correctOptionId: 'c',
        explanation: '也 (yě, also) shows both Mom and Wang Yixue share 喜欢做菜 (xǐhuan zuò cài).',
      },
      {
        id: 'qp-rd-l6-1',
        lessonId: 'lesson-6',
        source: 'original',
        skillTag: 'Location Scan',
        passageZh: '明天白佳月想去超市买东西。她想买一些牛奶。',
        passagePinyin: 'Míngtiān Bái Jiāyuè xiǎng qù chāoshì mǎi dōngxi. Tā xiǎng mǎi yìxiē niúnǎi.',
        passageEn: 'Tomorrow Bai Jiayue wants to go to the supermarket to buy things. She wants to buy some milk.',
        promptEn: 'Where is Bai Jiayue planning to go tomorrow?',
        options: shuffle([
          { id: 'c', zh: '超市', pinyin: 'chāoshì', en: 'supermarket' },
          { id: 'w1', zh: '西安饭店', pinyin: 'Xī’ān Fàndiàn', en: 'Xi’an Restaurant' },
          { id: 'w2', zh: '公司', pinyin: 'gōngsī', en: 'company / office' },
        ]),
        correctOptionId: 'c',
        explanation: 'She says 明天我想去超市买东西 (míngtiān wǒ xiǎng qù chāoshì mǎi dōngxi).',
      },
      {
        id: 'qp-rd-l6-2',
        lessonId: 'lesson-6',
        source: 'original',
        skillTag: 'Detail Match',
        passageZh: '王一雪一家星期日去西安饭店吃晚饭。刘小雪想吃包子，刘小明想吃米饭。',
        passagePinyin: 'Wáng Yīxuě yì jiā xīngqīrì qù Xī’ān Fàndiàn chī wǎnfàn. Liú Xiǎoxuě xiǎng chī bāozi, Liú Xiǎomíng xiǎng chī mǐfàn.',
        passageEn: 'Wang Yixue’s family goes to Xi’an Restaurant on Sunday. Xiaoxue wants steamed buns; Xiaoming wants rice.',
        promptEn: 'What does Liu Xiaoxue want to eat?',
        options: shuffle([
          { id: 'c', zh: '包子', pinyin: 'bāozi', en: 'steamed buns' },
          { id: 'w1', zh: '米饭', pinyin: 'mǐfàn', en: 'cooked rice' },
          { id: 'w2', zh: '面条儿', pinyin: 'miàntiáor', en: 'noodles' },
        ]),
        correctOptionId: 'c',
        explanation: '刘小雪想吃包子 (Liú Xiǎoxuě xiǎng chī bāozi) — steamed stuffed buns.',
      },
      {
        id: 'qp-rd-l6-3',
        lessonId: 'lesson-6',
        source: 'additional',
        skillTag: 'Phone Note',
        passageZh: '李文的手机号是13901074821。明天他坐出租车去西安饭店，想吃那边的包子。',
        passagePinyin: 'Lǐ Wén de shǒujī hào shì yāo sān jiǔ líng yāo líng qī sì bā èr yāo. Míngtiān tā zuò chūzūchē qù Xī’ān Fàndiàn, xiǎng chī nàbiān de bāozi.',
        passageEn: 'Li Wen’s mobile number is 13901074821. Tomorrow he takes a taxi to Xi’an Restaurant for the buns there.',
        promptEn: 'How many times does the reading 幺 (yāo) appear in Li Wen’s phone number?',
        options: shuffle([
          { id: 'c', zh: '三个幺', pinyin: 'sān gè yāo', en: '3 times (1-3-9-0-1-0-7-4-8-2-1)' },
          { id: 'w1', zh: '两个幺', pinyin: 'liǎng gè yāo', en: '2 times' },
          { id: 'w2', zh: '一个幺', pinyin: 'yí gè yāo', en: '1 time' },
        ]),
        correctOptionId: 'c',
        explanation: '139-0107-4821 contains three “1”s, each read 幺 (yāo).',
      },
      {
        id: 'qp-rd-l6-4',
        lessonId: 'lesson-6',
        source: 'additional',
        skillTag: 'Preference Contrast',
        passageZh: '那边的包子非常好吃。陈天中不想吃包子，他想去超市买牛奶和米饭。',
        passagePinyin: 'Nàbiān de bāozi fēicháng hǎochī. Chén Tiānzhōng bù xiǎng chī bāozi, tā xiǎng qù chāoshì mǎi niúnǎi hé mǐfàn.',
        passageEn: 'The buns over there are very delicious. Chen Tianzhong does not want buns; he wants to go to the supermarket to buy milk and rice.',
        promptEn: 'Where does Chen Tianzhong actually want to go?',
        options: shuffle([
          { id: 'c', zh: '超市', pinyin: 'chāoshì', en: 'supermarket' },
          { id: 'w1', zh: '西安饭店', pinyin: 'Xī’ān Fàndiàn', en: 'Xi’an Restaurant' },
          { id: 'w2', zh: '上班', pinyin: 'shàngbān', en: 'to work' },
        ]),
        correctOptionId: 'c',
        explanation: 'He says 他想去超市买牛奶和米饭 (tā xiǎng qù chāoshì mǎi niúnǎi hé mǐfàn).',
      },
      {
        id: 'qp-rd-l6-5',
        lessonId: 'lesson-6',
        source: 'additional',
        skillTag: 'Combined Plan',
        passageZh: '今天下班了，白佳月非常想吃晚饭。她和杨同乐坐出租车去西安饭店。',
        passagePinyin: 'Jīntiān xiàbān le, Bái Jiāyuè fēicháng xiǎng chī wǎnfàn. Tā hé Yáng Tónglè zuò chūzūchē qù Xī’ān Fàndiàn.',
        passageEn: 'Off work today, Bai Jiayue really wants dinner. She and Yang Tongle take a taxi to Xi’an Restaurant.',
        promptEn: 'How are Bai Jiayue and Yang Tongle traveling to dinner?',
        options: shuffle([
          { id: 'c', zh: '坐出租车', pinyin: 'zuò chūzūchē', en: 'By taxi' },
          { id: 'w1', zh: '去超市', pinyin: 'qù chāoshì', en: 'Walking to supermarket' },
          { id: 'w2', zh: '买东西', pinyin: 'mǎi dōngxi', en: 'Going shopping' },
        ]),
        correctOptionId: 'c',
        explanation: 'The note states 坐出租车去西安饭店 (zuò chūzūchē qù Xī’ān Fàndiàn).',
      },
    ];
    return shuffle(readingBank.filter((q) => allowed.has(q.lessonId)));
  }

  if (mode === 'cloze') {
    const clozeBank: QuickPracticeQuestion[] = [
      {
        id: 'qp-cl-l5-1',
        lessonId: 'lesson-5',
        source: 'original',
        skillTag: '做 vs 坐',
        promptEn: 'Fill in the missing verb to mean “I can cook.”',
        promptZh: '我会 _____ 饭。',
        promptPinyin: 'Wǒ huì _____ fàn.',
        options: shuffle([
          { id: 'c', zh: '做', pinyin: 'zuò', en: 'make / cook' },
          { id: 'w1', zh: '坐', pinyin: 'zuò', en: 'sit / take transport' },
          { id: 'w2', zh: '吃', pinyin: 'chī', en: 'eat' },
        ]),
        correctOptionId: 'c',
        explanation: '做 (zuò) means make/cook; 坐 (zuò) is only for sitting or taking transport.',
      },
      {
        id: 'qp-cl-l5-2',
        lessonId: 'lesson-5',
        source: 'original',
        skillTag: 'Quantifier',
        promptEn: 'Fill in the missing word for “some dishes”:',
        promptZh: '我也会做 _____ 菜。',
        promptPinyin: 'Wǒ yě huì zuò _____ cài.',
        options: shuffle([
          { id: 'c', zh: '一些', pinyin: 'yìxiē', en: 'some / a few' },
          { id: 'w1', zh: '多少', pinyin: 'duōshao', en: 'how many' },
          { id: 'w2', zh: '几号', pinyin: 'jǐ hào', en: 'what date' },
        ]),
        correctOptionId: 'c',
        explanation: '一些 (yìxiē) precedes nouns to mean “some / a few.”',
      },
      {
        id: 'qp-cl-l5-3',
        lessonId: 'lesson-5',
        source: 'additional',
        skillTag: 'Intensifier',
        promptEn: 'Compliment your friend’s new computer (“really nice!”):',
        promptZh: '你的新电脑 _____ 好看！',
        promptPinyin: 'Nǐ de xīn diànnǎo _____ hǎokàn!',
        options: shuffle([
          { id: 'c', zh: '真', pinyin: 'zhēn', en: 'really / truly' },
          { id: 'w1', zh: '几', pinyin: 'jǐ', en: 'which / how many' },
          { id: 'w2', zh: '也', pinyin: 'yě', en: 'also' },
        ]),
        correctOptionId: 'c',
        explanation: '真 (zhēn) creates exclamations like 真好看！ (zhēn hǎokàn!).',
      },
      {
        id: 'qp-cl-l5-4',
        lessonId: 'lesson-5',
        source: 'additional',
        skillTag: 'Completion 了',
        promptEn: 'Signal that work is finished for the day:',
        promptZh: '今天下班 _____ ，我休息！',
        promptPinyin: 'Jīntiān xiàbān _____, wǒ xiūxi!',
        options: shuffle([
          { id: 'c', zh: '了', pinyin: 'le', en: 'change / completion' },
          { id: 'w1', zh: '吗', pinyin: 'ma', en: 'question marker' },
          { id: 'w2', zh: '它', pinyin: 'tā', en: 'it' },
        ]),
        correctOptionId: 'c',
        explanation: '下班了 (xiàbān le) uses 了 (le) to announce the new status “I’m off work now.”',
      },
      {
        id: 'qp-cl-l5-5',
        lessonId: 'lesson-5',
        source: 'additional',
        skillTag: 'Date Unit',
        promptEn: 'Fill in the spoken date unit in “Today is the 8th”:',
        promptZh: '今天八 _____ ，星期日。',
        promptPinyin: 'Jīntiān bā _____, xīngqīrì.',
        options: shuffle([
          { id: 'c', zh: '号', pinyin: 'hào', en: 'day of month (spoken)' },
          { id: 'w1', zh: '年', pinyin: 'nián', en: 'year' },
          { id: 'w2', zh: '月', pinyin: 'yuè', en: 'month' },
        ]),
        correctOptionId: 'c',
        explanation: '号 (hào) is used in spoken dates; 日 (rì) is the formal written equivalent.',
      },
      {
        id: 'qp-cl-l6-1',
        lessonId: 'lesson-6',
        source: 'original',
        skillTag: '做 vs 坐',
        promptEn: 'Fill in the missing verb to say “take a taxi”:',
        promptZh: '我们 _____ 出租车去。',
        promptPinyin: 'Wǒmen _____ chūzūchē qù.',
        options: shuffle([
          { id: 'c', zh: '坐', pinyin: 'zuò', en: 'take (transport)' },
          { id: 'w1', zh: '做', pinyin: 'zuò', en: 'make / cook' },
          { id: 'w2', zh: '买', pinyin: 'mǎi', en: 'buy' },
        ]),
        correctOptionId: 'c',
        explanation: 'Use 坐 (zuò) before 出租车 (chūzūchē, taxi) to express taking transport.',
      },
      {
        id: 'qp-cl-l6-2',
        lessonId: 'lesson-6',
        source: 'original',
        skillTag: 'Serial Verb',
        promptEn: 'Complete the supermarket plan:',
        promptZh: '我想去超市 _____ 一些牛奶。',
        promptPinyin: 'Wǒ xiǎng qù chāoshì _____ yìxiē niúnǎi.',
        options: shuffle([
          { id: 'c', zh: '买', pinyin: 'mǎi', en: 'buy' },
          { id: 'w1', zh: '喜欢', pinyin: 'xǐhuan', en: 'like' },
          { id: 'w2', zh: '休息', pinyin: 'xiūxi', en: 'rest' },
        ]),
        correctOptionId: 'c',
        explanation: 'Serial verb pattern: 去超市 (qù chāoshì) + 买牛奶 (mǎi niúnǎi).',
      },
      {
        id: 'qp-cl-l6-3',
        lessonId: 'lesson-6',
        source: 'additional',
        skillTag: 'Question Words',
        promptEn: 'Ask someone’s mobile number:',
        promptZh: '你的手机号是 _____ ？',
        promptPinyin: 'Nǐ de shǒujī hào shì _____?',
        options: shuffle([
          { id: 'c', zh: '多少', pinyin: 'duōshao', en: 'what number / how many' },
          { id: 'w1', zh: '怎么', pinyin: 'zěnme', en: 'how' },
          { id: 'w2', zh: '哪儿', pinyin: 'nǎr', en: 'where' },
        ]),
        correctOptionId: 'c',
        explanation: 'Use 多少 (duōshao) for phone numbers and amounts over 10.',
      },
      {
        id: 'qp-cl-l6-4',
        lessonId: 'lesson-6',
        source: 'additional',
        skillTag: 'Degree Adverb',
        promptEn: 'Say the buns over there are EXTREMELY delicious:',
        promptZh: '那边的包子 _____ 好吃！',
        promptPinyin: 'Nàbiān de bāozi _____ hǎochī!',
        options: shuffle([
          { id: 'c', zh: '非常', pinyin: 'fēicháng', en: 'extremely / very' },
          { id: 'w1', zh: '什么', pinyin: 'shénme', en: 'what' },
          { id: 'w2', zh: '多少', pinyin: 'duōshao', en: 'how many' },
        ]),
        correctOptionId: 'c',
        explanation: '非常 (fēicháng) strongly intensifies adjectives like 好吃 (hǎochī).',
      },
      {
        id: 'qp-cl-l6-5',
        lessonId: 'lesson-6',
        source: 'additional',
        skillTag: 'Connector 和',
        promptEn: 'Link two friends going to dinner together:',
        promptZh: '我 _____ 王一雪坐出租车去。',
        promptPinyin: 'Wǒ _____ Wáng Yīxuě zuò chūzūchē qù.',
        options: shuffle([
          { id: 'c', zh: '和', pinyin: 'hé', en: 'and (joins nouns)' },
          { id: 'w1', zh: '很', pinyin: 'hěn', en: 'very' },
          { id: 'w2', zh: '想', pinyin: 'xiǎng', en: 'want' },
        ]),
        correctOptionId: 'c',
        explanation: '和 (hé) connects two nouns or people — never full sentences.',
      },
    ];
    return shuffle(clozeBank.filter((q) => allowed.has(q.lessonId)));
  }

  // grammar mode
  const grammarBank: QuickPracticeQuestion[] = [
    {
      id: 'qp-gr-l5-1',
      lessonId: 'lesson-5',
      source: 'additional',
      skillTag: 'Negation',
      promptEn: 'Transform this sentence into its negative form:',
      promptZh: '我会做饺子。→ _____',
      promptPinyin: 'Wǒ huì zuò jiǎozi. → _____',
      options: shuffle([
        { id: 'c', zh: '我不会做饺子。', pinyin: 'Wǒ bú huì zuò jiǎozi.', en: 'I cannot make dumplings.' },
        { id: 'w1', zh: '我会不做饺子。', pinyin: 'Wǒ huì bú zuò jiǎozi.', en: 'Misplaced 不 (bù)' },
        { id: 'w2', zh: '我没会做饺子。', pinyin: 'Wǒ méi huì zuò jiǎozi.', en: 'Incorrect negation word' },
      ]),
      correctOptionId: 'c',
      explanation: 'Negate modal verb 会 (huì) directly with 不 (bù → bú): 不会 (bú huì).',
    },
    {
      id: 'qp-gr-l5-2',
      lessonId: 'lesson-5',
      source: 'additional',
      skillTag: 'Date Order',
      promptEn: 'Pick the valid nominal-predicate date sentence:',
      promptZh: 'Question: 明天几月几号？',
      promptPinyin: 'Míngtiān jǐ yuè jǐ hào?',
      options: shuffle([
        { id: 'c', zh: '明天5月1号。', pinyin: 'Míngtiān wǔ yuè yī hào.', en: 'Tomorrow is May 1st.' },
        { id: 'w1', zh: '明天1号5月。', pinyin: 'Míngtiān yī hào wǔ yuè.', en: 'Wrong day-before-month order' },
        { id: 'w2', zh: '明天星期七。', pinyin: 'Míngtiān xīngqī qī.', en: 'Invalid weekday' },
      ]),
      correctOptionId: 'c',
      explanation: 'Date expressions always order Month → Day without needing 是 (shì).',
    },
    {
      id: 'qp-gr-l5-3',
      lessonId: 'lesson-5',
      source: 'additional',
      skillTag: 'Error Spot',
      promptEn: 'Spot the ONLY grammatically correct sentence using 也 (yě):',
      promptZh: 'Target: “On Sunday I also cook.”',
      promptPinyin: 'Target: Adverb placement',
      options: shuffle([
        { id: 'c', zh: '星期天我也做饭。', pinyin: 'Xīngqītiān wǒ yě zuò fàn.', en: 'Option A' },
        { id: 'w1', zh: '星期天也我做饭。', pinyin: 'Xīngqītiān yě wǒ zuò fàn.', en: 'Option B' },
        { id: 'w2', zh: '星期天我做饭也。', pinyin: 'Xīngqītiān wǒ zuò fàn yě.', en: 'Option C' },
      ]),
      correctOptionId: 'c',
      explanation: 'Adverb 也 (yě) must sit directly after the subject 我 (wǒ) and before the verb 做饭 (zuò fàn).',
    },
    {
      id: 'qp-gr-l5-4',
      lessonId: 'lesson-5',
      source: 'additional',
      skillTag: 'Pronoun 它',
      promptEn: 'Which sentence uses 它 (tā) correctly?',
      promptZh: 'Target: “I really like this new computer.”',
      promptPinyin: 'Target: Object pronoun',
      options: shuffle([
        { id: 'c', zh: '我也很喜欢它。', pinyin: 'Wǒ yě hěn xǐhuan tā.', en: 'Refers to 新电脑 (xīn diànnǎo)' },
        { id: 'w1', zh: '它是我妈妈。', pinyin: 'Tā shì wǒ māma.', en: 'Refers to Mom (person!)' },
        { id: 'w2', zh: '它今天星期日。', pinyin: 'Tā jīntiān xīngqīrì.', en: 'Unnecessary dummy pronoun' },
      ]),
      correctOptionId: 'c',
      explanation: '它 (tā) refers only to objects/animals like 电脑 (diànnǎo) — never to people or dates.',
    },
    {
      id: 'qp-gr-l5-5',
      lessonId: 'lesson-5',
      source: 'additional',
      skillTag: 'Sunday Forms',
      promptEn: 'Pick the sentence that does NOT invent a fake weekday:',
      promptZh: 'Target: “Today is Sunday.”',
      promptPinyin: 'Target: Valid weekday',
      options: shuffle([
        { id: 'c', zh: '今天星期日。', pinyin: 'Jīntiān xīngqīrì.', en: 'Option A' },
        { id: 'w1', zh: '今天星期七。', pinyin: 'Jīntiān xīngqī qī.', en: 'Option B' },
        { id: 'w2', zh: '今天七星期。', pinyin: 'Jīntiān qī xīngqī.', en: 'Option C' },
      ]),
      correctOptionId: 'c',
      explanation: 'Sunday is always 星期日 (xīngqīrì) or 星期天 (xīngqītiān) — never *星期七 (xīngqī qī).',
    },
    {
      id: 'qp-gr-l6-1',
      lessonId: 'lesson-6',
      source: 'additional',
      skillTag: 'Negating 想',
      promptEn: 'Turn 我想吃包子 (wǒ xiǎng chī bāozi) into a contrast saying you want rice, NOT buns:',
      promptZh: '我想吃米饭，_____ 。',
      promptPinyin: 'Wǒ xiǎng chī mǐfàn, _____.',
      options: shuffle([
        { id: 'c', zh: '不想吃包子。', pinyin: 'bù xiǎng chī bāozi.', en: 'do not want steamed buns.' },
        { id: 'w1', zh: '想不吃包子。', pinyin: 'xiǎng bù chī bāozi.', en: '不 (bù) misplaced after 想 (xiǎng)' },
        { id: 'w2', zh: '怎么吃包子。', pinyin: 'zěnme chī bāozi.', en: 'asks how to eat instead' },
      ]),
      correctOptionId: 'c',
      explanation: 'Put 不 (bù) directly before 想 (xiǎng): 不想吃包子 (bù xiǎng chī bāozi).',
    },
    {
      id: 'qp-gr-l6-2',
      lessonId: 'lesson-6',
      source: 'additional',
      skillTag: 'Serial Verb',
      promptEn: 'Identify the proper sentence asking about transport:',
      promptZh: 'Target: “How are you going to Xi’an Restaurant?”',
      promptPinyin: 'Target: Manner / transport question',
      options: shuffle([
        { id: 'c', zh: '你怎么去西安饭店？', pinyin: 'Nǐ zěnme qù Xī’ān Fàndiàn?', en: 'Option A' },
        { id: 'w1', zh: '你去西安饭店怎么？', pinyin: 'Nǐ qù Xī’ān Fàndiàn zěnme?', en: 'Option B' },
        { id: 'w2', zh: '你多少去西安饭店？', pinyin: 'Nǐ duōshao qù Xī’ān Fàndiàn?', en: 'Option C' },
      ]),
      correctOptionId: 'c',
      explanation: 'Interrogative 怎么 (zěnme) sits right before the verb 去 (qù).',
    },
    {
      id: 'qp-gr-l6-3',
      lessonId: 'lesson-6',
      source: 'additional',
      skillTag: 'Serial Order',
      promptEn: 'Pick the valid order for “go to the supermarket to buy milk”:',
      promptZh: 'Target: Destination before purpose',
      promptPinyin: 'Target: 去 (qù) + Place + 买 (mǎi)',
      options: shuffle([
        { id: 'c', zh: '我去超市买牛奶。', pinyin: 'Wǒ qù chāoshì mǎi niúnǎi.', en: 'Option A' },
        { id: 'w1', zh: '我买牛奶去超市。', pinyin: 'Wǒ mǎi niúnǎi qù chāoshì.', en: 'Option B' },
        { id: 'w2', zh: '我去买超市牛奶。', pinyin: 'Wǒ qù mǎi chāoshì niúnǎi.', en: 'Option C' },
      ]),
      correctOptionId: 'c',
      explanation: 'Chinese places the destination 去超市 (qù chāoshì) right before the purpose action 买牛奶 (mǎi niúnǎi).',
    },
    {
      id: 'qp-gr-l6-4',
      lessonId: 'lesson-6',
      source: 'additional',
      skillTag: 'Phone Digit 幺',
      promptEn: 'How should 139-0107 be read aloud as a phone number?',
      promptZh: '139-0107',
      promptPinyin: 'Phone reading rule',
      options: shuffle([
        { id: 'c', zh: '幺三九 零幺零七', pinyin: 'yāo sān jiǔ líng yāo líng qī', en: 'Uses 幺 (yāo) for digit 1' },
        { id: 'w1', zh: '一三九 零一零七', pinyin: 'yī sān jiǔ líng yī líng qī', en: 'Uses counting 一 (yī)' },
        { id: 'w2', zh: '七三九 零七零幺', pinyin: 'qī sān jiǔ líng qī líng yāo', en: 'Swaps 1 and 7' },
      ]),
      correctOptionId: 'c',
      explanation: 'Always read digit 1 as 幺 (yāo) in phone numbers so listeners don’t confuse it with 七 (qī).',
    },
    {
      id: 'qp-gr-l6-5',
      lessonId: 'lesson-6',
      source: 'additional',
      skillTag: '哪儿 vs 那儿',
      promptEn: 'Which sentence correctly asks a friend WHERE they are going?',
      promptZh: 'Target: Asking destination',
      promptPinyin: 'Target: 哪儿 (nǎr) question',
      options: shuffle([
        { id: 'c', zh: '明天你去哪儿？', pinyin: 'Míngtiān nǐ qù nǎr?', en: 'Option A' },
        { id: 'w1', zh: '明天你去那儿？', pinyin: 'Míngtiān nǐ qù nàr?', en: 'Option B' },
        { id: 'w2', zh: '明天哪儿你去？', pinyin: 'Míngtiān nǎr nǐ qù?', en: 'Option C' },
      ]),
      correctOptionId: 'c',
      explanation: '哪儿 (nǎr, with 口 radical) asks “where?” and replaces the place right after 去 (qù).',
    },
  ];
  return shuffle(grammarBank.filter((q) => allowed.has(q.lessonId)));
}

export { TEXTBOOK_WEEKDAYS };
