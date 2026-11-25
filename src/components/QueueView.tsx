import React, { useState } from 'react';
import {
  Check,
  Clock,
  Download,
  FileDown,
  MoreVertical,
  Plane,
  Play,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { getMediaById } from '../data/catalog';
import { MediaItem, QueueItem, Traveler, TripDetails, TripPhase } from '../types/flightPack';
import { ShowArtwork } from './ShowArtwork';
import { TravelerAvatar } from './TravelerAvatar';

interface QueueViewProps {
  trip: TripDetails;
  travelers: Traveler[];
  activeTravelerId: string;
  activePhase: TripPhase;
  onSelectTraveler: (id: string) => void;
  onSelectPhase: (phase: TripPhase) => void;
  onOpenPlanTravel: () => void;
  onOpenInFlightMode: () => void;
  onOpenCatalogPicker: (swapInstanceId?: string) => void;
  onOpenChecklistModal: () => void;
  onPlayItem: (item: QueueItem, media: MediaItem) => void;
  onToggleDownloaded: (instanceId: string) => void;
  onDownloadAllPhase: () => void;
  onMovePhase: (instanceId: string, targetPhase: TripPhase) => void;
  onRemoveItem: (instanceId: string) => void;
}

const PHASE_META: { id: TripPhase; label: string; sub: string }[] = [
  { id: 'departure', label: 'Departure', sub: 'GETTING SETTLED' },
  { id: 'in-flight', label: 'In-flight', sub: 'CRUISE' },
  { id: 'arrival', label: 'Arrival', sub: 'TOUCHDOWN' },
];

export const QueueView: React.FC<QueueViewProps> = ({
  trip,
  travelers,
  activeTravelerId,
  activePhase,
  onSelectTraveler,
  onSelectPhase,
  onOpenPlanTravel,
  onOpenInFlightMode,
  onOpenCatalogPicker,
  onOpenChecklistModal,
  onPlayItem,
  onToggleDownloaded,
  onDownloadAllPhase,
  onMovePhase,
  onRemoveItem,
}) => {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const enabledTravelers = travelers.filter((t) => t.enabled);
  const currentTraveler =
    enabledTravelers.find((t) => t.id === activeTravelerId) ?? enabledTravelers[0];

  if (!currentTraveler) return null;

  const queue = currentTraveler.queues[activePhase] ?? [];
  const nowPlayingItem = queue[0];
  const nowPlayingMedia = nowPlayingItem ? getMediaById(nowPlayingItem.mediaId) : undefined;
  const upNextItems = queue.slice(1, 3);
  const laterItems = queue.slice(3);

  const downloadedCount = queue.filter((q) => q.downloaded).length;
  const allDownloaded = queue.length > 0 && downloadedCount === queue.length;

  const currentPhaseMeta = PHASE_META.find((p) => p.id === activePhase)!;

  const renderQueueRow = (qItem: QueueItem) => {
    const media = getMediaById(qItem.mediaId);
    if (!media) return null;
    const menuOpen = openMenuId === qItem.instanceId;

    return (
      <div
        key={qItem.instanceId}
        className="relative group rounded-2xl bg-[#151519] border border-white/[0.07] p-2.5 flex items-center gap-3 hover:border-white/15 transition-colors"
      >
        <button
          type="button"
          onClick={() => onPlayItem(qItem, media)}
          className="relative shrink-0 focus:outline-none"
          aria-label={`Play ${media.title}`}
        >
          <ShowArtwork media={media} variant="thumb" />
          <div className="absolute inset-0 flex items-center justify-center bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg">
            <Play className="w-4 h-4 text-white fill-white" />
          </div>
        </button>

        <div
          className="flex-1 min-w-0 cursor-pointer"
          onClick={() => onPlayItem(qItem, media)}
        >
          <div className="flex items-start justify-between gap-2">
            <h4 className="text-[14px] font-semibold text-white leading-snug line-clamp-2">
              {media.title}
            </h4>
          </div>
          <div className="mt-1 flex items-center justify-between text-[11.5px] text-zinc-400">
            <span className="truncate">{media.episodeLabel ?? media.show}</span>
            <span className="shrink-0 ml-2 tabular-nums">{media.runtimeMinutes} min</span>
          </div>
          <div className="mt-1 flex items-center gap-1.5">
            {qItem.downloaded ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-400">
                <Check className="w-3 h-3" /> Downloaded
              </span>
            ) : (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleDownloaded(qItem.instanceId);
                }}
                className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-400 hover:text-amber-300"
              >
                <Download className="w-3 h-3" /> Download
              </button>
            )}
          </div>
        </div>

        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setOpenMenuId(menuOpen ? null : qItem.instanceId)}
            className="p-1.5 rounded-full text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="More options"
          >
            <MoreVertical className="w-4 h-4" />
          </button>

          {menuOpen && (
            <>
              <div
                className="fixed inset-0 z-20"
                onClick={() => setOpenMenuId(null)}
              />
              <div className="absolute right-0 top-8 z-30 w-44 rounded-xl bg-[#222228] border border-white/15 shadow-2xl py-1 text-[12px]">
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenuId(null);
                    onOpenCatalogPicker(qItem.instanceId);
                  }}
                  className="w-full px-3 py-2 text-left text-white hover:bg-white/10 flex items-center gap-2"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-blue-400" />
                  Swap title
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenuId(null);
                    onToggleDownloaded(qItem.instanceId);
                  }}
                  className="w-full px-3 py-2 text-left text-white hover:bg-white/10 flex items-center gap-2"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-400" />
                  {qItem.downloaded ? 'Mark not downloaded' : 'Mark downloaded'}
                </button>
                {PHASE_META.filter((p) => p.id !== activePhase).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setOpenMenuId(null);
                      onMovePhase(qItem.instanceId, p.id);
                    }}
                    className="w-full px-3 py-2 text-left text-zinc-200 hover:bg-white/10 flex items-center gap-2"
                  >
                    <Plane className="w-3.5 h-3.5 text-zinc-400" />
                    Move to {p.label}
                  </button>
                ))}
                <div className="my-1 border-t border-white/10" />
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenuId(null);
                    onRemoveItem(qItem.instanceId);
                  }}
                  className="w-full px-3 py-2 text-left text-rose-400 hover:bg-rose-500/10 flex items-center gap-2"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove from plan
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-black">
      {/* Top Header */}
      <div className="px-4 pt-2 pb-2.5 flex items-center justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <h1 className="text-[18px] font-bold tracking-tight text-white truncate">
              {trip.title}
            </h1>
            <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-white/10 text-zinc-300 shrink-0">
              Travel Mode
            </span>
          </div>
          <p className="text-[12px] text-zinc-400 flex items-center gap-1.5 mt-0.5">
            <span className="font-medium text-zinc-300">
              {trip.origin} → {trip.destination}
            </span>
            <span>·</span>
            <span>{trip.flightNumber}</span>
            <span>·</span>
            <span className="capitalize">{activePhase}</span>
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenChecklistModal}
            className="p-2 rounded-full bg-[#17171c] border border-white/10 text-zinc-200 hover:text-white hover:bg-white/10 transition-colors"
            title="Pre-Flight Download Checklist (PDF)"
            aria-label="Export PDF Checklist"
          >
            <FileDown className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onOpenPlanTravel}
            className="px-2.5 py-1.5 rounded-full bg-[#17171c] border border-white/10 text-[11.5px] font-medium text-zinc-200 hover:text-white hover:bg-white/10 transition-colors flex items-center gap-1.5"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-blue-400" />
            <span>Plan</span>
          </button>
        </div>
      </div>

      {/* Traveler Pill Switcher */}
      <div className="px-4 pb-2.5 flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
        {enabledTravelers.map((traveler) => {
          const isActive = traveler.id === currentTraveler.id;
          return (
            <button
              key={traveler.id}
              type="button"
              onClick={() => onSelectTraveler(traveler.id)}
              className={`flex items-center gap-2 pl-1 pr-3 py-1 rounded-full text-[12.5px] font-semibold transition-all shrink-0 ${
                isActive
                  ? 'bg-white text-black shadow-sm'
                  : 'bg-[#17171c] text-zinc-300 border border-white/[0.08] hover:bg-white/10'
              }`}
            >
              <TravelerAvatar traveler={traveler} size="sm" />
              <span>{traveler.name}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={onOpenPlanTravel}
          className="w-8 h-8 rounded-full bg-[#17171c] border border-white/10 text-zinc-400 hover:text-white flex items-center justify-center shrink-0"
          title="Add or edit travelers"
          aria-label="Add or edit travelers"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {/* Phase Tabs (Departure / In-flight / Arrival) */}
      <div className="px-4 border-b border-white/[0.08] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-5">
          {PHASE_META.map((phase) => {
            const isActive = phase.id === activePhase;
            return (
              <button
                key={phase.id}
                type="button"
                onClick={() => onSelectPhase(phase.id)}
                className={`relative py-2.5 text-[13.5px] font-semibold transition-colors ${
                  isActive ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                {phase.label}
                {isActive && (
                  <span className="absolute top-0 inset-x-0 h-[2.5px] rounded-full bg-[#e50914]" />
                )}
              </button>
            );
          })}
        </div>

        {/* Live In-Flight Mode Toggle */}
        <button
          type="button"
          onClick={onOpenInFlightMode}
          className="mb-1 px-2.5 py-1 rounded-full bg-gradient-to-r from-[#3b66f5] to-indigo-600 text-[11px] font-semibold text-white shadow-sm hover:brightness-110 transition-all flex items-center gap-1"
        >
          <Plane className="w-3 h-3" />
          <span>In-Flight View</span>
        </button>
      </div>

      {/* Scrollable Queue Body */}
      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pt-3 pb-6 space-y-5">
        {/* Phase Subheader + Download Readiness */}
        <div className="flex items-center justify-between text-[11.5px]">
          <span className="font-semibold tracking-wider text-zinc-400 uppercase">
            {currentPhaseMeta.sub} · {trip.windows[activePhase]}h
          </span>

          {allDownloaded ? (
            <span className="inline-flex items-center gap-1 font-medium text-emerald-400">
              <Check className="w-3.5 h-3.5" /> Ready to Watch
            </span>
          ) : (
            <button
              type="button"
              onClick={onDownloadAllPhase}
              className="inline-flex items-center gap-1 font-medium text-amber-400 hover:text-amber-300 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>
                {downloadedCount}/{queue.length} Downloaded · Tap to prep
              </span>
            </button>
          )}
        </div>

        {/* NOW PLAYING Hero */}
        {nowPlayingItem && nowPlayingMedia ? (
          <section className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#e50914] animate-live-dot" />
              <span className="text-[11.5px] font-bold tracking-wider uppercase text-zinc-200">
                Now Playing
              </span>
            </div>

            <div className="rounded-2xl bg-[#16161a] border border-white/[0.09] overflow-hidden shadow-xl">
              <div
                className="relative cursor-pointer group"
                onClick={() => onPlayItem(nowPlayingItem, nowPlayingMedia)}
              >
                <ShowArtwork media={nowPlayingMedia} variant="hero" />
                <button
                  type="button"
                  aria-label={`Play ${nowPlayingMedia.title}`}
                  className="absolute right-3.5 bottom-3.5 w-11 h-11 rounded-full bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center text-white group-hover:scale-105 group-hover:bg-white/30 transition-all shadow-lg"
                >
                  <Play className="w-5 h-5 fill-white ml-0.5" />
                </button>
              </div>

              <div className="p-3.5 space-y-2">
                <div>
                  <h2 className="text-[17px] font-bold text-white leading-snug">
                    {nowPlayingMedia.title}
                  </h2>
                  <p className="text-[12.5px] text-zinc-400 mt-0.5">
                    {nowPlayingMedia.episodeLabel ?? nowPlayingMedia.show} ·{' '}
                    {nowPlayingMedia.runtimeMinutes} min
                  </p>
                </div>

                <div className="flex items-center justify-between text-[12px] text-zinc-400 pt-0.5">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-zinc-400" />
                    {nowPlayingItem.watchedMinutes
                      ? `${Math.max(
                          1,
                          nowPlayingMedia.runtimeMinutes - nowPlayingItem.watchedMinutes
                        )} min remaining`
                      : `${nowPlayingMedia.runtimeMinutes} min queued`}
                  </span>
                  {nowPlayingItem.downloaded ? (
                    <span className="text-[11px] font-medium text-emerald-400 flex items-center gap-1">
                      <Check className="w-3 h-3" /> Offline Ready
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onToggleDownloaded(nowPlayingItem.instanceId)}
                      className="text-[11px] font-medium text-amber-400 hover:underline flex items-center gap-1"
                    >
                      <Download className="w-3 h-3" /> Download
                    </button>
                  )}
                </div>

                {/* Consumer-friendly moment context */}
                <div className="pt-2 border-t border-white/[0.06] flex items-start gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-blue-400 shrink-0 mt-0.5" />
                  <p className="text-[11.5px] text-zinc-300 leading-relaxed">
                    {nowPlayingMedia.momentFit}
                  </p>
                </div>
              </div>
            </div>
          </section>
        ) : (
          <div className="rounded-2xl bg-[#151519] border border-dashed border-white/15 p-6 text-center space-y-2">
            <p className="text-sm font-medium text-zinc-300">
              Nothing queued for {currentPhaseMeta.label} yet
            </p>
            <button
              type="button"
              onClick={() => onOpenCatalogPicker()}
              className="px-4 py-2 rounded-full bg-[#3b66f5] text-xs font-semibold text-white"
            >
              + Add titles
            </button>
          </div>
        )}

        {/* UP NEXT */}
        {upNextItems.length > 0 && (
          <section className="space-y-2.5">
            <h3 className="text-[11.5px] font-bold tracking-wider uppercase text-zinc-400">
              Up Next
            </h3>
            <div className="space-y-2.5">{upNextItems.map(renderQueueRow)}</div>
          </section>
        )}

        {/* LATER */}
        {laterItems.length > 0 && (
          <section className="space-y-2.5">
            <h3 className="text-[11.5px] font-bold tracking-wider uppercase text-zinc-400">
              Later
            </h3>
            <div className="space-y-2.5">{laterItems.map(renderQueueRow)}</div>
          </section>
        )}

        {/* Add or Swap Content CTA */}
        <button
          type="button"
          onClick={() => onOpenCatalogPicker()}
          className="w-full py-3 rounded-xl bg-[#151519] border border-white/15 text-[13px] font-semibold text-zinc-200 hover:text-white hover:bg-white/[0.06] transition-colors flex items-center justify-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>Add or swap content</span>
        </button>

        {/* Bottom PDF Checklist Quick Action */}
        <button
          type="button"
          onClick={onOpenChecklistModal}
          className="w-full py-2.5 rounded-xl bg-transparent border border-white/10 text-[12px] font-medium text-zinc-400 hover:text-white hover:border-white/20 transition-colors flex items-center justify-center gap-2"
        >
          <FileDown className="w-3.5 h-3.5 text-blue-400" />
          <span>Export Pre-Flight Download Checklist (PDF)</span>
        </button>
      </div>
    </div>
  );
};
