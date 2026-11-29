import React, { useEffect, useState } from 'react';
import { BookOpen, ChevronDown, Download, Plane, Smartphone, TicketsPlane, Tv } from 'lucide-react';
import { MenuDrawer } from './components/MenuDrawer';
import { AboutModal } from './components/AboutModal';
import { CatalogPickerSheet } from './components/CatalogPickerSheet';
import { ChecklistModal } from './components/ChecklistModal';
import { IPhoneFrame } from './components/IPhoneFrame';
import { LiveInFlightView } from './components/LiveInFlightView';
import { PlanTravelSheet } from './components/PlanTravelSheet';
import { PlayerPreviewModal } from './components/PlayerPreviewModal';
import { QueueView } from './components/QueueView';
import { getMediaById } from './data/catalog';
import { DEFAULT_TRAVELERS, DEFAULT_TRIP, ITINERARY_PRESETS, TELEMETRY_MILESTONES } from './data/defaultTrip';
import { MediaItem, QueueItem, Traveler, TripDetails, TripPhase } from './types/flightPack';
import { buildQueuesForTraveler, dedupeQueues } from './utils/queueGenerator';
import { TravelerAvatar } from './components/TravelerAvatar';
import { FaviconMark, HNMark, LinkedInIcon } from './components/BrandMarks';
import { useDownloads } from './utils/useDownloads';

const VIEW_MODES = [
  { id: 'queues', label: 'Pre-Trip', Icon: Tv },
  { id: 'in-flight', label: 'On-Trip', Icon: Plane },
] as const;

/** True at the Tailwind `sm` breakpoint and above (i.e. not a phone-sized viewport). */
const useIsDesktop = (): boolean => {
  const query = '(min-width: 640px)';
  const [matches, setMatches] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(query).matches : true
  );
  useEffect(() => {
    if (!window.matchMedia) return;
    const mql = window.matchMedia(query);
    const onChange = () => setMatches(mql.matches);
    onChange();
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);
  return matches;
};

export const App: React.FC = () => {
  const isDesktop = useIsDesktop();
  const [showMobileMenu, setShowMobileMenu] = useState<boolean>(false);
  const [trip, setTrip] = useState<TripDetails>(DEFAULT_TRIP);
  // A title is scheduled at most once per traveler per trip, even for legacy/authored queues.
  const [travelers, setTravelers] = useState<Traveler[]>(() =>
    DEFAULT_TRAVELERS.map((t) => ({ ...t, queues: dedupeQueues(t.queues) }))
  );
  const [activeTravelerId, setActiveTravelerId] = useState<string>('hovav');
  const [activePhase, setActivePhase] = useState<TripPhase>('departure');

  const [viewMode, setViewMode] = useState<'queues' | 'in-flight'>('queues');
  const [milestoneIdx, setMilestoneIdx] = useState<number>(1);
  const [frameEnabled, setFrameEnabled] = useState<boolean>(true);

  const [showPlanSheet, setShowPlanSheet] = useState<boolean>(false);
  const [planSheetAddTraveler, setPlanSheetAddTraveler] = useState<boolean>(false);
  const [showAbout, setShowAbout] = useState<boolean>(false);

  const openPlanSheet = (intent?: 'add') => {
    setPlanSheetAddTraveler(intent === 'add');
    setShowPlanSheet(true);
  };
  const [showChecklistModal, setShowChecklistModal] = useState<boolean>(false);

  /** Switching mode always dismisses any open layer (Downloads, About, Trip Details, picker, menu). */
  const goToView = (mode: 'queues' | 'in-flight') => {
    setShowChecklistModal(false);
    setShowAbout(false);
    setShowPlanSheet(false);
    setPickerState({ open: false });
    setShowMobileMenu(false);
    setViewMode(mode);
  };
  const [pickerState, setPickerState] = useState<{ open: boolean; swapInstanceId?: string }>({
    open: false,
  });
  const [playerState, setPlayerState] = useState<{
    travelerId: string;
    item: QueueItem;
    media: MediaItem;
  } | null>(null);

  const enabledTravelers = travelers.filter((t) => t.enabled);
  const currentTraveler =
    enabledTravelers.find((t) => t.id === activeTravelerId) ?? enabledTravelers[0];

  const handleSavePlan = (
    updatedTrip: TripDetails,
    updatedTravelers: Traveler[],
    regenerateAll: boolean
  ) => {
    setTrip(updatedTrip);
    const nextTravelers = regenerateAll
      ? updatedTravelers.map((t, idx) => ({
          ...t,
          queues: buildQueuesForTraveler(t.id, t.ageGroup, updatedTrip.windows, idx, {
            origin: updatedTrip.origin,
            destination: updatedTrip.destination,
          }),
        }))
      : updatedTravelers.map((t) => ({ ...t, queues: dedupeQueues(t.queues) }));

    setTravelers(nextTravelers);

    const stillEnabled = nextTravelers.find((t) => t.id === activeTravelerId && t.enabled);
    if (!stillEnabled) {
      const firstEnabled = nextTravelers.find((t) => t.enabled);
      if (firstEnabled) setActiveTravelerId(firstEnabled.id);
    }
  };

  // Desktop route selector: switch to a preset route and rebuild every traveler's queues for it.
  const handleSelectPreset = (presetId: string) => {
    const preset = ITINERARY_PRESETS.find((p) => p.id === presetId);
    if (!preset || preset.trip.flightNumber === trip.flightNumber) return;
    handleSavePlan(preset.trip, travelers, true);
  };

  const setDownloaded = (travelerId: string, phase: TripPhase, instanceId: string, value: boolean) => {
    setTravelers((prev) =>
      prev.map((t) => {
        if (t.id !== travelerId) return t;
        return {
          ...t,
          queues: {
            ...t.queues,
            [phase]: t.queues[phase].map((q) =>
              q.instanceId === instanceId ? { ...q, downloaded: value } : q
            ),
          },
        };
      })
    );
  };

  // Simulated downloads with per-title progress (ring); finished items flip to downloaded.
  const downloads = useDownloads((t) => setDownloaded(t.travelerId, t.phase, t.instanceId, true));

  /** Instant toggle used by "Mark downloaded / not downloaded" and by tapping a finished title. */
  const handleToggleDownloaded = (travelerId: string, phase: TripPhase, instanceId: string) => {
    downloads.cancel(instanceId);
    setTravelers((prev) =>
      prev.map((t) => {
        if (t.id !== travelerId) return t;
        return {
          ...t,
          queues: {
            ...t.queues,
            [phase]: t.queues[phase].map((q) =>
              q.instanceId === instanceId ? { ...q, downloaded: !q.downloaded } : q
            ),
          },
        };
      })
    );
  };

  const handleMovePhase = (instanceId: string, targetPhase: TripPhase) => {
    if (!currentTraveler) return;
    setTravelers((prev) =>
      prev.map((t) => {
        if (t.id !== currentTraveler.id) return t;
        const moving = t.queues[activePhase].find((q) => q.instanceId === instanceId);
        if (!moving) return t;
        return {
          ...t,
          queues: {
            ...t.queues,
            [activePhase]: t.queues[activePhase].filter((q) => q.instanceId !== instanceId),
            [targetPhase]: [...t.queues[targetPhase], moving],
          },
        };
      })
    );
  };

  // Moves a title to `toIndex` (final position) inside the active traveler's active phase queue.
  const handleReorder = (instanceId: string, toIndex: number) => {
    if (!currentTraveler) return;
    setTravelers((prev) =>
      prev.map((t) => {
        if (t.id !== currentTraveler.id) return t;
        const list = [...t.queues[activePhase]];
        const from = list.findIndex((q) => q.instanceId === instanceId);
        if (from < 0) return t;
        const [moved] = list.splice(from, 1);
        list.splice(Math.max(0, Math.min(list.length, toIndex)), 0, moved);
        return { ...t, queues: { ...t.queues, [activePhase]: list } };
      })
    );
  };

  const handleRemoveItem = (instanceId: string) => {
    if (!currentTraveler) return;
    downloads.cancel(instanceId);
    setTravelers((prev) =>
      prev.map((t) => {
        if (t.id !== currentTraveler.id) return t;
        return {
          ...t,
          queues: {
            ...t.queues,
            [activePhase]: t.queues[activePhase].filter((q) => q.instanceId !== instanceId),
          },
        };
      })
    );
  };

  // Titles already scheduled for the active traveler anywhere in the trip (no duplicates allowed).
  const queuedMediaIds = new Set<string>(
    currentTraveler
      ? (['departure', 'in-flight', 'arrival'] as TripPhase[]).flatMap((p) =>
          currentTraveler.queues[p].map((q) => q.mediaId)
        )
      : []
  );

  const handleSelectCatalogMedia = (media: MediaItem) => {
    if (!currentTraveler) return;
    if (queuedMediaIds.has(media.id)) {
      setPickerState({ open: false });
      return;
    }
    setTravelers((prev) =>
      prev.map((t) => {
        if (t.id !== currentTraveler.id) return t;

        if (pickerState.swapInstanceId) {
          return {
            ...t,
            queues: {
              ...t.queues,
              [activePhase]: t.queues[activePhase].map((q) =>
                q.instanceId === pickerState.swapInstanceId
                  ? { ...q, mediaId: media.id, watchedMinutes: undefined }
                  : q
              ),
            },
          };
        }

        const newItem: QueueItem = {
          instanceId: `${t.id}-${activePhase}-${media.id}-${Date.now()}`,
          mediaId: media.id,
          downloaded: false,
        };

        return {
          ...t,
          queues: {
            ...t.queues,
            [activePhase]: [...t.queues[activePhase], newItem],
          },
        };
      })
    );
    setPickerState({ open: false });
  };

  const handleUpdateProgress = (watchedMinutes: number) => {
    if (!playerState) return;
    const { travelerId, item } = playerState;
    setTravelers((prev) =>
      prev.map((t) => {
        if (t.id !== travelerId) return t;
        const updatedQueues = { ...t.queues };
        (['departure', 'in-flight', 'arrival'] as TripPhase[]).forEach((phase) => {
          updatedQueues[phase] = updatedQueues[phase].map((q) =>
            q.instanceId === item.instanceId ? { ...q, watchedMinutes } : q
          );
        });
        return { ...t, queues: updatedQueues };
      })
    );
  };

  const clockTime =
    viewMode === 'in-flight' ? TELEMETRY_MILESTONES[milestoneIdx]?.clockTime ?? '13:41' : '9:41';

  return (
    <div className="min-h-dvh w-full bg-[#050507] text-white flex flex-col items-center justify-center sm:py-5 sm:px-4 relative overflow-hidden">
      {/* Subtle Ambient Background Glow (Desktop) */}
      <div className="hidden sm:block fixed inset-0 pointer-events-none">
        <div className="absolute -top-32 left-1/4 w-[520px] h-[520px] rounded-full bg-blue-600/10 blur-[130px]" />
        <div className="absolute -bottom-32 right-1/4 w-[480px] h-[480px] rounded-full bg-rose-600/10 blur-[130px]" />
      </div>

      {/* Desktop app bar — 3 zones: brand + route · primary modes · travelers + Trip Details + About.
          Desktop chrome only (hidden on mobile); hover: styles here only apply on hover-capable devices. */}
      <header className="hidden sm:grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 w-full max-w-6xl h-10 mb-3 px-4 relative z-10 whitespace-nowrap">
        {/* Left: brand + active route/trip selector */}
        <div className="flex items-center gap-3 min-w-0 w-full justify-self-start">
          <div className="flex items-center gap-2 shrink-0">
            <FaviconMark className="w-[22px] h-[22px]" />
            <span className="text-[15px] leading-[22px] font-semibold tracking-tight text-zinc-100">Flight Pack</span>
          </div>
          <label className="relative min-w-0 flex-1 max-w-[210px]">
            <span className="sr-only">Active route</span>
            <select
              value={ITINERARY_PRESETS.find((p) => p.trip.flightNumber === trip.flightNumber)?.id ?? 'custom'}
              onChange={(e) => handleSelectPreset(e.target.value)}
              className="h-7 w-full min-w-0 truncate appearance-none cursor-pointer rounded-full bg-white/5 border border-white/10 pl-3 pr-7 text-[11.5px] font-medium text-zinc-200 hover:bg-white/10 transition-colors focus:outline-none focus:border-blue-400/60"
            >
              {!ITINERARY_PRESETS.some((p) => p.trip.flightNumber === trip.flightNumber) && (
                <option value="custom">
                  {trip.origin} → {trip.destination} · {trip.flightNumber}
                </option>
              )}
              {ITINERARY_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-zinc-400" />
          </label>
        </div>

        {/* Center: segmented primary navigation */}
        <nav aria-label="Primary" className="relative z-10 flex items-center p-0.5 h-8 rounded-full bg-white/5 border border-white/10 justify-self-center">
          {VIEW_MODES.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => goToView(id)}
              aria-pressed={viewMode === id && !showChecklistModal}
              className={`px-2.5 lg:px-3.5 h-7 rounded-full text-[11.5px] font-medium flex items-center gap-1.5 transition-colors ${
                viewMode === id && !showChecklistModal
                  ? 'bg-blue-500/25 text-blue-100'
                  : 'text-zinc-400 hover:text-white hover:bg-white/10'
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> <span className="hidden lg:inline">{label}</span><span className="sr-only lg:hidden">{label}</span>
            </button>
          ))}
          <button
            type="button"
            onClick={() => setShowChecklistModal(true)}
            aria-pressed={showChecklistModal}
            className={`px-2.5 lg:px-3.5 h-7 rounded-full text-[11.5px] font-medium flex items-center gap-1.5 transition-colors ${
              showChecklistModal ? 'bg-blue-500/25 text-blue-100' : 'text-zinc-400 hover:text-white hover:bg-white/10'
            }`}
          >
            <Download className="w-3.5 h-3.5" /> <span className="hidden lg:inline">Downloads</span><span className="sr-only lg:hidden">Downloads</span>
          </button>
        </nav>

        {/* Right: traveler switcher + Trip Details + About + frame toggle */}
        <div className="flex items-center gap-2 min-w-0 justify-self-end">
          <div role="group" aria-label="Active traveler" className="flex items-center gap-1">
            {enabledTravelers.map((t) => {
              const isActive = t.id === currentTraveler?.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTravelerId(t.id)}
                  aria-pressed={isActive}
                  aria-label={t.name}
                  title={t.name}
                  className={`shrink-0 rounded-full p-0.5 border transition-opacity ${
                    isActive ? 'border-white' : 'border-transparent opacity-60 hover:opacity-100'
                  }`}
                >
                  <TravelerAvatar traveler={t} size="md" />
                </button>
              );
            })}
          </div>
          <span className="hidden md:block w-px h-5 bg-white/10" aria-hidden="true" />
          <button
            type="button"
            onClick={() => openPlanSheet()}
            className="px-2.5 xl:px-3 h-7 shrink-0 rounded-full text-[11.5px] font-medium bg-white/5 border border-white/10 text-zinc-200 flex items-center gap-1.5 transition-colors hover:text-white hover:bg-white/10"
          >
            <TicketsPlane className="w-3.5 h-3.5" /> <span className="hidden xl:inline">Trip Details</span><span className="sr-only xl:hidden">Trip Details</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAbout(true)}
            className="px-2.5 xl:px-3 h-7 shrink-0 rounded-full text-[11.5px] font-medium bg-white/5 border border-white/10 text-zinc-200 flex items-center gap-1.5 transition-colors hover:text-white hover:bg-white/10"
          >
            <BookOpen className="w-3.5 h-3.5" /> <span className="hidden xl:inline">About</span><span className="sr-only xl:hidden">About</span>
          </button>
          <button
            type="button"
            onClick={() => setFrameEnabled((f) => !f)}
            className="hidden md:flex w-7 h-7 items-center justify-center rounded-full bg-white/5 border border-white/10 text-zinc-400 transition-colors hover:text-white hover:bg-white/10"
            title={frameEnabled ? 'Switch to expanded view' : 'Switch to iPhone frame'}
            aria-label="Toggle iPhone frame"
          >
            <Smartphone className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Main iOS Frame */}
      <IPhoneFrame
        clockTime={clockTime}
        airplaneMode={viewMode === 'in-flight'}
        frameEnabled={frameEnabled}
        showStatusBar={isDesktop}
      >
        {viewMode === 'queues' ? (
          <QueueView
            trip={trip}
            travelers={travelers}
            activeTravelerId={currentTraveler?.id ?? 'hovav'}
            activePhase={activePhase}
            onSelectPhase={setActivePhase}
            onOpenCatalogPicker={(swapInstanceId) =>
              setPickerState({ open: true, swapInstanceId })
            }
            onPlayItem={(item, media) => {
              if (!currentTraveler) return;
              setPlayerState({ travelerId: currentTraveler.id, item, media });
            }}
            onToggleDownloaded={(instanceId) => {
              if (!currentTraveler) return;
              handleToggleDownloaded(currentTraveler.id, activePhase, instanceId);
            }}
            downloadProgress={downloads.progress}
            onStartDownload={downloads.start}
            onCancelDownload={downloads.cancel}
            onMovePhase={handleMovePhase}
            onRemoveItem={handleRemoveItem}
            onReorder={handleReorder}
            onOpenMenu={() => setShowMobileMenu(true)}
          />
        ) : (
          <LiveInFlightView
            trip={trip}
            travelers={travelers}
            activeTravelerId={currentTraveler?.id ?? activeTravelerId}
            onSelectTraveler={setActiveTravelerId}
            activeMilestoneIdx={milestoneIdx}
            onChangeMilestone={setMilestoneIdx}
            onBackToQueues={() => goToView('queues')}
            onOpenMenu={() => setShowMobileMenu(true)}
            onPlayItem={(travelerId, item, media) =>
              setPlayerState({ travelerId, item, media })
            }
          />
        )}

        {/* Overlays inside the iPhone screen */}
        {/* Always mounted so it can animate out; it unmounts itself after the slide-out */}
        {(
          <MenuDrawer
            open={showMobileMenu}
            showFooter={!isDesktop}
            travelers={travelers}
            activeTravelerId={currentTraveler?.id ?? activeTravelerId}
            viewMode={viewMode}
            onSelectTraveler={(id) => {
              setActiveTravelerId(id);
              setShowMobileMenu(false);
            }}
            onSelectView={goToView}
            onOpenDownloads={() => {
              setShowMobileMenu(false);
              setShowChecklistModal(true);
            }}
            onOpenTripPlan={() => {
              setShowMobileMenu(false);
              openPlanSheet();
            }}
            onAddTraveler={() => {
              setShowMobileMenu(false);
              openPlanSheet('add');
            }}
            onOpenAbout={() => {
              setShowMobileMenu(false);
              setShowAbout(true);
            }}
            onClose={() => setShowMobileMenu(false)}
          />
        )}

        {showPlanSheet && (
          <PlanTravelSheet
            trip={trip}
            travelers={travelers}
            initialAddTraveler={planSheetAddTraveler}
            onClose={() => setShowPlanSheet(false)}
            onSavePlan={handleSavePlan}
          />
        )}

        {showAbout && <AboutModal onClose={() => setShowAbout(false)} />}

        {pickerState.open && currentTraveler && (
          <CatalogPickerSheet
            phase={activePhase}
            travelerName={currentTraveler.name}
            travelerAgeGroup={currentTraveler.ageGroup}
            isSwap={Boolean(pickerState.swapInstanceId)}
            queuedMediaIds={queuedMediaIds}
            onSelectMedia={handleSelectCatalogMedia}
            onClose={() => setPickerState({ open: false })}
          />
        )}

        {showChecklistModal && (
          <ChecklistModal
            trip={trip}
            travelers={travelers}
            activeTravelerId={currentTraveler?.id ?? activeTravelerId}
            downloadProgress={downloads.progress}
            onStartDownload={downloads.start}
            onCancelDownload={downloads.cancel}
            onToggleDownloaded={handleToggleDownloaded}
            onClose={() => setShowChecklistModal(false)}
          />
        )}

        {playerState && (
          <PlayerPreviewModal
            media={getMediaById(playerState.item.mediaId) ?? playerState.media}
            queueItem={playerState.item}
            travelerName={
              travelers.find((t) => t.id === playerState.travelerId)?.name ?? 'Traveler'
            }
            onClose={() => setPlayerState(null)}
            onUpdateProgress={handleUpdateProgress}
          />
        )}
      </IPhoneFrame>
    {/* Bottom-left version badge */}
<div className="hidden sm:flex fixed bottom-4 left-5 z-50 pointer-events-none select-none items-center px-2.5 py-1 rounded-md bg-white/[0.04] border border-white/10 text-[11px] font-mono text-zinc-400">
  {__APP_VERSION__}
</div>

{/* Bottom-right floating links pill (desktop only; hover: styles apply on hover-capable devices) */}
<div className="hidden sm:flex fixed bottom-4 right-5 z-50 items-center gap-3 px-3.5 py-1.5 rounded-full bg-zinc-900/90 backdrop-blur-md border border-white/10 shadow-lg text-xs text-zinc-300">
  <a
    href="https://www.hovavnuriel.com"
    target="_blank"
    rel="noopener noreferrer"
    className="flex items-center gap-2 text-zinc-200 transition-colors hover:text-white"
  >
    <HNMark size={20} />
    <span className="font-medium">Hovav Nuriel</span>
  </a>

  <span className="text-white/15">|</span>

  <a
    href="https://www.hovavnuriel.com/thoughts/flight-pack-rethinking-travel-day-streaming"
    target="_blank"
    rel="noopener noreferrer"
    className="text-zinc-300 transition-colors hover:text-white"
  >
    Article
  </a>

  <span className="text-white/15">|</span>

  <a
    href="https://www.linkedin.com/in/hovav"
    target="_blank"
    rel="noopener noreferrer"
    aria-label="LinkedIn"
    className="text-zinc-300 transition-colors flex items-center hover:text-white"
  >
    <LinkedInIcon size={14} />
  </a>
</div>
    
    </div>
  );
};

export default App;
