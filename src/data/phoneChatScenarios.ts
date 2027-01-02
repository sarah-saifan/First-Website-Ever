import { ChatReplyBranchRule } from './trainingPinyinIme';

export interface WordTrayChip {
  zh: string;
  pinyin: string;
  en: string;
}

export interface ChatTurnEnhancement {
  /** Short friendly prompt describing what to reply in this situation */
  goalEn: string;
  /** Optional tiny hint chip showing topic words (never full sentence) */
  hint1Zh: string;
  hint1Pinyin: string;
  /** Note formatted with `Hanzi (pinyin, english)` for AnnotatedProse rendering */
  hint1NoteEn: string;
  /** Second hint showing the sentence pattern / Pinyin outline */
  hint2Pinyin: string;
  hint2NoteEn: string;
  /** Single-word curriculum chips for Easy mode (never full-phrase answers) */
  wordTray: WordTrayChip[];
  /** True when the student should reply with a phone number (`1` -> `yāo`) */
  isPhoneNumberTurn?: boolean;
  /** Branching semantic rules accepting valid curriculum alternatives */
  branches: ChatReplyBranchRule[];
  /** Specific friendly feedback when a reply is partially right */
  closeKeywords: { words: string[]; feedback: string }[];
  /** Default coaching message when reply does not fit yet */
  missingHint: string;
}

export interface ChatScenarioMeta {
  scriptId: string;
  contactStatusEn: string;
  contactStatusZh: string;
  contactStatusPinyin: string;
  isGroupChat?: boolean;
  introEn: string;
  objectiveEn: string;
  example?: { zh: string; pinyin: string; en: string };
  closingReaction?: { zh: string; pinyin: string; en: string };
  turns: Record<string, ChatTurnEnhancement>;
}

const SCENARIO_META: Record<string, ChatScenarioMeta> = {
  // ---------------------------------------------------------------------------
  // Lesson 5 · Text 1 — Dates & Day Off (At Home)
  // ---------------------------------------------------------------------------
  'l5-text-1': {
    scriptId: 'l5-text-1',
    contactStatusEn: 'At home',
    contactStatusZh: '在家里',
    contactStatusPinyin: 'Zài jiā li',
    introEn: 'Liu Ming is messaging you from home to check today’s date and plan the day.',
    objectiveEn: 'Tell him today is the 8th, then tell him what day it is and that you are off.',
    example: { zh: '今天8号。', pinyin: 'Jīntiān bā hào.', en: 'Today is the 8th.' },
    closingReaction: {
      zh: '好的！星期日休息真好！',
      pinyin: 'Hǎo de! Xīngqīrì xiūxi zhēn hǎo!',
      en: 'Nice! Having Sunday off is really great!',
    },
    turns: {
      'l5-t1-2': {
        goalEn: 'Tell Liu Ming today is the 8th.',
        hint1Zh: '今天 · 号',
        hint1Pinyin: 'jīntiān · hào',
        hint1NoteEn: 'Start with 今天 (jīntiān, today) + 8 + 号 (hào, date).',
        hint2Pinyin: 'Jīntiān bā hào.',
        hint2NoteEn: 'Pattern: 今天 (jīntiān) + 8 + 号 (hào) or 八号 (bā hào).',
        wordTray: [
          { zh: '今天', pinyin: 'jīntiān', en: 'today' },
          { zh: '8号', pinyin: 'bā hào', en: 'the 8th' },
          { zh: '八号', pinyin: 'bā hào', en: 'the 8th' },
          { zh: '9月', pinyin: 'jiǔyuè', en: 'September' },
          { zh: '是', pinyin: 'shì', en: 'is' },
        ],
        branches: [
          {
            id: 'date-8-with-month',
            label: 'Today is the 8th',
            match: (n) => /(九月|9月|五月|5月|六月|6月)(8|八)(号|日)/.test(n),
            praiseEn: 'Awesome! Giving the month and date sounds super natural.',
            partnerReaction: {
              zh: '好的！',
              pinyin: 'Hǎo de!',
              en: 'Got it!',
            },
          },
          {
            id: 'date-8-short',
            label: 'Today is the 8th',
            match: (n) =>
              n === '8号' ||
              n === '八号' ||
              n === '8日' ||
              n === '八日' ||
              n === '今天8号' ||
              n === '今天八号' ||
              n === '今天8日' ||
              n === '今天八日' ||
              n === '今天是8号' ||
              n === '今天是八号' ||
              n === '今天是8日',
            praiseEn: 'Clear date reply!',
            partnerReaction: {
              zh: '好的！',
              pinyin: 'Hǎo de!',
              en: 'Got it!',
            },
          },
        ],
        closeKeywords: [
          {
            words: ['今天'],
            feedback: 'Good start with 今天 (jīntiān)! Now add the number 8 and 号 (hào).',
          },
          {
            words: ['8', '八'],
            feedback: 'You have 8 — add 号 (hào) or 日 (rì) so it means the 8th.',
          },
        ],
        missingHint: 'Answer the date question using 今天 (jīntiān, today) + 8 + 号 (hào) or 八号 (bā hào).',
      },
      'l5-t1-4': {
        goalEn: 'Say today is Sunday and that you are off.',
        hint1Zh: '星期日 / 星期天 · 休息',
        hint1Pinyin: 'xīngqīrì / xīngqītiān · xiūxi',
        hint1NoteEn: 'Both 星期日 (xīngqīrì) and 星期天 (xīngqītiān) mean Sunday.',
        hint2Pinyin: 'Jīntiān xīngqīrì, wǒ xiūxi.',
        hint2NoteEn: 'Combine Sunday with 我休息 (wǒ xiūxi, I am off).',
        wordTray: [
          { zh: '今天', pinyin: 'jīntiān', en: 'today' },
          { zh: '星期日', pinyin: 'xīngqīrì', en: 'Sunday' },
          { zh: '星期天', pinyin: 'xīngqītiān', en: 'Sunday' },
          { zh: '我', pinyin: 'wǒ', en: 'I' },
          { zh: '休息', pinyin: 'xiūxi', en: 'off / rest' },
        ],
        branches: [
          {
            id: 'sunday-off',
            label: 'Today is Sunday and I am off',
            match: (n) => (n.includes('星期日') || n.includes('星期天')) && n.includes('休息'),
            praiseEn: 'Great! Both Sunday forms sound super natural.',
          },
          {
            id: 'sunday-only',
            label: 'Today is Sunday',
            match: (n) =>
              n === '星期日' ||
              n === '星期天' ||
              n === '今天星期日' ||
              n === '今天星期天' ||
              n === '今天是星期日' ||
              n === '今天是星期天',
            praiseEn: 'Good answer! Next time you can also add 我休息 (wǒ xiūxi).',
          },
        ],
        closeKeywords: [
          {
            words: ['星期'],
            feedback: 'Right topic! Use 星期日 (xīngqīrì) or 星期天 (xīngqītiān) and add 休息 (xiūxi).',
          },
          {
            words: ['休息'],
            feedback: 'Nice use of 休息 (xiūxi)! Don’t forget to say it is Sunday too.',
          },
        ],
        missingHint: 'Say today is Sunday with 星期日 (xīngqīrì) or 星期天 (xīngqītiān) and 我休息 (wǒ xiūxi).',
      },
    },
  },

  // ---------------------------------------------------------------------------
  // Lesson 5 · Text 2 — Cooking Skills (On Break at Work)
  // ---------------------------------------------------------------------------
  'l5-text-2': {
    scriptId: 'l5-text-2',
    contactStatusEn: 'On break',
    contactStatusZh: '休息时聊天儿',
    contactStatusPinyin: 'Xiūxi shí liáotiānr',
    introEn: 'Wang Yixue is texting you during a break to ask if you know how to cook.',
    objectiveEn: 'Tell her whether you can cook, then share what dishes you can make.',
    example: { zh: '我会做。', pinyin: 'Wǒ huì zuò.', en: 'I can cook.' },
    closingReaction: {
      zh: '非常好吃！星期天我也想吃！',
      pinyin: 'Fēicháng hǎochī! Xīngqītiān wǒ yě xiǎng chī!',
      en: 'So delicious! I want to eat some on Sunday too!',
    },
    turns: {
      'l5-t2-2': {
        goalEn: 'Answer whether you know how to cook (yes or no both work!).',
        hint1Zh: '我会做 / 不会',
        hint1Pinyin: 'wǒ huì zuò / bú huì',
        hint1NoteEn: 'Use 会 (huì, can) for a learned skill, or 不会 (bú huì, cannot).',
        hint2Pinyin: 'Wǒ huì zuò. / Wǒ bú huì zuò.',
        hint2NoteEn: 'Try 我会做 (wǒ huì zuò) or 我不会做 (wǒ bú huì zuò).',
        wordTray: [
          { zh: '我', pinyin: 'wǒ', en: 'I' },
          { zh: '会', pinyin: 'huì', en: 'can' },
          { zh: '不会', pinyin: 'bú huì', en: 'cannot' },
          { zh: '做', pinyin: 'zuò', en: 'cook / make' },
          { zh: '做饭', pinyin: 'zuò fàn', en: 'cook' },
        ],
        branches: [
          {
            id: 'can-cook',
            label: 'I can cook',
            match: (n) =>
              !n.includes('不') &&
              (n === '会' ||
                n === '我会' ||
                n === '会做' ||
                n === '我会做' ||
                n === '我会做饭' ||
                n === '会做饭' ||
                n === '是' ||
                n === '是的我会做'),
            praiseEn: 'Nice! Using 会 (huì) expresses a learned skill.',
            partnerReaction: {
              zh: '真好！',
              pinyin: 'Zhēn hǎo!',
              en: 'That’s really great!',
            },
          },
          {
            id: 'cannot-cook',
            label: 'I cannot cook',
            match: (n) =>
              n === '不会' ||
              n === '我不会' ||
              n === '不会做' ||
              n === '我不会做' ||
              n === '我不会做饭' ||
              n === '不会做饭',
            praiseEn: 'Honest answer! Saying you cannot cook yet works naturally too.',
            partnerReaction: {
              zh: '我会做面条儿和饺子！',
              pinyin: 'Wǒ huì zuò miàntiáor hé jiǎozi!',
              en: 'I can make noodles and dumplings!',
            },
          },
        ],
        closeKeywords: [
          {
            words: ['做', '饭'],
            feedback: 'You have the verb! Add 会 (huì, can) or 不会 (bú huì, cannot) before 做 (zuò).',
          },
        ],
        missingHint: 'Reply with 会 (huì, can) or 不会 (bú huì, cannot), like 我会做 (wǒ huì zuò).',
      },
      'l5-t2-4': {
        goalEn: 'Share at least one dish you can make (noodles, dumplings, or dishes).',
        hint1Zh: '面条儿 · 饺子 · 菜',
        hint1Pinyin: 'miàntiáor · jiǎozi · cài',
        hint1NoteEn: 'Pick any Lesson 5 food you want to mention!',
        hint2Pinyin: 'Wǒ huì zuò miàntiáor / jiǎozi / cài.',
        hint2NoteEn: 'Pattern: 我会做 (wǒ huì zuò) + a food word.',
        wordTray: [
          { zh: '我会做', pinyin: 'wǒ huì zuò', en: 'I can make' },
          { zh: '面条儿', pinyin: 'miàntiáor', en: 'noodles' },
          { zh: '饺子', pinyin: 'jiǎozi', en: 'dumplings' },
          { zh: '一些', pinyin: 'yìxiē', en: 'some' },
          { zh: '菜', pinyin: 'cài', en: 'dishes' },
          { zh: '星期天', pinyin: 'xīngqītiān', en: 'Sunday' },
        ],
        branches: [
          {
            id: 'cook-noodles-dumplings',
            label: 'I can make noodles, dumplings, and dishes',
            match: (n) =>
              (n.includes('会做') || n.includes('不会做')) &&
              (n.includes('面条') || n.includes('饺子')) &&
              n.includes('菜'),
            praiseEn: 'Full natural answer — great job combining food words!',
          },
          {
            id: 'cook-dumplings',
            label: 'I can make dumplings',
            match: (n) => n.includes('会做') && n.includes('饺子'),
            praiseEn: 'Yum! Valid Lesson 5 reply about dumplings.',
            partnerReaction: {
              zh: '饺子很好吃！',
              pinyin: 'Jiǎozi hěn hǎochī!',
              en: 'Dumplings are very tasty!',
            },
          },
          {
            id: 'cook-noodles',
            label: 'I can make noodles',
            match: (n) => n.includes('会做') && n.includes('面条'),
            praiseEn: 'Yum! Valid Lesson 5 reply about noodles.',
            partnerReaction: {
              zh: '面条儿很好吃！',
              pinyin: 'Miàntiáor hěn hǎochī!',
              en: 'Noodles are very tasty!',
            },
          },
          {
            id: 'cook-other-food',
            label: 'I can make food',
            match: (n) =>
              n.includes('会做') &&
              (n.includes('菜') || n.includes('米饭') || n.includes('包子')),
            praiseEn: 'Nice creative reply using your Chinese vocabulary!',
          },
        ],
        closeKeywords: [
          {
            words: ['面条', '饺子', '菜', '米饭', '包子'],
            feedback: 'Great food word! Put 我会做 (wǒ huì zuò) in front to say “I can make…”.',
          },
          {
            words: ['会做', '会'],
            feedback: 'Good start! Add a food like 面条儿 (miàntiáor), 饺子 (jiǎozi), or 菜 (cài).',
          },
        ],
        missingHint: 'Use 我会做 (wǒ huì zuò) + 面条儿 (miàntiáor), 饺子 (jiǎozi), or 菜 (cài).',
      },
    },
  },

  // ---------------------------------------------------------------------------
  // Lesson 5 · Text 3 — New Computer (After Work)
  // ---------------------------------------------------------------------------
  'l5-text-3': {
    scriptId: 'l5-text-3',
    contactStatusEn: 'After work',
    contactStatusZh: '下班后聊天儿',
    contactStatusPinyin: 'Xiàbān hòu liáotiānr',
    introEn: 'Wang Yixue notices you after work and asks about your shiny new computer.',
    objectiveEn: 'Reply naturally to three quick messages about getting off work and your new computer.',
    example: { zh: '下班了。', pinyin: 'Xiàbān le.', en: 'I’m off work.' },
    turns: {
      'l5-t3-2': {
        goalEn: 'Let her know you are off work.',
        hint1Zh: '下班了',
        hint1Pinyin: 'xiàbān le',
        hint1NoteEn: 'Add 了 (le) after 下班 (xiàbān) to show it has happened.',
        hint2Pinyin: 'Xiàbān le. / Wǒ xiàbān le.',
        hint2NoteEn: 'Short and natural: 下班了 (xiàbān le)!',
        wordTray: [
          { zh: '我', pinyin: 'wǒ', en: 'I' },
          { zh: '下班', pinyin: 'xiàbān', en: 'get off work' },
          { zh: '下班了', pinyin: 'xiàbān le', en: 'off work now' },
          { zh: '是的', pinyin: 'shì de', en: 'yes' },
        ],
        branches: [
          {
            id: 'off-work-yes',
            label: 'Yes, I am off work',
            match: (n) =>
              n === '下班了' ||
              n === '我下班了' ||
              n === '是的下班了' ||
              n === '是的我下班了' ||
              n === '是下班了' ||
              n === '是',
            praiseEn: 'Natural reply!',
          },
        ],
        closeKeywords: [
          {
            words: ['下班'],
            feedback: 'So close! Add 了 (le) after 下班 (xiàbān) to show you are already off work.',
          },
        ],
        missingHint: 'Say you are off work with 下班了 (xiàbān le).',
      },
      'l5-t3-4': {
        goalEn: 'Confirm that it is your new computer.',
        hint1Zh: '是的 · 我的 · 新电脑',
        hint1Pinyin: 'shì de · wǒ de · xīn diànnǎo',
        hint1NoteEn: 'Confirm with 是的 (shì de, yes) and mention 新电脑 (xīn diànnǎo).',
        hint2Pinyin: 'Shì de, zhè shì wǒ de xīn diànnǎo.',
        hint2NoteEn: 'Pattern: 是的 (shì de) + 这是我的新电脑 (zhè shì wǒ de xīn diànnǎo).',
        wordTray: [
          { zh: '是的', pinyin: 'shì de', en: 'yes' },
          { zh: '这是', pinyin: 'zhè shì', en: 'this is' },
          { zh: '我的', pinyin: 'wǒ de', en: 'my' },
          { zh: '新', pinyin: 'xīn', en: 'new' },
          { zh: '电脑', pinyin: 'diànnǎo', en: 'computer' },
        ],
        branches: [
          {
            id: 'yes-new-pc',
            label: 'Yes, it is my new computer',
            match: (n) => (n.includes('是') || n.includes('我的')) && n.includes('电脑'),
            praiseEn: 'Spot on! Clear and polite.',
          },
          {
            id: 'yes-short',
            label: 'Yes, it is',
            match: (n) => n === '是的' || n === '是',
            praiseEn: 'Short and natural! Adding 我的新电脑 (wǒ de xīn diànnǎo) makes it even richer.',
          },
        ],
        closeKeywords: [
          {
            words: ['电脑'],
            feedback: 'Nice! Add 是的 (shì de, yes) or 我的 (wǒ de, my) to complete your answer.',
          },
          {
            words: ['新'],
            feedback: 'You got 新 (xīn, new)! Now add 电脑 (diànnǎo, computer).',
          },
        ],
        missingHint: 'Confirm it is yours using 是的 (shì de) and 电脑 (diànnǎo).',
      },
      'l5-t3-6': {
        goalEn: 'Tell her you really like it too!',
        hint1Zh: '我 · 也 · 很喜欢',
        hint1Pinyin: 'wǒ · yě · hěn xǐhuan',
        hint1NoteEn: 'Use 也 (yě, also) + 很喜欢 (hěn xǐhuan, really like) + 它 (tā, it).',
        hint2Pinyin: 'Wǒ yě hěn xǐhuan tā.',
        hint2NoteEn: 'Remember 它 (tā) means “it” for objects!',
        wordTray: [
          { zh: '我', pinyin: 'wǒ', en: 'I' },
          { zh: '也', pinyin: 'yě', en: 'also' },
          { zh: '很', pinyin: 'hěn', en: 'very' },
          { zh: '喜欢', pinyin: 'xǐhuan', en: 'like' },
          { zh: '它', pinyin: 'tā', en: 'it' },
        ],
        branches: [
          {
            id: 'like-it-too',
            label: 'I really like it too',
            match: (n) =>
              n.includes('喜欢') &&
              (n.includes('我') || n.includes('也') || n.includes('它') || n.includes('电脑')),
            praiseEn: 'Warm, natural reply!',
          },
        ],
        closeKeywords: [
          {
            words: ['喜欢'],
            feedback: 'Great verb! Add 我也很 (wǒ yě hěn) before 喜欢 (xǐhuan) and 它 (tā) after.',
          },
          {
            words: ['好看'],
            feedback: 'Nice adjective! To say you like it too, use 喜欢 (xǐhuan, like).',
          },
        ],
        missingHint: 'Tell her you like it too using 喜欢 (xǐhuan, like) and 它 (tā, it).',
      },
    },
  },

  // ---------------------------------------------------------------------------
  // Lesson 6 · Text 1 — Exchanging Phone Numbers (On Campus)
  // ---------------------------------------------------------------------------
  'l6-text-1': {
    scriptId: 'l6-text-1',
    contactStatusEn: 'On campus',
    contactStatusZh: '在校园里',
    contactStatusPinyin: 'Zài xiàoyuán li',
    introEn: 'Li Wen wants to add your cell phone number on campus. Remember: digit 1 is read as yāo!',
    objectiveEn: 'Share Bai Jiayue’s phone number (433601493190), then confirm Li Wen’s number.',
    example: { zh: '好的。', pinyin: 'Hǎo de.', en: 'Okay / Got it.' },
    closingReaction: {
      zh: '好的，星期日再见！',
      pinyin: 'Hǎo de, xīngqīrì zài jiàn!',
      en: 'Got it, see you on Sunday!',
    },
    turns: {
      'l6-t1-2': {
        goalEn: 'Give the textbook phone number: 433601493190.',
        hint1Zh: '我的手机号是 433601493190',
        hint1Pinyin: 'wǒ de shǒujī hào shì sì sān sān liù líng yāo sì jiǔ sān yāo jiǔ líng',
        hint1NoteEn: 'Type digits directly — no Pinyin conversion needed for numbers!',
        hint2Pinyin: 'Wǒ de shǒujī hào shì 433601493190.',
        hint2NoteEn: 'Start with 我的手机号是 (wǒ de shǒujī hào shì) or type 433601493190.',
        isPhoneNumberTurn: true,
        wordTray: [
          { zh: '我的', pinyin: 'wǒ de', en: 'my' },
          { zh: '手机号', pinyin: 'shǒujī hào', en: 'phone number' },
          { zh: '是', pinyin: 'shì', en: 'is' },
        ],
        branches: [
          {
            id: 'phone-full',
            label: 'My phone number is 433601493190',
            match: (n) => n.includes('433601493190'),
            praiseEn: 'Numbers saved! Remember: 1 is read as yāo in phone numbers.',
          },
        ],
        closeKeywords: [
          {
            words: ['手机号'],
            feedback: 'Great phrasing! Now type the digits 433601493190 right after it.',
          },
          {
            words: ['4336'],
            feedback: 'Almost! Double-check all 12 digits: 433601493190.',
          },
        ],
        missingHint: 'Type 我的手机号是 (wǒ de shǒujī hào shì) followed by 433601493190.',
      },
      'l6-t1-4': {
        goalEn: 'Confirm that you got Li Wen’s phone number.',
        hint1Zh: '好的 / 好',
        hint1Pinyin: 'hǎo de / hǎo',
        hint1NoteEn: 'A short polite “Okay / Got it!” fits right here.',
        hint2Pinyin: 'Hǎo de.',
        hint2NoteEn: 'Try 好的 (hǎo de, got it) or 好 (hǎo, okay).',
        wordTray: [
          { zh: '好', pinyin: 'hǎo', en: 'okay' },
          { zh: '好的', pinyin: 'hǎo de', en: 'got it' },
        ],
        branches: [
          {
            id: 'got-it',
            label: 'Okay / Got it',
            match: (n) => n === '好的' || n === '好' || n === '是' || n === '是的',
            praiseEn: 'Polite and natural!',
          },
        ],
        closeKeywords: [],
        missingHint: 'Reply with 好的 (hǎo de, got it) or 好 (hǎo, okay).',
      },
    },
  },

  // ---------------------------------------------------------------------------
  // Lesson 6 · Text 2 — Supermarket Plans (After Class)
  // ---------------------------------------------------------------------------
  'l6-text-2': {
    scriptId: 'l6-text-2',
    contactStatusEn: 'After class',
    contactStatusZh: '在教室里',
    contactStatusPinyin: 'Zài jiàoshì li',
    introEn: 'Chen Tianzhong messages you after class to ask about your plans for tomorrow.',
    objectiveEn: 'Tell him you want to go shopping at the supermarket and what you want to buy.',
    example: { zh: '我想去超市。', pinyin: 'Wǒ xiǎng qù chāoshì.', en: 'I want to go to the supermarket.' },
    closingReaction: {
      zh: '好！我也很喜欢！',
      pinyin: 'Hǎo! Wǒ yě hěn xǐhuan!',
      en: 'Nice! I really like that too!',
    },
    turns: {
      'l6-t2-2': {
        goalEn: 'Tell him where you want to go tomorrow (supermarket to buy things).',
        hint1Zh: '我想去 · 超市 · 买东西',
        hint1Pinyin: 'wǒ xiǎng qù · chāoshì · mǎi dōngxi',
        hint1NoteEn: 'Serial verb pattern: 去 (qù) + place + 买东西 (mǎi dōngxi).',
        hint2Pinyin: 'Wǒ xiǎng qù chāoshì mǎi dōngxi.',
        hint2NoteEn: 'Try 我想去超市买东西 (wǒ xiǎng qù chāoshì mǎi dōngxi).',
        wordTray: [
          { zh: '我', pinyin: 'wǒ', en: 'I' },
          { zh: '想', pinyin: 'xiǎng', en: 'want to' },
          { zh: '去', pinyin: 'qù', en: 'go' },
          { zh: '超市', pinyin: 'chāoshì', en: 'supermarket' },
          { zh: '买东西', pinyin: 'mǎi dōngxi', en: 'shop / buy things' },
        ],
        branches: [
          {
            id: 'supermarket-shop',
            label: 'I want to go to the supermarket to buy things',
            match: (n) => n.includes('超市') && n.includes('买'),
            praiseEn: 'Awesome serial verb sentence!',
          },
          {
            id: 'supermarket-only',
            label: 'I want to go to the supermarket',
            match: (n) => n.includes('去超市') || n === '超市',
            praiseEn: 'Clear reply! Adding 买东西 (mǎi dōngxi) tells him why you’re going.',
          },
        ],
        closeKeywords: [
          {
            words: ['买东西', '买'],
            feedback: 'Nice! Tell him where you are going to shop: 超市 (chāoshì, supermarket).',
          },
          {
            words: ['想'],
            feedback: 'Good start with 想 (xiǎng)! Add 去超市 (qù chāoshì, go to the supermarket).',
          },
        ],
        missingHint: 'Use 想 (xiǎng) + 去超市 (qù chāoshì) to tell him your plan.',
      },
      'l6-t2-4': {
        goalEn: 'Tell him what you want to buy (e.g. some milk, vegetables, or buns).',
        hint1Zh: '我想买 · 一些 · 牛奶',
        hint1Pinyin: 'wǒ xiǎng mǎi · yìxiē · niúnǎi',
        hint1NoteEn: 'You can answer with 牛奶 (niúnǎi, milk) or any food from Lessons 5–6!',
        hint2Pinyin: 'Wǒ xiǎng mǎi yìxiē niúnǎi.',
        hint2NoteEn: 'Pattern: 我想买 (wǒ xiǎng mǎi) + 一些 (yìxiē) + item.',
        wordTray: [
          { zh: '我想', pinyin: 'wǒ xiǎng', en: 'I want' },
          { zh: '买', pinyin: 'mǎi', en: 'buy' },
          { zh: '一些', pinyin: 'yìxiē', en: 'some' },
          { zh: '牛奶', pinyin: 'niúnǎi', en: 'milk' },
          { zh: '包子', pinyin: 'bāozi', en: 'buns' },
          { zh: '菜', pinyin: 'cài', en: 'vegetables' },
        ],
        branches: [
          {
            id: 'buy-milk',
            label: 'I want to buy some milk',
            match: (n) => n.includes('买') && n.includes('牛奶'),
            praiseEn: 'Natural reply!',
            partnerReaction: {
              zh: '我也想买牛奶！',
              pinyin: 'Wǒ yě xiǎng mǎi niúnǎi!',
              en: 'I want to buy milk too!',
            },
          },
          {
            id: 'buy-other-food',
            label: 'I want to buy food',
            match: (n) =>
              n.includes('买') &&
              (n.includes('菜') ||
                n.includes('包子') ||
                n.includes('饺子') ||
                n.includes('面条') ||
                n.includes('米饭')),
            praiseEn: 'Creative and curriculum-perfect!',
            partnerReaction: {
              zh: '非常好吃！',
              pinyin: 'Fēicháng hǎochī!',
              en: 'Very delicious!',
            },
          },
        ],
        closeKeywords: [
          {
            words: ['牛奶', '包子', '饺子', '菜', '米饭'],
            feedback: 'Great item! Put 我想买 (wǒ xiǎng mǎi) in front of it.',
          },
          {
            words: ['买'],
            feedback: 'Good verb! Add what you want to buy, like 一些牛奶 (yìxiē niúnǎi).',
          },
        ],
        missingHint: 'Say what you want to buy with 我想买 (wǒ xiǎng mǎi) + 牛奶 (niúnǎi) or another food.',
      },
    },
  },

  // ---------------------------------------------------------------------------
  // Lesson 6 · Text 3 — Family Group Chat (Weekend Dinner)
  // ---------------------------------------------------------------------------
  'l6-text-3': {
    scriptId: 'l6-text-3',
    contactStatusEn: 'Family group chat · 4 members',
    contactStatusZh: '家里群聊',
    contactStatusPinyin: 'Jiā li qúnliáo',
    isGroupChat: true,
    introEn: 'Your family group chat is deciding Sunday dinner together! You are replying as Liu Ming.',
    objectiveEn: 'Suggest Xi’an Restaurant, read Xiaoxue & Xiaoming’s picks, then say how you’ll go.',
    example: { zh: '坐出租车去。', pinyin: 'Zuò chūzūchē qù.', en: 'Let’s take a taxi.' },
    closingReaction: {
      zh: '好！星期日我们坐出租车去西安饭店！',
      pinyin: 'Hǎo! Xīngqīrì wǒmen zuò chūzūchē qù Xī’ān Fàndiàn!',
      en: 'Great! On Sunday we’ll take a taxi to Xi’an Restaurant!',
    },
    turns: {
      'l6-t3-2': {
        goalEn: 'Suggest going to Xi’an Restaurant again for Sunday dinner.',
        hint1Zh: '我想再去 · 西安饭店',
        hint1Pinyin: 'wǒ xiǎng zài qù · Xī’ān Fàndiàn',
        hint1NoteEn: 'Use 想 (xiǎng) + 再去 (zài qù, go again) + 西安饭店 (Xī’ān Fàndiàn).',
        hint2Pinyin: 'Wǒ xiǎng zài qù Xī’ān Fàndiàn.',
        hint2NoteEn: 'Try 我想去西安饭店 (wǒ xiǎng qù Xī’ān Fàndiàn) or add 再 (zài, again).',
        wordTray: [
          { zh: '我', pinyin: 'wǒ', en: 'I' },
          { zh: '想', pinyin: 'xiǎng', en: 'would like' },
          { zh: '再', pinyin: 'zài', en: 'again' },
          { zh: '去', pinyin: 'qù', en: 'go' },
          { zh: '西安饭店', pinyin: 'Xī’ān Fàndiàn', en: 'Xi’an Restaurant' },
        ],
        branches: [
          {
            id: 'xian-restaurant',
            label: 'I would like to go to Xi’an Restaurant',
            match: (n) => n.includes('西安饭店') && (n.includes('去') || n.includes('想')),
            praiseEn: 'Yum — everyone loves Xi’an Restaurant!',
          },
        ],
        closeKeywords: [
          {
            words: ['西安', '饭店'],
            feedback: 'Right restaurant! Add 我想去 (wǒ xiǎng qù) or 我想再去 (wǒ xiǎng zài qù).',
          },
          {
            words: ['想去', '去'],
            feedback: 'Good start! Add the place name: 西安饭店 (Xī’ān Fàndiàn).',
          },
        ],
        missingHint: 'Suggest the restaurant with 我想再去 (wǒ xiǎng zài qù) + 西安饭店 (Xī’ān Fàndiàn).',
      },
      'l6-t3-6': {
        goalEn: 'Answer Mom’s question about how you will get there!',
        hint1Zh: '坐 · 出租车 · 去',
        hint1Pinyin: 'zuò · chūzūchē · qù',
        hint1NoteEn: 'Serial verb pattern: 坐 (zuò, take) + transport + 去 (qù, go).',
        hint2Pinyin: 'Zuò chūzūchē qù.',
        hint2NoteEn: 'Try 坐出租车去 (zuò chūzūchē qù).',
        wordTray: [
          { zh: '我们', pinyin: 'wǒmen', en: 'we' },
          { zh: '坐', pinyin: 'zuò', en: 'take / ride' },
          { zh: '出租车', pinyin: 'chūzūchē', en: 'taxi' },
          { zh: '去', pinyin: 'qù', en: 'go' },
        ],
        branches: [
          {
            id: 'take-taxi',
            label: 'Let’s take a taxi',
            match: (n) => n.includes('出租车') && (n.includes('坐') || n.includes('去')),
            praiseEn: 'Great serial verb sentence for transport!',
          },
        ],
        closeKeywords: [
          {
            words: ['出租车'],
            feedback: 'You got 出租车 (chūzūchē, taxi)! Add 坐 (zuò) before and 去 (qù) after.',
          },
          {
            words: ['坐'],
            feedback: 'Great verb 坐 (zuò)! Add the transport: 出租车去 (chūzūchē qù).',
          },
        ],
        missingHint: 'Say how to go using 坐出租车去 (zuò chūzūchē qù, take a taxi).',
      },
    },
  },

  // ---------------------------------------------------------------------------
  // Applied L5 · Weekend Check-In (New Scenario)
  // ---------------------------------------------------------------------------
  'chat-l5-sunday': {
    scriptId: 'chat-l5-sunday',
    contactStatusEn: 'Weekend chat',
    contactStatusZh: '星期六',
    contactStatusPinyin: 'Xīngqīliù',
    introEn: 'Wang Yixue messages you on October 18th to check if you are resting and whether you can cook noodles.',
    objectiveEn: 'Confirm Saturday & your day off, then tell her whether you can make noodles or another dish.',
    example: { zh: '今天星期六，我休息。', pinyin: 'Jīntiān xīngqīliù, wǒ xiūxi.', en: 'Today is Saturday, I am off.' },
    closingReaction: {
      zh: '非常好吃！我也喜欢面条儿！',
      pinyin: 'Fēicháng hǎochī! Wǒ yě xǐhuan miàntiáor!',
      en: 'So tasty! I like noodles too!',
    },
    turns: {
      'cl5a-2': {
        goalEn: 'Confirm today is Saturday and that you are resting.',
        hint1Zh: '星期六 · 休息',
        hint1Pinyin: 'xīngqīliù · xiūxi',
        hint1NoteEn: 'Combine 星期六 (xīngqīliù, Saturday) with 我休息 (wǒ xiūxi, I am off).',
        hint2Pinyin: 'Jīntiān xīngqīliù, wǒ xiūxi.',
        hint2NoteEn: 'Pattern: 今天星期六 (jīntiān xīngqīliù) + 我休息 (wǒ xiūxi).',
        wordTray: [
          { zh: '今天', pinyin: 'jīntiān', en: 'today' },
          { zh: '星期六', pinyin: 'xīngqīliù', en: 'Saturday' },
          { zh: '我', pinyin: 'wǒ', en: 'I' },
          { zh: '休息', pinyin: 'xiūxi', en: 'rest / off' },
        ],
        branches: [
          {
            id: 'sat-rest',
            label: 'Today is Saturday and I am off',
            match: (n) => n.includes('星期六') && n.includes('休息'),
            praiseEn: 'Great! Clear weekend confirmation combining day and status.',
          },
          {
            id: 'sat-only',
            label: 'Today is Saturday',
            match: (n) => n.includes('星期六'),
            praiseEn: 'Right day! Next time add 我休息 (wǒ xiūxi) to answer both questions.',
          },
        ],
        closeKeywords: [
          {
            words: ['休息'],
            feedback: 'Nice use of 休息 (xiūxi)! Also confirm it is 星期六 (xīngqīliù, Saturday).',
          },
        ],
        missingHint: 'Answer both parts using 星期六 (xīngqīliù, Saturday) and 休息 (xiūxi, off).',
      },
      'cl5a-4': {
        goalEn: 'Tell her you can (or cannot) make noodles — or mention another dish!',
        hint1Zh: '我会做 · 面条儿',
        hint1Pinyin: 'wǒ huì zuò · miàntiáor',
        hint1NoteEn: 'Use 会 (huì, can) or 不会 (bú huì, cannot) + 做 (zuò) + food.',
        hint2Pinyin: 'Wǒ huì zuò miàntiáor. / Wǒ bú huì zuò miàntiáor.',
        hint2NoteEn: 'Both yes and no replies are natural here!',
        wordTray: [
          { zh: '我会做', pinyin: 'wǒ huì zuò', en: 'I can make' },
          { zh: '不会做', pinyin: 'bú huì zuò', en: 'cannot make' },
          { zh: '面条儿', pinyin: 'miàntiáor', en: 'noodles' },
          { zh: '饺子', pinyin: 'jiǎozi', en: 'dumplings' },
        ],
        branches: [
          {
            id: 'noodles-yes',
            label: 'I can make noodles',
            match: (n) => !n.includes('不') && n.includes('会') && n.includes('面条'),
            praiseEn: 'Awesome! Natural use of 会 (huì) for a cooking skill.',
          },
          {
            id: 'noodles-no',
            label: 'I cannot make noodles',
            match: (n) => n.includes('不会') && (n.includes('面条') || n.includes('做')),
            praiseEn: 'Honest and natural! Negating 会 (huì) with 不 (bù) is spot on.',
            partnerReaction: {
              zh: '好！我会做饺子！',
              pinyin: 'Hǎo! Wǒ huì zuò jiǎozi!',
              en: 'Okay! I can make dumplings!',
            },
          },
          {
            id: 'other-dish',
            label: 'I can make dumplings or dishes',
            match: (n) => n.includes('会') && (n.includes('饺子') || n.includes('菜')),
            praiseEn: 'Nice creative reply with another Lesson 5 food!',
          },
        ],
        closeKeywords: [
          {
            words: ['面条'],
            feedback: 'Add 我会做 (wǒ huì zuò) or 我不会做 (wǒ bú huì zuò) before 面条儿 (miàntiáor).',
          },
        ],
        missingHint: 'Reply with 我会做面条儿 (wǒ huì zuò miàntiáor) or 我不会做面条儿 (wǒ bú huì zuò miàntiáor).',
      },
    },
  },

  // ---------------------------------------------------------------------------
  // Applied L6 · Fix the Order! (Misunderstanding Repair)
  // ---------------------------------------------------------------------------
  'chat-l6-repair': {
    scriptId: 'chat-l6-repair',
    contactStatusEn: 'Dinner chat',
    contactStatusZh: '晚饭聊天儿',
    contactStatusPinyin: 'Wǎnfàn liáotiānr',
    introEn: 'Chen Tianzhong got two details wrong: you do NOT want buns, and you are shopping tomorrow, not today!',
    objectiveEn: 'Politely contrast buns vs rice, then clarify that you are going to the supermarket tomorrow for milk.',
    example: { zh: '我不想吃包子，我想吃米饭。', pinyin: 'Wǒ bù xiǎng chī bāozi, wǒ xiǎng chī mǐfàn.', en: 'I don’t want buns; I want rice.' },
    closingReaction: {
      zh: '好的！明天我们去超市买牛奶！',
      pinyin: 'Hǎo de! Míngtiān wǒmen qù chāoshì mǎi niúnǎi!',
      en: 'Got it! Tomorrow we’ll go to the supermarket to buy milk!',
    },
    turns: {
      'cl6a-2': {
        goalEn: 'Correct him: say you do NOT want steamed buns — you want rice!',
        hint1Zh: '不想吃 · 包子 · 想吃 · 米饭',
        hint1Pinyin: 'bù xiǎng chī · bāozi · xiǎng chī · mǐfàn',
        hint1NoteEn: 'Negate 想 (xiǎng) directly with 不 (bù): 不想吃 (bù xiǎng chī).',
        hint2Pinyin: 'Wǒ bù xiǎng chī bāozi, wǒ xiǎng chī mǐfàn.',
        hint2NoteEn: 'Pattern: 我不想吃包子 (bù xiǎng chī bāozi), 我想吃米饭 (xiǎng chī mǐfàn).',
        wordTray: [
          { zh: '不想吃', pinyin: 'bù xiǎng chī', en: 'don’t want to eat' },
          { zh: '包子', pinyin: 'bāozi', en: 'buns' },
          { zh: '我想吃', pinyin: 'wǒ xiǎng chī', en: 'I want to eat' },
          { zh: '米饭', pinyin: 'mǐfàn', en: 'rice' },
        ],
        branches: [
          {
            id: 'rice-not-buns',
            label: 'Not buns — rice!',
            match: (n) => n.includes('不想') && n.includes('包子') && n.includes('米饭'),
            praiseEn: 'Perfect repair! Great contrast with 不想 (bù xiǎng) and 想 (xiǎng).',
          },
          {
            id: 'want-rice-only',
            label: 'I want rice',
            match: (n) => n.includes('米饭') && n.includes('想'),
            praiseEn: 'Clear pick! Adding 不想吃包子 (bù xiǎng chī bāozi) repairs the mix-up even better.',
          },
        ],
        closeKeywords: [
          {
            words: ['米饭'],
            feedback: 'Nice! Add 我不想吃包子 (wǒ bù xiǎng chī bāozi) so he knows you don’t want buns.',
          },
          {
            words: ['包子'],
            feedback: 'Tell him what you DO want instead: 我想吃米饭 (wǒ xiǎng chī mǐfàn).',
          },
        ],
        missingHint: 'Contrast both foods using 不想吃包子 (bù xiǎng chī bāozi) and 我想吃米饭 (wǒ xiǎng chī mǐfàn).',
      },
      'cl6a-4': {
        goalEn: 'Fix the day: say you are going to the supermarket TOMORROW to buy milk.',
        hint1Zh: '明天 · 超市 · 买 · 牛奶',
        hint1Pinyin: 'míngtiān · chāoshì · mǎi · niúnǎi',
        hint1NoteEn: 'Place 明天 (míngtiān, tomorrow) at the start before the verb.',
        hint2Pinyin: 'Míngtiān wǒ qù chāoshì mǎi yìxiē niúnǎi.',
        hint2NoteEn: 'Serial verb pattern: 明天 (míngtiān) + 去超市 (qù chāoshì) + 买牛奶 (mǎi niúnǎi).',
        wordTray: [
          { zh: '明天', pinyin: 'míngtiān', en: 'tomorrow' },
          { zh: '我去', pinyin: 'wǒ qù', en: 'I go' },
          { zh: '超市', pinyin: 'chāoshì', en: 'supermarket' },
          { zh: '买', pinyin: 'mǎi', en: 'buy' },
          { zh: '牛奶', pinyin: 'niúnǎi', en: 'milk' },
        ],
        branches: [
          {
            id: 'tomorrow-milk',
            label: 'Tomorrow to the supermarket for milk',
            match: (n) => n.includes('明天') && n.includes('超市') && n.includes('牛奶'),
            praiseEn: 'Spot on! You repaired the date and kept the serial verb order!',
          },
          {
            id: 'tomorrow-shop',
            label: 'Tomorrow to the supermarket',
            match: (n) => n.includes('明天') && n.includes('超市'),
            praiseEn: 'Good date fix! Next time include 买牛奶 (mǎi niúnǎi).',
          },
        ],
        closeKeywords: [
          {
            words: ['超市', '牛奶'],
            feedback: 'Don’t forget to fix the day with 明天 (míngtiān, tomorrow)!',
          },
        ],
        missingHint: 'Say 明天我去超市买一些牛奶 (míngtiān wǒ qù chāoshì mǎi yìxiē niúnǎi).',
      },
    },
  },

  // ---------------------------------------------------------------------------
  // Applied L6 · Taxi & New Number (New Phone Number)
  // ---------------------------------------------------------------------------
  'chat-l6-taxi-phone': {
    scriptId: 'chat-l6-taxi-phone',
    contactStatusEn: 'Planning dinner',
    contactStatusZh: '去西安饭店',
    contactStatusPinyin: 'Qù Xī’ān Fàndiàn',
    introEn: 'Li Wen needs to know how you are traveling to Xi’an Restaurant and asks for your new phone number (15210487731).',
    objectiveEn: 'Suggest taking a taxi, then send your new number (remember 1 is read 幺 yāo!).',
    example: { zh: '我们坐出租车去。', pinyin: 'Wǒmen zuò chūzūchē qù.', en: 'Let’s take a taxi.' },
    closingReaction: {
      zh: '好的！明天见！',
      pinyin: 'Hǎo de! Míngtiān jiàn!',
      en: 'Got it! See you tomorrow!',
    },
    turns: {
      'cl6b-2': {
        goalEn: 'Tell Li Wen how to get to Xi’an Restaurant (take a taxi).',
        hint1Zh: '坐 · 出租车 · 去',
        hint1Pinyin: 'zuò · chūzūchē · qù',
        hint1NoteEn: 'Use 坐 (zuò, take transport), not 做 (zuò, cook)!',
        hint2Pinyin: 'Wǒmen zuò chūzūchē qù.',
        hint2NoteEn: 'Pattern: 我们 (wǒmen) + 坐出租车去 (zuò chūzūchē qù).',
        wordTray: [
          { zh: '我们', pinyin: 'wǒmen', en: 'we' },
          { zh: '坐', pinyin: 'zuò', en: 'take / ride' },
          { zh: '出租车', pinyin: 'chūzūchē', en: 'taxi' },
          { zh: '去', pinyin: 'qù', en: 'go' },
        ],
        branches: [
          {
            id: 'taxi-ride',
            label: 'Take a taxi',
            match: (n) => n.includes('出租车') && (n.includes('坐') || n.includes('去')),
            praiseEn: 'Nice! Serial verb order with 坐 (zuò) before 出租车 (chūzūchē).',
          },
        ],
        closeKeywords: [
          {
            words: ['出租车'],
            feedback: 'Add 坐 (zuò, ride) before 出租车 (chūzūchē) and 去 (qù) after.',
          },
          {
            words: ['做'],
            feedback: 'Watch the character: 坐 (zuò) means ride/take, while 做 (zuò) means make/cook!',
          },
        ],
        missingHint: 'Reply with 我们坐出租车去 (wǒmen zuò chūzūchē qù).',
      },
      'cl6b-4': {
        goalEn: 'Send your new mobile number: 15210487731.',
        hint1Zh: '我的手机号是 15210487731',
        hint1Pinyin: 'wǒ de shǒujī hào shì yāo wǔ èr yāo líng sì bā qī qī sān yāo',
        hint1NoteEn: 'Read digit 1 aloud as 幺 (yāo) — type the digits directly!',
        hint2Pinyin: 'Wǒ de shǒujī hào shì 15210487731.',
        hint2NoteEn: 'Start with 我的手机号是 (wǒ de shǒujī hào shì) + 15210487731.',
        isPhoneNumberTurn: true,
        wordTray: [
          { zh: '我的', pinyin: 'wǒ de', en: 'my' },
          { zh: '手机号', pinyin: 'shǒujī hào', en: 'phone number' },
          { zh: '是', pinyin: 'shì', en: 'is' },
        ],
        branches: [
          {
            id: 'new-phone-ok',
            label: 'Number 15210487731',
            match: (n) => n.includes('15210487731'),
            praiseEn: 'Saved! Remember every digit 1 is spoken 幺 (yāo).',
          },
        ],
        closeKeywords: [
          {
            words: ['1521'],
            feedback: 'Good start — check all 11 digits: 15210487731.',
          },
        ],
        missingHint: 'Type 我的手机号是 (wǒ de shǒujī hào shì) followed by 15210487731.',
      },
    },
  },

  // ---------------------------------------------------------------------------
  // Integrated L5+L6 · Friends Group Dinner Plan (Multi-message inference!)
  // ---------------------------------------------------------------------------
  'chat-mix-group': {
    scriptId: 'chat-mix-group',
    contactStatusEn: 'Friends group chat · 3 members',
    contactStatusZh: '朋友群聊',
    contactStatusPinyin: 'Péngyou qúnliáo',
    isGroupChat: true,
    introEn: 'Combine both friends’ messages: Sunday everyone is off, and Li Wen cannot cook (我不会做饭). Pick the dinner spot and transport!',
    objectiveEn: 'Suggest Xi’an Restaurant for dinner, then tell the group to take a taxi.',
    example: { zh: '我们去西安饭店吃晚饭。', pinyin: 'Wǒmen qù Xī’ān Fàndiàn chī wǎnfàn.', en: 'Let’s go to Xi’an Restaurant for dinner.' },
    closingReaction: {
      zh: '好！星期日我们坐出租车去西安饭店！',
      pinyin: 'Hǎo! Xīngqīrì wǒmen zuò chūzūchē qù Xī’ān Fàndiàn!',
      en: 'Great! On Sunday we’ll take a taxi to Xi’an Restaurant!',
    },
    turns: {
      'cmix-3': {
        goalEn: 'Since Li Wen cannot cook, suggest eating dinner at Xi’an Restaurant.',
        hint1Zh: '我们去 · 西安饭店 · 吃晚饭',
        hint1Pinyin: 'wǒmen qù · Xī’ān Fàndiàn · chī wǎnfàn',
        hint1NoteEn: 'Serial verb pattern: 去 (qù) + place + 吃晚饭 (chī wǎnfàn).',
        hint2Pinyin: 'Wǒmen qù Xī’ān Fàndiàn chī wǎnfàn.',
        hint2NoteEn: 'Combine 我们去 (wǒmen qù) + 西安饭店 (Xī’ān Fàndiàn) + 吃晚饭 (chī wǎnfàn).',
        wordTray: [
          { zh: '我们去', pinyin: 'wǒmen qù', en: 'let’s go to' },
          { zh: '西安饭店', pinyin: 'Xī’ān Fàndiàn', en: 'Xi’an Restaurant' },
          { zh: '吃晚饭', pinyin: 'chī wǎnfàn', en: 'eat dinner' },
        ],
        branches: [
          {
            id: 'group-xian-dinner',
            label: 'Go to Xi’an Restaurant for dinner',
            match: (n) => n.includes('西安饭店') && (n.includes('晚饭') || n.includes('吃')),
            praiseEn: 'Awesome! You combined both messages into a great group plan.',
          },
          {
            id: 'group-xian-only',
            label: 'Go to Xi’an Restaurant',
            match: (n) => n.includes('西安饭店'),
            praiseEn: 'Great choice! Adding 吃晚饭 (chī wǎnfàn) makes it extra clear.',
          },
        ],
        closeKeywords: [
          {
            words: ['晚饭', '吃'],
            feedback: 'Add the restaurant name: 西安饭店 (Xī’ān Fàndiàn)!',
          },
        ],
        missingHint: 'Suggest 我们去西安饭店吃晚饭 (wǒmen qù Xī’ān Fàndiàn chī wǎnfàn).',
      },
      'cmix-5': {
        goalEn: 'Answer Wang Yixue: suggest taking a taxi.',
        hint1Zh: '坐 · 出租车 · 去',
        hint1Pinyin: 'zuò · chūzūchē · qù',
        hint1NoteEn: 'Use 坐 (zuò, take) + 出租车 (chūzūchē, taxi) + 去 (qù, go).',
        hint2Pinyin: 'Zuò chūzūchē qù!',
        hint2NoteEn: 'Try 坐出租车去 (zuò chūzūchē qù)!',
        wordTray: [
          { zh: '坐', pinyin: 'zuò', en: 'take / ride' },
          { zh: '出租车', pinyin: 'chūzūchē', en: 'taxi' },
          { zh: '去', pinyin: 'qù', en: 'go' },
        ],
        branches: [
          {
            id: 'group-taxi',
            label: 'Take a taxi',
            match: (n) => n.includes('出租车') && (n.includes('坐') || n.includes('去')),
            praiseEn: 'Plan locked! Great teamwork combining Lessons 5 and 6.',
          },
        ],
        closeKeywords: [
          {
            words: ['出租车'],
            feedback: 'Add 坐 (zuò) before and 去 (qù) after 出租车 (chūzūchē).',
          },
        ],
        missingHint: 'Reply with 坐出租车去 (zuò chūzūchē qù).',
      },
    },
  },
};

export function getChatScenarioMeta(scriptId: string): ChatScenarioMeta | undefined {
  return SCENARIO_META[scriptId];
}
