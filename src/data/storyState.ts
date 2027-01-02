export type L6SceneId = 'street' | 'supermarket' | 'food-stall';

export interface InventoryItem {
  id: 'shopping-list' | 'milk' | 'baozi' | 'phone-card';
  vocabId?: string;
  zh: string;
  pinyin: string;
  en: string;
  noteEn: string;
  acquiredAt: string;
}

export interface L6StoryFlags {
  metLiMin: boolean;
  hasShoppingList: boolean;
  talkedToAuntie: boolean;
  talkedToMrLin: boolean;
  inspectedNoticeBoard: boolean;
  inspectedSnacks: boolean;
  arrangedSign: boolean;
  collectedMilk: boolean;
  collectedBaozi: boolean;
  deliveredToLiMin: boolean;
  exchangedPhone: boolean;
  completedDinner: boolean;
}

export interface L6VocabDiscovery {
  zh: string;
  pinyin: string;
  en: string;
}

export interface L6StoryState {
  currentScene: L6SceneId;
  playerPos: { x: number; y: number };
  facing: 'left' | 'right';
  inventory: InventoryItem[];
  discoveredLocations: L6SceneId[];
  discoveredVocab: L6VocabDiscovery[];
  flags: L6StoryFlags;
  metCharacters: ('li-min' | 'chen-ayi' | 'lin-xiansheng')[];
  storyLog: string[];
}

export const STORY_STORAGE_KEY = 'zhongguo_zhilv_l6_story_v1';

export const TRAVELER_AVATAR = {
  portraitUrl: '/src/assets/images/char_traveler_avatar_1798739049156.webp',
  zh: '旅人',
  pinyin: 'Lǚrén',
  en: 'Traveler (You)',
};

export const INITIAL_L6_STORY_STATE: L6StoryState = {
  currentScene: 'street',
  playerPos: { x: 240, y: 490 },
  facing: 'right',
  inventory: [],
  discoveredLocations: ['street'],
  discoveredVocab: [],
  flags: {
    metLiMin: false,
    hasShoppingList: false,
    talkedToAuntie: false,
    talkedToMrLin: false,
    inspectedNoticeBoard: false,
    inspectedSnacks: false,
    arrangedSign: false,
    collectedMilk: false,
    collectedBaozi: false,
    deliveredToLiMin: false,
    exchangedPhone: false,
    completedDinner: false,
  },
  metCharacters: [],
  storyLog: ['Arrived on the lantern-lit shopping street before dinner.'],
};

export function createFreshL6StoryState(): L6StoryState {
  return {
    currentScene: 'street',
    playerPos: { x: 240, y: 490 },
    facing: 'right',
    inventory: [],
    discoveredLocations: ['street'],
    discoveredVocab: [],
    flags: { ...INITIAL_L6_STORY_STATE.flags },
    metCharacters: [],
    storyLog: ['Arrived on the lantern-lit shopping street before dinner.'],
  };
}

export function loadL6StoryState(): L6StoryState {
  if (typeof window === 'undefined') return INITIAL_L6_STORY_STATE;
  try {
    const raw = window.localStorage.getItem(STORY_STORAGE_KEY);
    if (!raw) return INITIAL_L6_STORY_STATE;
    const parsed = JSON.parse(raw) as Partial<L6StoryState>;
    const scene: L6SceneId =
      parsed.currentScene === 'supermarket' || parsed.currentScene === 'food-stall'
        ? parsed.currentScene
        : 'street';
    const defaultPos =
      scene === 'supermarket' ? { x: 180, y: 490 } : { x: 240, y: 490 };
    const pos =
      parsed.playerPos &&
      typeof parsed.playerPos.x === 'number' &&
      typeof parsed.playerPos.y === 'number'
        ? parsed.playerPos
        : defaultPos;

    const rawFlags = {
      ...INITIAL_L6_STORY_STATE.flags,
      ...(parsed.flags || {}),
    };
    const rawLocations: L6SceneId[] = Array.isArray(parsed.discoveredLocations)
      ? parsed.discoveredLocations
      : ['street'];

    // Heal any legacy saved session where groceries were already delivered or finished
    // before the Auntie Chen out-of-order completion fix was shipped.
    const healedTalkedToAuntie =
      Boolean(rawFlags.talkedToAuntie) ||
      Boolean(rawFlags.deliveredToLiMin) ||
      Boolean(rawFlags.exchangedPhone) ||
      Boolean(rawFlags.completedDinner);

    const normalizedFlags: L6StoryFlags = {
      ...rawFlags,
      talkedToAuntie: healedTalkedToAuntie,
    };

    const locationsSet = new Set<L6SceneId>(rawLocations);
    locationsSet.add('street');
    if (
      scene === 'supermarket' ||
      normalizedFlags.talkedToAuntie ||
      normalizedFlags.collectedMilk ||
      normalizedFlags.collectedBaozi
    ) {
      locationsSet.add('supermarket');
    }
    if (normalizedFlags.completedDinner) {
      locationsSet.add('food-stall');
    }

    return {
      currentScene: scene,
      playerPos: pos,
      facing: parsed.facing === 'left' ? 'left' : 'right',
      inventory: Array.isArray(parsed.inventory) ? parsed.inventory : [],
      discoveredLocations: Array.from(locationsSet),
      discoveredVocab: Array.isArray(parsed.discoveredVocab)
        ? parsed.discoveredVocab
        : [],
      flags: normalizedFlags,
      metCharacters: Array.isArray(parsed.metCharacters) ? parsed.metCharacters : [],
      storyLog: Array.isArray(parsed.storyLog) ? parsed.storyLog : [],
    };
  } catch {
    return INITIAL_L6_STORY_STATE;
  }
}

export function saveL6StoryState(state: L6StoryState) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORY_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function addInventoryItem(
  state: L6StoryState,
  item: Omit<InventoryItem, 'acquiredAt'>
): InventoryItem[] {
  if (state.inventory.some((i) => i.id === item.id)) return state.inventory;
  return [...state.inventory, { ...item, acquiredAt: new Date().toISOString() }];
}

export function addDiscoveredVocab(
  list: L6VocabDiscovery[],
  entry: L6VocabDiscovery
): L6VocabDiscovery[] {
  if (list.some((v) => v.zh === entry.zh)) return list;
  return [...list, entry];
}

export interface QuestStep {
  id: string;
  zh: string;
  pinyin: string;
  en: string;
  detailEn: string;
  whereEn: string;
  whatEn: string;
  successEn: string;
  progressLabel?: string;
  status: 'completed' | 'active' | 'locked';
}

export interface OptionalMission {
  id: string;
  zh: string;
  pinyin: string;
  en: string;
  whereEn: string;
  rewardEn: string;
  completed: boolean;
}

export function deriveL6QuestSteps(
  flags: L6StoryFlags,
  discoveredLocations: readonly L6SceneId[] = []
): QuestStep[] {
  const hasBothItems = flags.collectedMilk && flags.collectedBaozi;
  const enteredMarket =
    discoveredLocations.includes('supermarket') ||
    flags.talkedToAuntie ||
    flags.collectedMilk ||
    flags.collectedBaozi;
  const marketAuntieDone =
    flags.talkedToAuntie ||
    flags.deliveredToLiMin ||
    flags.exchangedPhone ||
    flags.completedDinner;

  const itemsCount = Number(flags.collectedMilk) + Number(flags.collectedBaozi);
  const itemsStatus: QuestStep['status'] = hasBothItems
    ? 'completed'
    : flags.hasShoppingList && (enteredMarket || marketAuntieDone)
    ? 'active'
    : 'locked';

  return [
    {
      id: 'meet-limin',
      zh: '会见李敏',
      pinyin: 'Huìjiàn Lǐ Mǐn',
      en: 'Take Li Min’s Shopping List',
      detailEn: 'Talk with Li Min on the lantern street and accept her shopping list.',
      whereEn: 'Lantern Street · Center-east near the archway',
      whatEn: 'Walk up to Li Min (李敏) and take the Shopping List.',
      successEn: 'Shopping List (购物单) appears in your Bag.',
      progressLabel: flags.hasShoppingList ? '1/1 Done' : '0/1',
      status: flags.hasShoppingList ? 'completed' : 'active',
    },
    {
      id: 'enter-market',
      zh: '逛街角超市',
      pinyin: 'Guàng jiējiǎo chāoshì',
      en: 'Check In at Corner Supermarket',
      detailEn:
        'Step inside the Corner Supermarket and ask Auntie Chen where the milk and buns are.',
      whereEn: 'West along the street · Corner Supermarket doorway',
      whatEn: enteredMarket
        ? 'Speak with Auntie Chen (陈阿姨) at the checkout counter.'
        : 'Enter the Corner Supermarket and greet Auntie Chen.',
      successEn: 'Shelves glow gold to guide you to Milk & Buns.',
      progressLabel: marketAuntieDone ? 'Done' : enteredMarket ? 'Inside' : 'Street',
      status: marketAuntieDone
        ? 'completed'
        : flags.hasShoppingList
        ? 'active'
        : 'locked',
    },
    {
      id: 'collect-items',
      zh: '买牛奶和包子',
      pinyin: 'Mǎi niúnǎi hé bāozi',
      en: 'Collect Milk & Steamed Buns',
      detailEn: 'Pick up chilled Milk (牛奶) on the left and warm Steamed Buns (包子) on the right.',
      whereEn: 'Inside Corner Supermarket · Left fridge & right steamer',
      whatEn: !flags.collectedMilk && !flags.collectedBaozi
        ? 'Grab Milk (left wall) and Steamed Buns (right counter).'
        : !flags.collectedMilk
        ? 'Pick up chilled Milk (牛奶) from the left fridge.'
        : !flags.collectedBaozi
        ? 'Pick up Steamed Buns (包子) from the right steamer.'
        : 'Both items collected!',
      successEn: 'Both items show 2/2 checked in your Bag.',
      progressLabel: `${itemsCount}/2 items`,
      status: itemsStatus,
    },
    {
      id: 'return-limin',
      zh: '回到街上找李敏',
      pinyin: 'Huídào jiēshàng zhǎo Lǐ Mǐn',
      en: 'Deliver Groceries & Share Number',
      detailEn: 'Exit to the street, hand both items to Li Min, and share your number (1 = yāo).',
      whereEn: 'Back outside on the Lantern Street · Li Min',
      whatEn: 'Give groceries to Li Min and choose the yāo phone number line.',
      successEn: 'Phone Card saved and the Food Stall lights up.',
      progressLabel: flags.exchangedPhone ? 'Done' : hasBothItems ? 'Ready' : 'Waiting',
      status: flags.exchangedPhone
        ? 'completed'
        : hasBothItems
        ? 'active'
        : 'locked',
    },
    {
      id: 'evening-dinner',
      zh: '吃晚饭',
      pinyin: 'Chī wǎnfàn',
      en: 'Share Dinner at Food Stall',
      detailEn: 'Walk east to the glowing Lantern Food Stall and order warm steamed buns.',
      whereEn: 'East end of Lantern Street · Warm Food Stall',
      whatEn: 'Speak with Auntie Chen at the stall and order dinner.',
      successEn: 'Chapter Seal unlocked & Lesson 6 3D marked complete.',
      progressLabel: flags.completedDinner ? 'Done' : flags.exchangedPhone ? 'Open' : 'Locked',
      status: flags.completedDinner
        ? 'completed'
        : flags.exchangedPhone
        ? 'active'
        : 'locked',
    },
  ];
}

export function deriveL6OptionalMissions(flags: L6StoryFlags): OptionalMission[] {
  return [
    {
      id: 'opt-sign',
      zh: '整理招牌',
      pinyin: 'Zhěnglǐ zhāopai',
      en: 'Repair Supermarket Signboard',
      whereEn: 'Inside Supermarket · Beside entry door',
      rewardEn: 'Unlocks “去 (go)” word puzzle',
      completed: flags.arrangedSign,
    },
    {
      id: 'opt-snacks',
      zh: '货架日常用品',
      pinyin: 'Huòjià rìcháng yòngpǐn',
      en: 'Browse Market Snack Aisle',
      whereEn: 'Inside Supermarket · Center aisle',
      rewardEn: 'Records “东西 (things/goods)”',
      completed: flags.inspectedSnacks,
    },
    {
      id: 'opt-notice',
      zh: '街头告示牌',
      pinyin: 'Jiētóu gàoshìpái',
      en: 'Read Evening Notice Board',
      whereEn: 'Lantern Street · East of Li Min',
      rewardEn: 'Records 4 street sign words',
      completed: flags.inspectedNoticeBoard,
    },
    {
      id: 'opt-mr-lin',
      zh: '拜访林先生',
      pinyin: 'Bàifǎng Lín xiānsheng',
      en: 'Greet Neighbor Mr. Lin',
      whereEn: 'Lantern Street · West by the pine planter',
      rewardEn: 'Records “休息 (rest / day off)”',
      completed: flags.talkedToMrLin,
    },
  ];
}

export function getActiveObjective(
  flags: L6StoryFlags,
  currentScene: L6SceneId = 'street',
  discoveredLocations: readonly L6SceneId[] = []
): QuestStep {
  const steps = deriveL6QuestSteps(flags, discoveredLocations);
  const hasBothItems = flags.collectedMilk && flags.collectedBaozi;
  const marketAuntieDone =
    flags.talkedToAuntie ||
    flags.deliveredToLiMin ||
    flags.exchangedPhone ||
    flags.completedDinner;

  if (!flags.hasShoppingList) {
    return steps[0];
  }

  if (!hasBothItems) {
    if (currentScene !== 'supermarket') {
      return {
        ...steps[1],
        whereEn: 'West on Lantern Street · Corner Supermarket doorway',
        whatEn: 'Walk into the glowing supermarket doorway (Press E / Tap Enter).',
        successEn: 'You enter the Corner Supermarket to begin shopping.',
      };
    }
    if (!marketAuntieDone) {
      return {
        ...steps[1],
        whereEn: 'Straight ahead · Auntie Chen’s checkout counter',
        whatEn: 'Ask Auntie Chen for steamed buns & milk (or grab items directly).',
        successEn: 'Floor beacons guide you straight to Milk & Buns.',
      };
    }
    return steps[2];
  }

  if (!flags.exchangedPhone) {
    if (currentScene === 'supermarket') {
      if (!marketAuntieDone) {
        return {
          ...steps[1],
          en: 'Say Goodbye to Auntie Chen or Exit',
          whereEn: 'Checkout counter ahead (or front door behind you)',
          whatEn: 'Check in with Auntie Chen to complete your supermarket errand.',
          successEn: 'Auntie Chen confirms both items & sends you to Li Min.',
        };
      }
      return {
        ...steps[3],
        en: 'Exit Supermarket to Meet Li Min',
        whereEn: 'Front doorway behind you (Press E / Tap Exit)',
        whatEn: 'Return to the Lantern Street with your Milk & Buns.',
        successEn: 'Step back outside where Li Min is waiting.',
      };
    }
    return steps[3];
  }

  if (!flags.completedDinner) {
    return steps[4];
  }

  return {
    ...steps[4],
    en: 'Evening Chapter Complete',
    whereEn: 'Explore freely anywhere on the street or inside',
    whatEn: 'Review words in your Journal or try optional explorations.',
    successEn: 'All 5 story missions finished!',
    progressLabel: '5/5 Done',
    status: 'completed',
  };
}
