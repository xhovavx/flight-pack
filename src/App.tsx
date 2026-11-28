import React, { useEffect, useState } from 'react';
import { BookOpen, Plane, Smartphone, TicketsPlane, Tv } from 'lucide-react';
import { MenuDrawer } from './components/MenuDrawer';
import { CaseStudyModal } from './components/CaseStudyModal';
import { CatalogPickerSheet } from './components/CatalogPickerSheet';
import { ChecklistModal } from './components/ChecklistModal';
import { IPhoneFrame } from './components/IPhoneFrame';
import { LiveInFlightView } from './components/LiveInFlightView';
import { PlanTravelSheet } from './components/PlanTravelSheet';
import { PlayerPreviewModal } from './components/PlayerPreviewModal';
import { QueueView } from './components/QueueView';
import { getMediaById } from './data/catalog';
import { DEFAULT_TRAVELERS, DEFAULT_TRIP, TELEMETRY_MILESTONES } from './data/defaultTrip';
import { MediaItem, QueueItem, Traveler, TripDetails, TripPhase } from './types/flightPack';
import { buildQueuesForTraveler } from './utils/queueGenerator';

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
  const [travelers, setTravelers] = useState<Traveler[]>(DEFAULT_TRAVELERS);
  const [activeTravelerId, setActiveTravelerId] = useState<string>('hovav');
  const [activePhase, setActivePhase] = useState<TripPhase>('departure');

  const [viewMode, setViewMode] = useState<'queues' | 'in-flight'>('queues');
  const [milestoneIdx, setMilestoneIdx] = useState<number>(1);
  const [frameEnabled, setFrameEnabled] = useState<boolean>(true);

  const [showPlanSheet, setShowPlanSheet] = useState<boolean>(false);
  const [planSheetAddTraveler, setPlanSheetAddTraveler] = useState<boolean>(false);
  const [showCaseStudy, setShowCaseStudy] = useState<boolean>(false);

  const openPlanSheet = (intent?: 'add') => {
    setPlanSheetAddTraveler(intent === 'add');
    setShowPlanSheet(true);
  };
  const [showChecklistModal, setShowChecklistModal] = useState<boolean>(false);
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
      : updatedTravelers;

    setTravelers(nextTravelers);

    const stillEnabled = nextTravelers.find((t) => t.id === activeTravelerId && t.enabled);
    if (!stillEnabled) {
      const firstEnabled = nextTravelers.find((t) => t.enabled);
      if (firstEnabled) setActiveTravelerId(firstEnabled.id);
    }
  };

  const handleToggleDownloaded = (travelerId: string, phase: TripPhase, instanceId: string) => {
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

  const handleDownloadAllPhase = () => {
    if (!currentTraveler) return;
    setTravelers((prev) =>
      prev.map((t) => {
        if (t.id !== currentTraveler.id) return t;
        return {
          ...t,
          queues: {
            ...t.queues,
            [activePhase]: t.queues[activePhase].map((q) => ({ ...q, downloaded: true })),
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

  const handleRemoveItem = (instanceId: string) => {
    if (!currentTraveler) return;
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

  const handleSelectCatalogMedia = (media: MediaItem) => {
    if (!currentTraveler) return;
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

      {/* Desktop Presentation Controls (Hidden on mobile) */}
      <div className="hidden sm:flex items-center justify-between w-full max-w-4xl mb-3 px-4 relative z-10">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#e50914]" />
          <span className="text-[12.5px] font-semibold tracking-tight text-zinc-200">
            Flight Pack
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <div
            role="group"
            aria-label="View mode"
            className="flex items-center p-0.5 rounded-full bg-white/5 border border-white/10"
          >
            {VIEW_MODES.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setViewMode(id)}
                aria-pressed={viewMode === id}
                className={`px-2.5 h-5 rounded-full text-[10.5px] font-medium transition-colors flex items-center gap-1 ${
                  viewMode === id
                    ? 'bg-blue-500/25 text-blue-200'
                    : 'text-zinc-400 '
                }`}
              >
                <Icon className="w-3 h-3" /> {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowCaseStudy(true)}
            className="px-2.5 h-6 rounded-full text-[10.5px] font-medium bg-white/5 border border-white/10 text-zinc-300 transition-colors flex items-center gap-1"
          >
            <BookOpen className="w-3 h-3" /> Case Study
          </button>

          <button
            type="button"
            onClick={() => openPlanSheet()}
            className="px-2.5 h-6 rounded-full text-[10.5px] font-medium bg-white/5 border border-white/10 text-zinc-300 transition-colors flex items-center gap-1"
          >
            <TicketsPlane className="w-3 h-3" /> Trip Plan
          </button>

          <button
            type="button"
            onClick={() => setFrameEnabled((f) => !f)}
            className="w-6 h-6 flex items-center justify-center rounded-full bg-white/5 border border-white/10 text-zinc-400 transition-colors"
            title={frameEnabled ? 'Switch to expanded view' : 'Switch to iPhone frame'}
            aria-label="Toggle iPhone frame"
          >
            <Smartphone className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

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
            onDownloadAllPhase={handleDownloadAllPhase}
            onMovePhase={handleMovePhase}
            onRemoveItem={handleRemoveItem}
            onOpenMenu={() => setShowMobileMenu(true)}
          />
        ) : (
          <LiveInFlightView
            trip={trip}
            travelers={travelers}
            activeMilestoneIdx={milestoneIdx}
            onChangeMilestone={setMilestoneIdx}
            onBackToQueues={() => setViewMode('queues')}
            onOpenMenu={() => setShowMobileMenu(true)}
            onPlayItem={(travelerId, item, media) =>
              setPlayerState({ travelerId, item, media })
            }
          />
        )}

        {/* Overlays inside the iPhone screen */}
        {showMobileMenu && (
          <MenuDrawer
            travelers={travelers}
            activeTravelerId={currentTraveler?.id ?? activeTravelerId}
            viewMode={viewMode}
            onSelectTraveler={(id) => {
              setActiveTravelerId(id);
              setShowMobileMenu(false);
            }}
            onSelectView={(mode) => {
              setViewMode(mode);
              setShowMobileMenu(false);
            }}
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
            onOpenCaseStudy={() => {
              setShowMobileMenu(false);
              setShowCaseStudy(true);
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

        {showCaseStudy && <CaseStudyModal onClose={() => setShowCaseStudy(false)} />}

        {pickerState.open && currentTraveler && (
          <CatalogPickerSheet
            phase={activePhase}
            travelerName={currentTraveler.name}
            travelerAgeGroup={currentTraveler.ageGroup}
            isSwap={Boolean(pickerState.swapInstanceId)}
            onSelectMedia={handleSelectCatalogMedia}
            onClose={() => setPickerState({ open: false })}
          />
        )}

        {showChecklistModal && (
          <ChecklistModal
            trip={trip}
            travelers={travelers}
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

{/* Bottom-right floating links pill */}
<div className="hidden sm:flex fixed bottom-4 right-5 z-50 items-center gap-3 px-3.5 py-1.5 rounded-full bg-zinc-900/90 backdrop-blur-md border border-white/10 shadow-lg text-xs text-zinc-300">
  <a
    href="https://www.hovavnuriel.com"
    target="_blank"
    rel="noopener noreferrer"
    className="flex items-center gap-2 text-zinc-200 transition-colors"
  >
    <span className="w-5 h-5 rounded-full bg-white text-black font-bold text-[10px] flex items-center justify-center">
      HN
    </span>
    <span className="font-medium">Hovav Nuriel</span>
  </a>

  <span className="text-white/15">|</span>

  <a
    href="https://www.hovavnuriel.com/thoughts/flight-pack-rethinking-travel-day-streaming"
    target="_blank"
    rel="noopener noreferrer"
    className="text-zinc-300 transition-colors"
  >
    Article
  </a>

  <span className="text-white/15">|</span>

  <a
    href="https://www.linkedin.com/in/hovav"
    target="_blank"
    rel="noopener noreferrer"
    aria-label="LinkedIn"
    className="text-zinc-300 transition-colors flex items-center"
  >
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M19 3A2 2 0 0 1 21 5V19A2 2 0 0 1 19 21H5A2 2 0 0 1 3 19V5A2 2 0 0 1 5 3H19M18.5 18.5V13.2A3.26 3.26 0 0 0 15.24 9.94C14.39 9.94 13.4 10.46 12.92 11.24V10.13H10.13V18.5H12.92V13.57C12.92 12.8 13.54 12.17 14.31 12.17A1.4 1.4 0 0 1 15.71 13.57V18.5H18.5M6.88 8.56A1.68 1.68 0 0 0 8.56 6.88C8.56 5.95 7.81 5.19 6.88 5.19A1.69 1.69 0 0 0 5.19 6.88C5.19 7.81 5.95 8.56 6.88 8.56M8.27 18.5V10.13H5.5V18.5H8.27Z" />
    </svg>
  </a>
</div>
    
    </div>
  );
};

export default App;
