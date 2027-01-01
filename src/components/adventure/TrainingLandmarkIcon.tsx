import React from 'react';
import { TrainingJourneyLocationId } from '../../data/trainingWorldState';

interface TrainingLandmarkIconProps {
  id: TrainingJourneyLocationId;
  className?: string;
}

/**
 * Seven distinct, charming Chinese-inspired landmark silhouettes for Training World
 * inside the Treasure Map and Journey Sidebar.
 */
export const TrainingLandmarkIcon: React.FC<TrainingLandmarkIconProps> = ({
  id,
  className = 'h-12 w-12',
}) => {
  switch (id) {
    case 'balloon':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          {/* Soft drifting clouds */}
          <path d="M6 50 Q12 44 20 48 Q26 42 34 48 L34 54 L6 54 Z" fill="#F1E5CC" opacity="0.55" />
          {/* Secondary small sky lantern */}
          <ellipse cx="47" cy="24" rx="8" ry="10" fill="#E5A94C" stroke="#8F2028" strokeWidth="1.8" />
          <line x1="47" y1="34" x2="47" y2="39" stroke="#F1E5CC" strokeWidth="1.5" />
          <rect x="44" y="39" width="6" height="4" rx="1" fill="#5D3A22" />
          {/* Primary colorful hot-air balloon */}
          <path
            d="M28 8 C14 8 10 22 14 33 C17 40 22 44 23 47 L33 47 C34 44 39 40 42 33 C46 22 42 8 28 8 Z"
            fill="#C73E3A"
            stroke="#FAF2E2"
            strokeWidth="2"
          />
          <path
            d="M28 8 C21 12 20 34 25 47 L31 47 C36 34 35 12 28 8 Z"
            fill="#E5C17B"
          />
          <path d="M13 28 Q28 33 43 28" fill="none" stroke="#8F2028" strokeWidth="1.8" />
          {/* Basket */}
          <line x1="24" y1="47" x2="24" y2="51" stroke="#FAF2E2" strokeWidth="1.4" />
          <line x1="32" y1="47" x2="32" y2="51" stroke="#FAF2E2" strokeWidth="1.4" />
          <rect x="22" y="51" width="12" height="6" rx="1.5" fill="#6F4327" stroke="#E5C17B" strokeWidth="1.2" />
        </svg>
      );

    case 'time-traveler':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          {/* Outer celestial armillary portal rings */}
          <circle cx="32" cy="30" r="21" fill="none" stroke="#E5C17B" strokeWidth="2.2" strokeDasharray="5 3" />
          <ellipse cx="32" cy="30" rx="22" ry="9" transform="rotate(-22 32 30)" fill="none" stroke="#9AD0C2" strokeWidth="2" />
          {/* Clock face */}
          <circle cx="32" cy="30" r="13" fill="#FAF2E2" stroke="#8F2028" strokeWidth="2.4" />
          <circle cx="32" cy="30" r="1.8" fill="#8F2028" />
          {/* Clock hands */}
          <line x1="32" y1="30" x2="32" y2="21" stroke="#29231F" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="32" y1="30" x2="39" y2="32" stroke="#8F2028" strokeWidth="2.2" strokeLinecap="round" />
          {/* Star sparkle */}
          <path d="M51 11 L52.5 14.5 L56 16 L52.5 17.5 L51 21 L49.5 17.5 L46 16 L49.5 14.5 Z" fill="#E5C17B" />
          {/* Observatory base */}
          <path d="M21 51 L43 51 L47 57 L17 57 Z" fill="#8F5B1F" stroke="#E5C17B" strokeWidth="1.2" />
          <line x1="32" y1="43" x2="32" y2="51" stroke="#E5C17B" strokeWidth="2.6" />
        </svg>
      );

    case 'puzzle-master':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          {/* Carved rosewood rail */}
          <rect x="6" y="42" width="52" height="8" rx="2" fill="#3E2516" stroke="#E5C17B" strokeWidth="1.6" />
          <line x1="10" y1="46" x2="54" y2="46" stroke="#D5A34A" strokeWidth="1.4" opacity="0.65" />
          {/* Interlocking wooden puzzle blocks */}
          <rect x="10" y="21" width="16" height="22" rx="2.5" fill="#EED9B3" stroke="#8F5B1F" strokeWidth="2" />
          <circle cx="18" cy="27" r="2.2" fill="#8F2028" />
          <rect x="14" y="33" width="8" height="4" rx="1" fill="#3B5249" />
          {/* Elevated middle golden pinned block */}
          <rect x="25" y="13" width="16" height="24" rx="2.5" fill="#8F2028" stroke="#E5C17B" strokeWidth="2" />
          <circle cx="33" cy="19" r="2.4" fill="#E5C17B" />
          <path d="M29 29 L37 29 M33 25 L33 33" stroke="#FAF2E2" strokeWidth="2.2" strokeLinecap="round" />
          {/* Right tile */}
          <rect x="40" y="23" width="15" height="20" rx="2.5" fill="#F6E9CE" stroke="#8F5B1F" strokeWidth="2" />
          <rect x="44" y="29" width="7" height="7" rx="1" fill="#2E4A62" />
          {/* Brass pins */}
          <circle cx="12" cy="54" r="2.2" fill="#E5C17B" />
          <circle cx="52" cy="54" r="2.2" fill="#E5C17B" />
        </svg>
      );

    case 'mystery-box':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          {/* Glowing aura above chest */}
          <circle cx="32" cy="20" r="14" fill="#E5C17B" opacity="0.32" />
          {/* Sparkles */}
          <path d="M32 7 L33.5 11.5 L38 13 L33.5 14.5 L32 19 L30.5 14.5 L26 13 L30.5 11.5 Z" fill="#FFF2C6" />
          <circle cx="17" cy="17" r="2" fill="#E5C17B" />
          <circle cx="48" cy="16" r="2" fill="#E5C17B" />
          {/* Open lid */}
          <path d="M13 28 Q32 16 51 28 L53 33 L11 33 Z" fill="#A92831" stroke="#E5C17B" strokeWidth="2" />
          {/* Treasure chest body */}
          <rect x="12" y="33" width="40" height="22" rx="3" fill="#7D1B22" stroke="#E5C17B" strokeWidth="2.2" />
          <rect x="12" y="33" width="40" height="5" fill="#D5A34A" opacity="0.85" />
          {/* Brass latch / seal */}
          <rect x="27" y="32" width="10" height="12" rx="2" fill="#E5C17B" stroke="#5B3712" strokeWidth="1.5" />
          <circle cx="32" cy="38" r="2" fill="#8F2028" />
          {/* Side trim */}
          <line x1="20" y1="38" x2="20" y2="55" stroke="#D5A34A" strokeWidth="2" />
          <line x1="44" y1="38" x2="44" y2="55" stroke="#D5A34A" strokeWidth="2" />
        </svg>
      );

    case 'acting-studio':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          {/* Curved Chinese theatre roof */}
          <path d="M6 21 Q32 6 58 21 L53 25 L11 25 Z" fill="#D5A34A" stroke="#6F4327" strokeWidth="1.5" />
          {/* Stage opening */}
          <rect x="12" y="25" width="40" height="25" fill="#182D2B" stroke="#E5C17B" strokeWidth="1.8" />
          {/* Warm spotlight */}
          <path d="M32 25 L20 50 L44 50 Z" fill="#E5C17B" opacity="0.28" />
          {/* Draped crimson curtains */}
          <path d="M12 25 Q21 31 19 42 L12 46 Z" fill="#A92831" />
          <path d="M52 25 Q43 31 45 42 L52 46 Z" fill="#A92831" />
          {/* Two little theatrical masks / actors */}
          <circle cx="27" cy="40" r="4.5" fill="#FAF2E2" />
          <circle cx="37" cy="40" r="4.5" fill="#F2C6B0" />
          {/* Hanging mini lanterns */}
          <circle cx="17" cy="29" r="3" fill="#E5A94C" />
          <circle cx="47" cy="29" r="3" fill="#E5A94C" />
          {/* Wooden stage floor */}
          <rect x="8" y="50" width="48" height="6" rx="1.5" fill="#6F4327" stroke="#E5C17B" strokeWidth="1.4" />
        </svg>
      );

    case 'phone-chat':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          {/* Smartphone frame with gold rim */}
          <rect x="16" y="8" width="28" height="48" rx="6" fill="#182D2B" stroke="#E5C17B" strokeWidth="2.4" />
          <rect x="25" y="11" width="10" height="2.4" rx="1.2" fill="#E5C17B" opacity="0.7" />
          {/* Screen */}
          <rect x="20" y="16" width="20" height="32" rx="2.5" fill="#FAF2E2" />
          {/* Chat bubbles */}
          <rect x="22" y="20" width="12" height="6" rx="2.5" fill="#3B5249" />
          <rect x="26" y="29" width="12" height="6" rx="2.5" fill="#A92831" />
          <rect x="22" y="38" width="10" height="6" rx="2.5" fill="#D5A34A" />
          {/* Home bar */}
          <circle cx="30" cy="52" r="2" fill="#E5C17B" />
          {/* Floating lantern-red speech badge */}
          <path d="M40 14 H56 A3 3 0 0 1 59 17 V27 A3 3 0 0 1 56 30 H47 L42 35 V30 H40 A3 3 0 0 1 37 27 V17 A3 3 0 0 1 40 14 Z" fill="#C73E3A" stroke="#FAF2E2" strokeWidth="1.6" />
          <circle cx="44" cy="22" r="1.6" fill="#FAF2E2" />
          <circle cx="48" cy="22" r="1.6" fill="#FAF2E2" />
          <circle cx="52" cy="22" r="1.6" fill="#FAF2E2" />
        </svg>
      );

    case 'atelier':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          {/* Open scroll / workbook */}
          <path d="M10 18 Q21 15 32 20 Q43 15 54 18 L54 48 Q43 44 32 50 Q21 44 10 48 Z" fill="#FAF2E2" stroke="#8F5B1F" strokeWidth="2.2" />
          <line x1="32" y1="20" x2="32" y2="50" stroke="#D5A34A" strokeWidth="2" />
          {/* Subtle text lines */}
          <line x1="15" y1="27" x2="27" y2="27" stroke="#3B5249" strokeWidth="2" strokeLinecap="round" />
          <line x1="15" y1="33" x2="26" y2="33" stroke="#8F5B1F" strokeWidth="1.8" strokeLinecap="round" opacity="0.7" />
          <line x1="15" y1="39" x2="24" y2="39" stroke="#8F5B1F" strokeWidth="1.8" strokeLinecap="round" opacity="0.7" />
          <line x1="37" y1="27" x2="49" y2="27" stroke="#8F2028" strokeWidth="2" strokeLinecap="round" />
          <line x1="37" y1="33" x2="48" y2="33" stroke="#3B5249" strokeWidth="1.8" strokeLinecap="round" opacity="0.7" />
          {/* Calligraphy brush */}
          <g transform="rotate(-38 44 36)">
            <rect x="42" y="10" width="4.5" height="28" rx="1.5" fill="#6F4327" stroke="#E5C17B" strokeWidth="1" />
            <path d="M41.5 38 L47 38 L44.2 48 Z" fill="#182D2B" />
          </g>
          {/* Red ink seal dot */}
          <rect x="39" y="38" width="7" height="7" rx="1" fill="#A92831" />
        </svg>
      );
  }
};
