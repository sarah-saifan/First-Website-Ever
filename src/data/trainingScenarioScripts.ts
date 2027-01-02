import { LESSON_WORLDS } from './lessonWorlds';
import {
  CanonicalDialogueScript,
  TrainingScope,
} from './trainingWorldTypes';

/**
 * Applied & Integrated Dialogue Scripts for Phone Chat Simulation.
 *
 * Strict curriculum discipline:
 * - Every Chinese word, grammar pattern, and character comes exclusively from
 *   New HSK Course 1 Lessons 5 & 6 (plus explicit textbook character names).
 * - Every script is clearly marked `source: 'additional'` so learners can
 *   distinguish original textbook scenes from creative application scenes.
 * - Zero OCR notes exposed.
 */

function portraitFor(lessonId: 'lesson-5' | 'lesson-6', idx: number): string | undefined {
  const chars = LESSON_WORLDS[lessonId].characters;
  return chars[idx % chars.length]?.portraitUrl;
}

export const PHONE_CHAT_APPLIED_SCRIPTS: CanonicalDialogueScript[] = [
  {
    id: 'chat-l5-sunday',
    lessonId: 'lesson-5',
    label: 'Applied · Weekend Check-In',
    audioTrack: 'Chat-5A',
    settingZh: '星期六聊天儿，计划做饭。',
    settingPinyin: 'Xīngqīliù liáotiānr, jìhuà zuò fàn.',
    settingEn: 'A friend checks today’s date and asks if you can cook noodles or dumplings.',
    speakers: [
      {
        zh: '王一雪',
        pinyin: 'Wáng Yīxuě',
        en: 'Wang Yixue',
        portraitUrl: portraitFor('lesson-5', 0),
      },
      {
        zh: '你',
        pinyin: 'Nǐ',
        en: 'You',
        portraitUrl: portraitFor('lesson-5', 1),
      },
    ],
    lines: [
      {
        id: 'cl5a-1',
        speakerZh: '王一雪',
        speakerPinyin: 'Wáng Yīxuě',
        speakerEn: 'Wang Yixue',
        zh: '今天十月十八号。今天星期六吗？你休息吗？',
        pinyin: 'Jīntiān shí yuè shíbā hào. Jīntiān xīngqīliù ma? Nǐ xiūxi ma?',
        en: 'Today is October 18th. Is today Saturday? Are you off?',
      },
      {
        id: 'cl5a-2',
        speakerZh: '你',
        speakerPinyin: 'Nǐ',
        speakerEn: 'You',
        zh: '今天星期六，我休息。',
        pinyin: 'Jīntiān xīngqīliù, wǒ xiūxi.',
        en: 'Today is Saturday, I am off.',
      },
      {
        id: 'cl5a-3',
        speakerZh: '王一雪',
        speakerPinyin: 'Wáng Yīxuě',
        speakerEn: 'Wang Yixue',
        zh: '太好了！你会做面条儿吗？',
        pinyin: 'Tài hǎo le! Nǐ huì zuò miàntiáor ma?',
        en: 'Great! Do you know how to make noodles?',
      },
      {
        id: 'cl5a-4',
        speakerZh: '你',
        speakerPinyin: 'Nǐ',
        speakerEn: 'You',
        zh: '我会做面条儿！',
        pinyin: 'Wǒ huì zuò miàntiáor!',
        en: 'I can make noodles!',
      },
    ],
    source: 'additional',
  },
  {
    id: 'chat-l6-repair',
    lessonId: 'lesson-6',
    label: 'Applied · Fix the Order!',
    audioTrack: 'Chat-6A',
    settingZh: '朋友记错了你想买的东西和日期。',
    settingPinyin: 'Péngyou jì cuò le nǐ xiǎng mǎi de dōngxi hé rìqī.',
    settingEn: 'A friend mixed up what you want to eat and when you are going shopping — clarify politely!',
    speakers: [
      {
        zh: '陈天中',
        pinyin: 'Chén Tiānzhōng',
        en: 'Chen Tianzhong',
        portraitUrl: portraitFor('lesson-6', 0),
      },
      {
        zh: '你',
        pinyin: 'Nǐ',
        en: 'You',
        portraitUrl: portraitFor('lesson-6', 1),
      },
    ],
    lines: [
      {
        id: 'cl6a-1',
        speakerZh: '陈天中',
        speakerPinyin: 'Chén Tiānzhōng',
        speakerEn: 'Chen Tianzhong',
        zh: '晚饭你想吃包子吗？',
        pinyin: 'Wǎnfàn nǐ xiǎng chī bāozi ma?',
        en: 'Do you want to eat steamed buns for dinner?',
      },
      {
        id: 'cl6a-2',
        speakerZh: '你',
        speakerPinyin: 'Nǐ',
        speakerEn: 'You',
        zh: '我不想吃包子，我想吃米饭。',
        pinyin: 'Wǒ bù xiǎng chī bāozi, wǒ xiǎng chī mǐfàn.',
        en: 'I do not want buns; I want cooked rice.',
      },
      {
        id: 'cl6a-3',
        speakerZh: '陈天中',
        speakerPinyin: 'Chén Tiānzhōng',
        speakerEn: 'Chen Tianzhong',
        zh: '好的！那我们今天去超市买牛奶吗？',
        pinyin: 'Hǎo de! Nà wǒmen jīntiān qù chāoshì mǎi niúnǎi ma?',
        en: 'Okay! Then are we going to the supermarket today to buy milk?',
      },
      {
        id: 'cl6a-4',
        speakerZh: '你',
        speakerPinyin: 'Nǐ',
        speakerEn: 'You',
        zh: '明天我去超市买一些牛奶。',
        pinyin: 'Míngtiān wǒ qù chāoshì mǎi yìxiē niúnǎi.',
        en: 'Tomorrow I am going to the supermarket to buy some milk.',
      },
    ],
    source: 'additional',
  },
  {
    id: 'chat-l6-taxi-phone',
    lessonId: 'lesson-6',
    label: 'Applied · Taxi & New Number',
    audioTrack: 'Chat-6B',
    settingZh: '朋友问怎么去西安饭店和你的手机号。',
    settingPinyin: 'Péngyou wèn zěnme qù Xī’ān Fàndiàn hé nǐ de shǒujī hào.',
    settingEn: 'Tell your friend how to travel to Xi’an Restaurant and send your new number (15210487731).',
    speakers: [
      {
        zh: '李文',
        pinyin: 'Lǐ Wén',
        en: 'Li Wen',
        portraitUrl: portraitFor('lesson-6', 0),
      },
      {
        zh: '你',
        pinyin: 'Nǐ',
        en: 'You',
        portraitUrl: portraitFor('lesson-6', 1),
      },
    ],
    lines: [
      {
        id: 'cl6b-1',
        speakerZh: '李文',
        speakerPinyin: 'Lǐ Wén',
        speakerEn: 'Li Wen',
        zh: '明天我们怎么去西安饭店吃晚饭？',
        pinyin: 'Míngtiān wǒmen zěnme qù Xī’ān Fàndiàn chī wǎnfàn?',
        en: 'How are we going to Xi’an Restaurant for dinner tomorrow?',
      },
      {
        id: 'cl6b-2',
        speakerZh: '你',
        speakerPinyin: 'Nǐ',
        speakerEn: 'You',
        zh: '我们坐出租车去。',
        pinyin: 'Wǒmen zuò chūzūchē qù.',
        en: 'Let us take a taxi.',
      },
      {
        id: 'cl6b-3',
        speakerZh: '李文',
        speakerPinyin: 'Lǐ Wén',
        speakerEn: 'Li Wen',
        zh: '好的！你的新手机号是多少？',
        pinyin: 'Hǎo de! Nǐ de xīn shǒujī hào shì duōshao?',
        en: 'Okay! What is your new mobile phone number?',
      },
      {
        id: 'cl6b-4',
        speakerZh: '你',
        speakerPinyin: 'Nǐ',
        speakerEn: 'You',
        zh: '我的手机号是 15210487731。',
        pinyin: 'Wǒ de shǒujī hào shì yāo wǔ èr yāo líng sì bā qī qī sān yāo.',
        en: 'My mobile number is 15210487731.',
      },
    ],
    source: 'additional',
  },
  {
    id: 'chat-mix-group',
    lessonId: 'lesson-6',
    label: 'Integrated L5+L6 · Group Dinner Plan',
    audioTrack: 'Int-Chat',
    settingZh: '朋友群聊：星期日去哪儿吃晚饭？',
    settingPinyin: 'Péngyou qúnliáo: xīngqīrì qù nǎr chī wǎnfàn?',
    settingEn: 'Read two messages from your friends, notice who cannot cook, and help pick Sunday’s plan!',
    speakers: [
      {
        zh: '王一雪',
        pinyin: 'Wáng Yīxuě',
        en: 'Wang Yixue',
        portraitUrl: portraitFor('lesson-5', 0),
      },
      {
        zh: '你',
        pinyin: 'Nǐ',
        en: 'You',
        portraitUrl: portraitFor('lesson-6', 1),
      },
      {
        zh: '李文',
        pinyin: 'Lǐ Wén',
        en: 'Li Wen',
        portraitUrl: portraitFor('lesson-6', 0),
      },
    ],
    lines: [
      {
        id: 'cmix-1',
        speakerZh: '王一雪',
        speakerPinyin: 'Wáng Yīxuě',
        speakerEn: 'Wang Yixue',
        zh: '明天星期日，我们都休息！',
        pinyin: 'Míngtiān xīngqīrì, wǒmen dōu xiūxi!',
        en: 'Tomorrow is Sunday — we are all off!',
      },
      {
        id: 'cmix-2',
        speakerZh: '李文',
        speakerPinyin: 'Lǐ Wén',
        speakerEn: 'Li Wen',
        zh: '我不会做饭。我们去哪儿吃晚饭？',
        pinyin: 'Wǒ bú huì zuò fàn. Wǒmen qù nǎr chī wǎnfàn?',
        en: 'I do not know how to cook. Where should we go for dinner?',
      },
      {
        id: 'cmix-3',
        speakerZh: '你',
        speakerPinyin: 'Nǐ',
        speakerEn: 'You',
        zh: '我们去西安饭店吃晚饭。',
        pinyin: 'Wǒmen qù Xī’ān Fàndiàn chī wǎnfàn.',
        en: 'Let us go to Xi’an Restaurant for dinner.',
      },
      {
        id: 'cmix-4',
        speakerZh: '王一雪',
        speakerPinyin: 'Wáng Yīxuě',
        speakerEn: 'Wang Yixue',
        zh: '好啊！那边的包子非常好吃。我们怎么去？',
        pinyin: 'Hǎo a! Nàbiān de bāozi fēicháng hǎochī. Wǒmen zěnme qù?',
        en: 'Great! The buns there are delicious. How shall we get there?',
      },
      {
        id: 'cmix-5',
        speakerZh: '你',
        speakerPinyin: 'Nǐ',
        speakerEn: 'You',
        zh: '坐出租车去！',
        pinyin: 'Zuò chūzūchē qù!',
        en: 'Let us take a taxi!',
      },
    ],
    source: 'additional',
  },
];

export function filterAppliedScripts(
  list: CanonicalDialogueScript[],
  scope: TrainingScope
): CanonicalDialogueScript[] {
  if (scope === 'mixed') return list;
  // Include integrated scripts only in mixed scope so single-lesson scopes stay pure
  return list.filter((s) => s.lessonId === scope && !s.id.startsWith('act-mix-') && !s.id.startsWith('chat-mix-'));
}
