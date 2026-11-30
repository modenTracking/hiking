import type { LatLng, TrackPoint } from "./types";

const R = 6371000;

export function haversineM(a: LatLng, b: LatLng): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function withCumulativeDistance(
  points: Omit<TrackPoint, "distanceM">[],
): TrackPoint[] {
  let total = 0;
  return points.map((p, i) => {
    if (i > 0) total += haversineM(points[i - 1], p);
    return { ...p, distanceM: total };
  });
}

export function interpolateAlongTrack(
  points: TrackPoint[],
  t: number,
): TrackPoint {
  if (points.length === 0) {
    return { lat: 0, lng: 0, distanceM: 0 };
  }
  if (points.length === 1 || t <= 0) return points[0];
  if (t >= 1) return points[points.length - 1];

  const target = points[points.length - 1].distanceM * t;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    if (target <= b.distanceM) {
      const span = b.distanceM - a.distanceM || 1;
      const u = (target - a.distanceM) / span;
      return {
        lat: a.lat + (b.lat - a.lat) * u,
        lng: a.lng + (b.lng - a.lng) * u,
        ele:
          a.ele !== undefined && b.ele !== undefined
            ? a.ele + (b.ele - a.ele) * u
            : a.ele ?? b.ele,
        time:
          a.time !== undefined && b.time !== undefined
            ? a.time + (b.time - a.time) * u
            : a.time ?? b.time,
        distanceM: target,
      };
    }
  }
  return points[points.length - 1];
}

/** Project a point onto the track; returns nearest sample progress 0..1 */
export function nearestOnTrack(
  points: TrackPoint[],
  point: LatLng,
): { t: number; lat: number; lng: number; distanceM: number } {
  if (points.length === 0) {
    return { t: 0, lat: point.lat, lng: point.lng, distanceM: 0 };
  }
  let best = {
    dist: Infinity,
    t: 0,
    lat: points[0].lat,
    lng: points[0].lng,
    distanceM: 0,
  };
  const total = points[points.length - 1].distanceM || 1;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const samples = 8;
    for (let s = 0; s <= samples; s++) {
      const u = s / samples;
      const lat = a.lat + (b.lat - a.lat) * u;
      const lng = a.lng + (b.lng - a.lng) * u;
      const d = haversineM(point, { lat, lng });
      if (d < best.dist) {
        const distanceM = a.distanceM + (b.distanceM - a.distanceM) * u;
        best = {
          dist: d,
          t: distanceM / total,
          lat,
          lng,
          distanceM,
        };
      }
    }
  }
  return best;
}

export function bearingDeg(a: LatLng, b: LatLng): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const toDeg = (r: number) => (r * 180) / Math.PI;
  const φ1 = toRad(a.lat);
  const φ2 = toRad(b.lat);
  const Δλ = toRad(b.lng - a.lng);
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x =
    Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}
