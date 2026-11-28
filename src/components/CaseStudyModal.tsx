import React from 'react';
import { ExternalLink, X } from 'lucide-react';

interface CaseStudyModalProps {
  onClose: () => void;
}

const WRITE_UP_URL = 'https://www.hovavnuriel.com/thoughts/flight-pack-rethinking-travel-day-streaming';

export const CaseStudyModal: React.FC<CaseStudyModalProps> = ({ onClose }) => (
  <div className="absolute inset-0 z-50 bg-black/95 backdrop-blur-xl flex flex-col animate-sheet-up">
    <div className="px-4 pt-3 pb-3 border-b border-white/10 flex items-center justify-between shrink-0">
      <div>
        <h2 className="text-[16px] font-bold text-white">Case Study</h2>
        <p className="text-[11.5px] text-zinc-400">Flight Pack · Project background</p>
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

    <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 py-4 space-y-4 text-[13px] leading-relaxed text-zinc-300">
      <section className="space-y-1.5">
        <h3 className="text-[12px] font-semibold uppercase tracking-wider text-blue-400">The idea</h3>
        <p>
          Flight Pack is a concept for rethinking travel-day streaming. Instead of one endless
          catalog, each traveler gets short queues paced to the moments of the trip: departure,
          in-flight and arrival.
        </p>
      </section>

      <section className="space-y-1.5">
        <h3 className="text-[12px] font-semibold uppercase tracking-wider text-blue-400">The problem</h3>
        <p>
          Travel days are full of dead time and unreliable connectivity. Picking something to watch
          takes effort, kids and adults want different things, and nothing is guaranteed to work
          once the plane has no Wi-Fi.
        </p>
      </section>

      <section className="space-y-1.5">
        <h3 className="text-[12px] font-semibold uppercase tracking-wider text-blue-400">The approach</h3>
        <p>
          Plan the trip once, then get ready-made queues per traveler and phase, with downloads
          prepared on Wi-Fi before the airport and a live in-flight view that follows the flight.
        </p>
      </section>

      <a
        href={WRITE_UP_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#3b66f5] text-[12.5px] font-semibold text-white"
      >
        Read the full write-up <ExternalLink className="w-3.5 h-3.5" />
      </a>
    </div>
  </div>
);
