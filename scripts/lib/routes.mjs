/** The four v1.7 routes. Keep in sync with ITINERARY_PRESETS in src/data/defaultTrip.ts. */
export const ROUTES = {
  'lax-jfk': { label: 'LAX → JFK (New York)', origin: 'LAX', destination: 'JFK', windows: { departure: 2, 'in-flight': 5.5, arrival: 2.5 } },
  'mia-cdg': { label: 'MIA → CDG (Paris)', origin: 'MIA', destination: 'CDG', windows: { departure: 2.5, 'in-flight': 8.5, arrival: 3 } },
  'sfo-hnd': { label: 'SFO → HND/NRT (Tokyo)', origin: 'SFO', destination: 'HND', altDestinations: ['NRT'], windows: { departure: 3, 'in-flight': 11, arrival: 2.5 } },
  'lhr-cai': { label: 'LHR → CAI (Cairo)', origin: 'LHR', destination: 'CAI', windows: { departure: 2.5, 'in-flight': 5, arrival: 3 } },
};

/** Items that are specific to a route: set in its destination/origin city (via catalog tags). */
export function itemsForRoute(items, routeId) {
  const route = ROUTES[routeId];
  if (!route) throw new Error(`Unknown route "${routeId}". Use one of: ${Object.keys(ROUTES).join(', ')}`);
  const dests = [route.destination, ...(route.altDestinations ?? [])];
  return items.filter((item) => {
    const tags = item.destinations ?? [];
    if (tags.some((t) => dests.includes(t)) || tags.includes(route.origin)) return true;
    // Existing New York items predate airport tags: they use the 'nyc' motif.
    if (route.destination === 'JFK' && item.motif === 'nyc') return true;
    return false;
  });
}
