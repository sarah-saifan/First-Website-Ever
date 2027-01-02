import React, { useEffect, useState } from 'react';
import {
  Award,
  Compass,
  Lock,
  Menu,
  Settings,
  ShieldCheck,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { MainDestinationId } from '../data/destinations';
import { ChineseText } from './ChineseText';

interface TopBarProps {
  activeDestination: MainDestinationId | null;
  isTeacherActive?: boolean;
  muted: boolean;
  totalStars?: number;
  mistakeCount?: number;
  examUnlocked?: boolean;
  onGoEntrance: () => void;
  onGoMap: () => void;
  onOpenDestination: (id: MainDestinationId) => void;
  onOpenTeacher: () => void;
  onOpenProgress: () => void;
  onOpenSettings: () => void;
  onToggleMute: () => void;
}

const NAV_ITEMS: {
  id: MainDestinationId;
  label: string;
  zh: string;
  pinyin: string;
}[] = [
  { id: 'academy', label: 'Academy', zh: '中国书院', pinyin: 'Zhōngguó Shūyuàn' },
  { id: 'training-world', label: 'Training World', zh: '演练天地', pinyin: 'Yǎnliàn Tiāndì' },
  { id: 'adventure-gate', label: 'Adventure Gate', zh: '冒险之门', pinyin: 'Màoxiǎn zhī Mén' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeDestination,
  isTeacherActive = false,
  muted,
  totalStars = 0,
  mistakeCount = 0,
  examUnlocked = true,
  onGoEntrance,
  onGoMap,
  onOpenDestination,
  onOpenTeacher,
  onOpenProgress,
  onOpenSettings,
  onToggleMute,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    const handleResize = () => {
      if (window.innerWidth >= 768) setMobileOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('resize', handleResize);
    };
  }, [mobileOpen]);

  const closeAndRun = (action: () => void) => {
    setMobileOpen(false);
    action();
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[#D5A34A]/25 bg-[#10201E]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-2 px-3.5 sm:gap-3 sm:px-4 md:gap-4 md:px-6 lg:gap-8 lg:px-10">
        {/* Zone 1: Brand wordmark with Pinyin stacked cleanly directly underneath */}
        <button
          type="button"
          onClick={() => closeAndRun(onGoEntrance)}
          className="group shrink-0 whitespace-nowrap transition-opacity duration-200 hover:opacity-90"
          aria-label="Return to entrance gate"
        >
          <ChineseText
            zh="中国之旅"
            pinyin="Zhōngguó zhī lǚ"
            size="sm"
            tone="light"
            align="left"
            zhClassName="text-base md:text-lg tracking-[0.14em] transition-colors group-hover:text-[#E5C17B]"
            pinyinClassName="text-[10px] tracking-[0.06em] text-[#E5C17B]/85"
          />
        </button>

        {/* Zone 2: Clean single-line navigation links (Tablet/Desktop md+) */}
        <nav
          className="hidden items-center gap-4 text-xs font-medium md:flex lg:gap-6 lg:text-sm"
          aria-label="City destinations"
        >
          <button
            type="button"
            onClick={onGoMap}
            className={`relative shrink-0 whitespace-nowrap py-1 transition-colors duration-200 ${
              activeDestination === null && !isTeacherActive
                ? 'text-[#E5C17B]'
                : 'text-[#F1E5CC]/80 hover:text-[#F1E5CC]'
            }`}
          >
            City Map
            {activeDestination === null && !isTeacherActive && (
              <span className="absolute inset-x-0 -bottom-1 h-px bg-[#D5A34A]" />
            )}
          </button>

          {NAV_ITEMS.map((item) => {
            const active = activeDestination === item.id;
            const locked = item.id === 'adventure-gate' && !examUnlocked;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onOpenDestination(item.id)}
                title={
                  locked
                    ? 'Complete Lessons 5 & 6 in Chinese Academy to unlock the Final Quiz'
                    : undefined
                }
                className={`relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap py-1 transition-colors duration-200 ${
                  active
                    ? 'text-[#E5C17B]'
                    : locked
                    ? 'text-[#F1E5CC]/55 hover:text-[#F1E5CC]/85'
                    : 'text-[#F1E5CC]/80 hover:text-[#F1E5CC]'
                }`}
              >
                {locked && <Lock className="h-3 w-3 text-[#E5C17B]/80" aria-hidden="true" />}
                <span>{item.label}</span>
                {active && (
                  <span className="absolute inset-x-0 -bottom-1 h-px bg-[#D5A34A]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Teacher shortcut + Journey/Rewards shortcut + Audio + Settings + Mobile Menu */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => closeAndRun(onOpenTeacher)}
            aria-label="Open Teacher Panel"
            aria-pressed={isTeacherActive}
            className={`inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap border px-2.5 text-xs font-semibold tracking-[0.04em] transition-colors duration-200 sm:px-3 ${
              isTeacherActive
                ? 'border-[#E5C17B] bg-[#8F2028] text-[#F1E5CC]'
                : 'border-[#D5A34A]/55 bg-[#182D2B]/90 text-[#E5C17B] hover:border-[#E5C17B] hover:bg-[#8F2028] hover:text-[#F1E5CC]'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Teacher</span>
          </button>

          <button
            type="button"
            onClick={() => closeAndRun(onOpenProgress)}
            aria-label="Open Journey Map and Rewards"
            className="inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap border border-[#D5A34A]/40 bg-[#182D2B]/75 px-2.5 text-xs font-medium text-[#E5C17B] transition-colors hover:border-[#E5C17B] hover:bg-[#8F2028] hover:text-[#F1E5CC] sm:gap-2 sm:px-3"
          >
            <Award className="h-3.5 w-3.5" />
            <span className="tabular-nums">{totalStars}</span>
            {mistakeCount > 0 && (
              <span
                className="ml-0.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#8F2028] px-1 text-[10px] font-semibold text-[#F1E5CC]"
                title={`${mistakeCount} practice mistake(s) to review`}
              >
                {mistakeCount}
              </span>
            )}
          </button>

          {/* On ultra-narrow phones (<640px), Audio & Settings live inside the Mobile Drawer */}
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
            className="hidden h-10 shrink-0 items-center gap-1.5 whitespace-nowrap border border-[#D5A34A]/45 bg-[#182D2B]/80 px-3 text-xs font-medium text-[#F1E5CC] transition-colors duration-200 hover:border-[#E5C17B] hover:text-[#E5C17B] sm:inline-flex"
          >
            {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            <span className="hidden lg:inline">{muted ? 'Muted' : 'Audio'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open sound and settings"
            className="hidden h-10 w-10 shrink-0 items-center justify-center border border-[#D5A34A]/45 bg-[#182D2B]/80 text-[#E5C17B] transition-colors duration-200 hover:border-[#E5C17B] hover:bg-[#8F2028] hover:text-[#F1E5CC] sm:inline-flex"
          >
            <Settings className="h-4 w-4" />
          </button>

          {/* Mobile Hamburger Menu Button (<768px) */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className={`inline-flex h-11 w-11 shrink-0 items-center justify-center border transition-colors duration-200 md:hidden ${
              mobileOpen
                ? 'border-[#E5C17B] bg-[#8F2028] text-[#F1E5CC]'
                : 'border-[#D5A34A]/55 bg-[#182D2B]/90 text-[#E5C17B] hover:border-[#E5C17B]'
            }`}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer (< md) */}
      {mobileOpen && (
        <>
          <div
            className="fixed inset-x-0 bottom-0 top-16 z-40 bg-black/65 backdrop-blur-[2px] md:hidden"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <nav
            id="mobile-nav-drawer"
            aria-label="Mobile navigation"
            className="fixed inset-x-0 top-16 z-50 max-h-[calc(100vh-4rem)] overflow-y-auto border-b-2 border-[#D5A34A]/65 bg-[#10201E] px-4 py-4 shadow-2xl md:hidden"
          >
            <div className="mx-auto max-w-lg space-y-2.5">
              <p className="px-1 text-[11px] font-semibold tracking-[0.14em] text-[#E5C17B]/85 uppercase">
                Destinations
              </p>

              <button
                type="button"
                onClick={() => closeAndRun(onGoMap)}
                className={`flex min-h-[50px] w-full items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-left transition-colors ${
                  activeDestination === null && !isTeacherActive
                    ? 'border-[#E5C17B] bg-[#8F2028] text-[#FAF4E8]'
                    : 'border-[#D5A34A]/35 bg-[#182D2B]/80 text-[#FAF4E8] hover:border-[#E5C17B]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Compass className="h-4 w-4 shrink-0 text-[#E5C17B]" />
                  <div>
                    <p className="font-display text-sm font-bold leading-tight">City Map</p>
                    <p className="text-[11px] text-[#E5C17B]/90">城市地图 · Chéngshì dìtú</p>
                  </div>
                </div>
                {activeDestination === null && !isTeacherActive && (
                  <span className="text-[10px] font-bold text-[#E5C17B] uppercase">Here</span>
                )}
              </button>

              {NAV_ITEMS.map((item) => {
                const active = activeDestination === item.id;
                const locked = item.id === 'adventure-gate' && !examUnlocked;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => closeAndRun(() => onOpenDestination(item.id))}
                    className={`flex min-h-[52px] w-full items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-left transition-colors ${
                      active
                        ? 'border-[#E5C17B] bg-[#8F2028] text-[#FAF4E8]'
                        : locked
                        ? 'border-[#D5A34A]/25 bg-[#182D2B]/55 text-[#FAF4E8]/80 hover:border-[#E5C17B]/60'
                        : 'border-[#D5A34A]/35 bg-[#182D2B]/80 text-[#FAF4E8] hover:border-[#E5C17B]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        {locked && (
                          <Lock className="h-3.5 w-3.5 shrink-0 text-[#E5C17B]" aria-hidden="true" />
                        )}
                        <p className="font-display text-sm font-bold leading-tight">{item.label}</p>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#E5C17B]/90">
                        {item.zh} · {item.pinyin}
                      </p>
                      {locked && (
                        <p className="mt-0.5 text-[10px] text-[#F1E5CC]/70">
                          Requires Lessons 5 &amp; 6 complete
                        </p>
                      )}
                    </div>
                    {active && (
                      <span className="shrink-0 text-[10px] font-bold text-[#E5C17B] uppercase">
                        Here
                      </span>
                    )}
                  </button>
                );
              })}

              <div className="border-t border-[#D5A34A]/25 pt-3">
                <p className="mb-2 px-1 text-[11px] font-semibold tracking-[0.14em] text-[#E5C17B]/85 uppercase">
                  Tools &amp; Controls
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => closeAndRun(onOpenProgress)}
                    className="flex min-h-[46px] items-center gap-2 rounded-xl border border-[#D5A34A]/35 bg-[#182D2B]/85 px-3.5 py-2 text-xs font-semibold text-[#FAF4E8]"
                  >
                    <Award className="h-4 w-4 shrink-0 text-[#E5C17B]" />
                    <span className="truncate">Treasure Map ({totalStars}★)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => closeAndRun(onOpenTeacher)}
                    className={`flex min-h-[46px] items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold ${
                      isTeacherActive
                        ? 'border-[#E5C17B] bg-[#8F2028] text-[#FAF4E8]'
                        : 'border-[#D5A34A]/35 bg-[#182D2B]/85 text-[#FAF4E8]'
                    }`}
                  >
                    <ShieldCheck className="h-4 w-4 shrink-0 text-[#E5C17B]" />
                    <span>Teacher Panel</span>
                  </button>

                  <button
                    type="button"
                    onClick={onToggleMute}
                    className="flex min-h-[46px] items-center gap-2 rounded-xl border border-[#D5A34A]/35 bg-[#182D2B]/85 px-3.5 py-2 text-xs font-semibold text-[#FAF4E8]"
                  >
                    {muted ? (
                      <VolumeX className="h-4 w-4 shrink-0 text-[#E5C17B]" />
                    ) : (
                      <Volume2 className="h-4 w-4 shrink-0 text-[#E5C17B]" />
                    )}
                    <span>{muted ? 'Audio Muted' : 'Audio On'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => closeAndRun(onOpenSettings)}
                    className="flex min-h-[46px] items-center gap-2 rounded-xl border border-[#D5A34A]/35 bg-[#182D2B]/85 px-3.5 py-2 text-xs font-semibold text-[#FAF4E8]"
                  >
                    <Settings className="h-4 w-4 shrink-0 text-[#E5C17B]" />
                    <span>Sound Settings</span>
                  </button>
                </div>
              </div>
            </div>
          </nav>
        </>
      )}
    </header>
  );
};
