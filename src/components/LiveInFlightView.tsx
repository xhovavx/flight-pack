import React from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Clock, Menu, Play } from 'lucide-react';
import { getMediaById } from '../data/catalog';
import { TELEMETRY_MILESTONES } from '../data/defaultTrip';
import { flightMinutesFromLabel, formatRemaining } from '../utils/duration';
import { MediaItem, QueueItem, Traveler, TripDetails } from '../types/flightPack';
import { DestinationSilhouette } from './DestinationSilhouette';
import { ShowArtwork } from './ShowArtwork';
import { TravelerAvatar } from './TravelerAvatar';

interface LiveInFlightViewProps {
  trip: TripDetails;
  travelers: Traveler[];
  activeMilestoneIdx: number;
  onChangeMilestone: (idx: number) => void;
  /** The app's active traveler: their card is always on top of the stack. */
  activeTravelerId: string;
  onSelectTraveler: (id: string) => void;
  onBackToQueues: () => void;
  /** Mobile-only: opens the view/mode menu. */
  onOpenMenu?: () => void;
  onPlayItem: (travelerId: string, item: QueueItem, media: MediaItem) => void;
}

export const LiveInFlightView: React.FC<LiveInFlightViewProps> = ({
  trip,
  travelers,
  activeMilestoneIdx,
  onChangeMilestone,
  activeTravelerId,
  onSelectTraveler,
  onBackToQueues,
  onOpenMenu,
  onPlayItem,
}) => {
  const enabledTravelers = travelers.filter((t) => t.enabled);

  // Scale telemetry to the trip: time left follows the chosen flight duration, and
  // location labels are route-aware unless this is the sample LAX → JFK route.
  const totalMinutes = flightMinutesFromLabel(trip.flightDurationLabel);
  const isSampleRoute = trip.origin === 'LAX' && trip.destination === 'JFK';
  const genericLabels = [
    `Departed ${trip.originCity}`,
    'Cruising mid-route',
    `Approaching ${trip.destinationCity}`,
    `Descending into ${trip.destination}`,
  ];
  const milestones = TELEMETRY_MILESTONES.map((m, idx) => ({
    ...m,
    timeLeft: totalMinutes > 0 ? formatRemaining((totalMinutes * (100 - m.progress)) / 100) : m.timeLeft,
    locationLabel: isSampleRoute ? m.locationLabel : genericLabels[idx] ?? m.locationLabel,
  }));
  const milestone = milestones[activeMilestoneIdx] ?? milestones[1];

  // The front card is always the app's active traveler (controlled, so it never reverts to the first one).
  const activeIdx = enabledTravelers.findIndex((t) => t.id === activeTravelerId);
  const safeIndex = activeIdx >= 0 ? activeIdx : 0;
  const selectIndex = (idx: number) => {
    const t = enabledTravelers[idx];
    if (t) onSelectTraveler(t.id);
  };

  // Pick the item for the active flight segment: rotate the in-flight queue by the milestone index,
  // then fall back to departure and arrival items. Skips items whose media can't be resolved.
  const resolveSegmentItem = (traveler: Traveler) => {
    const inFlight = traveler.queues['in-flight'];
    const start = inFlight.length > 0 ? activeMilestoneIdx % inFlight.length : 0;
    const candidates = [
      ...inFlight.slice(start),
      ...inFlight.slice(0, start),
      ...traveler.queues.departure,
      ...traveler.queues.arrival,
    ];
    for (const qItem of candidates) {
      const media = getMediaById(qItem.mediaId);
      if (media) return { qItem, media };
    }
    return undefined;
  };

  const hasAnyContent = enabledTravelers.some((t) => resolveSegmentItem(t));

  const nextCard = () => {
    if (enabledTravelers.length <= 1) return;
    selectIndex((safeIndex + 1) % enabledTravelers.length);
  };

  const prevCard = () => {
    if (enabledTravelers.length <= 1) return;
    selectIndex((safeIndex - 1 + enabledTravelers.length) % enabledTravelers.length);
  };

  return (
    <div className="relative flex-1 min-h-0 flex flex-col bg-[#080a10] overflow-hidden">
      {/* Top Bar */}
      <div className="relative z-30 px-4 pt-2 pb-2.5 bg-black/85 backdrop-blur-md border-b border-white/[0.06] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBackToQueues}
            className="p-1.5 -ml-1.5 rounded-full text-zinc-300 transition-colors"
            aria-label="Back to Pre-Trip"
          >
            <ArrowLeft className="w-4.5 h-4.5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-[16px] font-bold text-white truncate">{trip.title}</h1>
            <p className="text-[11.5px] text-zinc-400">
              {trip.origin} → {trip.destination} · On-Trip
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {onOpenMenu && (
            <button
              type="button"
              onClick={onOpenMenu}
              className="p-1.5 rounded-full bg-white/10 border border-white/10 text-zinc-200 transition-colors"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Atmospheric Destination Skyline Backdrop */}
      <div className="relative flex-1 min-h-0 flex flex-col justify-between overflow-hidden">
        {/* Layer 1 — background: clean two-tone gradient only (no artwork, no glow) */}
        <div
          data-layer="background"
          className="absolute inset-0 bg-gradient-to-b from-[#1e293b] via-[#7c3f34]/60 to-[#090a0f] pointer-events-none"
        />

        {/* Layer 2 — foreground artwork: monochrome semi-transparent dark-grey destination silhouette */}
        {/* The silhouette sits low in the viewport, BEHIND the card stack (z-20) and partly hidden by the
            bottom HUD, so it reads as scenery between the layers rather than floating over the cards. */}
        <DestinationSilhouette
          destination={trip.destination}
          className="absolute inset-x-0 bottom-24 w-full h-56 z-10"
        />

        {/* Traveler Card Stack (original, higher position) */}
        <div className="relative z-20 flex-1 flex flex-col justify-center px-4 pt-4 pb-2">
          <div className="relative h-[296px] w-full">
            {!hasAnyContent && (
              <div className="absolute inset-y-0 left-0 right-5 rounded-2xl bg-[#141418] border border-white/15 flex items-center justify-center text-[13px] text-zinc-400">
                No in-flight content queued
              </div>
            )}
            {enabledTravelers.map((traveler, idx) => {
              const offset = (idx - safeIndex + enabledTravelers.length) % enabledTravelers.length;
              const isFront = offset === 0;
              const resolved = resolveSegmentItem(traveler);

              if (!resolved) return null;
              const { qItem, media } = resolved;

              // Stack positioning matching Group 54 / Frame 23
              const translateX = offset === 0 ? 0 : offset === 1 ? 26 : 44;
              const translateY = offset === 0 ? 0 : offset === 1 ? 10 : 20;
              const scale = offset === 0 ? 1 : offset === 1 ? 0.94 : 0.88;
              const zIndex = enabledTravelers.length - offset;
              const opacity = offset > 2 ? 0 : offset === 0 ? 1 : offset === 1 ? 0.85 : 0.6;

              return (
                <div
                  key={traveler.id}
                  role="button"
                  tabIndex={0}
                  aria-label={
                    isFront
                      ? `Watch ${media.title} for ${traveler.name}`
                      : `Bring ${traveler.name}'s card to the front`
                  }
                  onClick={() => {
                    // Back cards come to the front; the front card opens its player.
                    if (isFront) onPlayItem(traveler.id, qItem, media);
                    else selectIndex(idx);
                  }}
                  onKeyDown={(e) => {
                    if (e.key !== 'Enter' && e.key !== ' ') return;
                    e.preventDefault();
                    if (isFront) onPlayItem(traveler.id, qItem, media);
                    else selectIndex(idx);
                  }}
                  style={{
                    transform: `translateX(${translateX}px) translateY(${translateY}px) scale(${scale})`,
                    zIndex,
                    opacity,
                  }}
                  className={`absolute inset-y-0 left-0 right-5 rounded-2xl bg-[#141418] border border-white/15 shadow-[0_20px_50px_rgba(0,0,0,0.75)] overflow-hidden transition-all duration-300 ease-out flex flex-col ${
                    isFront ? 'cursor-pointer' : 'cursor-pointer'
                  }`}
                  data-front={isFront ? 'true' : undefined}
                >
                  <div className="relative">
                    <ShowArtwork media={media} variant="card" hideBadge />

                    {/* Traveler Pill Overlay */}
                    <div className="absolute top-3 left-3 flex items-center gap-2 pr-3 pl-1 py-1 rounded-full bg-black/65 backdrop-blur-md border border-white/15">
                      <TravelerAvatar traveler={traveler} size="sm" />
                      <span className="text-[12px] font-semibold text-white">{traveler.name}</span>
                    </div>

                    {/* Play Button */}
                    {isFront && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onPlayItem(traveler.id, qItem, media);
                        }}
                        aria-label={`Play ${media.title} for ${traveler.name}`}
                        className="absolute right-3 bottom-3 w-11 h-11 rounded-full bg-white/20 backdrop-blur-md border border-white/35 flex items-center justify-center text-white transition-all shadow-lg"
                      >
                        <Play className="w-5 h-5 fill-white ml-0.5" />
                      </button>
                    )}
                  </div>

                  <div className="p-3.5 flex-1 flex flex-col justify-between bg-[#141418]">
                    <div>
                      <h3 className="text-[16px] font-bold text-white leading-snug line-clamp-1">
                        {media.title}
                      </h3>
                      <p className="text-[12px] text-zinc-400 mt-0.5">
                        {media.episodeLabel ?? media.show} · {media.runtimeMinutes} min
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-2 text-[12px] text-zinc-400">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        {qItem.watchedMinutes
                          ? `${Math.max(1, media.runtimeMinutes - qItem.watchedMinutes)} min remaining`
                          : `${media.runtimeMinutes} min left`}
                      </span>
                      <span className="text-[11px] text-blue-400 font-medium">
                        {traveler.ageGroup === 'kid' ? 'Kids Pick' : 'On-Trip Pick'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Deck Controls */}
          {enabledTravelers.length > 1 && (
            <div className="mt-4 flex items-center justify-between px-1">
              <div className="flex items-center gap-1.5">
                {enabledTravelers.map((t, idx) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => selectIndex(idx)}
                    className={`h-1.5 rounded-full transition-all ${
                      idx === safeIndex ? 'w-6 bg-white' : 'w-1.5 bg-white/30'
                    }`}
                    aria-label={`Show ${t.name}'s card`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={prevCard}
                  className="p-1.5 rounded-full bg-black/50 border border-white/15 text-zinc-200 "
                  aria-label="Previous traveler"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={nextCard}
                  className="p-1.5 rounded-full bg-black/50 border border-white/15 text-zinc-200 "
                  aria-label="Next traveler"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Flight Telemetry HUD */}
        <div className="relative z-20 px-4 pb-3 pt-1">
          <div className="rounded-2xl bg-[#141418]/90 backdrop-blur-xl border border-white/12 p-3.5 shadow-2xl space-y-3">
            <div className="grid grid-cols-4 gap-2 text-left">
              <div>
                <p className="text-[10px] font-medium text-zinc-400">Time Left</p>
                <p className="text-[13.5px] font-semibold text-white mt-0.5 tabular-nums">
                  {milestone.timeLeft}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-medium text-zinc-400">Altitude</p>
                <p className="text-[13.5px] font-semibold text-white mt-0.5 tabular-nums">
                  {milestone.altitude}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-medium text-zinc-400">Speed</p>
                <p className="text-[13.5px] font-semibold text-white mt-0.5 tabular-nums">
                  {milestone.speed}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-medium text-zinc-400">Outside Temp</p>
                <p className="text-[13.5px] font-semibold text-white mt-0.5 tabular-nums">
                  {milestone.outsideTemp}
                </p>
              </div>
            </div>

            {/* Flight Progress Bar + Interactive Milestones */}
            <div className="pt-2 border-t border-white/10 space-y-2">
              <div className="flex items-center justify-between text-[12px]">
                <span className="text-zinc-200 font-medium">{milestone.locationLabel}</span>
                <span className="text-[10.5px] text-zinc-400 tabular-nums">
                  {milestone.progress}% complete
                </span>
              </div>

              <div className="relative h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all duration-300"
                  style={{ width: `${milestone.progress}%` }}
                />
              </div>

              <div className="flex items-center justify-between gap-1 pt-0.5">
                {milestones.map((m, idx) => (
                  <button
                    key={m.locationLabel}
                    type="button"
                    onClick={() => onChangeMilestone(idx)}
                    className={`px-2 py-1 rounded-md text-[10px] font-medium transition-colors ${
                      idx === activeMilestoneIdx
                        ? 'bg-white/15 text-white'
                        : 'text-zinc-500 '
                    }`}
                  >
                    {m.locationLabel
                      .replace('Currently over ', '')
                      .replace('Descending into ', '→ ')
                      .replace('Approaching ', '')
                      .replace('Departed ', '')
                      .replace('Cruising mid-route', 'Mid-route')}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
