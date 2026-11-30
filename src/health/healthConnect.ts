import type { ActivitySummary, ImportedActivity } from "./types";

export async function listHealthConnectActivities(
  _limit = 30,
): Promise<ActivitySummary[]> {
  throw new Error(
    "Health Connect 연동은 Android 개발 빌드(dev client)에서만 사용할 수 있습니다.",
  );
}

export async function importHealthConnectActivity(
  _sessionId: string,
): Promise<ImportedActivity> {
  throw new Error(
    "Health Connect 연동은 Android 개발 빌드(dev client)에서만 사용할 수 있습니다.",
  );
}

export function isHealthConnectSupported(): boolean {
  return false;
}
