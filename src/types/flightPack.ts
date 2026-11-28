export type TripPhase = 'departure' | 'in-flight' | 'arrival';

export type AgeGroup = 'adult' | 'kid';

export interface MediaItem {
  id: string;
  artworkUrl?: string;
  previewVideoUrl?: string;
  title: string;
  show: string;
  episodeLabel?: string; // e.g. "S5 E6" or "1982"
  genre: string;
  runtimeMinutes: number;
  ageGroup: 'all' | 'adult' | 'kid';
  phases: TripPhase[];
  /** 'place' = local attraction (runtimeMinutes = suggested visit time). Defaults to 'video'. */
  kind?: 'video' | 'place';
  /** Airport codes of the city this item is set in. Places only show for a matching destination;
   *  videos are boosted when they match the trip's destination (or origin, in the Departure phase). */
  destinations?: string[];
  /** Minutes a local spot counts toward filling an Arrival window (visit time is shown separately). */
  fillMinutes?: number;
  /** For ageGroup 'all': explicitly curated as safe for kid travelers. */
  kidSafe?: boolean;
  momentFit: string; // Consumer-friendly "why it fits this moment"
  artTheme: {
    gradient: string;
    accent: string;
    badge?: string;
    motif: 'nyc' | 'comedy' | 'drama' | 'family' | 'music' | 'doc' | 'paris' | 'miami' | 'place' | 'tokyo' | 'cairo';
  };
}

export interface QueueItem {
  instanceId: string;
  mediaId: string;
  downloaded: boolean;
  watchedMinutes?: number;
}

export interface Traveler {
  id: string;
  name: string;
  ageGroup: AgeGroup;
  /** Trip owner. Exactly one adult traveler holds this. */
  isOwner?: boolean;
  avatarStyle: {
    bg: string;
    accent: string;
    photoUrl?: string;
    initials: string;
  };
  enabled: boolean;
  queues: Record<TripPhase, QueueItem[]>;
}

export interface TripDetails {
  title: string;
  flightNumber: string;
  origin: string;
  originCity: string;
  destination: string;
  destinationCity: string;
  departureTime: string;
  arrivalTime: string;
  flightDurationLabel: string;
  dateLabel: string;
  windows: Record<TripPhase, number>; // hours
}

export interface TelemetryMilestone {
  progress: number; // 0 to 100
  timeLeft: string;
  altitude: string;
  speed: string;
  outsideTemp: string;
  locationLabel: string;
  clockTime: string;
}

export interface ItineraryPreset {
  id: string;
  label: string;
  sublabel: string;
  trip: TripDetails;
}
