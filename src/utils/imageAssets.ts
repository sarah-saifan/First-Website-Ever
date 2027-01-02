import type { SyntheticEvent } from 'react';

/**
 * Generates responsive WebP srcSet for /src/assets/images/*.webp landscape/card assets
 * (768w mobile/card variant + full desktop variant). Character portraits are already
 * optimized to 512x512 and return undefined.
 */
export function getResponsiveWebpSrcSet(src: string): string | undefined {
  if (!src.startsWith('/src/assets/images/') || !src.endsWith('.webp')) {
    return undefined;
  }
  const filename = src.slice('/src/assets/images/'.length);
  if (filename.startsWith('char_') || filename.endsWith('-sm.webp')) {
    return undefined;
  }
  const fullWidth = filename.startsWith('atelier_') ? 1200 : 1376;
  const smWidth = filename.startsWith('atelier_') ? 640 : 768;
  const smSrc = src.replace(/\.webp$/, '-sm.webp');
  return `${smSrc} ${smWidth}w, ${src} ${fullWidth}w`;
}

/**
 * Graceful fallback if an image ever fails to load over a flaky network:
 * hides the broken <img> element cleanly so the themed dark-jade/lacquer
 * container background remains visible without a broken-image browser icon.
 */
export function handleImageLoadError(event: SyntheticEvent<HTMLImageElement>): void {
  const img = event.currentTarget;
  if (img.dataset.fallbackApplied === '1') {
    img.style.opacity = '0';
    return;
  }
  img.dataset.fallbackApplied = '1';
  img.removeAttribute('srcset');
  img.style.opacity = '0';
}
