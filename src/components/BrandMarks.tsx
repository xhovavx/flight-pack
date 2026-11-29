import React from 'react';

/** Flight Pack mark — the same artwork as the browser favicon (public/favicon.svg). */
export const FaviconMark: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <img src="/favicon.svg" alt="" aria-hidden="true" draggable={false} className={`rounded-[22%] ${className}`} />
);

/** Hovav Nuriel "HN" mark, as used in the desktop bottom-right badge. */
export const HNMark: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <span
    className="rounded-full bg-white text-black font-bold flex items-center justify-center shrink-0"
    style={{ width: size, height: size, fontSize: Math.round(size * 0.5) }}
    aria-hidden="true"
  >
    HN
  </span>
);

/** LinkedIn glyph, as used in the desktop bottom-right badge. */
export const LinkedInIcon: React.FC<{ size?: number }> = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M19 3A2 2 0 0 1 21 5V19A2 2 0 0 1 19 21H5A2 2 0 0 1 3 19V5A2 2 0 0 1 5 3H19M18.5 18.5V13.2A3.26 3.26 0 0 0 15.24 9.94C14.39 9.94 13.4 10.46 12.92 11.24V10.13H10.13V18.5H12.92V13.57C12.92 12.8 13.54 12.17 14.31 12.17A1.4 1.4 0 0 1 15.71 13.57V18.5H18.5M6.88 8.56A1.68 1.68 0 0 0 8.56 6.88C8.56 5.95 7.81 5.19 6.88 5.19A1.69 1.69 0 0 0 5.19 6.88C5.19 7.81 5.95 8.56 6.88 8.56M8.27 18.5V10.13H5.5V18.5H8.27Z" />
  </svg>
);
