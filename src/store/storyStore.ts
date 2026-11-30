import { create } from "zustand";
import type { Story } from "@/core/types";

type StoryState = {
  story: Story | null;
  progress: number;
  playing: boolean;
  exportProgress: number | null;
  setStory: (story: Story | null) => void;
  setProgress: (t: number) => void;
  setPlaying: (playing: boolean) => void;
  setExportProgress: (value: number | null) => void;
  resetPlayback: () => void;
};

export const useStoryStore = create<StoryState>((set) => ({
  story: null,
  progress: 0,
  playing: false,
  exportProgress: null,
  setStory: (story) =>
    set({ story, progress: 0, playing: false, exportProgress: null }),
  setProgress: (progress) => set({ progress: Math.min(1, Math.max(0, progress)) }),
  setPlaying: (playing) => set({ playing }),
  setExportProgress: (exportProgress) => set({ exportProgress }),
  resetPlayback: () => set({ progress: 0, playing: false }),
}));
