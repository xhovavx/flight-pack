import React, { useState } from 'react';
import { ChevronDown, ExternalLink, X } from 'lucide-react';
import { getMediaById } from '../data/catalog';
import placeCredits from '../../scripts/place-credits.json';
import { FaviconMark } from './BrandMarks';

interface AboutModalProps {
  onClose: () => void;
}

const WRITE_UP_URL = 'https://www.hovavnuriel.com/thoughts/flight-pack-rethinking-travel-day-streaming';

interface PlaceCredit {
  source: string;
  author?: string;
  authorUrl?: string;
  pageUrl?: string;
}

/** Unsplash asks for attribution links tagged with the app name. */
const withUtm = (url: string | undefined, source: string): string | undefined => {
  if (!url) return undefined;
  if (source !== 'unsplash') return url;
  return `${url}${url.includes('?') ? '&' : '?'}utm_source=flight_pack&utm_medium=referral`;
};

const SOURCE_LABELS: Record<string, { name: string; url: string }> = {
  unsplash: { name: 'Unsplash', url: 'https://unsplash.com/?utm_source=flight_pack&utm_medium=referral' },
  pexels: { name: 'Pexels', url: 'https://www.pexels.com' },
};

const ExtLink: React.FC<{ href?: string; children: React.ReactNode }> = ({ href, children }) =>
  href ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className="text-blue-300 underline underline-offset-2">
      {children}
    </a>
  ) : (
    <>{children}</>
  );

const SectionTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h3 className="text-[12px] font-semibold uppercase tracking-wider text-blue-400">{children}</h3>
);

export const AboutModal: React.FC<AboutModalProps> = ({ onClose }) => {
  const [creditsOpen, setCreditsOpen] = useState(false);

  // Built from scripts/place-credits.json (written by scripts/fetch-artwork.mjs --places).
  const photoCredits = Object.entries(placeCredits as Record<string, PlaceCredit>)
    .map(([id, credit]) => ({ id, credit, title: getMediaById(id)?.title ?? id }))
    .sort((a, b) => a.title.localeCompare(b.title));
  const sources = Array.from(new Set(photoCredits.map((c) => c.credit.source)));

  return (
    <div className="absolute inset-0 z-50 bg-black/95 backdrop-blur-xl flex flex-col animate-sheet-up">
      <div className="px-4 pt-3 pb-3 border-b border-white/10 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <FaviconMark className="w-8 h-8 shrink-0" />
          <div>
            <h2 className="text-[16px] font-bold text-white leading-tight">Flight Pack</h2>
            <p className="text-[11.5px] text-zinc-400">Project Background</p>
          </div>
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

      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 py-4 space-y-4 text-[13px] leading-relaxed text-zinc-300">
        <section className="space-y-1.5">
          <SectionTitle>The idea</SectionTitle>
          <p>
            Flight Pack is a concept for rethinking travel-day streaming. Instead of one endless
            catalog, each traveler gets short queues paced to the moments of the trip: departure,
            in-flight and arrival.
          </p>
        </section>

        <section className="space-y-1.5">
          <SectionTitle>The problem</SectionTitle>
          <p>
            Travel days are full of dead time and unreliable connectivity. Picking something to watch
            takes effort, kids and adults want different things, and nothing is guaranteed to work
            once the plane has no Wi-Fi.
          </p>
        </section>

        <section className="space-y-1.5">
          <SectionTitle>The approach</SectionTitle>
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

        {/* Credits — collapsed by default */}
        <section className="rounded-xl border border-white/10 bg-white/[0.03] overflow-hidden">
          <button
            type="button"
            onClick={() => setCreditsOpen((o) => !o)}
            aria-expanded={creditsOpen}
            aria-controls="credits-panel"
            className="w-full px-3.5 py-3 flex items-center justify-between text-left"
          >
            <span className="text-[13px] font-semibold text-white">Media &amp; Image Credits</span>
            <ChevronDown
              className={`w-4 h-4 text-zinc-400 transition-transform duration-200 ${creditsOpen ? 'rotate-180' : ''}`}
            />
          </button>

          {creditsOpen && (
            <div id="credits-panel" className="px-3.5 pb-3.5 space-y-4 text-[12px] text-zinc-400 border-t border-white/10">
              <div className="pt-3 space-y-1.5">
                <h4 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-300">
                  Attraction photos ({photoCredits.length})
                </h4>
                <p>
                  Photos by their photographers via{' '}
                  {sources.map((s, i) => (
                    <React.Fragment key={s}>
                      {i > 0 && ' and '}
                      <ExtLink href={SOURCE_LABELS[s]?.url}>{SOURCE_LABELS[s]?.name ?? s}</ExtLink>
                    </React.Fragment>
                  ))}
                  .
                </p>
                <ul className="space-y-1">
                  {photoCredits.map(({ id, credit, title }) => (
                    <li key={id}>
                      <span className="text-zinc-200">{title}</span> — photo by{' '}
                      <ExtLink href={withUtm(credit.authorUrl, credit.source)}>{credit.author ?? 'Unknown'}</ExtLink> on{' '}
                      <ExtLink href={withUtm(credit.pageUrl, credit.source)}>
                        {SOURCE_LABELS[credit.source]?.name ?? credit.source}
                      </ExtLink>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-1.5">
                <h4 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-300">
                  Posters &amp; episode stills
                </h4>
                <p>
                  Title artwork is provided by{' '}
                  <ExtLink href="https://www.themoviedb.org">The Movie Database (TMDB)</ExtLink>. This product uses the
                  TMDB API but is not endorsed or certified by TMDB. All titles, posters and characters belong to their
                  respective owners.
                </p>
              </div>

              <div className="space-y-1.5">
                <h4 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-300">Preview clips</h4>
                <p>
                  Short preview clips are excerpts of publicly available trailers, episodes and travel videos on{' '}
                  <ExtLink href="https://www.youtube.com">YouTube</ExtLink>, used here only to illustrate this
                  non-commercial concept prototype. Rights remain with their respective owners.
                </p>
              </div>

              <div className="space-y-1.5">
                <h4 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-300">Icons</h4>
                <p>
                  Interface icons from <ExtLink href="https://lucide.dev">Lucide</ExtLink>.
                </p>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
