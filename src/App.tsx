import React, { useState } from 'react';
import { FileDown, Plane, SlidersHorizontal, Smartphone, Tv } from 'lucide-react';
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

export const App: React.FC = () => {
  const [trip, setTrip] = useState<TripDetails>(DEFAULT_TRIP);
  const [travelers, setTravelers] = useState<Traveler[]>(DEFAULT_TRAVELERS);
  const [activeTravelerId, setActiveTravelerId] = useState<string>('hovav');
  const [activePhase, setActivePhase] = useState<TripPhase>('departure');

  const [viewMode, setViewMode] = useState<'queues' | 'in-flight'>('queues');
  const [milestoneIdx, setMilestoneIdx] = useState<number>(1);
  const [frameEnabled, setFrameEnabled] = useState<boolean>(true);

  const [showPlanSheet, setShowPlanSheet] = useState<boolean>(false);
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
          queues: buildQueuesForTraveler(t.id, t.ageGroup, updatedTrip.windows, idx),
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
      <div className="hidden sm:flex items-center justify-between w-full max-w-[393px] mb-3 px-1 relative z-10">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#e50914]" />
          <span className="text-[12.5px] font-semibold tracking-tight text-zinc-200">
            Flight Pack
          </span>
          <span className="text-[11px] text-zinc-500">Travel Mode</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setViewMode(viewMode === 'queues' ? 'in-flight' : 'queues')}
            className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors flex items-center gap-1 ${
              viewMode === 'in-flight'
                ? 'bg-blue-500/20 border-blue-400/40 text-blue-300'
                : 'bg-white/5 border-white/10 text-zinc-300 hover:text-white'
            }`}
          >
            {viewMode === 'in-flight' ? (
              <>
                <Tv className="w-3 h-3" /> Queues
              </>
            ) : (
              <>
                <Plane className="w-3 h-3" /> In-Flight
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowPlanSheet(true)}
            className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-white/5 border border-white/10 text-zinc-300 hover:text-white transition-colors flex items-center gap-1"
          >
            <SlidersHorizontal className="w-3 h-3" /> Plan
          </button>

          <button
            type="button"
            onClick={() => setShowChecklistModal(true)}
            className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-white/5 border border-white/10 text-zinc-300 hover:text-white transition-colors flex items-center gap-1"
            title="Download Pre-Flight Checklist PDF"
          >
            <FileDown className="w-3 h-3" /> PDF
          </button>

          <button
            type="button"
            onClick={() => setFrameEnabled((f) => !f)}
            className="p-1.5 rounded-full bg-white/5 border border-white/10 text-zinc-400 hover:text-white transition-colors"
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
      >
        {viewMode === 'queues' ? (
          <QueueView
            trip={trip}
            travelers={travelers}
            activeTravelerId={currentTraveler?.id ?? 'hovav'}
            activePhase={activePhase}
            onSelectTraveler={setActiveTravelerId}
            onSelectPhase={setActivePhase}
            onOpenPlanTravel={() => setShowPlanSheet(true)}
            onOpenInFlightMode={() => setViewMode('in-flight')}
            onOpenCatalogPicker={(swapInstanceId) =>
              setPickerState({ open: true, swapInstanceId })
            }
            onOpenChecklistModal={() => setShowChecklistModal(true)}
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
          />
        ) : (
          <LiveInFlightView
            trip={trip}
            travelers={travelers}
            activeMilestoneIdx={milestoneIdx}
            onChangeMilestone={setMilestoneIdx}
            onBackToQueues={() => setViewMode('queues')}
            onPlayItem={(travelerId, item, media) =>
              setPlayerState({ travelerId, item, media })
            }
          />
        )}

        {/* Overlays inside the iPhone screen */}
        {showPlanSheet && (
          <PlanTravelSheet
            trip={trip}
            travelers={travelers}
            onClose={() => setShowPlanSheet(false)}
            onSavePlan={handleSavePlan}
          />
        )}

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
    </div>
  );
};

export default App;
