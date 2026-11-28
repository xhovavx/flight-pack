import React, { useEffect, useState } from 'react';
import { Building2, Clapperboard, Compass, Landmark, MapPin, Mountain, Music2, Pyramid, Sparkles, Sun, Tv } from 'lucide-react';
import { MediaItem } from '../types/flightPack';

interface ShowArtworkProps {
  media: MediaItem;
  variant?: 'hero' | 'thumb' | 'card';
  hideBadge?: boolean;
}

export const ShowArtwork: React.FC<ShowArtworkProps> = ({ media, variant = 'thumb', hideBadge = false }) => {
  const { gradient, accent, badge: themeBadge, motif } = media.artTheme;
  const badge = hideBadge ? undefined : themeBadge;
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [media.id, media.artworkUrl]);

  const showImage = Boolean(media.artworkUrl) && !imgError;

  const MotifIcon = {
    nyc: Building2,
    comedy: Tv,
    drama: Clapperboard,
    family: Sparkles,
    music: Music2,
    doc: Compass,
    paris: Landmark,
    miami: Sun,
    place: MapPin,
    tokyo: Mountain,
    cairo: Pyramid,
  }[motif];

  if (variant === 'thumb') {
    return (
      <div
        className={`relative w-[92px] h-[54px] rounded-lg bg-gradient-to-br ${gradient} overflow-hidden shrink-0 border border-white/10 flex items-center justify-center`}
      >
        {showImage ? (
          <>
            <img
              src={media.artworkUrl}
              alt={media.title}
              loading="lazy"
              onError={() => setImgError(true)}
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-black/10 pointer-events-none" />
          </>
        ) : (
          <>
            <div
              className="absolute -right-3 -bottom-3 w-14 h-14 rounded-full opacity-25 blur-md"
              style={{ backgroundColor: accent }}
            />
            <MotifIcon className="w-5 h-5 text-white/75 relative z-10" strokeWidth={1.7} />
          </>
        )}
        {badge && (
          <span
            className="relative z-10 mt-auto mb-1 mr-auto ml-1.5 text-[8px] font-bold tracking-wider uppercase px-1 py-[1px] rounded bg-black/60 text-white/95"
            style={{ borderLeft: `2px solid ${accent}` }}
          >
            {badge}
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative w-full ${
        variant === 'hero' ? 'h-[190px]' : 'h-[175px]'
      } bg-gradient-to-br ${gradient} overflow-hidden flex flex-col justify-between p-4`}
    >
      {showImage ? (
        <img
          src={media.artworkUrl}
          alt={media.title}
          loading="lazy"
          onError={() => setImgError(true)}
          className="absolute inset-0 w-full h-full object-cover"
        />
      ) : (
        <div
          className="absolute -top-10 -right-10 w-48 h-48 rounded-full opacity-25 blur-2xl pointer-events-none"
          style={{ backgroundColor: accent }}
        />
      )}

      <div
        className={`absolute inset-x-0 bottom-0 pointer-events-none ${
          showImage
            ? 'h-16 bg-gradient-to-t from-[#16161a]/80 via-[#16161a]/25 to-transparent'
            : 'h-24 bg-gradient-to-t from-[#16161a] via-[#16161a]/60 to-transparent'
        }`}
      />

      {/* Subtle skyline / film bars for NYC or Cinema feel */}
      <div className="relative z-10 flex items-center justify-between">
        {badge ? (
          <span
            className="text-[10px] font-bold tracking-widest uppercase px-2 py-0.5 rounded-md bg-black/50 backdrop-blur-md text-white/95 border border-white/15"
            style={{ color: accent }}
          >
            {badge}
          </span>
        ) : (
          <span />
        )}
        <span className="text-[11px] font-medium text-white/80 bg-black/40 px-2 py-0.5 rounded-full backdrop-blur-sm">
          {media.genre}
        </span>
      </div>

      {/* Center subtle watermark */}
      <div className="relative z-10 flex items-end justify-between">
        <div className="flex items-center gap-2">
          <div
            className="w-8 h-8 rounded-lg bg-black/45 backdrop-blur-md border border-white/15 flex items-center justify-center"
            style={{ color: accent }}
          >
            <MotifIcon className="w-4 h-4" />
          </div>
          <span className="text-xs font-semibold tracking-wide text-white/90 uppercase drop-shadow">
            {media.show}
          </span>
        </div>
      </div>

      {!media.previewVideoUrl && !showImage && (
        <span className="absolute right-3 top-9 z-10 text-[10px] tracking-wide text-white/55">
          Preview coming soon
        </span>
      )}
    </div>
  );
};