import type { CourseKind, PhotoInput } from "@/core/types";

export type ActivitySource = "strava" | "healthkit" | "health_connect" | "gpx";

export type RoutePoint = {
  lat: number;
  lng: number;
  ele?: number;
  /** Unix ms */
  time?: number;
};

export type ActivitySummary = {
  id: string;
  source: ActivitySource;
  title: string;
  kind: CourseKind;
  startAt: number;
  endAt: number;
  distanceM?: number;
  hasRoute: boolean;
};

export type ImportedActivity = ActivitySummary & {
  points: RoutePoint[];
  photos: PhotoInput[];
};
