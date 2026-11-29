import React, { useState } from 'react';
import { Plus, Search, Sparkles, X } from 'lucide-react';
import { isEligibleForAge, MEDIA_CATALOG } from '../data/catalog';
import { AgeGroup, MediaItem, TripPhase } from '../types/flightPack';
import { ShowArtwork } from './ShowArtwork';

interface CatalogPickerSheetProps {
  phase: TripPhase;
  travelerName: string;
  travelerAgeGroup: AgeGroup;
  isSwap: boolean;
  /** Titles already scheduled for this traveler anywhere in the trip (can't be added twice). */
  queuedMediaIds: Set<string>;
  onSelectMedia: (media: MediaItem) => void;
  onClose: () => void;
}

export const CatalogPickerSheet: React.FC<CatalogPickerSheetProps> = ({
  phase,
  travelerName,
  travelerAgeGroup,
  isSwap,
  queuedMediaIds,
  onSelectMedia,
  onClose,
}) => {
  const [query, setQuery] = useState('');

  const filtered = MEDIA_CATALOG.filter((item) => {
    const ageOk = isEligibleForAge(item, travelerAgeGroup);
    const matchesQuery =
      query.trim() === '' ||
      item.title.toLowerCase().includes(query.toLowerCase()) ||
      item.show.toLowerCase().includes(query.toLowerCase()) ||
      item.genre.toLowerCase().includes(query.toLowerCase());
    return ageOk && matchesQuery;
  }).sort((a, b) => {
    const aFit = a.phases.includes(phase) ? 0 : 1;
    const bFit = b.phases.includes(phase) ? 0 : 1;
    return aFit - bFit;
  });

  return (
    <div className="absolute inset-0 z-50 bg-black/95 backdrop-blur-xl flex flex-col animate-sheet-up">
      <div className="px-4 pt-3 pb-3 border-b border-white/10 flex items-center justify-between shrink-0">
        <div>
          <h2 className="text-[16px] font-bold text-white">
            {isSwap ? `Swap title for ${travelerName}` : `Add to ${travelerName}’s ${phase}`}
          </h2>
          <p className="text-[11.5px] text-zinc-400">
            Curated for {travelerAgeGroup === 'kid' ? 'family & kids' : 'this travel moment'}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-full bg-white/10 text-zinc-300 "
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Search */}
      <div className="px-4 py-2.5 border-b border-white/[0.06] shrink-0">
        <div className="relative">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search Seinfeld, SNL, Mad Men, Kids..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded-xl bg-[#16161b] border border-white/10 pl-9 pr-3 py-2 text-[13px] text-white placeholder:text-zinc-500 focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* List */}
      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 py-3 space-y-2.5">
        {filtered.map((media) => {
          const phaseFit = media.phases.includes(phase);
          const alreadyQueued = queuedMediaIds.has(media.id);
          return (
            <button
              key={media.id}
              type="button"
              onClick={() => onSelectMedia(media)}
              disabled={alreadyQueued}
              className={`w-full rounded-2xl bg-[#151519] border border-white/[0.07] p-2.5 flex items-center gap-3 text-left transition-colors ${alreadyQueued ? "opacity-50" : ""}`}
            >
              <ShowArtwork media={media} variant="thumb" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <h4 className="text-[13.5px] font-semibold text-white truncate">
                    {media.title}
                  </h4>
                  {phaseFit && (
                    <span className="shrink-0 inline-flex items-center gap-0.5 text-[9.5px] font-semibold px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-300">
                      <Sparkles className="w-2.5 h-2.5" /> Great Fit
                    </span>
                  )}
                </div>
                <p className="text-[11.5px] text-zinc-400 mt-0.5">
                  {media.episodeLabel ?? media.show} · {media.runtimeMinutes} min
                </p>
                <p className="text-[11px] text-zinc-500 truncate mt-0.5">{media.momentFit}</p>
              </div>
              {alreadyQueued ? (
                <span className="shrink-0 text-[10.5px] font-semibold text-emerald-400">In trip</span>
              ) : (
                <div className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center text-white shrink-0">
                  <Plus className="w-4 h-4" />
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
