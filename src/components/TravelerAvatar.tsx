import React, { useEffect, useState } from 'react';
import { Traveler } from '../types/flightPack';
import { getInitials } from '../utils/avatar';

export const KID_AVATAR_URL = '/media/avatars/kid.png';

interface TravelerAvatarProps {
  traveler: Traveler;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

/** Small built-in kid face, used only if kid.png can't be loaded. */
const KidFaceFallback: React.FC = () => (
  <svg viewBox="0 0 40 40" className="w-[78%] h-[78%]" aria-hidden="true">
    <circle cx="20" cy="22" r="13" fill="#fde2c4" />
    <path d="M8 19c0-8 5-12 12-12s12 4 12 12c-3-3-7-5-12-5s-9 2-12 5z" fill="#5b3a1e" />
    <circle cx="15" cy="22" r="1.8" fill="#2b1b0e" />
    <circle cx="25" cy="22" r="1.8" fill="#2b1b0e" />
    <path d="M15.5 27.5c1.2 2.2 7.8 2.2 9 0" stroke="#2b1b0e" strokeWidth="1.6" fill="none" strokeLinecap="round" />
  </svg>
);

export const TravelerAvatar: React.FC<TravelerAvatarProps> = ({ traveler, size = 'md' }) => {
  const sizeClasses = {
    sm: 'w-6 h-6 text-[10px]',
    md: 'w-8 h-8 text-xs',
    lg: 'w-10 h-10 text-sm',
    xl: 'w-28 h-28 text-4xl',
  }[size];

  const { photoUrl, bg, initials } = traveler.avatarStyle;
  // Kids without a custom photo get the default kid illustration.
  const isKid = traveler.ageGroup === 'kid';
  const effectivePhoto = photoUrl ?? (isKid ? KID_AVATAR_URL : undefined);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [effectivePhoto]);

  return (
    <div
      className={`${sizeClasses} rounded-full bg-gradient-to-br ${bg} flex items-center justify-center font-bold text-white shadow-inner ring-1 ring-white/20 shrink-0 overflow-hidden`}
      aria-hidden="true"
    >
      {effectivePhoto && !imgError ? (
        <img
          src={effectivePhoto}
          alt=""
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      ) : isKid ? (
        <KidFaceFallback />
      ) : (
        <span className="tracking-tight">{(initials || getInitials(traveler.name)).toUpperCase()}</span>
      )}
    </div>
  );
};
