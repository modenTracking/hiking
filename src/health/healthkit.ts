import type { ActivitySummary, ImportedActivity } from "./types";

export async function listHealthkitActivities(
  _limit = 30,
): Promise<ActivitySummary[]> {
  throw new Error(
    "애플 건강 연동은 iOS 개발 빌드(dev client)에서만 사용할 수 있습니다.",
  );
}

export async function importHealthkitActivity(
  _workoutId: string,
): Promise<ImportedActivity> {
  throw new Error(
    "애플 건강 연동은 iOS 개발 빌드(dev client)에서만 사용할 수 있습니다.",
  );
}

export function isHealthkitSupported(): boolean {
  return false;
}
