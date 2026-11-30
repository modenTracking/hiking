import { Platform } from "react-native";
import type { PhotoInput } from "@/core/types";

const DEFAULT_BUFFER_MS = 5 * 60_000;

/**
 * Collect gallery photos taken during the activity window.
 * No-ops on web (MediaLibrary unavailable).
 */
export async function matchPhotosFromLibrary(input: {
  startAt: number;
  endAt: number;
  bufferMs?: number;
  maxCount?: number;
}): Promise<PhotoInput[]> {
  if (Platform.OS === "web") return [];

  const buffer = input.bufferMs ?? DEFAULT_BUFFER_MS;
  const maxCount = input.maxCount ?? 40;
  const createdAfter = new Date(input.startAt - buffer);
  const createdBefore = new Date(input.endAt + buffer);

  try {
    const MediaLibrary = await import("expo-media-library");
    const permission = await MediaLibrary.requestPermissionsAsync();
    if (!permission.granted) return [];

    const page = await MediaLibrary.getAssetsAsync({
      first: maxCount,
      mediaType: MediaLibrary.MediaType.photo,
      createdAfter,
      createdBefore,
      sortBy: [[MediaLibrary.SortBy.creationTime, false]],
    });

    const photos: PhotoInput[] = [];
    for (const asset of page.assets) {
      let uri = asset.uri;
      try {
        const info = await MediaLibrary.getAssetInfoAsync(asset);
        if (info.localUri) uri = info.localUri;
      } catch {
        // keep asset.uri
      }
      photos.push({
        id: `ml-${asset.id}`,
        uri,
        name: asset.filename || `photo-${asset.id}.jpg`,
        takenAt: asset.creationTime,
      });
    }
    return photos;
  } catch {
    return [];
  }
}

export function mergePhotos(
  primary: PhotoInput[],
  secondary: PhotoInput[],
): PhotoInput[] {
  const seen = new Set<string>();
  const out: PhotoInput[] = [];
  for (const photo of [...primary, ...secondary]) {
    const key = `${photo.uri}|${photo.takenAt ?? ""}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(photo);
  }
  return out;
}
