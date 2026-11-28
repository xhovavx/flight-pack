import React, { useEffect, useRef, useState } from 'react';
import { MediaItem } from '../types/flightPack';
import { ShowArtwork } from './ShowArtwork';

interface PreviewVideoPlayerProps {
  media: MediaItem;
  variant?: 'hero' | 'thumb' | 'card';
  enableVideo?: boolean;
  playing?: boolean;
  className?: string;
}

export const PreviewVideoPlayer: React.FC<PreviewVideoPlayerProps> = ({
  media,
  variant = 'card',
  enableVideo = true,
  playing = true,
  className = '',
}) => {
  const [videoFailed, setVideoFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    setVideoFailed(false);
  }, [media.id, media.previewVideoUrl, enableVideo]);

  const canPlayVideo = Boolean(media.previewVideoUrl) && enableVideo && !videoFailed;

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !canPlayVideo) return;

    if (playing) {
      el.play().catch(() => {
        // במקרה שדפדפן חסם autoPlay לפני אינטראקציה
      });
    } else {
      el.pause();
    }
  }, [playing, canPlayVideo]);

  if (variant === 'thumb') {
    return (
      <div className={`relative w-[92px] h-[54px] shrink-0 overflow-hidden rounded-lg ${className}`}>
        <ShowArtwork media={media} variant="thumb" />
        {canPlayVideo && (
          <video
            ref={videoRef}
            key={media.previewVideoUrl}
            src={media.previewVideoUrl}
            autoPlay={playing}
            muted
            loop
            playsInline
            preload="metadata"
            onError={() => setVideoFailed(true)}
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          />
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative w-full ${
        variant === 'hero' ? 'h-[190px]' : 'h-[175px]'
      } overflow-hidden ${className}`}
    >
      <ShowArtwork media={media} variant={variant} />
      {canPlayVideo && (
        <video
          ref={videoRef}
          key={media.previewVideoUrl}
          src={media.previewVideoUrl}
          autoPlay={playing}
          muted
          loop
          playsInline
          preload="metadata"
          onError={() => setVideoFailed(true)}
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        />
      )}
    </div>
  );
};