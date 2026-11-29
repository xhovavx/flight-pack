import React, { useEffect, useState } from 'react';
import { BookOpen, Check, Download, Mail, Plane, TicketsPlane, Tv, UserPlus, X } from 'lucide-react';
import { Traveler } from '../types/flightPack';
import { getTravelerRoleLabel } from '../utils/avatar';
import { HNMark, LinkedInIcon } from './BrandMarks';
import { TravelerAvatar } from './TravelerAvatar';

export type ViewMode = 'queues' | 'in-flight';

const DRAWER_MS = 280;

interface MenuDrawerProps {
  open: boolean;
  /** Real mobile viewport only: branding, links and version (desktop shows them in the corner badge). */
  showFooter: boolean;
  travelers: Traveler[];
  activeTravelerId: string;
  viewMode: ViewMode;
  onSelectTraveler: (id: string) => void;
  onSelectView: (mode: ViewMode) => void;
  onOpenDownloads: () => void;
  onOpenTripPlan: () => void;
  onAddTraveler: () => void;
  onOpenAbout: () => void;
  onClose: () => void;
}

const SectionLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="px-1 pb-1.5 text-[10.5px] font-bold uppercase tracking-wider text-zinc-500">{children}</div>
);

const NavRow: React.FC<{
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  active?: boolean;
}> = ({ icon, label, onClick, active }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13.5px] font-medium border transition-colors ${
      active
        ? 'bg-blue-500/15 border-blue-400/40 text-blue-100'
        : 'bg-white/5 border-white/[0.07] text-zinc-200 '
    }`}
  >
    {icon}
    <span>{label}</span>
  </button>
);

/** Right-side slide-over menu: switch traveler, switch view, open downloads / trip plan. */
export const MenuDrawer: React.FC<MenuDrawerProps> = ({
  open,
  showFooter,
  travelers,
  activeTravelerId,
  viewMode,
  onSelectTraveler,
  onSelectView,
  onOpenDownloads,
  onOpenTripPlan,
  onAddTraveler,
  onOpenAbout,
  onClose,
}) => {
  // Stay mounted through the exit transition: `rendered` controls mounting, `shown` drives the
  // slide (translate-x) and backdrop fade so both opening and closing animate.
  const [rendered, setRendered] = useState(open);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (open) {
      setRendered(true);
      // Two frames so the closed state paints first and the transition actually runs.
      let raf2 = 0;
      const raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => setShown(true));
      });
      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
      };
    }
    setShown(false);
    const t = setTimeout(() => setRendered(false), DRAWER_MS);
    return () => clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!rendered) return null;

  const enabled = travelers.filter((t) => t.enabled);

  return (
    <div
      className={`absolute inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[2px] transition-opacity ease-out motion-reduce:transition-none ${
        shown ? 'opacity-100' : 'opacity-0 pointer-events-none'
      }`}
      style={{ transitionDuration: `${DRAWER_MS}ms`, WebkitTapHighlightColor: 'transparent' }}
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-label="Menu"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        style={{ transitionDuration: `${DRAWER_MS}ms`, touchAction: 'manipulation' }}
        className={`h-full w-[82%] max-w-[320px] bg-[#101014] border-l border-white/10 shadow-2xl flex flex-col transition-transform ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
          shown ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="px-4 pt-3 pb-3 flex items-center justify-between border-b border-white/10 shrink-0">
          <span className="text-[16px] font-bold text-white">Menu</span>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full bg-white/10 text-zinc-300 "
            aria-label="Close menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain no-scrollbar px-4 py-4 space-y-5">
          <section>
            <SectionLabel>Traveler</SectionLabel>
            <div className="space-y-1.5">
              {enabled.map((t) => {
                const active = t.id === activeTravelerId;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onSelectTraveler(t.id)}
                    aria-pressed={active}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl border text-left transition-colors ${
                      active
                        ? 'bg-white text-black border-white'
                        : 'bg-white/5 border-white/[0.07] text-white '
                    }`}
                  >
                    <TravelerAvatar traveler={t} size="lg" />
                    <div className="min-w-0 flex-1">
                      <div className="text-[13.5px] font-semibold truncate">{t.name}</div>
                      <div className={`text-[11px] ${active ? 'text-zinc-600' : 'text-zinc-400'}`}>
                        {getTravelerRoleLabel(t)}
                      </div>
                    </div>
                    {active && <Check className="w-4 h-4 shrink-0" />}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={onAddTraveler}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl border border-dashed border-white/15 text-[12.5px] font-medium text-zinc-300 "
              >
                <UserPlus className="w-4 h-4" /> Add traveler
              </button>
            </div>
          </section>

          <section>
            <SectionLabel>View</SectionLabel>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'queues', label: 'Pre-Trip', Icon: Tv },
                  { id: 'in-flight', label: 'On-Trip', Icon: Plane },
                ] as const
              ).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={viewMode === id}
                  onClick={() => onSelectView(id)}
                  className={`py-2.5 rounded-xl text-[13px] font-semibold flex items-center justify-center gap-1.5 border ${
                    viewMode === id
                      ? 'bg-blue-500/20 border-blue-400/40 text-blue-200'
                      : 'bg-white/5 border-white/10 text-zinc-300'
                  }`}
                >
                  <Icon className="w-4 h-4" /> {label}
                </button>
              ))}
            </div>
          </section>

          <section className="space-y-2">
            <SectionLabel>More</SectionLabel>
            <NavRow icon={<Download className="w-4 h-4 text-emerald-400" />} label="Downloads" onClick={onOpenDownloads} />
            <NavRow icon={<TicketsPlane className="w-4 h-4 text-blue-400" />} label="Trip Details" onClick={onOpenTripPlan} />
            <NavRow icon={<BookOpen className="w-4 h-4 text-zinc-300" />} label="About" onClick={onOpenAbout} />
          </section>
        </div>

        {/* Footer: branding, links and version */}
        {showFooter && (
          <footer
            className="shrink-0 border-t border-white/10 px-4 pt-3 space-y-2.5"
            style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <a
                  href="https://www.hovavnuriel.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Hovav Nuriel"
                  className="inline-flex"
                  style={{ WebkitTapHighlightColor: 'transparent' }}
                >
                  <HNMark size={24} />
                </a>
                <a
                  href="https://www.linkedin.com/in/hovav"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Hovav Nuriel on LinkedIn"
                  className="w-8 h-8 inline-flex items-center justify-center rounded-full text-zinc-400"
                  style={{ WebkitTapHighlightColor: 'transparent' }}
                >
                  <LinkedInIcon size={16} />
                </a>
              </div>
              <a
                href="https://www.hovavnuriel.com/contact"
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 h-8 inline-flex items-center gap-1.5 rounded-full text-[12px] font-medium text-zinc-400"
                style={{ WebkitTapHighlightColor: 'transparent' }}
              >
                <Mail className="w-3.5 h-3.5" /> Contact
              </a>
            </div>
            <p className="text-center text-[11px] font-medium tracking-wide text-zinc-500 tabular-nums">
              Flight Pack {__APP_VERSION__}
            </p>
          </footer>
        )}
      </aside>
    </div>
  );
};
