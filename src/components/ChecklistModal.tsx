import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronUp, Download, FileDown, Send, X } from 'lucide-react';
import { getMediaById } from '../data/catalog';
import { QueueItem, Traveler, TripDetails, TripPhase } from '../types/flightPack';
import { getTravelerRoleLabel } from '../utils/avatar';
import { formatHours } from '../utils/duration';
import { exportPreFlightChecklistPdf } from '../utils/pdfChecklist';
import { DownloadTarget } from '../utils/useDownloads';
import { DownloadRing } from './DownloadRing';
import { TravelerAvatar } from './TravelerAvatar';

interface ChecklistModalProps {
  trip: TripDetails;
  travelers: Traveler[];
  activeTravelerId: string;
  /** Per-title download progress (0..1), keyed by queue instanceId. */
  downloadProgress: Record<string, number>;
  onStartDownload: (targets: DownloadTarget[], opts?: { stagger?: number }) => void;
  onCancelDownload: (instanceId: string) => void;
  onToggleDownloaded: (travelerId: string, phase: TripPhase, instanceId: string) => void;
  onClose: () => void;
}

const PHASES: TripPhase[] = ['departure', 'in-flight', 'arrival'];

const PHASE_LABELS: Record<TripPhase, string> = {
  departure: 'Departure',
  'in-flight': 'In-Flight',
  arrival: 'Arrival',
};

/** Height of one stacked traveler bookmark, and how many can stack before older ones scroll away. */
const BOOKMARK_H = 36;
const MAX_STACK = 5;

const itemsOf = (t: Traveler) =>
  PHASES.flatMap((phase) => t.queues[phase].map((q) => ({ phase, q })));

const pendingTargets = (t: Traveler): DownloadTarget[] =>
  itemsOf(t)
    .filter(({ q }) => !q.downloaded)
    .map(({ phase, q }) => ({ travelerId: t.id, phase, instanceId: q.instanceId }));

export const ChecklistModal: React.FC<ChecklistModalProps> = ({
  trip,
  travelers,
  activeTravelerId,
  downloadProgress,
  onStartDownload,
  onCancelDownload,
  onToggleDownloaded,
  onClose,
}) => {
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const anchorRefs = useRef<(HTMLDivElement | null)[]>([]);
  const enabledTravelers = travelers.filter((t) => t.enabled);

  const active = enabledTravelers.find((t) => t.id === activeTravelerId) ?? enabledTravelers[0];
  const others = enabledTravelers.filter((t) => t.id !== active?.id);

  const stackTop = (i: number) => Math.min(i, MAX_STACK - 1) * BOOKMARK_H;

  const showToast = (message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3200);
  };

  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    []
  );

  const handleExportPdf = () => {
    exportPreFlightChecklistPdf(trip, travelers);
    showToast(`Saved Flight-Pack-Checklist-${trip.origin}-${trip.destination}.pdf`);
  };

  const activeItems = active ? itemsOf(active) : [];
  const activeAllDownloaded = activeItems.length > 0 && activeItems.every(({ q }) => q.downloaded);
  const activeDownloadedCount = activeItems.filter(({ q }) => q.downloaded).length;
  const activeBusy = activeItems.some(({ q }) => !q.downloaded && downloadProgress[q.instanceId] !== undefined);

  const handleDownloadAll = () => {
    if (!active) return;
    const targets = pendingTargets(active);
    if (targets.length === 0) return;
    onStartDownload(targets, { stagger: 300 });
    showToast(`Downloading ${targets.length} title${targets.length === 1 ? '' : 's'} to ${active.name}'s device`);
  };

  // Simulates pushing a "download" command to the other travelers' devices.
  const handleSendToOthers = () => {
    const names: string[] = [];
    let total = 0;
    for (const t of others) {
      const targets = pendingTargets(t);
      if (targets.length === 0) continue;
      onStartDownload(targets, { stagger: 300 });
      names.push(t.name);
      total += targets.length;
    }
    if (names.length === 0) {
      showToast('Everyone’s devices are already up to date');
      return;
    }
    const list = names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
    showToast(`Download command sent to ${list}’s device${names.length === 1 ? '' : 's'} (${total} titles)`);
  };

  // The traveler in view is the last one whose section has reached (or passed) its stacked slot.
  const handleScroll = () => {
    const container = scrollRef.current;
    if (!container) return;
    let current = 0;
    anchorRefs.current.forEach((anchor, i) => {
      if (anchor && anchor.offsetTop - container.scrollTop <= stackTop(i) + 8) current = i;
    });
    setActiveIdx(current);
  };

  const jumpTo = (i: number) => {
    const container = scrollRef.current;
    const anchor = anchorRefs.current[i];
    if (!container || !anchor) return;
    container.scrollTo({ top: Math.max(0, anchor.offsetTop - stackTop(i)), behavior: 'smooth' });
  };

  const onRowTap = (traveler: Traveler, phase: TripPhase, q: QueueItem) => {
    const p = downloadProgress[q.instanceId];
    if (q.downloaded) onToggleDownloaded(traveler.id, phase, q.instanceId); // remove download
    else if (p !== undefined) onCancelDownload(q.instanceId);
    else onStartDownload([{ travelerId: traveler.id, phase, instanceId: q.instanceId }]);
  };

  return (
    <div className="absolute inset-0 z-50 bg-black/95 backdrop-blur-xl flex flex-col animate-sheet-up">
      {/* Header */}
      <div className="px-4 pt-3 pb-3 border-b border-white/10 flex items-center justify-between shrink-0">
        <div>
          <h2 className="text-[16px] font-bold text-white">Downloads</h2>
          <p className="text-[11.5px] text-zinc-400">
            {trip.origin} → {trip.destination} · {trip.flightNumber} · Download on Wi-Fi
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-full bg-white/10 text-zinc-300"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Top actions */}
      {active && (
        <div className="px-4 py-2.5 border-b border-white/[0.08] shrink-0 space-y-2">
          <div className="flex items-center justify-between text-[12px]">
            <span className="text-zinc-400">
              {active.name}’s device ·{' '}
              <span className="tabular-nums">
                {activeDownloadedCount}/{activeItems.length}
              </span>
            </span>
            {activeAllDownloaded && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-[11px] font-semibold text-emerald-300">
                <Check className="w-3 h-3" strokeWidth={3} /> All Downloaded
              </span>
            )}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleDownloadAll}
              disabled={activeAllDownloaded || activeBusy}
              className="flex-1 py-2 rounded-xl bg-[#3b66f5] text-[12.5px] font-semibold text-white flex items-center justify-center gap-1.5 disabled:bg-white/10 disabled:text-zinc-400"
            >
              <Download className="w-3.5 h-3.5" />
              {activeAllDownloaded ? 'All Downloaded' : activeBusy ? 'Downloading…' : 'Download All'}
            </button>
            {others.length > 0 && (
              <button
                type="button"
                onClick={handleSendToOthers}
                className="flex-1 py-2 rounded-xl bg-white/10 border border-white/10 text-[12.5px] font-semibold text-zinc-100 flex items-center justify-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" /> Send to other devices
              </button>
            )}
          </div>
          {toast && (
            <div role="status" className="text-[11.5px] font-medium text-emerald-300">
              ✓ {toast}
            </div>
          )}
        </div>
      )}

      {/* Checklist Body — headers are siblings of their content so passed travelers stay stacked at the top */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="relative flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pb-3"
      >
        {enabledTravelers.map((traveler, i) => {
          const items = itemsOf(traveler);
          const done = items.filter(({ q }) => q.downloaded).length;
          const allDone = items.length > 0 && done === items.length;
          return (
            <React.Fragment key={traveler.id}>
              <div
                ref={(el) => {
                  anchorRefs.current[i] = el;
                }}
                data-traveler-anchor={traveler.id}
                className={i === 0 ? 'h-1' : 'h-5'}
                aria-hidden="true"
              />
              <button
                type="button"
                onClick={() => jumpTo(i)}
                aria-label={`Jump to ${traveler.name}'s list`}
                aria-current={i === activeIdx ? 'true' : undefined}
                style={{ top: stackTop(i), height: BOOKMARK_H, zIndex: 10 + i }}
                className={`sticky w-full flex items-center gap-2 px-1 bg-black border-b text-left transition-colors ${
                  i === activeIdx ? 'border-blue-400/60' : 'border-white/10'
                }`}
              >
                <TravelerAvatar traveler={traveler} size="sm" />
                <span className={`text-[14px] font-bold ${i === activeIdx ? 'text-white' : 'text-zinc-300'}`}>
                  {traveler.name}
                </span>
                <span className="text-[11px] text-zinc-400">({getTravelerRoleLabel(traveler)})</span>
                <span
                  className={`ml-auto text-[10.5px] font-semibold tabular-nums ${
                    allDone ? 'text-emerald-400' : 'text-zinc-500'
                  }`}
                >
                  {allDone ? 'All Downloaded' : `${done}/${items.length}`}
                </span>
                <ChevronUp className="w-3.5 h-3.5 text-zinc-500" />
              </button>

              <div className="pt-2.5 space-y-2.5">
                {PHASES.map((phase) => {
                  const phaseItems = traveler.queues[phase];
                  if (phaseItems.length === 0) return null;

                  return (
                    <div key={phase} className="space-y-1.5 pl-1">
                      <div className="text-[10.5px] font-bold uppercase tracking-wider text-blue-400">
                        {PHASE_LABELS[phase]} · {formatHours(trip.windows[phase])}
                      </div>

                      {phaseItems.map((qItem) => {
                        const media = getMediaById(qItem.mediaId);
                        if (!media) return null;
                        const p = downloadProgress[qItem.instanceId];

                        return (
                          <div
                            key={qItem.instanceId}
                            role="button"
                            tabIndex={0}
                            onClick={() => onRowTap(traveler, phase, qItem)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                onRowTap(traveler, phase, qItem);
                              }
                            }}
                            className="w-full rounded-xl bg-[#151519] border border-white/[0.06] pl-3 pr-1.5 py-1.5 flex items-center justify-between gap-2 text-left"
                          >
                            <div className="min-w-0">
                              <div
                                className={`text-[12.5px] font-medium truncate ${
                                  qItem.downloaded ? 'text-zinc-300' : 'text-white'
                                }`}
                              >
                                {media.title}
                              </div>
                              <div className="text-[10.5px] text-zinc-500 tabular-nums">
                                {media.episodeLabel ?? media.show} · {media.runtimeMinutes}m
                              </div>
                            </div>

                            <DownloadRing
                              downloaded={qItem.downloaded}
                              progress={p}
                              size={26}
                              label={
                                qItem.downloaded
                                  ? `Remove download of ${media.title}`
                                  : p !== undefined
                                    ? `Cancel download of ${media.title}`
                                    : `Download ${media.title}`
                              }
                              onClick={() => onRowTap(traveler, phase, qItem)}
                            />
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </React.Fragment>
          );
        })}
      </div>

      {/* Footer Export Action */}
      <div className="p-4 border-t border-white/10 bg-black/90 space-y-2 shrink-0">
        <button
          type="button"
          onClick={handleExportPdf}
          className="w-full py-3 rounded-xl bg-white/10 border border-white/10 text-[14px] font-semibold text-white flex items-center justify-center gap-2"
        >
          <FileDown className="w-4.5 h-4.5" />
          <span>Export Checklist (PDF)</span>
        </button>
      </div>
    </div>
  );
};
