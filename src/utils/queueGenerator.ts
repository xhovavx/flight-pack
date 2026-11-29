import { isEligibleForAge, MEDIA_CATALOG } from '../data/catalog';
import { AgeGroup, MediaItem, QueueItem, TripDetails, TripPhase } from '../types/flightPack';

const PHASES: TripPhase[] = ['departure', 'in-flight', 'arrival'];
const MAX_ITEMS_PER_PHASE = 14;
const DEFAULT_PLACE_FILL_MINUTES = 30;

export interface TripRoute {
  origin: string;
  destination: string;
}

/** Minutes an item contributes toward filling a window (places count a nominal highlight slot). */
export const fillMinutesOf = (m: MediaItem): number =>
  m.kind === 'place' ? m.fillMinutes ?? DEFAULT_PLACE_FILL_MINUTES : m.runtimeMinutes;

/** Keeps the first occurrence of each title across all phases (a title is scheduled once per trip). */
export function dedupeQueues(queues: Record<TripPhase, QueueItem[]>): Record<TripPhase, QueueItem[]> {
  const seen = new Set<string>();
  const out: Record<TripPhase, QueueItem[]> = { departure: [], 'in-flight': [], arrival: [] };
  for (const phase of PHASES) {
    out[phase] = queues[phase].filter((q) => {
      if (seen.has(q.mediaId)) return false;
      seen.add(q.mediaId);
      return true;
    });
  }
  return out;
}

/**
 * Builds a moment-paced queue for a traveler across Departure, In-Flight, and Arrival,
 * filling each window (hours, 0.5 steps) with age-suitable content tied to the route.
 * - Kids only get kid-eligible items (see `isEligibleForAge`).
 * - Items are not repeated across phases for the same traveler.
 * - If a phase pool runs dry, it backfills from other phases (still age-suitable, never local
 *   spots from another destination) so the window is always covered when the catalog allows.
 */
export function buildQueuesForTraveler(
  travelerId: string,
  ageGroup: AgeGroup,
  windows: Record<TripPhase, number>,
  seedOffset = 0,
  route?: TripRoute
): Record<TripPhase, QueueItem[]> {
  const result: Record<TripPhase, QueueItem[]> = { departure: [], 'in-flight': [], arrival: [] };
  const used = new Set<string>();

  const baseOk = (item: MediaItem) => {
    if (!isEligibleForAge(item, ageGroup)) return false;
    // Local spots only for their own destination.
    if (item.kind === 'place') return !!route && !!item.destinations?.includes(route.destination);
    return true;
  };

  // Relevance score (higher = scheduled earlier):
  //  +100 set in the trip's destination · +80 set in the origin city during Departure
  //  +20  purpose-made for kids (kid travelers only) · +5 this is the item's primary phase
  // So destination-tied kid titles (e.g. The Prince of Egypt on a Cairo trip) beat generic picks.
  const score = (item: MediaItem, phase: TripPhase): number => {
    let s = 0;
    const tags = item.destinations ?? [];
    if (route && tags.includes(route.destination)) s += 100;
    else if (route && phase === 'departure' && tags.includes(route.origin)) s += 80;
    if (ageGroup === 'kid' && item.ageGroup === 'kid') s += 20;
    if (item.phases[0] === phase) s += 5;
    return s;
  };

  PHASES.forEach((phase, phaseIdx) => {
    const targetMinutes = Math.max(30, windows[phase] * 60);
    const inPhase = MEDIA_CATALOG.filter((i) => baseOk(i) && i.phases.includes(phase) && !used.has(i.id));
    const backfill = MEDIA_CATALOG.filter(
      (i) => baseOk(i) && !i.phases.includes(phase) && i.kind !== 'place' && !used.has(i.id)
    );

    // Rotate by traveler so each person gets a distinct mix, then put route-relevant items first.
    const rotate = (list: MediaItem[]) =>
      list.map((_, idx) => list[(idx + seedOffset + phaseIdx) % list.length]);
    const byRelevance = (list: MediaItem[]) =>
      rotate(list)
        .map((item, idx) => ({ item, idx }))
        .sort((a, b) => score(b.item, phase) - score(a.item, phase) || a.idx - b.idx)
        .map((x) => x.item);

    let ordered = byRelevance(inPhase);
    if (phase === 'arrival') {
      // Interleave local spots with videos so Arrival isn't only attractions (or only shows).
      const places = ordered.filter((i) => i.kind === 'place');
      const videos = ordered.filter((i) => i.kind !== 'place');
      ordered = [];
      for (let i = 0; i < Math.max(places.length, videos.length); i++) {
        if (places[i]) ordered.push(places[i]);
        if (videos[i]) ordered.push(videos[i]);
      }
    }
    const pool = [...ordered, ...byRelevance(backfill)];

    let accumulated = 0;
    const picked: QueueItem[] = [];
    for (const media of pool) {
      if (picked.length >= 1 && accumulated >= targetMinutes) break;
      if (picked.length >= MAX_ITEMS_PER_PHASE) break;
      // Skip an item that would overshoot the window by a lot (e.g. a 4h film for a 2h window)
      // unless we have nothing yet.
      const fill = fillMinutesOf(media);
      if (picked.length >= 1 && accumulated + fill > targetMinutes * 1.5) continue;
      picked.push({
        instanceId: `${travelerId}-${phase}-${media.id}-${Date.now()}-${picked.length}`,
        mediaId: media.id,
        downloaded: phase !== 'in-flight' || picked.length < 3,
      });
      used.add(media.id);
      accumulated += fill;
    }

    result[phase] = picked;
  });

  return result;
}

/**
 * Lightweight client-side itinerary text parser for uploaded confirmation files.
 */
export function parseItineraryText(rawText: string, fallback: TripDetails): TripDetails {
  const upper = rawText.toUpperCase();
  const airportMatches = upper.match(/\b(LAX|JFK|LGA|EWR|SFO|ORD|BOS|MIA|YYZ|YVR|SEA|AUS|DEN|ATL|DFW|CDG|ORY|HND|NRT|LHR|CAI)\b/g);
  const flightMatch = upper.match(/\b(AA|DL|UA|AC|B6|WN|AS|AF)\s?\d{2,4}\b/);

  const origin = airportMatches?.[0] ?? fallback.origin;
  const destination = airportMatches?.[1] && airportMatches[1] !== origin ? airportMatches[1] : fallback.destination;

  const cityMap: Record<string, string> = {
    LAX: 'Los Angeles',
    JFK: 'New York',
    LGA: 'New York',
    EWR: 'Newark / NYC',
    SFO: 'San Francisco',
    ORD: 'Chicago',
    BOS: 'Boston',
    MIA: 'Miami',
    YYZ: 'Toronto',
    YVR: 'Vancouver',
    SEA: 'Seattle',
    AUS: 'Austin',
    DEN: 'Denver',
    ATL: 'Atlanta',
    DFW: 'Dallas',
    CDG: 'Paris',
    ORY: 'Paris',
    HND: 'Tokyo',
    NRT: 'Tokyo',
    LHR: 'London',
    CAI: 'Cairo',
  };

  const destCity = cityMap[destination] ?? destination;

  return {
    ...fallback,
    title: `${destCity} Trip`,
    origin,
    originCity: cityMap[origin] ?? origin,
    destination,
    destinationCity: destCity,
    flightNumber: flightMatch ? flightMatch[0].replace(/([A-Z]{2})(\d)/, '$1 $2') : fallback.flightNumber,
  };
}
