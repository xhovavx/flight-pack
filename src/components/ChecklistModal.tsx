import React, { useRef, useState } from 'react';
import { Check, ChevronUp, FileDown, X } from 'lucide-react';
import { getMediaById } from '../data/catalog';
import { Traveler, TripDetails, TripPhase } from '../types/flightPack';
import { getTravelerRoleLabel } from '../utils/avatar';
import { formatHours } from '../utils/duration';
import { exportPreFlightChecklistPdf } from '../utils/pdfChecklist';
import { TravelerAvatar } from './TravelerAvatar';

interface ChecklistModalProps {
  trip: TripDetails;
  travelers: Traveler[];
  onToggleDownloaded: (travelerId: string, phase: TripPhase, instanceId: string) => void;
  onClose: () => void;
}

const PHASE_LABELS: Record<TripPhase, string> = {
  departure: 'Departure',
  'in-flight': 'In-Flight',
  arrival: 'Arrival',
};

/** Height of one stacked traveler bookmark, and how many can stack before older ones scroll away. */
const BOOKMARK_H = 36;
const MAX_STACK = 5;

export const ChecklistModal: React.FC<ChecklistModalProps> = ({
  trip,
  travelers,
  onToggleDownloaded,
  onClose,
}) => {
  const [downloadedToast, setDownloadedToast] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const anchorRefs = useRef<(HTMLDivElement | null)[]>([]);
  const enabledTravelers = travelers.filter((t) => t.enabled);

  const stackTop = (i: number) => Math.min(i, MAX_STACK - 1) * BOOKMARK_H;

  const handleExportPdf = () => {
    exportPreFlightChecklistPdf(trip, travelers);
    setDownloadedToast(true);
    setTimeout(() => setDownloadedToast(false), 3000);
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
          className="p-1.5 rounded-full bg-white/10 text-zinc-300 "
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Checklist Body — headers are siblings of their content so passed travelers stay stacked at the top */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="relative flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pb-3"
      >
        {enabledTravelers.map((traveler, i) => (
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
              <ChevronUp className="w-3.5 h-3.5 text-zinc-500 ml-auto" />
            </button>

            <div className="pt-2.5 space-y-2.5">
              {(['departure', 'in-flight', 'arrival'] as TripPhase[]).map((phase) => {
                const items = traveler.queues[phase];
                if (items.length === 0) return null;

                return (
                  <div key={phase} className="space-y-1.5 pl-1">
                    <div className="text-[10.5px] font-bold uppercase tracking-wider text-blue-400">
                      {PHASE_LABELS[phase]} · {formatHours(trip.windows[phase])}
                    </div>

                    {items.map((qItem) => {
                      const media = getMediaById(qItem.mediaId);
                      if (!media) return null;

                      return (
                        <button
                          key={qItem.instanceId}
                          type="button"
                          onClick={() => onToggleDownloaded(traveler.id, phase, qItem.instanceId)}
                          className="w-full rounded-xl bg-[#151519] border border-white/[0.06] px-3 py-2 flex items-center justify-between gap-2 text-left transition-colors"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className={`w-4.5 h-4.5 rounded flex items-center justify-center shrink-0 transition-colors ${
                                qItem.downloaded
                                  ? 'bg-emerald-500 text-black'
                                  : 'border border-zinc-500 bg-transparent'
                              }`}
                            >
                              {qItem.downloaded && <Check className="w-3 h-3" strokeWidth={3} />}
                            </div>
                            <div className="min-w-0">
                              <div
                                className={`text-[12.5px] font-medium truncate ${
                                  qItem.downloaded ? 'text-zinc-300' : 'text-white'
                                }`}
                              >
                                {media.title}
                              </div>
                              <div className="text-[10.5px] text-zinc-500">
                                {media.episodeLabel ?? media.show}
                              </div>
                            </div>
                          </div>

                          <span className="text-[11px] text-zinc-400 shrink-0 tabular-nums">
                            {media.runtimeMinutes}m
                          </span>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </React.Fragment>
        ))}
      </div>

      {/* Footer Export Action */}
      <div className="p-4 border-t border-white/10 bg-black/90 space-y-2 shrink-0">
        {downloadedToast && (
          <div className="text-center text-[12px] font-medium text-emerald-400">
            ✓ Saved Flight-Pack-Checklist-{trip.origin}-{trip.destination}.pdf
          </div>
        )}
        <button
          type="button"
          onClick={handleExportPdf}
          className="w-full py-3 rounded-xl bg-[#3b66f5] text-[14.5px] font-semibold text-white shadow-lg transition-colors flex items-center justify-center gap-2"
        >
          <FileDown className="w-4.5 h-4.5" />
          <span>Download Checklist (PDF)</span>
        </button>
      </div>
    </div>
  );
};
