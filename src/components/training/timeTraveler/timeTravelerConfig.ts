import timeStationHero from '../../../assets/images/time_station_hero_1798842372886.webp';
import timeEraPast from '../../../assets/images/time_era_past_1798842372916.webp';
import timeEraPresent from '../../../assets/images/time_era_present_1798842371885.webp';
import timeEraFuture from '../../../assets/images/time_era_future_1798842373254.webp';
import { TimeEraId, TimeEraTask } from '../../../data/trainingWorldTypes';

export const TIME_STATION_HERO = timeStationHero;

export interface EraThemeMeta {
  id: TimeEraId;
  zh: string;
  zhShort: string;
  pinyin: string;
  pinyinShort: string;
  en: string;
  stationNameEn: string;
  descEn: string;
  image: string;
  overlayGradient: string;
  accentText: string;
  accentBorder: string;
  accentBg: string;
  cardHeaderBg: string;
}

export const ERA_THEMES: Record<TimeEraId, EraThemeMeta> = {
  past: {
    id: 'past',
    zh: '过去 · 往昔',
    zhShort: '过去',
    pinyin: 'Guòqù · Wǎngxī',
    pinyinShort: 'Guòqù',
    en: 'Past Era',
    stationNameEn: 'Sundial Courtyard',
    descEn: 'Check old dates, leap days, and past calendars.',
    image: timeEraPast,
    overlayGradient:
      'linear-gradient(180deg, rgba(58,40,22,0.56) 0%, rgba(44,30,18,0.34) 48%, rgba(20,28,26,0.88) 100%)',
    accentText: 'text-[#8A4E16]',
    accentBorder: 'border-[#C98B3B]/60',
    accentBg: 'bg-[#FFF3DC]',
    cardHeaderBg: 'bg-[#7A4B1E]',
  },
  present: {
    id: 'present',
    zh: '现在 · 当下',
    zhShort: '现在',
    pinyin: 'Xiànzài · Dāngxià',
    pinyinShort: 'Xiànzài',
    en: 'Present Era',
    stationNameEn: 'Sunny Lane',
    descEn: 'Follow today, tomorrow, and yesterday plan shifts.',
    image: timeEraPresent,
    overlayGradient:
      'linear-gradient(180deg, rgba(19,48,43,0.48) 0%, rgba(19,48,43,0.28) 48%, rgba(16,32,30,0.88) 100%)',
    accentText: 'text-[#1E5C4E]',
    accentBorder: 'border-[#3C8B76]/55',
    accentBg: 'bg-[#EAF7F3]',
    cardHeaderBg: 'bg-[#1D5A4C]',
  },
  future: {
    id: 'future',
    zh: '未来 · 将来',
    zhShort: '未来',
    pinyin: 'Wèilái · Jiānglái',
    pinyinShort: 'Wèilái',
    en: 'Future Era',
    stationNameEn: 'Lantern Sky Terrace',
    descEn: 'Set future dates, check dinner plans, and confirm calls.',
    image: timeEraFuture,
    overlayGradient:
      'linear-gradient(180deg, rgba(16,28,46,0.54) 0%, rgba(16,28,46,0.32) 48%, rgba(14,24,36,0.9) 100%)',
    accentText: 'text-[#2D4478]',
    accentBorder: 'border-[#4D6DA8]/55',
    accentBg: 'bg-[#EDF2FA]',
    cardHeaderBg: 'bg-[#283F6F]',
  },
};

export const WEEKDAY_INFO = [
  { sun0: 0, en: 'Sunday', shortEn: 'Sun', zh: '星期日', shortZh: '日', pinyin: 'xīngqīrì', shortPy: 'rì', altZh: '星期天', altPy: 'xīngqītiān' },
  { sun0: 1, en: 'Monday', shortEn: 'Mon', zh: '星期一', shortZh: '一', pinyin: 'xīngqīyī', shortPy: 'yī' },
  { sun0: 2, en: 'Tuesday', shortEn: 'Tue', zh: '星期二', shortZh: '二', pinyin: 'xīngqī’èr', shortPy: 'èr' },
  { sun0: 3, en: 'Wednesday', shortEn: 'Wed', zh: '星期三', shortZh: '三', pinyin: 'xīngqīsān', shortPy: 'sān' },
  { sun0: 4, en: 'Thursday', shortEn: 'Thu', zh: '星期四', shortZh: '四', pinyin: 'xīngqīsì', shortPy: 'sì' },
  { sun0: 5, en: 'Friday', shortEn: 'Fri', zh: '星期五', shortZh: '五', pinyin: 'xīngqīwǔ', shortPy: 'wǔ' },
  { sun0: 6, en: 'Saturday', shortEn: 'Sat', zh: '星期六', shortZh: '六', pinyin: 'xīngqīliù', shortPy: 'liù' },
] as const;

export const MONTH_NAMES_EN = [
  '',
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export type TimeTaskFlavor =
  | 'calendar-pin'
  | 'date-dials'
  | 'weekday-wheel'
  | 'relative-shift'
  | 'phone-schedule'
  | 'timeline-check'
  | 'written-spoken';

export function getTaskFlavor(task: TimeEraTask): TimeTaskFlavor {
  if (task.calendar || task.taskKind === 'calendar-pick') return 'calendar-pin';
  if (task.buildTiles || task.taskKind === 'date-build') return 'date-dials';
  if (task.taskKind === 'relative-date') return 'relative-shift';
  if (task.taskKind === 'mixed-schedule') {
    if (task.id.includes('-fmt-')) return 'written-spoken';
    if (task.id.includes('-tl-')) return 'timeline-check';
    return 'phone-schedule';
  }
  return 'weekday-wheel';
}

export interface TaskBriefing {
  whereEn: string;
  situationEn: string;
  objectiveEn: string;
  actionEn: string;
  pandaGreetingEn: string;
  pandaHintEn: string;
  pandaSuccessEn: string;
  conceptNoteEn: string;
}

/**
 * Ensures any inline `Hanzi pinyin` pair missing parentheses renders cleanly
 * with stacked Ruby Pinyin inside AnnotatedProse without altering data files.
 */
export function normalizeAnnotatedText(text: string): string {
  return text
    .replace(/幺\s+yāo(?!\))/g, '幺 (yāo)')
    .replace(/坐出租车\s+zuò chūzūchē/g, '坐出租车 (zuò chūzūchē)')
    .replace(/日\s+rì/g, '日 (rì)')
    .replace(/号\s+hào/g, '号 (hào)');
}

export function getTaskBriefing(task: TimeEraTask): TaskBriefing {
  const flavor = getTaskFlavor(task);
  const eraMeta = ERA_THEMES[task.era];
  const monthName = MONTH_NAMES_EN[task.month] ?? `Month ${task.month}`;

  if (flavor === 'calendar-pin') {
    const isShift = task.day !== task.targetDay && task.id.includes('-cal-');
    return {
      whereEn: `${eraMeta.en} · ${eraMeta.stationNameEn}`,
      situationEn: isShift
        ? `Today is ${monthName} ${task.day}. Your friend wrote a quick note saying they are off tomorrow.`
        : `A date card from ${monthName} ${task.year} arrived without its calendar pin.`,
      objectiveEn: isShift
        ? 'Build tomorrow’s exact date: Year, Month, and Day.'
        : `Build ${monthName} ${task.targetDay}, ${task.year} on the calendar.`,
      actionEn: 'Choose Year → Month → Day below, then press Confirm Date.',
      pandaGreetingEn: isShift
        ? 'Pick the year and month first, find Today, then step forward one day!'
        : 'Work through Year → Month → Day to pin the exact calendar date!',
      pandaHintEn: normalizeAnnotatedText(task.hint),
      pandaSuccessEn: 'Pinned right on the dot!',
      conceptNoteEn: 'Chinese dates always go from big to small: 年 (nián) → 月 (yuè) → 日 (rì) / 号 (hào).',
    };
  }

  if (flavor === 'date-dials') {
    return {
      whereEn: `${eraMeta.en} · ${eraMeta.stationNameEn}`,
      situationEn: `The time machine ticket is blank for your trip to ${monthName} ${task.day}, ${task.year}.`,
      objectiveEn: 'Build the complete Chinese date on the brass console.',
      actionEn: 'Choose Year, Month, Day, and Weekday, then press Lock Date.',
      pandaGreetingEn: 'Watch the travel ticket fill in as you turn each dial!',
      pandaHintEn: normalizeAnnotatedText(task.hint),
      pandaSuccessEn: 'All four brass dials clicked into place!',
      conceptNoteEn: 'Always order dates: 年 (nián, year) → 月 (yuè, month) → 日 (rì, day) → 星期 (xīngqī, weekday).',
    };
  }

  if (flavor === 'relative-shift') {
    const isTomorrow = task.targetDay > task.day || (task.day >= 28 && task.targetDay <= 2);
    return {
      whereEn: `${eraMeta.en} · ${eraMeta.stationNameEn}`,
      situationEn: `You have today’s date anchor. A message shifts the plan to ${isTomorrow ? 'tomorrow (明天 míngtiān)' : 'yesterday (昨天 zuótiān)'}.`.replace('明天 míngtiān', '明天 (míngtiān)').replace('昨天 zuótiān', '昨天 (zuótiān)'),
      objectiveEn: `Discover which day of the week ${isTomorrow ? 'tomorrow' : 'yesterday'} falls on.`,
      actionEn: 'Find the highlighted date on the calendar. Which weekday is it?',
      pandaGreetingEn: isTomorrow
        ? 'Step one box forward from Today on the timeline!'
        : 'Step one box back from Today on the timeline!',
      pandaHintEn: normalizeAnnotatedText(task.hint),
      pandaSuccessEn: 'You tracked the plan shift perfectly!',
      conceptNoteEn: 'Use 今天 (jīntiān) as your anchor, then shift +1 for 明天 (míngtiān) or -1 for 昨天 (zuótiān).',
    };
  }

  if (flavor === 'phone-schedule') {
    return {
      whereEn: `${eraMeta.en} · ${eraMeta.stationNameEn}`,
      situationEn: 'Your dinner reservation card has a phone number you must read aloud in Chinese.',
      objectiveEn: 'Match the written phone number to its exact spoken Chinese reading.',
      actionEn: 'Check each digit carefully — especially 1! — then pick the matching call card.',
      pandaGreetingEn: 'Remember: in phone numbers, 1 is read 幺 (yāo), never 一 (yī)!',
      pandaHintEn: normalizeAnnotatedText(task.hint),
      pandaSuccessEn: 'Crystal-clear phone call!',
      conceptNoteEn: 'Phone numbers are read digit by digit, using 幺 (yāo) for 1 so it never sounds like 七 (qī).',
    };
  }

  if (flavor === 'timeline-check') {
    return {
      whereEn: `${eraMeta.en} · ${eraMeta.stationNameEn}`,
      situationEn: 'A friend sent a short Chinese plan message with three key clues: day, place, and transport.',
      objectiveEn: 'Pick the itinerary boarding pass that matches ALL three clues.',
      actionEn: 'Compare Day, Place, and Transport on each card before confirming.',
      pandaGreetingEn: 'Careful! Some wrong passes get two clues right and sneak in one mix-up.',
      pandaHintEn: normalizeAnnotatedText(task.hint),
      pandaSuccessEn: 'Every single travel clue matched!',
      conceptNoteEn: 'Read the full sentence in order: weekday + place + transport (坐出租车 zuò chūzūchē).'.replace('坐出租车 zuò chūzūchē', '坐出租车 (zuò chūzūchē)'),
    };
  }

  if (flavor === 'written-spoken') {
    return {
      whereEn: `${eraMeta.en} · ${eraMeta.stationNameEn}`,
      situationEn: 'You found a formal written calendar card using 日 (rì).',
      objectiveEn: 'Find the everyday spoken Chinese date that means the exact same day.',
      actionEn: 'Compare the written scroll to the spoken ticket options and choose the match.',
      pandaGreetingEn: 'Swap the written unit 日 (rì) for the spoken unit 号 (hào) — keep month before day!',
      pandaHintEn: normalizeAnnotatedText(task.hint),
      pandaSuccessEn: 'Written and spoken dates match!',
      conceptNoteEn: 'Formal writing uses 日 (rì), while everyday speaking uses 号 (hào).',
    };
  }

  // weekday-wheel
  const isLeap = task.month === 2 && task.day === 29;
  return {
    whereEn: `${eraMeta.en} · ${eraMeta.stationNameEn}`,
    situationEn: isLeap
      ? `Whoa — a rare leap-year date appeared: February 29, ${task.year}!`
      : `The sundial locked onto ${monthName} ${task.day}, ${task.year}, but the weekday hand slipped.`,
    objectiveEn: 'Select the exact Chinese weekday for this date.',
    actionEn: 'Find the highlighted date on the calendar. Which weekday is it?',
    pandaGreetingEn: 'Tip: Sunday is 星期日 (xīngqīrì) or 星期天 (xīngqītiān) — never *星期七 (xīngqī qī)!',
    pandaHintEn: normalizeAnnotatedText(task.hint),
    pandaSuccessEn: 'The sundial clicked right onto the weekday!',
    conceptNoteEn: 'Weekdays run 星期一 (xīngqīyī) through 星期六 (xīngqīliù), and Sunday is 星期日 (xīngqīrì).',
  };
}

export function extractPhoneDisplay(promptZh: string): string | null {
  const match = promptZh.match(/[\d][\d\s-]{6,}[\d]/);
  return match ? match[0].trim() : null;
}

export function parseThreeSlotItinerary(zh: string, py: string): {
  dayZh: string;
  dayPy: string;
  placeZh: string;
  placePy: string;
  actionZh: string;
  actionPy: string;
} | null {
  const zhParts = zh.split(' · ').map((s) => s.trim());
  const pyParts = py.split(' · ').map((s) => s.trim());
  if (zhParts.length !== 3 || pyParts.length !== 3) return null;
  return {
    dayZh: zhParts[0],
    dayPy: pyParts[0],
    placeZh: zhParts[1],
    placePy: pyParts[1],
    actionZh: zhParts[2],
    actionPy: pyParts[2],
  };
}

export function extractWrittenDatePair(promptZh: string, promptPinyin: string): {
  dateZh: string;
  datePy: string;
} | null {
  const zhMatch = promptZh.match(/写：([^，。]+)/);
  const pyMatch = promptPinyin.match(/Xiě:\s*([^,.]+)/i);
  if (!zhMatch) return null;
  return {
    dateZh: zhMatch[1].trim(),
    datePy: pyMatch ? pyMatch[1].trim() : '',
  };
}
