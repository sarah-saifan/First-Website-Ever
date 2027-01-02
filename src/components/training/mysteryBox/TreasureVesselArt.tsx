import React from 'react';
import { MysteryBoxVisual } from '../../../data/trainingWorldTypes';

interface TreasureVesselArtProps {
  visual: MysteryBoxVisual;
  opened?: boolean;
  locked?: boolean;
  className?: string;
}

/**
 * Distinct, charming illustrated treasure vessel silhouettes for Mystery Box.
 * Zero external assets; matches the platform's warm gold/vermilion/jade palette.
 */
export const TreasureVesselArt: React.FC<TreasureVesselArtProps> = ({
  visual,
  opened = false,
  locked = false,
  className = 'h-20 w-20',
}) => {
  const dim = locked ? 'opacity-55 saturate-50' : '';
  const lidShift = opened ? 'translateY(-7px) rotate(-6deg)' : 'translateY(0)';

  return (
    <svg
      viewBox="0 0 88 88"
      className={`${className} ${dim} overflow-visible drop-shadow-[0_6px_12px_rgba(32,20,10,0.3)]`}
      fill="none"
      aria-hidden="true"
    >
      {/* Warm golden glow behind unsealed vessel */}
      {opened && !locked && (
        <ellipse cx="44" cy="40" rx="30" ry="20" fill="#FFE8A3" opacity="0.55" />
      )}

      {visual === 'brocade-pouch' && (
        <g>
          {/* Tassels */}
          <path d="M24 30 L18 46" stroke="#E5C17B" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M64 30 L70 46" stroke="#E5C17B" strokeWidth="2.5" strokeLinecap="round" />
          {/* Body */}
          <path
            d="M28 30 C16 42 16 68 30 74 C38 77 50 77 58 74 C72 68 72 42 60 30 Z"
            fill="#C84B31"
            stroke="#FFE0A3"
            strokeWidth="2.5"
          />
          {/* Gold embroidery band */}
          <path d="M24 52 Q44 60 64 52" stroke="#F4C95D" strokeWidth="3" fill="none" />
          <circle cx="44" cy="56" r="5" fill="#F4C95D" />
          {/* Top ruffle / drawstring */}
          <g style={{ transform: lidShift, transformOrigin: '44px 30px', transition: 'transform 280ms ease' }}>
            <path d="M30 30 L24 16 Q36 22 44 14 Q52 22 64 16 L58 30 Z" fill="#A92831" stroke="#FFE0A3" strokeWidth="2" />
            <rect x="28" y="27" width="32" height="6" rx="3" fill="#F4C95D" />
          </g>
        </g>
      )}

      {visual === 'jade-box' && (
        <g>
          {/* Feet */}
          <rect x="18" y="68" width="12" height="6" rx="2" fill="#1F4A3A" />
          <rect x="58" y="68" width="12" height="6" rx="2" fill="#1F4A3A" />
          {/* Base */}
          <rect x="14" y="42" width="60" height="28" rx="6" fill="#2D6A4F" stroke="#CFEFE0" strokeWidth="2.5" />
          {/* Jade inlay */}
          <rect x="22" y="49" width="44" height="14" rx="4" fill="#3D8A68" opacity="0.7" />
          {/* Lid */}
          <g style={{ transform: lidShift, transformOrigin: '16px 42px', transition: 'transform 280ms ease' }}>
            <path d="M12 42 Q12 24 24 24 L64 24 Q76 24 76 42 Z" fill="#3F8E6B" stroke="#E5F7EE" strokeWidth="2.5" />
            <rect x="37" y="34" width="14" height="12" rx="3" fill="#F4C95D" stroke="#7A4E16" strokeWidth="1.5" />
          </g>
        </g>
      )}

      {visual === 'crimson-chest' && (
        <g>
          {/* Base */}
          <rect x="12" y="42" width="64" height="32" rx="5" fill="#9E2429" stroke="#F4C95D" strokeWidth="2.5" />
          {/* Brass corners */}
          <rect x="12" y="42" width="10" height="32" rx="2" fill="#D5A34A" opacity="0.55" />
          <rect x="66" y="42" width="10" height="32" rx="2" fill="#D5A34A" opacity="0.55" />
          {/* Lid */}
          <g style={{ transform: lidShift, transformOrigin: '14px 42px', transition: 'transform 280ms ease' }}>
            <path d="M10 42 C10 22 24 18 44 18 C64 18 78 22 78 42 Z" fill="#C84B31" stroke="#FFE0A3" strokeWidth="2.5" />
            <rect x="35" y="34" width="18" height="16" rx="4" fill="#F4C95D" stroke="#7A4E16" strokeWidth="2" />
            <circle cx="44" cy="42" r="2.6" fill="#7A4E16" />
          </g>
        </g>
      )}

      {visual === 'bamboo-tube' && (
        <g>
          {/* Bamboo cylinder */}
          <rect x="26" y="26" width="36" height="48" rx="8" fill="#8A7B36" stroke="#EFE6B8" strokeWidth="2.5" />
          {/* Bamboo node rings */}
          <line x1="26" y1="44" x2="62" y2="44" stroke="#5C511F" strokeWidth="3" />
          <line x1="26" y1="60" x2="62" y2="60" stroke="#5C511F" strokeWidth="3" />
          {/* Silk ribbon */}
          <rect x="26" y="38" width="36" height="7" fill="#C84B31" />
          <circle cx="44" cy="41.5" r="4.5" fill="#F4C95D" />
          {/* Cap */}
          <g style={{ transform: lidShift, transformOrigin: '44px 26px', transition: 'transform 280ms ease' }}>
            <rect x="22" y="14" width="44" height="14" rx="6" fill="#A69648" stroke="#EFE6B8" strokeWidth="2.5" />
            <ellipse cx="44" cy="18" rx="14" ry="3.5" fill="#D5C87B" opacity="0.7" />
          </g>
        </g>
      )}

      {visual === 'porcelain-jar' && (
        <g>
          {/* Jar body */}
          <path
            d="M30 28 C16 36 14 58 26 72 C32 76 56 76 62 72 C74 58 72 36 58 28 Z"
            fill="#F4F8FB"
            stroke="#2E5A78"
            strokeWidth="2.5"
          />
          {/* Blue porcelain wave band */}
          <path d="M22 48 Q33 40 44 48 T66 48" stroke="#2E5A78" strokeWidth="3" fill="none" />
          <path d="M22 58 Q33 52 44 58 T66 58" stroke="#5B8FA3" strokeWidth="2.5" fill="none" />
          {/* Lid */}
          <g style={{ transform: lidShift, transformOrigin: '44px 28px', transition: 'transform 280ms ease' }}>
            <path d="M27 28 Q44 16 61 28 Z" fill="#2E5A78" stroke="#F4F8FB" strokeWidth="2" />
            <circle cx="44" cy="17" r="5" fill="#F4C95D" stroke="#7A4E16" strokeWidth="1.5" />
          </g>
        </g>
      )}

      {visual === 'brass-coffer' && (
        <g>
          {/* Coffer base */}
          <polygon
            points="22,38 66,38 74,56 66,74 22,74 14,56"
            fill="#B5822B"
            stroke="#FFF0C2"
            strokeWidth="2.5"
          />
          <polygon
            points="28,45 60,45 65,56 60,67 28,67 23,56"
            fill="#8C6018"
            opacity="0.65"
          />
          {/* Lid */}
          <g style={{ transform: lidShift, transformOrigin: '44px 38px', transition: 'transform 280ms ease' }}>
            <path d="M20 38 L28 24 L60 24 L68 38 Z" fill="#D4A03E" stroke="#FFF0C2" strokeWidth="2.5" />
            <rect x="37" y="34" width="14" height="10" rx="3" fill="#FFF0C2" stroke="#7A4E16" strokeWidth="1.5" />
          </g>
        </g>
      )}

      {visual === 'imperial-seal' && (
        <g>
          {/* Radiant crest behind */}
          <circle cx="44" cy="44" r="34" fill="#F4C95D" opacity="0.22" />
          {/* Grand Vault base */}
          <rect x="10" y="40" width="68" height="36" rx="7" fill="#8F2028" stroke="#FFE299" strokeWidth="3" />
          <rect x="18" y="48" width="52" height="20" rx="4" fill="#D49B2A" stroke="#FFF2C2" strokeWidth="1.5" />
          {/* Lid with imperial finial */}
          <g style={{ transform: lidShift, transformOrigin: '14px 40px', transition: 'transform 320ms ease' }}>
            <path d="M8 40 C8 18 22 14 44 14 C66 14 80 18 80 40 Z" fill="#C48821" stroke="#FFF2C2" strokeWidth="3" />
            <circle cx="44" cy="14" r="6" fill="#FFE299" stroke="#8F2028" strokeWidth="2" />
            <rect x="33" y="31" width="22" height="17" rx="4" fill="#8F2028" stroke="#FFE299" strokeWidth="2" />
            <circle cx="44" cy="39.5" r="3" fill="#FFE299" />
          </g>
        </g>
      )}
    </svg>
  );
};
