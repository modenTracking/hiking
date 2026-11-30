import { alignPhotosToTrack, enrichPhotos } from "./photos";
import { parseGpx } from "./gpx";
import { computeBounds, computeStats } from "./stats";
import type { CourseKind, PhotoInput, Story } from "./types";

export async function buildStoryFromFiles(input: {
  gpxText: string;
  photos: PhotoInput[];
  kind?: CourseKind;
  id?: string;
  name?: string;
}): Promise<Story> {
  const { name, points } = parseGpx(input.gpxText);
  const enriched = await enrichPhotos(input.photos);
  const photos = alignPhotosToTrack(points, enriched);
  const stats = computeStats(points, photos);
  return {
    id: input.id ?? `story-${Date.now()}`,
    name: input.name ?? name,
    kind: input.kind ?? "hiking",
    points,
    photos,
    stats,
    bounds: computeBounds(points),
  };
}
