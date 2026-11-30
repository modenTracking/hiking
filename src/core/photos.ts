import exifr from "exifr";
import { nearestOnTrack } from "./geo";
import type { PhotoInput, StoryPhoto, TrackPoint } from "./types";

async function readTakenAt(uri: string): Promise<number | undefined> {
  try {
    const exif = await exifr.parse(uri, {
      pick: ["DateTimeOriginal", "CreateDate", "ModifyDate"],
    });
    const raw =
      exif?.DateTimeOriginal ?? exif?.CreateDate ?? exif?.ModifyDate ?? null;
    if (raw instanceof Date) return raw.getTime();
    if (typeof raw === "string") {
      const ms = Date.parse(raw);
      return Number.isFinite(ms) ? ms : undefined;
    }
  } catch {
    // EXIF optional
  }
  return undefined;
}

export async function enrichPhotos(
  inputs: PhotoInput[],
): Promise<PhotoInput[]> {
  const out: PhotoInput[] = [];
  for (const photo of inputs) {
    const takenAt = photo.takenAt ?? (await readTakenAt(photo.uri));
    out.push({ ...photo, takenAt });
  }
  return out;
}

/**
 * Place photos on the track.
 * Prefer EXIF time mapped into track time range; otherwise distribute evenly.
 */
export function alignPhotosToTrack(
  points: TrackPoint[],
  photos: PhotoInput[],
): StoryPhoto[] {
  if (points.length === 0) return [];
  const total = points[points.length - 1].distanceM || 1;
  const times = points
    .map((p) => p.time)
    .filter((t): t is number => t !== undefined);
  const hasTime = times.length >= 2;
  const tMin = hasTime ? Math.min(...times) : 0;
  const tMax = hasTime ? Math.max(...times) : 1;

  const timed = photos.filter((p) => p.takenAt !== undefined);
  const untimed = photos.filter((p) => p.takenAt === undefined);

  const placed: StoryPhoto[] = [];

  for (const photo of timed) {
    let t = 0.5;
    if (hasTime && photo.takenAt !== undefined) {
      t = (photo.takenAt - tMin) / (tMax - tMin || 1);
      t = Math.min(1, Math.max(0, t));
    }
    // Snap using progress distance, then refine with nearest for lat/lng
    const distanceM = total * t;
    const approx = nearestOnTrack(points, {
      lat: points[Math.floor(t * (points.length - 1))].lat,
      lng: points[Math.floor(t * (points.length - 1))].lng,
    });
    // Prefer time-based progress when track times exist
    const useT = hasTime ? t : approx.t;
    const idx = Math.min(
      points.length - 1,
      Math.max(0, Math.round(useT * (points.length - 1))),
    );
    const anchor = points[idx];
    const snapped = nearestOnTrack(points, anchor);
    placed.push({
      ...photo,
      lat: snapped.lat,
      lng: snapped.lng,
      t: hasTime ? t : snapped.t,
      distanceM: hasTime ? distanceM : snapped.distanceM,
    });
  }

  untimed.forEach((photo, i) => {
    const t = (i + 1) / (untimed.length + 1);
    const idx = Math.min(
      points.length - 1,
      Math.max(0, Math.round(t * (points.length - 1))),
    );
    const snapped = nearestOnTrack(points, points[idx]);
    placed.push({
      ...photo,
      lat: snapped.lat,
      lng: snapped.lng,
      t: snapped.t,
      distanceM: snapped.distanceM,
    });
  });

  return placed.sort((a, b) => a.t - b.t);
}
