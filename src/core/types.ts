export type LatLng = {
  lat: number;
  lng: number;
};

export type TrackPoint = LatLng & {
  ele?: number;
  time?: number;
  /** Cumulative distance along track in meters */
  distanceM: number;
};

export type PhotoInput = {
  id: string;
  uri: string;
  name: string;
  takenAt?: number;
};

export type StoryPhoto = PhotoInput & {
  lat: number;
  lng: number;
  /** Progress along track 0..1 */
  t: number;
  distanceM: number;
};

export type StoryStats = {
  distanceKm: number;
  elevGainM: number;
  elevLossM: number;
  durationSec: number | null;
  pointCount: number;
  photoCount: number;
};

export type CourseKind = "hiking" | "drive";

export type Story = {
  id: string;
  name: string;
  kind: CourseKind;
  points: TrackPoint[];
  photos: StoryPhoto[];
  stats: StoryStats;
  bounds: {
    minLat: number;
    maxLat: number;
    minLng: number;
    maxLng: number;
  };
};
