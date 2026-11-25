export type TripPhase = 'departure' | 'in-flight' | 'arrival';

export type AgeGroup = 'adult' | 'kid';

export interface MediaItem {
  id: string;
  title: string;
  show: string;
  episodeLabel?: string; // e.g. "S5 E6" or "1982"
  genre: string;
  runtimeMinutes: number;
  ageGroup: 'all' | 'adult' | 'kid';
  phases: TripPhase[];
  momentFit: string; // Consumer-friendly "why it fits this moment"
  artTheme: {
    gradient: string;
    accent: string;
    badge?: string;
    motif: 'nyc' | 'comedy' | 'drama' | 'family' | 'music' | 'doc';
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
  roleLabel: string; // e.g. "Lead Traveler", "Companion", "Kid · Age 9"
  ageGroup: AgeGroup;
  avatarStyle: {
    bg: string;
    accent: string;
    emoji?: string;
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
