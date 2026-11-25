import { MEDIA_CATALOG } from '../data/catalog';
import { AgeGroup, QueueItem, TripDetails, TripPhase } from '../types/flightPack';

const PHASES: TripPhase[] = ['departure', 'in-flight', 'arrival'];

/**
 * Builds a moment-paced queue for a traveler across Departure, In-Flight, and Arrival
 * scaled to the requested window hours and traveler age group.
 */
export function buildQueuesForTraveler(
  travelerId: string,
  ageGroup: AgeGroup,
  windows: Record<TripPhase, number>,
  seedOffset = 0
): Record<TripPhase, QueueItem[]> {
  const result: Record<TripPhase, QueueItem[]> = {
    departure: [],
    'in-flight': [],
    arrival: [],
  };

  PHASES.forEach((phase, phaseIdx) => {
    const targetMinutes = Math.max(30, windows[phase] * 60);
    const eligible = MEDIA_CATALOG.filter((item) => {
      const ageOk = ageGroup === 'kid' ? item.ageGroup !== 'adult' : true;
      const phaseOk = item.phases.includes(phase);
      return ageOk && phaseOk;
    });

    // Rotate selection based on seedOffset so each traveler gets a distinct mix
    const rotated = eligible.map((_, idx) => eligible[(idx + seedOffset + phaseIdx) % eligible.length]);

    let accumulated = 0;
    const picked: QueueItem[] = [];
    for (const media of rotated) {
      if (picked.length >= 2 && accumulated >= targetMinutes * 0.85) break;
      if (picked.length >= 5) break;
      picked.push({
        instanceId: `${travelerId}-${phase}-${media.id}-${Date.now()}-${picked.length}`,
        mediaId: media.id,
        downloaded: phase !== 'in-flight' || picked.length < 3,
      });
      accumulated += media.runtimeMinutes;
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
  const airportMatches = upper.match(/\b(LAX|JFK|LGA|EWR|SFO|ORD|BOS|MIA|YYZ|YVR|SEA|AUS|DEN|ATL|DFW)\b/g);
  const flightMatch = upper.match(/\b(AA|DL|UA|AC|B6|WN|AS)\s?\d{2,4}\b/);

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
