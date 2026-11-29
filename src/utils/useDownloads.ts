import { useCallback, useEffect, useRef, useState } from 'react';
import { TripPhase } from '../types/flightPack';

export interface DownloadTarget {
  travelerId: string;
  phase: TripPhase;
  instanceId: string;
}

interface Job {
  target: DownloadTarget;
  startAt: number;
  duration: number;
}

/**
 * Simulated downloads with progress (0..1) per queue item. Batch starts can be staggered so the
 * rings fill one after another. All timers are cleaned up on unmount.
 * `onComplete` is called once per finished item (use it to mark the item downloaded).
 */
export function useDownloads(onComplete: (target: DownloadTarget) => void) {
  const [progress, setProgress] = useState<Record<string, number>>({});
  const jobs = useRef(new Map<string, Job>());
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const completeRef = useRef(onComplete);

  useEffect(() => {
    completeRef.current = onComplete;
  }, [onComplete]);

  const tick = useCallback(() => {
    const now = performance.now();
    const next: Record<string, number> = {};
    const finished: DownloadTarget[] = [];

    jobs.current.forEach((job, id) => {
      const p = Math.min(1, Math.max(0, (now - job.startAt) / job.duration));
      if (p >= 1) {
        finished.push(job.target);
        jobs.current.delete(id);
      } else {
        next[id] = p;
      }
    });

    setProgress(next);
    finished.forEach((t) => completeRef.current(t));

    if (jobs.current.size === 0 && timer.current) {
      clearInterval(timer.current);
      timer.current = null;
    }
  }, []);

  const start = useCallback(
    (targets: DownloadTarget[], opts?: { stagger?: number }) => {
      const stagger = opts?.stagger ?? 0;
      const now = performance.now();
      let n = 0;
      for (const target of targets) {
        if (jobs.current.has(target.instanceId)) continue;
        jobs.current.set(target.instanceId, {
          target,
          startAt: now + n * stagger,
          duration: 1500 + ((n * 391) % 1100),
        });
        n++;
      }
      if (n === 0) return;
      if (!timer.current) timer.current = setInterval(tick, 80);
      tick();
    },
    [tick]
  );

  const cancel = useCallback((instanceId: string) => {
    if (!jobs.current.delete(instanceId)) return;
    setProgress((prev) => {
      const next = { ...prev };
      delete next[instanceId];
      return next;
    });
  }, []);

  useEffect(
    () => () => {
      if (timer.current) clearInterval(timer.current);
      timer.current = null;
      jobs.current.clear();
    },
    []
  );

  return { progress, start, cancel };
}
