import { ItineraryPreset, TelemetryMilestone, Traveler, TripDetails } from '../types/flightPack';

export const DEFAULT_TRIP: TripDetails = {
  title: "New York, Spring '26",
  flightNumber: 'AA 2847',
  origin: 'LAX',
  originCity: 'Los Angeles',
  destination: 'JFK',
  destinationCity: 'New York',
  departureTime: '9:45 AM',
  arrivalTime: '3:15 PM',
  flightDurationLabel: '5h 30m flight',
  dateLabel: 'May 31, 2026',
  windows: {
    departure: 2,
    'in-flight': 5.5,
    arrival: 2.5,
  },
};

export const DEFAULT_TRAVELERS: Traveler[] = [
  {
    id: 'hovav',
    name: 'Hovav',
    ageGroup: 'adult',
    isOwner: true,
    avatarStyle: {
      bg: 'from-blue-600 to-indigo-700',
      accent: '#60a5fa',
      initials: 'HN',
      photoUrl: '/media/avatars/hovav.png',
    },
    enabled: true,
    queues: {
      departure: [
        { instanceId: 'h-dep-1', mediaId: 'snl-51-16', downloaded: true, watchedMinutes: 36 },
        { instanceId: 'h-dep-2', mediaId: 'snl-51-17', downloaded: true },
      ],
      'in-flight': [
        { instanceId: 'h-fly-1', mediaId: 'girls-5-6', downloaded: true, watchedMinutes: 18 },
        { instanceId: 'h-fly-2', mediaId: 'girls-5-7', downloaded: true },
        { instanceId: 'h-fly-3', mediaId: 'girls-5-8', downloaded: true },
        { instanceId: 'h-fly-4', mediaId: 'girls-5-3', downloaded: false },
        { instanceId: 'h-fly-5', mediaId: 'girls-5-4', downloaded: false },
      ],
      arrival: [
        { instanceId: 'h-arr-1', mediaId: 'seinfeld-8-1', downloaded: true },
        { instanceId: 'h-arr-2', mediaId: 'seinfeld-8-2', downloaded: true },
        { instanceId: 'h-arr-3', mediaId: 'seinfeld-8-3', downloaded: true },
        { instanceId: 'h-arr-4', mediaId: 'seinfeld-8-4', downloaded: true },
      ],
    },
  },
  {
    id: 'buffy',
    name: 'Buffy',
    ageGroup: 'adult',
    avatarStyle: {
      bg: 'from-rose-500 to-amber-500',
      accent: '#fb7185',
      initials: 'BU',
      photoUrl: '/media/avatars/buffy.png',
    },
    enabled: true,
    queues: {
      departure: [
        { instanceId: 'm-dep-1', mediaId: 'omitb-1-1', downloaded: true, watchedMinutes: 12 },
        { instanceId: 'm-dep-2', mediaId: 'somebody-feed-phil-nyc', downloaded: true },
        { instanceId: 'm-dep-3', mediaId: 'friends-6-9', downloaded: true },
      ],
      'in-flight': [
        { instanceId: 'm-fly-1', mediaId: 'madmen-4-7', downloaded: true, watchedMinutes: 16 },
        { instanceId: 'm-fly-2', mediaId: 'madmen-4-6', downloaded: true },
        { instanceId: 'm-fly-3', mediaId: 'chef-2014', downloaded: true },
        { instanceId: 'm-fly-4', mediaId: 'gorilla-story', downloaded: false },
      ],
      arrival: [
        { instanceId: 'm-arr-1', mediaId: 'friends-7-10', downloaded: true },
        { instanceId: 'm-arr-2', mediaId: 'madmen-4-12', downloaded: true },
        { instanceId: 'm-arr-3', mediaId: 'seinfeld-8-3', downloaded: true },
      ],
    },
  },
  {
    id: 'leo',
    name: 'Leo',
    ageGroup: 'kid',
    avatarStyle: {
      bg: 'from-emerald-500 to-teal-600',
      accent: '#34d399',
      initials: 'LE',
      photoUrl: '/media/avatars/kid.png',
    },
    enabled: true,
    queues: {
      departure: [
        { instanceId: 'l-dep-1', mediaId: 'et-1982', downloaded: true, watchedMinutes: 61 },
        { instanceId: 'l-dep-2', mediaId: 'paddington-2', downloaded: true },
      ],
      'in-flight': [
        { instanceId: 'l-fly-1', mediaId: 'spider-verse-2018', downloaded: true, watchedMinutes: 42 },
        { instanceId: 'l-fly-2', mediaId: 'leo-2023', downloaded: true },
        { instanceId: 'l-fly-3', mediaId: 'gorilla-story', downloaded: true },
      ],
      arrival: [
        { instanceId: 'l-arr-1', mediaId: 'mary-poppins-1964', downloaded: true },
        { instanceId: 'l-arr-2', mediaId: 'paddington-2', downloaded: true },
      ],
    },
  },
];

export const TELEMETRY_MILESTONES: TelemetryMilestone[] = [
  {
    progress: 15,
    timeLeft: '4h 40m',
    altitude: '32,000 ft',
    speed: '485 mph',
    outsideTemp: '-48°F',
    locationLabel: 'Currently over Arizona',
    clockTime: '11:05',
  },
  {
    progress: 45,
    timeLeft: '3h 15m',
    altitude: '35,000 ft',
    speed: '500 mph',
    outsideTemp: '-58°F',
    locationLabel: 'Currently over Colorado',
    clockTime: '13:41',
  },
  {
    progress: 72,
    timeLeft: '1h 35m',
    altitude: '37,000 ft',
    speed: '518 mph',
    outsideTemp: '-62°F',
    locationLabel: 'Currently over Ohio',
    clockTime: '14:15',
  },
  {
    progress: 92,
    timeLeft: '24 min',
    altitude: '11,400 ft',
    speed: '290 mph',
    outsideTemp: '44°F',
    locationLabel: 'Descending into JFK',
    clockTime: '14:52',
  },
];

export const ITINERARY_PRESETS: ItineraryPreset[] = [
  {
    id: 'lax-jfk',
    label: 'LAX → JFK · AA 2847',
    sublabel: "New York, Spring '26 · 5h 30m",
    trip: DEFAULT_TRIP,
  },
  {
    id: 'mia-cdg',
    label: 'MIA → CDG · AF 91',
    sublabel: 'Paris Getaway · 8h 30m',
    trip: {
      title: 'Paris Getaway',
      flightNumber: 'AF 91',
      origin: 'MIA',
      originCity: 'Miami',
      destination: 'CDG',
      destinationCity: 'Paris',
      departureTime: '6:20 PM',
      arrivalTime: '8:45 AM (+1)',
      flightDurationLabel: '8h 30m flight',
      dateLabel: 'September 12, 2026',
      windows: {
        departure: 2.5,
        'in-flight': 8.5,
        arrival: 3,
      },
    },
  },
  {
    id: 'sfo-hnd',
    label: 'SFO → HND · JL 1',
    sublabel: 'Tokyo Adventure · 11h',
    trip: {
      title: 'Tokyo Adventure',
      flightNumber: 'JL 1',
      origin: 'SFO',
      originCity: 'San Francisco',
      destination: 'HND',
      destinationCity: 'Tokyo',
      departureTime: '11:30 AM',
      arrivalTime: '3:30 PM (+1)',
      flightDurationLabel: '11h flight',
      dateLabel: 'October 9, 2026',
      windows: {
        departure: 3,
        'in-flight': 11,
        arrival: 2.5,
      },
    },
  },
  {
    id: 'lhr-cai',
    label: 'LHR → CAI · BA 155',
    sublabel: 'Cairo Discovery · 5h',
    trip: {
      title: 'Cairo Discovery',
      flightNumber: 'BA 155',
      origin: 'LHR',
      originCity: 'London',
      destination: 'CAI',
      destinationCity: 'Cairo',
      departureTime: '9:10 AM',
      arrivalTime: '3:10 PM',
      flightDurationLabel: '5h flight',
      dateLabel: 'November 14, 2026',
      windows: {
        departure: 2.5,
        'in-flight': 5,
        arrival: 3,
      },
    },
  },
];
