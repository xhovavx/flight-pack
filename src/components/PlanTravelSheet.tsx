import React, { useRef, useState } from 'react';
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
import { buildQueuesForTraveler, parseItineraryText } from '../utils/queueGenerator';
import { TravelerAvatar } from './TravelerAvatar';

interface PlanTravelSheetProps {
  trip: TripDetails;
  travelers: Traveler[];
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
  onClose,
  onSavePlan,
}) => {
  const [draftTrip, setDraftTrip] = useState<TripDetails>(trip);
  const [draftTravelers, setDraftTravelers] = useState<Traveler[]>(travelers);
  const [regenerateAll, setRegenerateAll] = useState(false);
  const [scanMessage, setScanMessage] = useState<string | null>(null);

  const [addingTraveler, setAddingTraveler] = useState(false);
  const [newName, setNewName] = useState('');
  const [newAgeGroup, setNewAgeGroup] = useState<AgeGroup>('adult');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const totalHours =
    draftTrip.windows.departure + draftTrip.windows['in-flight'] + draftTrip.windows.arrival;

  const adjustWindow = (phase: TripPhase, delta: number) => {
    setDraftTrip((prev) => ({
      ...prev,
      windows: {
        ...prev.windows,
        [phase]: Math.min(12, Math.max(1, prev.windows[phase] + delta)),
      },
    }));
    setRegenerateAll(true);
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
    const initials = trimmed
      .split(' ')
      .map((s) => s[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);

    const newTraveler: Traveler = {
      id,
      name: trimmed,
      roleLabel: newAgeGroup === 'kid' ? 'Kid Traveler' : 'Companion',
      ageGroup: newAgeGroup,
      avatarStyle: {
        bg: palette.bg,
        accent: palette.accent,
        emoji: newAgeGroup === 'kid' ? '🎒' : undefined,
        initials,
      },
      enabled: true,
      queues: buildQueuesForTraveler(id, newAgeGroup, draftTrip.windows, draftTravelers.length),
    };

    setDraftTravelers((prev) => [...prev, newTraveler]);
    setNewName('');
    setNewAgeGroup('adult');
    setAddingTraveler(false);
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
          className="p-1.5 rounded-full bg-white/10 text-zinc-300 hover:text-white"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 py-4 space-y-5">
        {/* Scan / Upload Itinerary */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-semibold text-zinc-300 flex items-center gap-1.5">
              <ScanLine className="w-3.5 h-3.5 text-blue-400" />
              Scan or upload itinerary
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
            className="w-full py-2.5 px-3 rounded-xl bg-[#16161b] border border-dashed border-white/20 hover:border-blue-400/50 text-[12.5px] font-medium text-zinc-200 flex items-center justify-center gap-2 transition-colors"
          >
            <Upload className="w-4 h-4 text-blue-400" />
            <span>Upload boarding pass or confirmation</span>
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
                    : 'bg-[#151519] border-white/10 text-zinc-300 hover:bg-white/10'
                }`}
              >
                <div className="text-[11px] font-semibold">{preset.label}</div>
                <div className="text-[10px] text-zinc-400">{preset.sublabel}</div>
              </button>
            ))}
          </div>
        </section>

        {/* Flight Card */}
        <section className="rounded-2xl bg-[#141418] border border-white/10 p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11.5px] font-semibold text-zinc-400 uppercase tracking-wider">
              Flight Details
            </span>
            <Plane className="w-4 h-4 text-zinc-400" />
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
                value={draftTrip.flightDurationLabel.replace(' flight', '')}
                onChange={(e) =>
                  setDraftTrip({ ...draftTrip, flightDurationLabel: `${e.target.value} flight` })
                }
                className="mt-1 w-full rounded-lg bg-black/50 border border-white/10 px-2.5 py-1.5 text-[13px] text-white focus:outline-none focus:border-blue-500"
              />
            </label>
          </div>
        </section>

        {/* Trip Window Hours */}
        <section className="rounded-2xl bg-[#141418] border border-white/10 p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-semibold text-white flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-blue-400" />
              Trip Window
            </span>
            <span className="text-[11px] text-zinc-400">
              Total {totalHours} hours (incl. airport time)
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
                    className="w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white"
                    aria-label={`Decrease ${phase.label} hours`}
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="text-[15px] font-bold text-white tabular-nums w-7">
                    {draftTrip.windows[phase.id]}h
                  </span>
                  <button
                    type="button"
                    onClick={() => adjustWindow(phase.id, 1)}
                    className="w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white"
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
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-semibold text-white flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-blue-400" />
              Who’s traveling?
            </span>
            <button
              type="button"
              onClick={() => setAddingTraveler((v) => !v)}
              className="text-[11.5px] font-semibold text-blue-400 hover:text-blue-300 flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add traveler
            </button>
          </div>

          {addingTraveler && (
            <div className="rounded-xl bg-[#18181f] border border-blue-500/30 p-3 space-y-2.5">
              <input
                type="text"
                placeholder="Traveler name (e.g. Sam)"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full rounded-lg bg-black/50 border border-white/15 px-3 py-2 text-[13px] text-white placeholder:text-zinc-500 focus:outline-none focus:border-blue-500"
              />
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

                <button
                  type="button"
                  onClick={handleAddTraveler}
                  className="px-3 py-1.5 rounded-lg bg-[#3b66f5] text-[12px] font-semibold text-white"
                >
                  Add
                </button>
              </div>
            </div>
          )}

          <div className="space-y-2">
            {draftTravelers.map((traveler) => (
              <button
                key={traveler.id}
                type="button"
                onClick={() => toggleTraveler(traveler.id)}
                className="w-full rounded-xl bg-[#141418] border border-white/10 px-3 py-2.5 flex items-center justify-between hover:border-white/20 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <TravelerAvatar traveler={traveler} size="md" />
                  <div className="text-left">
                    <div className="text-[14px] font-semibold text-white">{traveler.name}</div>
                    <div className="text-[11px] text-zinc-400">{traveler.roleLabel}</div>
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
          className="w-full py-3 rounded-xl bg-[#3b66f5] hover:bg-[#325ae0] text-[15px] font-semibold text-white shadow-lg transition-colors"
        >
          {regenerateAll ? 'Update & Refresh Queues' : 'Save Travel Plan'}
        </button>
      </div>
    </div>
  );
};
