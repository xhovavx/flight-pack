import React, { useState } from 'react';
import { CheckCircle2, Pause, Play, Sparkles, Volume2, VolumeX, X } from 'lucide-react';
import { MediaItem, QueueItem } from '../types/flightPack';
import { ShowArtwork } from './ShowArtwork';

interface PlayerPreviewModalProps {
  media: MediaItem;
  queueItem: QueueItem;
  travelerName: string;
  onClose: () => void;
  onUpdateProgress: (watchedMinutes: number) => void;
}

export const PlayerPreviewModal: React.FC<PlayerPreviewModalProps> = ({
  media,
  queueItem,
  travelerName,
  onClose,
  onUpdateProgress,
}) => {
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(false);
  const [minutes, setMinutes] = useState(queueItem.watchedMinutes ?? Math.floor(media.runtimeMinutes * 0.35));

  const pct = Math.min(100, Math.round((minutes / media.runtimeMinutes) * 100));

  return (
    <div className="absolute inset-0 z-50 bg-black/95 backdrop-blur-xl flex flex-col justify-between p-4 animate-sheet-up">
      <div className="flex items-center justify-between">
        <div>
          <span className="text-[10.5px] font-semibold uppercase tracking-wider text-blue-400">
            {travelerName}’s Offline Player
          </span>
          <h3 className="text-[16px] font-bold text-white">{media.title}</h3>
          <p className="text-[12px] text-zinc-400">{media.episodeLabel ?? media.show}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-2 rounded-full bg-white/10 text-zinc-200 hover:text-white"
          aria-label="Close player"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Video Stage */}
      <div className="relative rounded-2xl overflow-hidden border border-white/15 shadow-2xl">
        <ShowArtwork media={media} variant="hero" />
        <div className="absolute inset-0 bg-black/25 flex items-center justify-center">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="w-16 h-16 rounded-full bg-white/25 backdrop-blur-md border border-white/40 flex items-center justify-center text-white hover:scale-105 transition-transform"
            aria-label={playing ? 'Pause' : 'Play'}
          >
            {playing ? (
              <Pause className="w-7 h-7 fill-white" />
            ) : (
              <Play className="w-7 h-7 fill-white ml-1" />
            )}
          </button>
        </div>
        <button
          type="button"
          onClick={() => setMuted((m) => !m)}
          className="absolute bottom-3 right-3 p-2 rounded-full bg-black/55 text-white border border-white/15"
          aria-label={muted ? 'Unmute' : 'Mute'}
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </div>

      {/* Why it fits + Scrubber */}
      <div className="space-y-4 pb-2">
        <div className="rounded-xl bg-[#16161b] border border-white/10 p-3 flex items-start gap-2.5">
          <Sparkles className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
          <p className="text-[12px] text-zinc-300 leading-relaxed">{media.momentFit}</p>
        </div>

        <div className="space-y-1.5">
          <input
            type="range"
            min={0}
            max={media.runtimeMinutes}
            value={minutes}
            onChange={(e) => {
              const val = Number(e.target.value);
              setMinutes(val);
              onUpdateProgress(val);
            }}
            className="w-full accent-blue-500 cursor-pointer"
          />
          <div className="flex justify-between text-[11px] text-zinc-400 tabular-nums">
            <span>{minutes} min watched ({pct}%)</span>
            <span>{Math.max(0, media.runtimeMinutes - minutes)} min left</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            onUpdateProgress(media.runtimeMinutes);
            onClose();
          }}
          className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-[13px] font-semibold text-white flex items-center justify-center gap-2 transition-colors"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>Mark Watched</span>
        </button>
      </div>
    </div>
  );
};
