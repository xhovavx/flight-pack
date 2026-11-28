import React, { useRef } from 'react';
import { Camera, X } from 'lucide-react';
import { AgeGroup, Traveler } from '../types/flightPack';
import { getTravelerRoleLabel } from '../utils/avatar';
import { TravelerAvatar } from './TravelerAvatar';

interface AvatarModalProps {
  traveler: Traveler;
  onChangePhoto: (dataUrl: string) => void;
  onChangeAgeGroup: (ageGroup: AgeGroup) => void;
  onMakeOwner: () => void;
  onClose: () => void;
}

export const AvatarModal: React.FC<AvatarModalProps> = ({
  traveler,
  onChangePhoto,
  onChangeAgeGroup,
  onMakeOwner,
  onClose,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const isKid = traveler.ageGroup === 'kid';

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') onChangePhoto(reader.result);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div
      className="absolute inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label={`${traveler.name}'s profile`}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full rounded-2xl bg-[#141418] border border-white/15 p-5 flex flex-col items-center gap-3 shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 p-1.5 rounded-full bg-white/10 text-zinc-300 "
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>

        <TravelerAvatar traveler={traveler} size="xl" />
        <div className="text-center">
          <h3 className="text-[18px] font-bold text-white">{traveler.name}</h3>
          <p className="text-[12px] text-zinc-400">{getTravelerRoleLabel(traveler)}</p>
        </div>

        <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="px-3.5 py-2 rounded-lg bg-white/10 text-[12.5px] font-semibold text-white flex items-center gap-1.5"
        >
          <Camera className="w-3.5 h-3.5" /> Change photo
        </button>

        <div className="w-full pt-3 border-t border-white/10 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[12px] text-zinc-400">Type</span>
            <div className="flex gap-1.5">
              {(['adult', 'kid'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => onChangeAgeGroup(g)}
                  disabled={g === 'kid' && traveler.isOwner}
                  className={`px-3 py-1 rounded-full text-[11.5px] font-medium disabled:opacity-40 disabled:cursor-not-allowed ${
                    traveler.ageGroup === g
                      ? g === 'kid'
                        ? 'bg-emerald-400 text-black'
                        : 'bg-white text-black'
                      : 'bg-white/10 text-zinc-300'
                  }`}
                >
                  {g === 'kid' ? 'Kid' : 'Adult'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-[12px] text-zinc-400">Owner</span>
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(traveler.isOwner)}
              disabled={isKid || traveler.isOwner}
              onClick={onMakeOwner}
              className={`w-10 h-6 rounded-full p-0.5 transition-colors disabled:cursor-not-allowed ${
                traveler.isOwner ? 'bg-[#3b66f5]' : 'bg-white/15'
              } ${isKid ? 'opacity-40' : ''}`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                  traveler.isOwner ? 'translate-x-4' : ''
                }`}
              />
            </button>
          </div>
          <p className="text-[10.5px] text-zinc-500">
            {isKid
              ? 'Kids can’t be the trip owner.'
              : traveler.isOwner
                ? 'Make another adult the owner to change this.'
                : 'Making this traveler the owner moves ownership from the current owner.'}
          </p>
        </div>
      </div>
    </div>
  );
};
