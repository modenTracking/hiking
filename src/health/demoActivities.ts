import type { ActivitySummary } from "./types";

/** Offline demo list when Strava credentials are missing (web/dev). */
export const DEMO_STRAVA_ACTIVITIES: ActivitySummary[] = [
  {
    id: "demo-namsan",
    source: "strava",
    title: "(데모) 남산 산책",
    kind: "hiking",
    startAt: Date.parse("2026-04-12T01:00:00Z"),
    endAt: Date.parse("2026-04-12T01:36:00Z"),
    distanceM: 2400,
    hasRoute: true,
  },
  {
    id: "demo-coast",
    source: "strava",
    title: "(데모) 강릉 해안 드라이브",
    kind: "drive",
    startAt: Date.parse("2026-07-02T02:00:00Z"),
    endAt: Date.parse("2026-07-02T02:40:00Z"),
    distanceM: 22000,
    hasRoute: true,
  },
];
