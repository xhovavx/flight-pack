import React, { useRef, useState } from 'react';
import {
  Check,
  Clock,
  Download,
  GripVertical,
  Menu,
  MoreVertical,
  Plane,
  Play,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { getMediaById } from '../data/catalog';
import { MediaItem, QueueItem, Traveler, TripDetails, TripPhase } from '../types/flightPack';
import { ShowArtwork } from './ShowArtwork';
import { TravelerAvatar } from './TravelerAvatar';
import { DownloadRing } from './DownloadRing';
import { DownloadTarget } from '../utils/useDownloads';

interface QueueViewProps {
  trip: TripDetails;
  travelers: Traveler[];
  activeTravelerId: string;
  activePhase: TripPhase;
  onSelectPhase: (phase: TripPhase) => void;
  onOpenCatalogPicker: (swapInstanceId?: string) => void;
  onPlayItem: (item: QueueItem, media: MediaItem) => void;
  onToggleDownloaded: (instanceId: string) => void;
  /** Per-title download progress (0..1), keyed by queue instanceId. */
  downloadProgress: Record<string, number>;
  onStartDownload: (targets: DownloadTarget[], opts?: { stagger?: number }) => void;
  onCancelDownload: (instanceId: string) => void;
  onMovePhase: (instanceId: string, targetPhase: TripPhase) => void;
  onRemoveItem: (instanceId: string) => void;
  /** Moves a title to `toIndex` within the active phase's queue (0 = Now Playing). */
  onReorder: (instanceId: string, toIndex: number) => void;
  /** Opens the right-side menu drawer. */
  onOpenMenu: () => void;
}

const PHASE_META: { id: TripPhase; label: string; sub: string }[] = [
  { id: 'departure', label: 'Departure', sub: 'GETTING SETTLED' },
  { id: 'in-flight', label: 'In-flight', sub: 'CRUISE' },
  { id: 'arrival', label: 'Arrival', sub: 'TOUCHDOWN' },
];

// lucide's Plane points up-right (45° above horizontal). Rotating clockwise by 45° makes it level.
// Departure: gentle ~30° climb. In-flight: level. Arrival: soft ~15° descent.
const PHASE_PLANE_ROTATION: Record<TripPhase, string> = {
  departure: 'rotate-[15deg]',
  'in-flight': 'rotate-45',
  arrival: 'rotate-[60deg]',
};

/** Airport-signage style plane: soft angle over a thin runway baseline. */
const PhasePlane: React.FC<{ phase: TripPhase }> = ({ phase }) => (
  <span className="inline-flex flex-col items-center justify-end w-4 h-4 shrink-0" aria-hidden="true">
    <Plane className={`w-3.5 h-3.5 text-zinc-400 ${PHASE_PLANE_ROTATION[phase]}`} />
    <span className="block w-full h-px bg-zinc-600 rounded-full -mt-0.5" />
  </span>
);

export const QueueView: React.FC<QueueViewProps> = ({
  trip,
  travelers,
  activeTravelerId,
  activePhase,
  onSelectPhase,
  onOpenCatalogPicker,
  onPlayItem,
  onToggleDownloaded,
  downloadProgress,
  onStartDownload,
  onCancelDownload,
  onMovePhase,
  onRemoveItem,
  onReorder,
  onOpenMenu,
}) => {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  // Drag-and-drop state. `h` = dragged row height + gap (how far neighbours slide).
  const [drag, setDrag] = useState<{ id: string; from: number; dy: number; over: number; h: number } | null>(null);
  const rowEls = useRef(new Map<string, HTMLDivElement>());
  const scrollRef = useRef<HTMLDivElement>(null);
  const dragMeta = useRef<{
    from: number;
    startY: number;
    startScroll: number;
    rects: ({ top: number; mid: number; height: number } | null)[];
  } | null>(null);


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

  // Whole-trip status for the active traveler (every phase).
  const allTripItems = (['departure', 'in-flight', 'arrival'] as TripPhase[]).flatMap((p) => currentTraveler.queues[p]);
  const allTripDownloaded = allTripItems.length > 0 && allTripItems.every((q) => q.downloaded);

  // Batch progress for this phase (only items currently downloading).
  const phaseTargets: DownloadTarget[] = queue
    .filter((q) => !q.downloaded)
    .map((q) => ({ travelerId: currentTraveler.id, phase: activePhase, instanceId: q.instanceId }));
  const activeInPhase = queue.filter((q) => !q.downloaded && downloadProgress[q.instanceId] !== undefined);
  const isPrepping = activeInPhase.length > 0;
  const batchProgress = isPrepping
    ? (downloadedCount + activeInPhase.reduce((n, q) => n + (downloadProgress[q.instanceId] ?? 0), 0)) / queue.length
    : 0;

  const startItem = (qItem: QueueItem) =>
    onStartDownload([{ travelerId: currentTraveler.id, phase: activePhase, instanceId: qItem.instanceId }]);

  const renderDownloadRing = (qItem: QueueItem, size = 26) => {
    const p = downloadProgress[qItem.instanceId];
    return (
      <DownloadRing
        downloaded={qItem.downloaded}
        progress={p}
        size={size}
        label={
          qItem.downloaded
            ? 'Downloaded'
            : p !== undefined
              ? 'Cancel download'
              : 'Download'
        }
        onClick={() => {
          if (qItem.downloaded) return;
          if (p !== undefined) onCancelDownload(qItem.instanceId);
          else startItem(qItem);
        }}
      />
    );
  };

  const currentPhaseMeta = PHASE_META.find((p) => p.id === activePhase)!;

  // ---- Drag & drop reordering (pointer events: works with touch and mouse) ----
  // The grip handle starts a drag; rows between the old and new slot slide out of the way.
  // Dropping above the first row makes that title "Now Playing" (index 0).
  const startDrag = (e: React.PointerEvent<HTMLButtonElement>, qItem: QueueItem, index: number) => {
    const rects = queue.map((q) => {
      const r = rowEls.current.get(q.instanceId)?.getBoundingClientRect();
      return r ? { top: r.top, mid: r.top + r.height / 2, height: r.height } : null;
    });
    const mine = rects[index];
    if (!mine) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragMeta.current = { from: index, startY: e.clientY, startScroll: scrollRef.current?.scrollTop ?? 0, rects };
    setOpenMenuId(null);
    setDrag({ id: qItem.instanceId, from: index, dy: 0, over: index, h: mine.height + 10 });
  };

  const moveDrag = (e: React.PointerEvent<HTMLButtonElement>) => {
    const m = dragMeta.current;
    if (!m) return;
    const sc = scrollRef.current;
    if (sc) {
      // Edge auto-scroll while dragging near the top/bottom of the list.
      const b = sc.getBoundingClientRect();
      if (e.clientY < b.top + 56) sc.scrollTop -= 12;
      else if (e.clientY > b.bottom - 56) sc.scrollTop += 12;
    }
    const dy = e.clientY - m.startY + ((sc?.scrollTop ?? 0) - m.startScroll);
    const mid = (m.rects[m.from]?.mid ?? 0) + dy;
    let over = 1;
    for (let j = 1; j < m.rects.length; j++) {
      if (j !== m.from && m.rects[j] && m.rects[j]!.mid < mid) over++;
    }
    if (m.rects[1] && mid < m.rects[1]!.top) over = 0;
    setDrag((prev) => (prev ? { ...prev, dy, over } : prev));
  };

  const endDrag = (commit: boolean) => {
    if (commit && drag && drag.over !== drag.from) onReorder(drag.id, drag.over);
    dragMeta.current = null;
    setDrag(null);
  };

  const renderQueueRow = (qItem: QueueItem, qIndex: number) => {
    const media = getMediaById(qItem.mediaId);
    if (!media) return null;
    const menuOpen = openMenuId === qItem.instanceId;

    const dragging = drag?.id === qItem.instanceId;
    let transform: string | undefined;
    if (drag) {
      if (dragging) transform = `translateY(${drag.dy}px) scale(1.02)`;
      else if (drag.from < qIndex && qIndex <= drag.over) transform = `translateY(${-drag.h}px)`;
      else if (drag.over <= qIndex && qIndex < drag.from) transform = `translateY(${drag.h}px)`;
    }

    return (
      <div
        key={qItem.instanceId}
        ref={(el) => {
          if (el) rowEls.current.set(qItem.instanceId, el);
          else rowEls.current.delete(qItem.instanceId);
        }}
        style={{
          transform,
          transition: dragging ? 'none' : 'transform 180ms ease',
          zIndex: dragging ? 40 : undefined,
        }}
        className={`relative group rounded-2xl bg-[#151519] border p-2.5 pl-1 flex items-center gap-2 select-none ${
          dragging ? 'border-white/40 shadow-2xl' : 'border-white/[0.07]'
        }`}
      >
        <button
          type="button"
          aria-label={`Reorder ${media.title}. Drag, or use up and down arrow keys`}
          onPointerDown={(e) => startDrag(e, qItem, qIndex)}
          onPointerMove={moveDrag}
          onPointerUp={() => endDrag(true)}
          onPointerCancel={() => endDrag(false)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp' && qIndex > 0) {
              e.preventDefault();
              onReorder(qItem.instanceId, qIndex - 1);
            } else if (e.key === 'ArrowDown' && qIndex < queue.length - 1) {
              e.preventDefault();
              onReorder(qItem.instanceId, qIndex + 1);
            }
          }}
          style={{ touchAction: 'none', WebkitTapHighlightColor: 'transparent' }}
          className={`shrink-0 self-stretch w-6 flex items-center justify-center text-zinc-500 ${
            dragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          <GripVertical className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => onPlayItem(qItem, media)}
          className="relative shrink-0 focus:outline-none"
          aria-label={`Play ${media.title}`}
        >
          <ShowArtwork media={media} variant="thumb" />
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
        </div>

        {renderDownloadRing(qItem, 26)}

        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setOpenMenuId(menuOpen ? null : qItem.instanceId)}
            className="p-1.5 rounded-full text-zinc-400 transition-colors"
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
                  className="w-full px-3 py-2 text-left text-white flex items-center gap-2"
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
                  className="w-full px-3 py-2 text-left text-white flex items-center gap-2"
                >
                  <Download
                    className={`w-3.5 h-3.5 ${qItem.downloaded ? 'text-orange-400' : 'text-emerald-400'}`}
                  />
                  <span className={qItem.downloaded ? 'text-orange-400' : undefined}>
                    {qItem.downloaded ? 'Mark not downloaded' : 'Mark downloaded'}
                  </span>
                </button>
                {PHASE_META.filter((p) => p.id !== activePhase).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setOpenMenuId(null);
                      onMovePhase(qItem.instanceId, p.id);
                    }}
                    className="w-full px-3 py-2 text-left text-zinc-200 flex items-center gap-2"
                  >
                    <PhasePlane phase={p.id} />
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
                  className="w-full px-3 py-2 text-left text-rose-400 flex items-center gap-2"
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
          <h1 className="text-[18px] font-bold tracking-tight text-white truncate">
            {trip.title}
          </h1>
        </div>

        {/* Right: active traveler + hamburger (drawer holds switching, downloads and trip plan) */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenMenu}
            className="rounded-full p-0.5 border border-white/10 transition-all"
            aria-label={`Active traveler: ${currentTraveler.name}. Open menu`}
          >
            <TravelerAvatar traveler={currentTraveler} size="lg" />
          </button>
          <button
            type="button"
            onClick={onOpenMenu}
            className="p-2 rounded-full bg-[#17171c] border border-white/10 text-zinc-200 transition-colors"
            aria-label="Open menu"
          >
            <Menu className="w-4 h-4" />
          </button>
        </div>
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
                  isActive ? 'text-white' : 'text-zinc-500 '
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
      </div>

      {/* Scrollable Queue Body */}
      <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pt-3 pb-6 space-y-5">
        {/* Phase Subheader + Download Readiness */}
        <div className="flex items-center justify-between text-[11.5px]">
          <span className="font-semibold tracking-wider text-zinc-400 uppercase">
            {currentPhaseMeta.sub} · {trip.windows[activePhase]}h
          </span>

          {allDownloaded ? (
            <span className="inline-flex items-center gap-1 font-medium text-emerald-400">
              <Check className="w-3.5 h-3.5" /> {allTripDownloaded ? 'All Downloaded' : 'Downloaded'}
            </span>
          ) : isPrepping ? (
            <div className="inline-flex items-center gap-1 font-medium text-blue-300">
              <DownloadRing
                downloaded={false}
                progress={batchProgress}
                size={18}
                onClick={() => activeInPhase.forEach((q) => onCancelDownload(q.instanceId))}
                label="Cancel preparing downloads"
              />
              <span className="tabular-nums" aria-live="polite">
                Preparing… {Math.round(batchProgress * 100)}%
              </span>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onStartDownload(phaseTargets, { stagger: 350 })}
              className="inline-flex items-center gap-1 font-medium text-amber-400"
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

            <div
              className={`rounded-2xl bg-[#16161a] border overflow-hidden shadow-xl transition-colors ${
                drag?.over === 0 && drag.from !== 0 ? 'border-white/60 ring-1 ring-white/40' : 'border-white/[0.09]'
              }`}
            >
              <div
                className="relative cursor-pointer group"
                onClick={() => onPlayItem(nowPlayingItem, nowPlayingMedia)}
              >
                <ShowArtwork media={nowPlayingMedia} variant="hero" />
                <button
                  type="button"
                  aria-label={`Play ${nowPlayingMedia.title}`}
                  className="absolute right-3.5 bottom-3.5 w-11 h-11 rounded-full bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center text-white transition-all shadow-lg"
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
                  {renderDownloadRing(nowPlayingItem, 24)}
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
            <div className="space-y-2.5">{upNextItems.map((q, i) => renderQueueRow(q, i + 1))}</div>
          </section>
        )}

        {/* LATER */}
        {laterItems.length > 0 && (
          <section className="space-y-2.5">
            <h3 className="text-[11.5px] font-bold tracking-wider uppercase text-zinc-400">
              Later
            </h3>
            <div className="space-y-2.5">{laterItems.map((q, i) => renderQueueRow(q, i + 3))}</div>
          </section>
        )}

        {/* Add or Swap Content CTA */}
        <button
          type="button"
          onClick={() => onOpenCatalogPicker()}
          className="w-full py-3 rounded-xl bg-[#151519] border border-white/15 text-[13px] font-semibold text-zinc-200 transition-colors flex items-center justify-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>Add or swap content</span>
        </button>
      </div>
    </div>
  );
};
