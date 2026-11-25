import React from 'react';
import { Traveler } from '../types/flightPack';

interface TravelerAvatarProps {
  traveler: Traveler;
  size?: 'sm' | 'md' | 'lg';
}

export const TravelerAvatar: React.FC<TravelerAvatarProps> = ({ traveler, size = 'md' }) => {
  const sizeClasses = {
    sm: 'w-6 h-6 text-[10px]',
    md: 'w-8 h-8 text-xs',
    lg: 'w-10 h-10 text-sm',
  }[size];

  return (
    <div
      className={`${sizeClasses} rounded-full bg-gradient-to-br ${traveler.avatarStyle.bg} flex items-center justify-center font-bold text-white shadow-inner ring-1 ring-white/20 shrink-0`}
      aria-hidden="true"
    >
      {traveler.avatarStyle.emoji ? (
        <span className="leading-none">{traveler.avatarStyle.emoji}</span>
      ) : (
        <span className="tracking-tight">{traveler.avatarStyle.initials}</span>
      )}
    </div>
  );
};
