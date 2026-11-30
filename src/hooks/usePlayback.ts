import { useEffect, useRef } from "react";
import { useStoryStore } from "@/store/storyStore";

const DURATION_MS = 12000;

export function usePlayback() {
  const playing = useStoryStore((s) => s.playing);
  const setProgress = useStoryStore((s) => s.setProgress);
  const setPlaying = useStoryStore((s) => s.setPlaying);
  const startRef = useRef<number | null>(null);

  useEffect(() => {
    if (!playing) {
      startRef.current = null;
      return;
    }

    const initial = useStoryStore.getState().progress;
    startRef.current = performance.now() - initial * DURATION_MS;
    let frame = 0;

    const tick = (now: number) => {
      const start = startRef.current ?? now;
      const t = (now - start) / DURATION_MS;
      if (t >= 1) {
        setProgress(1);
        setPlaying(false);
        return;
      }
      setProgress(t);
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, setPlaying, setProgress]);
}
