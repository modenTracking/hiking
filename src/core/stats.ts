import type { StoryPhoto, StoryStats, TrackPoint } from "./types";

export function computeStats(
  points: TrackPoint[],
  photos: StoryPhoto[],
): StoryStats {
  let elevGainM = 0;
  let elevLossM = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1].ele;
    const b = points[i].ele;
    if (a === undefined || b === undefined) continue;
    const d = b - a;
    if (d > 0) elevGainM += d;
    else elevLossM += -d;
  }

  const firstTime = points.find((p) => p.time !== undefined)?.time;
  const lastTime = [...points].reverse().find((p) => p.time !== undefined)?.time;
  const durationSec =
    firstTime !== undefined && lastTime !== undefined
      ? Math.max(0, (lastTime - firstTime) / 1000)
      : null;

  const distanceM = points[points.length - 1]?.distanceM ?? 0;

  return {
    distanceKm: distanceM / 1000,
    elevGainM,
    elevLossM,
    durationSec,
    pointCount: points.length,
    photoCount: photos.length,
  };
}

export function computeBounds(points: TrackPoint[]) {
  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;
  for (const p of points) {
    minLat = Math.min(minLat, p.lat);
    maxLat = Math.max(maxLat, p.lat);
    minLng = Math.min(minLng, p.lng);
    maxLng = Math.max(maxLng, p.lng);
  }
  return { minLat, maxLat, minLng, maxLng };
}
