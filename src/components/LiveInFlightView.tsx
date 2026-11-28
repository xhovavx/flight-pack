import React, { useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Clock, Menu, Play } from 'lucide-react';
import { getMediaById } from '../data/catalog';
import { TELEMETRY_MILESTONES } from '../data/defaultTrip';
import { flightMinutesFromLabel, formatRemaining } from '../utils/duration';
import { MediaItem, QueueItem, Traveler, TripDetails } from '../types/flightPack';
import { ShowArtwork } from './ShowArtwork';
import { TravelerAvatar } from './TravelerAvatar';

interface LiveInFlightViewProps {
  trip: TripDetails;
  travelers: Traveler[];
  activeMilestoneIdx: number;
  onChangeMilestone: (idx: number) => void;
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
  onBackToQueues,
  onOpenMenu,
  onPlayItem,
}) => {
  const enabledTravelers = travelers.filter((t) => t.enabled);
  const [deckIndex, setDeckIndex] = useState(0);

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

  const safeIndex = enabledTravelers.length > 0 ? deckIndex % enabledTravelers.length : 0;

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
    setDeckIndex((prev) => (prev + 1) % enabledTravelers.length);
  };

  const prevCard = () => {
    if (enabledTravelers.length <= 1) return;
    setDeckIndex((prev) => (prev - 1 + enabledTravelers.length) % enabledTravelers.length);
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
        {/* Sunset Sky Gradient */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#1e293b] via-[#7c3f34]/60 to-[#090a0f] pointer-events-none" />
        <div className="absolute top-12 left-1/2 -translate-x-1/2 w-[340px] h-[220px] rounded-full bg-amber-500/20 blur-3xl pointer-events-none" />

        {/* Subtle Stylized City Skyline Silhouette */}
        <svg
          viewBox="0 0 400 220"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-24 w-full h-56 opacity-45 pointer-events-none"
          aria-hidden="true"
        >
          <path
            d="M0,220 L0,155 L18,155 L18,125 L35,125 L35,165 L52,165 L52,95 L70,95 L70,138 L88,138 L88,75 L96,75 L100,45 L104,75 L112,75 L112,145 L132,145 L132,102 L156,102 L156,130 L175,130 L175,62 L198,62 L198,118 L218,118 L218,88 L242,88 L242,140 L262,140 L262,55 L270,55 L274,30 L278,55 L286,55 L286,122 L310,122 L310,100 L334,100 L334,145 L356,145 L356,115 L378,115 L378,150 L400,150 L400,220 Z"
            fill="#0b0d14"
          />
        </svg>

        {/* Traveler Card Stack */}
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
                  onClick={() => {
                    if (!isFront) {
                      setDeckIndex(idx);
                    }
                  }}
                  style={{
                    transform: `translateX(${translateX}px) translateY(${translateY}px) scale(${scale})`,
                    zIndex,
                    opacity,
                  }}
                  className={`absolute inset-y-0 left-0 right-5 rounded-2xl bg-[#141418] border border-white/15 shadow-[0_20px_50px_rgba(0,0,0,0.75)] overflow-hidden transition-all duration-300 ease-out flex flex-col ${
                    isFront ? 'cursor-default' : 'cursor-pointer '
                  }`}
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
                    onClick={() => setDeckIndex(idx)}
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
