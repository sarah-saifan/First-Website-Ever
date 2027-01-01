import React from 'react';

interface TravelerMascotProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  animated?: boolean;
  showBubble?: boolean;
  bubbleText?: string;
  className?: string;
}

const SIZE_MAP = {
  xs: { w: 28, h: 28, viewBox: '0 0 48 48' },
  sm: { w: 38, h: 38, viewBox: '0 0 48 48' },
  md: { w: 52, h: 52, viewBox: '0 0 48 48' },
  lg: { w: 72, h: 72, viewBox: '0 0 48 48' },
};

export const TravelerMascot: React.FC<TravelerMascotProps> = ({
  size = 'md',
  animated = true,
  showBubble = false,
  bubbleText = '你在这里！You Are Here!',
  className = '',
}) => {
  const { w, h, viewBox } = SIZE_MAP[size];

  return (
    <div className={`relative inline-flex flex-col items-center select-none ${className}`}>
      {/* Speech / Location Bubble */}
      {showBubble && (
        <div
          className={`relative mb-1 rounded-full border-2 border-[#8F2028] bg-[#F1E5CC] px-2.5 py-0.5 shadow-md ${
            animated ? 'animate-bounce' : ''
          }`}
          style={{ animationDuration: '2.4s' }}
        >
          <span className="font-display text-[10px] font-bold text-[#8F2028] whitespace-nowrap">
            {bubbleText}
          </span>
          {/* Bubble Pointer Arrow */}
          <span
            className="absolute -bottom-1.5 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 border-b-2 border-r-2 border-[#8F2028] bg-[#F1E5CC]"
            aria-hidden="true"
          />
        </div>
      )}

      {/* Mascot Graphic Container with Gentle Floating Motion */}
      <div
        className={`relative flex items-center justify-center ${
          animated ? 'animate-float-lantern' : ''
        }`}
      >
        {/* Golden Ripple Compass Ring */}
        <span
          className="absolute -inset-1 rounded-full bg-[#D5A34A]/30 blur-[2px]"
          aria-hidden="true"
        />

        <svg
          width={w}
          height={h}
          viewBox={viewBox}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="relative drop-shadow-[0_4px_8px_rgba(0,0,0,0.4)]"
          aria-hidden="true"
        >
          {/* Panda Ears */}
          <circle cx="12" cy="14" r="7" fill="#1C1E21" />
          <circle cx="13" cy="14" r="3.5" fill="#3A3D42" />
          <circle cx="36" cy="14" r="7" fill="#1C1E21" />
          <circle cx="35" cy="14" r="3.5" fill="#3A3D42" />

          {/* Panda Head */}
          <ellipse cx="24" cy="24" rx="17" ry="15" fill="#FFFDF8" stroke="#1C1E21" strokeWidth="1.5" />

          {/* Eye Patches */}
          <ellipse cx="17" cy="23" rx="4.5" ry="5.5" transform="rotate(-15 17 23)" fill="#1C1E21" />
          <ellipse cx="31" cy="23" rx="4.5" ry="5.5" transform="rotate(15 31 23)" fill="#1C1E21" />

          {/* Eyes (Sparkling pupil) */}
          <circle cx="17.5" cy="22" r="2.2" fill="#FFFFFF" />
          <circle cx="18.2" cy="21.5" r="1.1" fill="#1C1E21" />
          <circle cx="30.5" cy="22" r="2.2" fill="#FFFFFF" />
          <circle cx="29.8" cy="21.5" r="1.1" fill="#1C1E21" />

          {/* Rosy Cheeks */}
          <circle cx="12" cy="28" r="2.8" fill="#F87171" opacity="0.6" />
          <circle cx="36" cy="28" r="2.8" fill="#F87171" opacity="0.6" />

          {/* Nose & Smile */}
          <ellipse cx="24" cy="27" rx="2.5" ry="1.8" fill="#1C1E21" />
          <path
            d="M21.5 29.5 Q24 32.5 26.5 29.5"
            stroke="#1C1E21"
            strokeWidth="1.4"
            strokeLinecap="round"
            fill="none"
          />

          {/* Conical Bamboo Straw Hat (斗笠) */}
          <path
            d="M24 3 L43 16 L5 16 Z"
            fill="#D5A34A"
            stroke="#8F5B1F"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* Hat Weave Lines */}
          <line x1="24" y1="3" x2="24" y2="16" stroke="#9A6926" strokeWidth="1" opacity="0.8" />
          <line x1="24" y1="3" x2="14" y2="16" stroke="#9A6926" strokeWidth="1" opacity="0.8" />
          <line x1="24" y1="3" x2="34" y2="16" stroke="#9A6926" strokeWidth="1" opacity="0.8" />
          <path d="M12 11 Q24 15 36 11" stroke="#9A6926" strokeWidth="1" fill="none" opacity="0.8" />
          {/* Red Hat Bead / Top Ornament */}
          <circle cx="24" cy="3" r="2" fill="#8F2028" />

          {/* Red Traveler Scarf around Neck */}
          <path
            d="M13 36 C17 40 31 40 35 36 C35 39 31 43 24 43 C17 43 13 39 13 36 Z"
            fill="#8F2028"
          />
          <path
            d="M29 39 L35 46 L30 45 Z"
            fill="#A92831"
          />
        </svg>
      </div>
    </div>
  );
};
