import React from 'react';

type Landmark = 'nyc' | 'paris' | 'egypt' | 'tokyo';

/**
 * Strictly monochrome: one neutral dark grey at low opacity, applied to the whole group so
 * overlapping shapes (e.g. Fuji + sun) merge into a single flat silhouette. No colored accents.
 */
export const SILHOUETTE_FILL = '#3f3f46';
export const SILHOUETTE_OPACITY = 0.55;

/** Airport code → silhouette. Unknown destinations fall back to the city skyline. */
export const landmarkForDestination = (destination: string): Landmark => {
  switch (destination.toUpperCase()) {
    case 'CDG':
    case 'ORY':
      return 'paris';
    case 'CAI':
      return 'egypt';
    case 'HND':
    case 'NRT':
      return 'tokyo';
    default:
      return 'nyc';
  }
};

const NYC = (
  <path d="M0,220 L0,155 L18,155 L18,125 L35,125 L35,165 L52,165 L52,95 L70,95 L70,138 L88,138 L88,75 L96,75 L100,45 L104,75 L112,75 L112,145 L132,145 L132,102 L156,102 L156,130 L175,130 L175,62 L198,62 L198,118 L218,118 L218,88 L242,88 L242,140 L262,140 L262,55 L270,55 L274,30 L278,55 L286,55 L286,122 L310,122 L310,100 L334,100 L334,145 L356,145 L356,115 L378,115 L378,150 L400,150 L400,220 Z" />
);

// Eiffel Tower (even-odd arch cut-out) between low Parisian rooflines.
const PARIS = (
  <>
    {/* low Parisian rooflines */}
    <path d="M0,220 L0,192 L30,192 L30,184 L70,184 L70,196 L110,196 L110,188 L144,188 L146,220 Z M254,220 L256,190 L290,190 L290,182 L330,182 L330,194 L370,194 L370,186 L400,186 L400,220 Z" />
    {/* Eiffel Tower: even-odd path = outer profile minus lattice openings, so the gaps are see-through */}
    <path
      fillRule="evenodd"
      d="M146,220 L168,156 L178,156 L183,126 L190,126 L193,92 L196,62 L198,34 L200,8 L202,34 L204,62 L207,92 L210,126 L217,126 L222,156 L232,156 L254,220 Z
         M176,220 Q200,172 224,220 Z
         M160,216 L165,196 L170,216 Z M163,190 L167,174 L171,190 Z
         M230,216 L235,196 L240,216 Z M229,190 L233,174 L237,190 Z
         M200,162 L208,176 L200,190 L192,176 Z M184,164 L189,176 L184,188 Z M216,164 L221,176 L216,188 Z
         M194,132 L200,150 L206,132 Z
         M197,98 L200,120 L203,98 Z
         M199,66 L200,88 L201,66 Z"
    />
    {/* first and second platforms */}
    <rect x="166" y="154" width="68" height="5" />
    <rect x="181" y="124" width="38" height="4" />
  </>
);

// Three pyramids on a desert horizon.
const EGYPT = (
  <>
    <path d="M10,220 L88,142 L166,220 Z" />
    <path d="M104,220 L216,66 L328,220 Z" />
    <path d="M268,220 L332,150 L396,220 Z" />
    <rect x="0" y="206" width="400" height="14" />
  </>
);

// Mount Fuji with a rising sun (same grey), Tokyo Tower and a low skyline.
const TOKYO = (
  <>
    <circle cx="208" cy="116" r="36" />
    <path d="M0,220 L60,172 L100,132 L120,112 L146,112 L166,132 L206,172 L266,220 Z" />
    <path fillRule="evenodd" d="M288,220 L301,132 L306,106 L309,70 L310,38 L311,70 L314,106 L319,132 L332,220 Z M299,212 L310,188 L321,212 Z M303,176 L310,152 L317,176 Z" />
    <rect x="297" y="130" width="26" height="5" />
    <rect x="302" y="104" width="16" height="4" />
    <path d="M332,220 L332,186 L352,186 L352,170 L376,170 L376,190 L400,190 L400,220 Z" />
  </>
);

interface DestinationSilhouetteProps {
  destination: string;
  className?: string;
}

/** Foreground destination artwork, drawn on top of the (separate) gradient background layer. */
export const DestinationSilhouette: React.FC<DestinationSilhouetteProps> = ({ destination, className = '' }) => {
  const landmark = landmarkForDestination(destination);
  return (
    <svg
      viewBox="0 0 400 220"
      preserveAspectRatio="xMidYMax slice"
      className={`pointer-events-none ${className}`}
      aria-hidden="true"
      data-layer="destination"
      data-landmark={landmark}
    >
      <g fill={SILHOUETTE_FILL} opacity={SILHOUETTE_OPACITY}>
        {landmark === 'paris' ? PARIS : landmark === 'egypt' ? EGYPT : landmark === 'tokyo' ? TOKYO : NYC}
      </g>
    </svg>
  );
};
