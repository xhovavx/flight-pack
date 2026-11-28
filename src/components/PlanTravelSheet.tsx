import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Clock,
  Minus,
  Plane,
  Plus,
  ScanLine,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { ITINERARY_PRESETS } from '../data/defaultTrip';
import { AgeGroup, Traveler, TripDetails, TripPhase } from '../types/flightPack';
import { getInitials, getTravelerRoleLabel } from '../utils/avatar';
import { AvatarModal } from './AvatarModal';
import { buildQueuesForTraveler, parseItineraryText } from '../utils/queueGenerator';
import { formatFlightLabel, formatHours, minutesToWindowHours, parseDurationMinutes } from '../utils/duration';
import { TravelerAvatar } from './TravelerAvatar';

interface PlanTravelSheetProps {
  trip: TripDetails;
  travelers: Traveler[];
  /** Open straight into the add-traveler form and scroll to it. */
  initialAddTraveler?: boolean;
  onClose: () => void;
  onSavePlan: (updatedTrip: TripDetails, updatedTravelers: Traveler[], regenerateAll: boolean) => void;
}

const AVATAR_PALETTES = [
  { bg: 'from-violet-500 to-purple-700', accent: '#a78bfa' },
  { bg: 'from-cyan-500 to-blue-600', accent: '#22d3ee' },
  { bg: 'from-amber-500 to-orange-600', accent: '#fbbf24' },
];

export const PlanTravelSheet: React.FC<PlanTravelSheetProps> = ({
  trip,
  travelers,
  initialAddTraveler = false,
  onClose,
  onSavePlan,
}) => {
  const [draftTrip, setDraftTrip] = useState<TripDetails>(trip);
  const [draftTravelers, setDraftTravelers] = useState<Traveler[]>(travelers);
  const [regenerateAll, setRegenerateAll] = useState(false);
  const [scanMessage, setScanMessage] = useState<string | null>(null);

  const [addingTraveler, setAddingTraveler] = useState(initialAddTraveler);
  const [newName, setNewName] = useState('');
  const [newAgeGroup, setNewAgeGroup] = useState<AgeGroup>('adult');
  const [newPhoto, setNewPhoto] = useState<string | undefined>(undefined);
  const [avatarModalId, setAvatarModalId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const travelersSectionRef = useRef<HTMLElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!initialAddTraveler) return;
    travelersSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    nameInputRef.current?.focus({ preventScroll: true });
  }, [initialAddTraveler]);

  // Photo picker for the new-traveler form only; existing travelers use AvatarModal.
  const handleNewPhotoSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setNewPhoto(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const updateTraveler = (id: string, patch: (t: Traveler) => Traveler) =>
    setDraftTravelers((prev) => prev.map((t) => (t.id === id ? patch(t) : t)));

  const handleChangeAgeGroup = (id: string, ageGroup: AgeGroup) =>
    updateTraveler(id, (t) =>
      // The owner must stay an adult.
      t.isOwner && ageGroup === 'kid' ? t : { ...t, ageGroup, isOwner: ageGroup === 'kid' ? false : t.isOwner }
    );

  // Single-owner rule: ownership moves to this adult and is removed from everyone else.
  const handleMakeOwner = (id: string) =>
    setDraftTravelers((prev) =>
      prev.map((t) => ({ ...t, isOwner: t.id === id && t.ageGroup === 'adult' ? true : false }))
    );

  const cancelAddTraveler = () => {
    setNewName('');
    setNewAgeGroup('adult');
    setNewPhoto(undefined);
    setAddingTraveler(false);
  };

  const totalHours =
    draftTrip.windows.departure + draftTrip.windows['in-flight'] + draftTrip.windows.arrival;

  const adjustWindow = (phase: TripPhase, delta: number) => {
    setDraftTrip((prev) => ({
      ...prev,
      windows: {
        ...prev.windows,
        [phase]: Math.min(12, Math.max(1, prev.windows[phase] + delta * 0.5)),
      },
    }));
    setRegenerateAll(true);
  };

  // Changing the flight duration rescales the in-flight window and refreshes queues on save.
  const commitDuration = (raw: string) => {
    const minutes = parseDurationMinutes(raw);
    if (minutes === null || minutes <= 0) {
      setScanMessage('Enter a duration like 5h 30m');
      return;
    }
    const label = formatFlightLabel(minutes);
    if (label === draftTrip.flightDurationLabel) return;
    setDraftTrip((prev) => ({
      ...prev,
      flightDurationLabel: label,
      windows: { ...prev.windows, 'in-flight': minutesToWindowHours(minutes) },
    }));
    setRegenerateAll(true);
    setScanMessage(null);
  };

  const applyPreset = (presetId: string) => {
    const preset = ITINERARY_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setDraftTrip(preset.trip);
    setRegenerateAll(true);
    setScanMessage(`Loaded ${preset.label}`);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = parseItineraryText(text, draftTrip);
      setDraftTrip(parsed);
      setRegenerateAll(true);
      setScanMessage(`Scanned "${file.name}" → ${parsed.origin} to ${parsed.destination}`);
    } catch {
      setScanMessage(`Attached "${file.name}"`);
    }
  };

  const toggleTraveler = (id: string) => {
    const enabledCount = draftTravelers.filter((t) => t.enabled).length;
    setDraftTravelers((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        // Keep at least 1 traveler enabled
        if (t.enabled && enabledCount <= 1) return t;
        return { ...t, enabled: !t.enabled };
      })
    );
  };

  const handleAddTraveler = () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    const palette = AVATAR_PALETTES[draftTravelers.length % AVATAR_PALETTES.length];
    const id = `traveler-${Date.now()}`;
    const initials = getInitials(trimmed);

    const newTraveler: Traveler = {
      id,
      name: trimmed,
      ageGroup: newAgeGroup,
      avatarStyle: {
        bg: palette.bg,
        accent: palette.accent,
        photoUrl: newPhoto,
        initials,
      },
      enabled: true,
      queues: buildQueuesForTraveler(
        id,
        newAgeGroup,
        draftTrip.windows,
        draftTravelers.length,
        { origin: draftTrip.origin, destination: draftTrip.destination }
      ),
    };

    setDraftTravelers((prev) => [...prev, newTraveler]);
    cancelAddTraveler();
  };

  const handleSave = () => {
    onSavePlan(draftTrip, draftTravelers, regenerateAll);
    onClose();
  };

  return (
    <div className="absolute inset-0 z-50 bg-black/95 backdrop-blur-xl flex flex-col animate-sheet-up">
      {/* Header */}
      <div className="px-4 pt-3 pb-3 border-b border-white/10 flex items-center justify-between shrink-0">
        <div>
          <h2 className="text-[17px] font-bold text-white">Plan my Travel</h2>
          <p className="text-[11.5px] text-zinc-400">
            Scan an itinerary or tune your trip windows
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

      {/* Scrollable Body */}
      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 py-4 flex flex-col gap-5">
        {/* Scan / Upload Itinerary (secondary: sits below the selected trip card) */}
        <section className="order-2 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-zinc-400 flex items-center gap-1.5">
              <ScanLine className="w-3 h-3 text-blue-400" />
              Other routes
            </span>
            {scanMessage && (
              <span className="text-[11px] font-medium text-emerald-400">{scanMessage}</span>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.ics,.pdf,.png,.jpg,.jpeg"
            onChange={handleFileUpload}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="self-start py-1 px-2.5 rounded-full bg-white/5 border border-white/10 text-[11px] font-medium text-zinc-300 flex items-center gap-1.5 transition-colors"
          >
            <Upload className="w-3 h-3 text-blue-400" />
            <span>Add pass or confirmation</span>
          </button>

          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {ITINERARY_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.id)}
                className={`px-2.5 py-1.5 rounded-lg border text-left shrink-0 transition-colors ${
                  draftTrip.flightNumber === preset.trip.flightNumber
                    ? 'bg-blue-500/15 border-blue-400/40 text-white'
                    : 'bg-[#151519] border-white/10 text-zinc-300 '
                }`}
              >
                <div className="text-[11px] font-semibold">{preset.label}</div>
                <div className="text-[10px] text-zinc-400">{preset.sublabel}</div>
              </button>
            ))}
          </div>
        </section>

        {/* Flight Card */}
        <section className="order-1 rounded-2xl bg-gradient-to-br from-[#1b2547] to-[#141418] border border-blue-400/40 shadow-[0_0_0_1px_rgba(96,165,250,0.15)] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11.5px] font-semibold text-blue-300 uppercase tracking-wider">
              Selected trip
            </span>
            <span className="text-[11px] font-medium text-zinc-300">
              {draftTrip.flightNumber} · {draftTrip.dateLabel}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <div className="min-w-0">
              <div className="text-[22px] font-bold text-white tracking-tight flex items-center gap-2">
                {draftTrip.origin}
                <Plane className="w-4 h-4 text-blue-300 rotate-45" />
                {draftTrip.destination}
              </div>
              <div className="text-[12.5px] text-zinc-300 truncate">
                {draftTrip.title} · {draftTrip.originCity} → {draftTrip.destinationCity}
              </div>
            </div>
            <span className="shrink-0 ml-2 px-2.5 py-1 rounded-full bg-blue-500/20 text-blue-200 text-[11.5px] font-semibold">
              {draftTrip.flightDurationLabel.replace(' flight', '')}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="block">
              <span className="text-[10.5px] text-zinc-400">Trip Name</span>
              <input
                type="text"
                value={draftTrip.title}
                onChange={(e) => setDraftTrip({ ...draftTrip, title: e.target.value })}
                className="mt-1 w-full rounded-lg bg-black/50 border border-white/10 px-2.5 py-1.5 text-[13px] text-white focus:outline-none focus:border-blue-500"
              />
            </label>
            <label className="block">
              <span className="text-[10.5px] text-zinc-400">Flight #</span>
              <input
                type="text"
                value={draftTrip.flightNumber}
                onChange={(e) => setDraftTrip({ ...draftTrip, flightNumber: e.target.value })}
                className="mt-1 w-full rounded-lg bg-black/50 border border-white/10 px-2.5 py-1.5 text-[13px] text-white focus:outline-none focus:border-blue-500"
              />
            </label>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <label className="block">
              <span className="text-[10.5px] text-zinc-400">Origin</span>
              <input
                type="text"
                maxLength={4}
                value={draftTrip.origin}
                onChange={(e) =>
                  setDraftTrip({ ...draftTrip, origin: e.target.value.toUpperCase() })
                }
                className="mt-1 w-full rounded-lg bg-black/50 border border-white/10 px-2.5 py-1.5 text-[13px] font-semibold text-white uppercase focus:outline-none focus:border-blue-500"
              />
            </label>
            <label className="block">
              <span className="text-[10.5px] text-zinc-400">Destination</span>
              <input
                type="text"
                maxLength={4}
                value={draftTrip.destination}
                onChange={(e) =>
                  setDraftTrip({ ...draftTrip, destination: e.target.value.toUpperCase() })
                }
                className="mt-1 w-full rounded-lg bg-black/50 border border-white/10 px-2.5 py-1.5 text-[13px] font-semibold text-white uppercase focus:outline-none focus:border-blue-500"
              />
            </label>
            <label className="block">
              <span className="text-[10.5px] text-zinc-400">Flight Time</span>
              <input
                type="text"
                key={draftTrip.flightDurationLabel}
                defaultValue={draftTrip.flightDurationLabel.replace(' flight', '')}
                onBlur={(e) => commitDuration(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') e.currentTarget.blur();
                }}
                placeholder="e.g. 5h 30m"
                className="mt-1 w-full rounded-lg bg-black/50 border border-white/10 px-2.5 py-1.5 text-[13px] text-white focus:outline-none focus:border-blue-500"
              />
            </label>
          </div>
        </section>

        {/* Trip Window Hours */}
        <section className="order-3 rounded-2xl bg-[#141418] border border-white/10 p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-semibold text-white flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-blue-400" />
              Trip Window
            </span>
            <span className="text-[11px] text-zinc-400">
              Total {formatHours(totalHours)} (incl. airport time)
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'departure', label: 'Departure' },
                { id: 'in-flight', label: 'In-Flight' },
                { id: 'arrival', label: 'Arrival' },
              ] as { id: TripPhase; label: string }[]
            ).map((phase) => (
              <div
                key={phase.id}
                className="rounded-xl bg-black/45 border border-white/[0.07] p-2.5 text-center"
              >
                <div className="text-[11px] text-zinc-400">{phase.label}</div>
                <div className="mt-1.5 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => adjustWindow(phase.id, -1)}
                    className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center text-white"
                    aria-label={`Decrease ${phase.label} hours`}
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="text-[15px] font-bold text-white tabular-nums w-10 text-center">
                    {formatHours(draftTrip.windows[phase.id])}
                  </span>
                  <button
                    type="button"
                    onClick={() => adjustWindow(phase.id, 1)}
                    className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center text-white"
                    aria-label={`Increase ${phase.label} hours`}
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Who's Traveling */}
        <section ref={travelersSectionRef} className="order-4 space-y-2.5">
          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleNewPhotoSelected}
          />
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-semibold text-white flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-blue-400" />
              Who’s traveling?
            </span>
            <button
              type="button"
              onClick={() => setAddingTraveler((v) => !v)}
              className="text-[11.5px] font-semibold text-blue-400 flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add traveler
            </button>
          </div>

          {addingTraveler && (
            <div className="rounded-xl bg-[#18181f] border border-blue-500/30 p-3 space-y-2.5">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  className="shrink-0 rounded-full"
                  aria-label="Choose profile photo"
                  title="Choose profile photo"
                >
                  <TravelerAvatar
                    size="lg"
                    traveler={{
                      id: 'new',
                      name: newName,
                      ageGroup: newAgeGroup,
                      avatarStyle: {
                        bg: AVATAR_PALETTES[draftTravelers.length % AVATAR_PALETTES.length].bg,
                        accent: '',
                        photoUrl: newPhoto,
                        initials: newName.trim() ? getInitials(newName) : '+',
                      },
                      enabled: true,
                      queues: { departure: [], 'in-flight': [], arrival: [] },
                    }}
                  />
                </button>
                <input
                  ref={nameInputRef}
                  type="text"
                  placeholder="Traveler name (e.g. Sam)"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAddTraveler();
                  }}
                  className="w-full rounded-lg bg-black/50 border border-white/15 px-3 py-2 text-[13px] text-white placeholder:text-zinc-500 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div className="flex items-center justify-between">
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setNewAgeGroup('adult')}
                    className={`px-3 py-1 rounded-full text-[11.5px] font-medium ${
                      newAgeGroup === 'adult'
                        ? 'bg-white text-black'
                        : 'bg-white/10 text-zinc-300'
                    }`}
                  >
                    Adult
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewAgeGroup('kid')}
                    className={`px-3 py-1 rounded-full text-[11.5px] font-medium ${
                      newAgeGroup === 'kid'
                        ? 'bg-emerald-400 text-black'
                        : 'bg-white/10 text-zinc-300'
                    }`}
                  >
                    Kid
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={cancelAddTraveler}
                    className="px-3 py-1.5 rounded-lg bg-white/10 text-[12px] font-semibold text-zinc-300 "
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleAddTraveler}
                    className="px-3 py-1.5 rounded-lg bg-[#3b66f5] text-[12px] font-semibold text-white"
                  >
                    Add
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="space-y-2">
            {draftTravelers.map((traveler) => (
              <button
                key={traveler.id}
                type="button"
                onClick={() => toggleTraveler(traveler.id)}
                className="w-full rounded-xl bg-[#141418] border border-white/10 px-3 py-2.5 flex items-center justify-between transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span
                    role="button"
                    tabIndex={0}
                    title="Change profile photo"
                    aria-label={`Change ${traveler.name}'s profile photo`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setAvatarModalId(traveler.id);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        e.stopPropagation();
                        setAvatarModalId(traveler.id);
                      }
                    }}
                    className="rounded-full cursor-pointer "
                  >
                    <TravelerAvatar traveler={traveler} size="md" />
                  </span>
                  <div className="text-left">
                    <div className="text-[14px] font-semibold text-white">{traveler.name}</div>
                    <div className="text-[11px] text-zinc-400">{getTravelerRoleLabel(traveler)}</div>
                  </div>
                </div>

                <div
                  className={`w-6 h-6 rounded-md flex items-center justify-center transition-colors ${
                    traveler.enabled
                      ? 'bg-[#3b66f5] text-white'
                      : 'bg-white/10 text-transparent border border-white/20'
                  }`}
                >
                  <Check className="w-4 h-4" strokeWidth={2.5} />
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Footer CTA */}
      <div className="p-4 border-t border-white/10 bg-black/90 shrink-0">
        <button
          type="button"
          onClick={handleSave}
          className="w-full py-3 rounded-xl bg-[#3b66f5] text-[15px] font-semibold text-white shadow-lg transition-colors"
        >
          {regenerateAll ? 'Update & Refresh Queues' : 'Save Travel Plan'}
        </button>
      </div>

      {(() => {
        const modalTraveler = draftTravelers.find((t) => t.id === avatarModalId);
        return modalTraveler ? (
          <AvatarModal
            traveler={modalTraveler}
            onClose={() => setAvatarModalId(null)}
            onChangePhoto={(url) =>
              updateTraveler(modalTraveler.id, (t) => ({
                ...t,
                avatarStyle: { ...t.avatarStyle, photoUrl: url },
              }))
            }
            onChangeAgeGroup={(g) => handleChangeAgeGroup(modalTraveler.id, g)}
            onMakeOwner={() => handleMakeOwner(modalTraveler.id)}
          />
        ) : null;
      })()}
    </div>
  );
};
