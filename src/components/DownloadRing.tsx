import React from 'react';

interface DownloadRingProps {
  /** Finished: shows the phone-with-checkmark icon. */
  downloaded: boolean;
  /** 0..1 while downloading (ring sweeps clockwise); `undefined` = not downloading. */
  progress?: number;
  size?: number;
  onClick: () => void;
  /** Accessible name only — the control is icon-only (no visible text). */
  label: string;
}

const R = 15.5;
const C = 2 * Math.PI * R;
const WHITE = '#FFFFFF';

/**
 * Netflix-style, pure-white download control (icon-only, no hover styles):
 *  - not downloaded: down arrow over a baseline
 *  - downloading:    white ring that fills clockwise from 12 o'clock + stop square
 *  - downloaded:     rounded phone outline with a checkmark inside
 */
export const DownloadRing: React.FC<DownloadRingProps> = ({ downloaded, progress, size = 28, onClick, label }) => {
  const downloading = progress !== undefined && !downloaded;
  const p = downloading ? Math.min(1, Math.max(0, progress)) : 0;
  const glyph = size * 0.78;

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      aria-label={label}
      aria-busy={downloading}
      style={{ width: size + 10, height: size + 10, WebkitTapHighlightColor: 'transparent', touchAction: 'manipulation' }}
      className="relative shrink-0 flex items-center justify-center rounded-full text-white"
    >
      {downloading ? (
        <>
          <svg viewBox="0 0 36 36" width={size} height={size} className="absolute" aria-hidden="true">
            <circle cx="18" cy="18" r={R} fill="none" stroke={WHITE} strokeOpacity="0.28" strokeWidth="2.5" />
            <circle
              cx="18"
              cy="18"
              r={R}
              fill="none"
              stroke={WHITE}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray={C}
              strokeDashoffset={C * (1 - p)}
              transform="rotate(-90 18 18)"
              style={{ transition: 'stroke-dashoffset 90ms linear' }}
            />
          </svg>
          <span
            className="relative block rounded-[2px] bg-white"
            style={{ width: size * 0.3, height: size * 0.3 }}
            aria-hidden="true"
          />
        </>
      ) : downloaded ? (
        <svg viewBox="0 0 24 24" width={glyph} height={glyph} fill="none" stroke={WHITE} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="6.5" y="2.5" width="11" height="19" rx="3" />
          <path d="M9.6 12.4l1.9 1.9 3.3-3.8" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" width={glyph} height={glyph} fill="none" stroke={WHITE} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3.5v11" />
          <path d="M7.5 10.5L12 15l4.5-4.5" />
          <path d="M5 20h14" />
        </svg>
      )}
    </button>
  );
};
