import { Traveler } from '../types/flightPack';

/** Two-letter uppercase monogram: first letters of two words, or first two letters of one word. */
export const getInitials = (name: string): string => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  const raw = words.length > 1 ? words[0][0] + words[1][0] : words[0].slice(0, 2);
  return raw.toUpperCase();
};

/** Human-readable type and role: "Adult · Owner", "Adult" or "Kid". */
export const getTravelerRoleLabel = (t: Pick<Traveler, 'ageGroup' | 'isOwner'>): string => {
  if (t.ageGroup === 'kid') return 'Kid';
  return t.isOwner ? 'Adult · Owner' : 'Adult';
};
