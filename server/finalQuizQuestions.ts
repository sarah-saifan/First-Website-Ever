/**
 * Public, answer-key-free Final Quiz questions delivered by GET /api/quiz/questions.
 *
 * Strictly contains prompt text, audio triggers, and answer option labels ONLY.
 * Authoritative answer keys live exclusively in server/finalQuizAnswerKey.ts and
 * are NEVER shipped to the browser or client bundle.
 */

export interface PublicQuizOption {
  id: string;
  labelZh?: string;
  labelPinyin?: string;
  labelEn?: string;
}

export interface PublicQuizQuestion {
  id: string;
  promptEn: string;
  promptZh?: string;
  promptPinyin?: string;
  audioZh?: string;
  options: PublicQuizOption[];
}

export const PUBLIC_FINAL_QUIZ_QUESTIONS: readonly PublicQuizQuestion[] = [
  {
    id: 'ct-t1',
    promptEn: 'How do you ask "What is the date today?" in natural spoken Chinese?',
    audioZh: '今天几月几号？',
    options: [
      { id: 'a', labelZh: '今天几月几号？', labelPinyin: 'Jīntiān jǐ yuè jǐ hào?' },
      { id: 'b', labelZh: '今天星期几号？', labelPinyin: 'Jīntiān xīngqī jǐ hào?' },
      { id: 'c', labelZh: '今天几号几月？', labelPinyin: 'Jīntiān jǐ hào jǐ yuè?' },
    ],
  },
  {
    id: 'ct-t2',
    promptEn: 'Which option accurately says "Sunday"?',
    options: [
      { id: 'a', labelZh: '星期七', labelPinyin: 'xīngqī qī' },
      { id: 'b', labelZh: '星期天', labelPinyin: 'xīngqītiān' },
      { id: 'c', labelZh: '星期六', labelPinyin: 'xīngqīliù' },
    ],
  },
  {
    id: 'ct-t3',
    promptEn: 'Choose the missing word meaning "to rest":',
    promptZh: '今天我_____，不工作。',
    promptPinyin: 'Jīntiān wǒ _____, bù gōngzuò.',
    options: [
      { id: 'a', labelZh: '休息', labelPinyin: 'xiūxi', labelEn: 'rest' },
      { id: 'b', labelZh: '星期', labelPinyin: 'xīngqī', labelEn: 'week' },
      { id: 'c', labelZh: '号', labelPinyin: 'hào', labelEn: 'number/date' },
    ],
  },
  {
    id: 'kt-t1',
    promptEn: 'Choose the proper negative form for "I do not know how to cook."',
    options: [
      { id: 'a', labelZh: '我不会做饭。', labelPinyin: 'Wǒ bú huì zuò fàn.' },
      { id: 'b', labelZh: '我没会做饭。', labelPinyin: 'Wǒ méi huì zuò fàn.' },
      { id: 'c', labelZh: '我会不做饭。', labelPinyin: 'Wǒ huì bú zuò fàn.' },
    ],
  },
  {
    id: 'kt-t2',
    promptEn: 'Listen or read: which word means "noodles"?',
    promptZh: '面条儿',
    promptPinyin: 'miàntiáor',
    audioZh: '面条儿',
    options: [
      { id: 'a', labelZh: '饺子', labelPinyin: 'jiǎozi', labelEn: 'Dumplings' },
      { id: 'b', labelZh: '面条儿', labelPinyin: 'miàntiáor', labelEn: 'Noodles' },
      { id: 'c', labelZh: '包子', labelPinyin: 'bāozi', labelEn: 'Steamed buns' },
    ],
  },
  {
    id: 'kt-t3',
    promptEn: 'Pick the sentence meaning "She can make some Chinese dishes."',
    options: [
      { id: 'a', labelZh: '她会做一些中国菜。', labelPinyin: 'Tā huì zuò yìxiē Zhōngguó cài.' },
      { id: 'b', labelZh: '她想买中国面条儿。', labelPinyin: 'Tā xiǎng mǎi Zhōngguó miàntiáor.' },
      { id: 'c', labelZh: '她休息做饺子。', labelPinyin: 'Tā xiūxi zuò jiǎozi.' },
    ],
  },
  {
    id: 'mk-t1',
    promptEn: 'Which word means "things / stuff" bought at the market?',
    promptZh: '东西',
    promptPinyin: 'dōngxi',
    audioZh: '东西',
    options: [
      { id: 'a', labelZh: '东西', labelPinyin: 'dōngxi' },
      { id: 'b', labelZh: '那边', labelPinyin: 'nàbiān' },
      { id: 'c', labelZh: '晚饭', labelPinyin: 'wǎnfàn' },
    ],
  },
  {
    id: 'mk-t2',
    promptEn: 'Choose the right word order for "go to the supermarket to buy buns."',
    options: [
      { id: 'a', labelZh: '买包子去超市', labelPinyin: 'mǎi bāozi qù chāoshì' },
      { id: 'b', labelZh: '去超市买包子', labelPinyin: 'qù chāoshì mǎi bāozi' },
      { id: 'c', labelZh: '超市买去包子', labelPinyin: 'chāoshì mǎi qù bāozi' },
    ],
  },
  {
    id: 'mk-t3',
    promptEn: 'What are you ordering if you ask for this drink?',
    promptZh: '牛奶',
    promptPinyin: 'niúnǎi',
    audioZh: '牛奶',
    options: [
      { id: 'a', labelEn: 'Steamed buns' },
      { id: 'b', labelEn: 'Milk' },
      { id: 'c', labelEn: 'Noodles' },
    ],
  },
  {
    id: 'th-t1',
    promptEn: 'In Chinese phone numbers, how is the digit "1" pronounced aloud?',
    options: [
      { id: 'a', labelZh: '幺', labelPinyin: 'yāo' },
      { id: 'b', labelZh: '二', labelPinyin: 'èr' },
      { id: 'c', labelZh: '七', labelPinyin: 'qī' },
    ],
  },
] as const;
