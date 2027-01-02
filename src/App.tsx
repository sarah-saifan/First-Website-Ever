import React, { useEffect, useRef, useState } from 'react';
import { ChineseText } from './components/ChineseText';
import { CityMap } from './components/CityMap';
import { EntranceGate } from './components/EntranceGate';
import { SettingsModal } from './components/SettingsModal';
import { TopBar } from './components/TopBar';
import { AdventureGate } from './components/destinations/AdventureGate';
import { AcademyTab, ChineseAcademy } from './components/destinations/ChineseAcademy';
import { TrainingWorld } from './components/destinations/TrainingWorld';
import { TreasureMapOverlay } from './components/adventure/TreasureMapOverlay';
import { JourneySidebar, MapViewMode } from './components/adventure/JourneySidebar';
import {
  LessonId,
  AdventureState,
  AudioSettings,
  PracticeMistake,
  computeTotalPracticeStars,
  computeTotalExperiencePoints,
  loadMasteredVocab,
  loadAdventureState,
  recordPracticeMistake,
  saveAdventureState,
} from './data/adventureState';
import { GameScoresMap, loadGameScores } from './data/games';
import {
  TRAINING_WORLD_STORAGE_KEY,
  TrainingJourneyLocationId,
  loadTrainingWorldState,
} from './data/trainingWorldState';
import { TrainingWorldSaveState } from './data/trainingWorldTypes';
import { LessonZoneId } from './data/lessonWorlds';
import {
  CITY_DESTINATIONS,
  CityDestination,
  MainDestinationId,
} from './data/destinations';
import { playChime, syncAudioSettings } from './utils/audio';

type AppRoute = 'entrance' | 'map' | MainDestinationId;
type DoorPhase = 'idle' | 'closed' | 'opening';

interface SavedCityState {
  visitedDestinations: MainDestinationId[];
  muted: boolean;
}

const STORAGE_KEY = 'zhongguo_zhilv_city_v2';
const VOCAB_STORAGE_KEY = 'zhongguo_zhilv_mastered_vocab_v1';

const DEFAULT_STATE: SavedCityState = {
  visitedDestinations: [],
  muted: false,
};

function loadCityState(): SavedCityState {
  if (typeof window === 'undefined') return DEFAULT_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<SavedCityState>;
    const validIds: MainDestinationId[] = ['academy', 'training-world', 'adventure-gate'];
    const visitedRaw = Array.isArray(parsed.visitedDestinations) ? parsed.visitedDestinations : [];
    const visitedSet = new Set<MainDestinationId>();
    for (const id of visitedRaw) {
      if ((id as string) === 'lantern-square') {
        visitedSet.add('training-world');
      } else if (validIds.includes(id as MainDestinationId)) {
        visitedSet.add(id as MainDestinationId);
      }
    }
    return {
      visitedDestinations: Array.from(visitedSet),
      muted: Boolean(parsed.muted),
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>('entrance');
  const [state, setState] = useState<SavedCityState>(loadCityState);
  const [adventure, setAdventure] = useState<AdventureState>(loadAdventureState);
  const [academyTab, setAcademyTab] = useState<AcademyTab>('lessons');
  const [academyNavNonce, setAcademyNavNonce] = useState(0);
  const [academyLessonTarget, setAcademyLessonTarget] = useState<{
    lessonId: LessonId;
    zone?: LessonZoneId;
    nonce: number;
  } | null>(null);
  const [currentAcademyLesson, setCurrentAcademyLesson] = useState<LessonId | null>(null);
  const [currentLessonZone, setCurrentLessonZone] = useState<LessonZoneId>('intro');
  const [mapOverlayOpen, setMapOverlayOpen] = useState(false);
  const [journeySidebarOpen, setJourneySidebarOpen] = useState(false);
  const [mapViewMode, setMapViewMode] = useState<MapViewMode>('realm');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [masteredVocab, setMasteredVocab] = useState<string[]>(loadMasteredVocab);
  const [scores, setScores] = useState<GameScoresMap>(loadGameScores);
  const [trainingState, setTrainingState] = useState<TrainingWorldSaveState>(
    loadTrainingWorldState
  );
  const [trainingLaunchTarget, setTrainingLaunchTarget] = useState<{
    activityId: TrainingJourneyLocationId;
    nonce: number;
  } | null>(null);
  const [currentTrainingActivity, setCurrentTrainingActivity] =
    useState<TrainingJourneyLocationId | null>(null);
  const [transitionTarget, setTransitionTarget] = useState<CityDestination | null>(null);
  const [doorPhase, setDoorPhase] = useState<DoorPhase>('idle');
  const timerRef = useRef<number | null>(null);

  const totalStars = computeTotalPracticeStars(scores);
  const totalXP = computeTotalExperiencePoints(
    adventure.completedZones,
    masteredVocab,
    scores
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    saveAdventureState(adventure);
    syncAudioSettings(adventure.audioSettings);
  }, [adventure]);

  useEffect(() => {
    try {
      window.localStorage.setItem(VOCAB_STORAGE_KEY, JSON.stringify(masteredVocab));
    } catch {
      // Ignore storage quota errors
    }
  }, [masteredVocab]);

  useEffect(() => {
    if (route === 'academy') {
      if (currentAcademyLesson === 'lesson-5') {
        setMapViewMode('lesson-5');
      } else if (currentAcademyLesson === 'lesson-6') {
        setMapViewMode('lesson-6');
      } else {
        setMapViewMode('academy');
      }
    } else if (route === 'training-world') {
      setMapViewMode('training-world');
    } else if (route !== 'entrance') {
      setMapViewMode('realm');
    }
  }, [route, currentAcademyLesson]);

  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === VOCAB_STORAGE_KEY) {
        setMasteredVocab(loadMasteredVocab());
      } else if (e.key === TRAINING_WORLD_STORAGE_KEY) {
        setTrainingState(loadTrainingWorldState());
      } else if (!e.key || e.key.includes('score') || e.key.includes('game')) {
        setScores(loadGameScores());
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const effectiveMuted = state.muted || adventure.audioSettings.muteAll;

  const navigateWithTransition = (next: AppRoute) => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    if (next === route && doorPhase === 'idle') return;

    const dest =
      next === 'entrance' || next === 'map'
        ? null
        : CITY_DESTINATIONS.find((d) => d.id === next) || null;

    setTransitionTarget(dest);
    setDoorPhase('closed');

    if (next === 'map') {
      playChime('enter', effectiveMuted);
    } else {
      playChime('select', effectiveMuted);
    }

    timerRef.current = window.setTimeout(() => {
      setRoute(next);
      if (next === 'map' && route === 'entrance') {
        setJourneySidebarOpen(true);
        setMapOverlayOpen(false);
      }
      if (dest) {
        setState((prev) => ({
          ...prev,
          visitedDestinations: prev.visitedDestinations.includes(dest.id)
            ? prev.visitedDestinations
            : [...prev.visitedDestinations, dest.id],
        }));
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
      setDoorPhase('opening');

      timerRef.current = window.setTimeout(() => {
        setDoorPhase('idle');
        setTransitionTarget(null);
        timerRef.current = null;
      }, 560);
    }, 280);
  };

  const handleToggleMute = () => {
    setState((prev) => {
      const nextMuted = !prev.muted;
      setAdventure((adv) => ({
        ...adv,
        audioSettings: { ...adv.audioSettings, muteAll: nextMuted },
      }));
      return { ...prev, muted: nextMuted };
    });
  };

  const handleAudioSettingsChange = (nextSettings: AudioSettings) => {
    setState((prev) => ({ ...prev, muted: nextSettings.muteAll }));
    setAdventure((prev) => ({ ...prev, audioSettings: nextSettings }));
  };

  const handleZoneComplete = (zoneKey: string) => {
    setAdventure((prev) => {
      if (prev.completedZones.includes(zoneKey)) return prev;
      return {
        ...prev,
        completedZones: [...prev.completedZones, zoneKey],
      };
    });
  };

  const handleRecordMistake = (
    mistake: Omit<PracticeMistake, 'id' | 'createdAt' | 'reviewed'>
  ) => {
    setAdventure((prev) => recordPracticeMistake(prev, mistake));
  };

  const handleMarkMistakeReviewed = (mistakeId: string) => {
    setAdventure((prev) => ({
      ...prev,
      mistakes: prev.mistakes.map((m) =>
        m.id === mistakeId ? { ...m, reviewed: true } : m
      ),
    }));
  };

  const handleClearReviewedMistakes = () => {
    setAdventure((prev) => ({
      ...prev,
      mistakes: prev.mistakes.filter((m) => !m.reviewed),
    }));
  };

  const handleClearAllMistakes = () => {
    setAdventure((prev) => ({ ...prev, mistakes: [] }));
  };

  const handleToggleMastered = (vocabId: string) => {
    const next = masteredVocab.includes(vocabId)
      ? masteredVocab.filter((id) => id !== vocabId)
      : [...masteredVocab, vocabId];
    setMasteredVocab(next);
    // Auto-complete vocab zone once half of the lesson's words are mastered
    if (vocabId.startsWith('l5-')) {
      const l5Count = next.filter((id) => id.startsWith('l5-')).length;
      if (l5Count >= 7) handleZoneComplete('lesson-5:vocab');
    } else if (vocabId.startsWith('l6-')) {
      const l6Count = next.filter((id) => id.startsWith('l6-')).length;
      if (l6Count >= 8) handleZoneComplete('lesson-6:vocab');
    }
  };

  const handleScoreSaved = () => {
    setScores(loadGameScores());
    setTrainingState(loadTrainingWorldState());
  };

  const handleOpenProgress = () => {
    setScores(loadGameScores());
    setTrainingState(loadTrainingWorldState());
    setMapOverlayOpen(true);
  };

  const handleJumpTrainingActivity = (activityId: TrainingJourneyLocationId) => {
    setTrainingState(loadTrainingWorldState());
    setScores(loadGameScores());
    setTrainingLaunchTarget({ activityId, nonce: Date.now() });
    setCurrentTrainingActivity(activityId);
    setMapViewMode('training-world');
    if (route !== 'training-world') {
      navigateWithTransition('training-world');
    }
  };

  const handleTrainingActiveChange = (activityId: TrainingJourneyLocationId | null) => {
    setCurrentTrainingActivity(activityId);
    setTrainingState(loadTrainingWorldState());
    if (activityId === null) {
      setTrainingLaunchTarget(null);
    }
  };

  const activeDestination: MainDestinationId | null =
    route === 'academy' ||
    route === 'training-world' ||
    route === 'adventure-gate'
      ? route
      : null;

  const hasProgress = state.visitedDestinations.length > 0;
  const unresolvedMistakes = adventure.mistakes.filter((m) => !m.reviewed).length;

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#10201E] text-[#F1E5CC]">
      {/* Main Entrance Screen */}
      {route === 'entrance' ? (
        <EntranceGate
          onEnter={() => navigateWithTransition('map')}
          muted={effectiveMuted}
          onToggleMute={handleToggleMute}
          hasProgress={hasProgress}
        />
      ) : (
        <>
          <TopBar
            activeDestination={activeDestination}
            muted={effectiveMuted}
            totalStars={totalStars}
            mistakeCount={unresolvedMistakes}
            onGoEntrance={() => navigateWithTransition('entrance')}
            onGoMap={() => navigateWithTransition('map')}
            onOpenDestination={(id) => {
              if (id === 'academy') {
                setAcademyTab('lessons');
                setAcademyLessonTarget(null);
                setCurrentAcademyLesson(null);
                setCurrentLessonZone('intro');
                setAcademyNavNonce((n) => n + 1);
              } else if (id === 'training-world') {
                setTrainingLaunchTarget(null);
                setCurrentTrainingActivity(null);
                setTrainingState(loadTrainingWorldState());
              }
              navigateWithTransition(id);
            }}
            onOpenProgress={handleOpenProgress}
            onOpenSettings={() => setSettingsOpen(true)}
            onToggleMute={handleToggleMute}
          />

          <div
            className={`transition-[padding] duration-300 ${
              journeySidebarOpen ? 'md:pr-[320px] xl:pr-[340px]' : ''
            }`}
          >
            {route === 'map' && (
              <CityMap
                onSelectDestination={(id) => {
                  if (id === 'academy') {
                    setAcademyTab('lessons');
                    setAcademyLessonTarget(null);
                    setCurrentAcademyLesson(null);
                    setCurrentLessonZone('intro');
                    setAcademyNavNonce((n) => n + 1);
                  } else if (id === 'training-world') {
                    setTrainingLaunchTarget(null);
                    setCurrentTrainingActivity(null);
                    setTrainingState(loadTrainingWorldState());
                  }
                  navigateWithTransition(id);
                }}
                visitedDestinations={state.visitedDestinations}
              />
            )}

            {route === 'academy' && (
              <ChineseAcademy
                muted={effectiveMuted}
                adventure={adventure}
                masteredVocab={masteredVocab}
                onToggleMastered={handleToggleMastered}
                initialTab={academyTab}
                navigationNonce={academyNavNonce}
                lessonJumpTarget={academyLessonTarget}
                onActiveLessonChange={setCurrentAcademyLesson}
                onActiveZoneChange={setCurrentLessonZone}
                onReturnToCity={() => navigateWithTransition('map')}
                onNavigateDestination={(id) => navigateWithTransition(id)}
                onZoneComplete={handleZoneComplete}
                onRecordMistake={handleRecordMistake}
                onMarkMistakeReviewed={handleMarkMistakeReviewed}
                onClearReviewedMistakes={handleClearReviewedMistakes}
                onClearAllMistakes={handleClearAllMistakes}
                onOpenSettings={() => setSettingsOpen(true)}
                onScoreSaved={handleScoreSaved}
              />
            )}

            {route === 'training-world' && (
              <TrainingWorld
                key={`training-world-${trainingLaunchTarget?.nonce ?? 'hub'}`}
                muted={effectiveMuted}
                onReturnToCity={() => navigateWithTransition('map')}
                onMistake={handleRecordMistake}
                onScoreSaved={handleScoreSaved}
                launchTarget={trainingLaunchTarget}
                onActiveActivityChange={handleTrainingActiveChange}
              />
            )}

            {route === 'adventure-gate' && (
              <AdventureGate
                muted={effectiveMuted}
                onReturnToCity={() => navigateWithTransition('map')}
                onNavigateDestination={(id) => navigateWithTransition(id)}
              />
            )}
          </div>

          <TreasureMapOverlay
            isOpen={mapOverlayOpen}
            onClose={() => setMapOverlayOpen(false)}
            route={route}
            activeLessonId={route === 'academy' ? currentAcademyLesson : null}
            activeLessonZone={currentLessonZone}
            activeTrainingActivity={route === 'training-world' ? currentTrainingActivity : null}
            activeView={mapViewMode}
            onChangeView={setMapViewMode}
            adventure={adventure}
            masteredVocab={masteredVocab}
            scores={scores}
            trainingState={trainingState}
            totalStars={totalStars}
            totalXP={totalXP}
            muted={effectiveMuted}
            onNavigate={(nextRoute) => {
              if (nextRoute === 'academy') {
                setAcademyTab('lessons');
                setAcademyLessonTarget(null);
                setCurrentAcademyLesson(null);
                setCurrentLessonZone('intro');
                setAcademyNavNonce((n) => n + 1);
              } else if (nextRoute === 'training-world') {
                setTrainingLaunchTarget(null);
                setCurrentTrainingActivity(null);
                setTrainingState(loadTrainingWorldState());
              }
              navigateWithTransition(nextRoute);
              setMapOverlayOpen(false);
            }}
            onJumpLesson={(lessonId, zone = 'intro') => {
              setAcademyLessonTarget({ lessonId, zone, nonce: Date.now() });
              setAcademyTab('lessons');
              setCurrentAcademyLesson(lessonId);
              setCurrentLessonZone(zone);
              if (route !== 'academy') {
                navigateWithTransition('academy');
              }
              setMapOverlayOpen(false);
            }}
            onJumpTrainingActivity={(activityId) => {
              handleJumpTrainingActivity(activityId);
              setMapOverlayOpen(false);
            }}
          />

          <JourneySidebar
            isOpen={journeySidebarOpen}
            onToggle={() => setJourneySidebarOpen((prev) => !prev)}
            route={route}
            activeLessonId={route === 'academy' ? currentAcademyLesson : null}
            activeLessonZone={currentLessonZone}
            activeTrainingActivity={route === 'training-world' ? currentTrainingActivity : null}
            activeView={mapViewMode}
            onChangeView={setMapViewMode}
            adventure={adventure}
            masteredVocab={masteredVocab}
            scores={scores}
            trainingState={trainingState}
            totalStars={totalStars}
            totalXP={totalXP}
            muted={effectiveMuted}
            onNavigate={(nextRoute) => {
              if (nextRoute === 'academy') {
                setAcademyTab('lessons');
                setAcademyLessonTarget(null);
                setCurrentAcademyLesson(null);
                setCurrentLessonZone('intro');
                setAcademyNavNonce((n) => n + 1);
              } else if (nextRoute === 'training-world') {
                setTrainingLaunchTarget(null);
                setCurrentTrainingActivity(null);
                setTrainingState(loadTrainingWorldState());
              }
              navigateWithTransition(nextRoute);
            }}
            onJumpLesson={(lessonId, zone = 'intro') => {
              setAcademyLessonTarget({ lessonId, zone, nonce: Date.now() });
              setAcademyTab('lessons');
              setCurrentAcademyLesson(lessonId);
              setCurrentLessonZone(zone);
              if (route !== 'academy') {
                navigateWithTransition('academy');
              }
            }}
            onJumpTrainingActivity={handleJumpTrainingActivity}
            onOpenFullMap={() => {
              setScores(loadGameScores());
              setTrainingState(loadTrainingWorldState());
              setMapOverlayOpen(true);
            }}
          />
        </>
      )}

      {/* Accessible Sound & Settings Modal */}
      {settingsOpen && (
        <SettingsModal
          settings={adventure.audioSettings}
          onChange={handleAudioSettingsChange}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {/* Traditional Lacquer Sliding Double-Door Transition */}
      {doorPhase !== 'idle' && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
        >
          <div
            className={`absolute inset-y-0 left-0 w-1/2 border-r-2 border-[#D5A34A]/60 bg-[#182D2B] shadow-[inset_-18px_0_40px_rgba(0,0,0,0.45)] ${
              doorPhase === 'opening' ? 'animate-door-left' : ''
            }`}
          >
            <div className="absolute inset-6 border border-[#D5A34A]/25" />
            <div className="absolute right-6 top-1/2 h-16 w-4 -translate-y-1/2 border border-[#D5A34A]/70 bg-[#8F2028]" />
          </div>

          <div
            className={`absolute inset-y-0 right-0 w-1/2 border-l-2 border-[#D5A34A]/60 bg-[#182D2B] shadow-[inset_18px_0_40px_rgba(0,0,0,0.45)] ${
              doorPhase === 'opening' ? 'animate-door-right' : ''
            }`}
          >
            <div className="absolute inset-6 border border-[#D5A34A]/25" />
            <div className="absolute left-6 top-1/2 h-16 w-4 -translate-y-1/2 border border-[#D5A34A]/70 bg-[#8F2028]" />
          </div>

          {doorPhase === 'closed' && transitionTarget && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="flex flex-col items-center gap-2 border border-[#D5A34A]/65 bg-[#10201E]/92 px-10 py-6 text-center shadow-2xl">
                <ChineseText
                  zh={transitionTarget.hanziName}
                  pinyin={transitionTarget.pinyinName}
                  en={transitionTarget.englishName}
                  size="xl"
                  tone="light"
                  align="center"
                  zhClassName="text-4xl md:text-5xl text-[#F1E5CC]"
                  pinyinClassName="text-sm md:text-base text-[#E5C17B]"
                  enClassName="font-display text-sm tracking-[0.18em] text-[#F1E5CC]/80 mt-1"
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
