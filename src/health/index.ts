import { Platform } from "react-native";
import {
  importHealthConnectActivity,
  isHealthConnectSupported,
  listHealthConnectActivities,
} from "./healthConnect";
import {
  importHealthkitActivity,
  isHealthkitSupported,
  listHealthkitActivities,
} from "./healthkit";
import {
  connectStrava,
  disconnectStrava,
  getValidStravaTokens,
  importStravaActivity,
  listStravaActivities,
} from "./strava";
import { pointsToGpx } from "./toGpx";
import type { ActivitySource, ActivitySummary, ImportedActivity } from "./types";

export type HealthProvider = "strava" | "os_health";

export function osHealthLabel(): string {
  if (Platform.OS === "ios") return "애플 건강";
  if (Platform.OS === "android") return "Health Connect";
  return "헬스 앱";
}

export function isOsHealthAvailable(): boolean {
  return isHealthkitSupported() || isHealthConnectSupported();
}

export async function listActivities(
  provider: HealthProvider,
): Promise<ActivitySummary[]> {
  if (provider === "strava") return listStravaActivities();
  if (Platform.OS === "ios") return listHealthkitActivities();
  if (Platform.OS === "android") return listHealthConnectActivities();
  throw new Error("이 플랫폼에서는 OS 헬스를 지원하지 않습니다.");
}

export async function importActivity(
  provider: HealthProvider,
  activityId: string,
): Promise<ImportedActivity> {
  if (provider === "strava") return importStravaActivity(activityId);
  if (Platform.OS === "ios") return importHealthkitActivity(activityId);
  if (Platform.OS === "android") return importHealthConnectActivity(activityId);
  throw new Error("이 플랫폼에서는 OS 헬스를 지원하지 않습니다.");
}

export function activityToGpx(activity: ImportedActivity): string {
  return pointsToGpx(activity.title, activity.points);
}

export {
  connectStrava,
  disconnectStrava,
  getValidStravaTokens,
  pointsToGpx,
};
export type { ActivitySource, ActivitySummary, ImportedActivity };
