import { kindFromSport } from "./kindFromSport";
import { matchPhotosFromLibrary } from "./matchPhotos";
import type { ActivitySummary, ImportedActivity, RoutePoint } from "./types";

type HKModule = {
  isHealthDataAvailableAsync: () => Promise<boolean>;
  requestAuthorization: (
    toShare: readonly string[],
    toRead: readonly string[],
  ) => Promise<boolean>;
  queryWorkoutSamples: (options: {
    limit?: number;
    ascending?: boolean;
    distanceUnit?: string;
  }) => Promise<
    {
      uuid: string;
      startDate: Date;
      endDate: Date;
      workoutActivityType?: number | string;
      duration?: number;
      totalDistance?: { quantity?: number };
      getWorkoutRoutes: () => Promise<
        {
          locations: {
            latitude: number;
            longitude: number;
            altitude?: number;
            date?: Date;
          }[];
        }[]
      >;
    }[]
  >;
};

async function loadHealthkit(): Promise<HKModule> {
  try {
    return (await import(
      "@kingstinct/react-native-healthkit"
    )) as unknown as HKModule;
  } catch {
    throw new Error(
      "HealthKit 모듈이 없습니다. prebuild 후 iOS 개발 빌드를 설치하세요.",
    );
  }
}

const READ_TYPES = [
  "HKWorkoutTypeIdentifier",
  "HKWorkoutRouteTypeIdentifier",
] as const;

function workoutKind(activityType: string | number | undefined): string {
  if (activityType === 13 || activityType === "cycling") return "cycling";
  if (activityType === 24 || activityType === "hiking") return "hiking";
  return String(activityType ?? "hiking");
}

export async function listHealthkitActivities(
  limit = 30,
): Promise<ActivitySummary[]> {
  const HK = await loadHealthkit();
  const available = await HK.isHealthDataAvailableAsync();
  if (!available) {
    throw new Error("이 기기에서 HealthKit을 사용할 수 없습니다.");
  }

  await HK.requestAuthorization([], [...READ_TYPES]);

  const workouts = await HK.queryWorkoutSamples({
    limit,
    ascending: false,
    distanceUnit: "m",
  });

  return workouts.map((w) => {
    const startAt = new Date(w.startDate).getTime();
    const endAt = new Date(w.endDate).getTime();
    return {
      id: String(w.uuid),
      source: "healthkit" as const,
      title: w.workoutActivityType
        ? `운동 · ${String(w.workoutActivityType)}`
        : "애플 건강 운동",
      kind: kindFromSport(workoutKind(w.workoutActivityType)),
      startAt,
      endAt,
      distanceM: w.totalDistance?.quantity,
      hasRoute: true,
    };
  });
}

export async function importHealthkitActivity(
  workoutId: string,
): Promise<ImportedActivity> {
  const HK = await loadHealthkit();
  await HK.requestAuthorization([], [...READ_TYPES]);

  const workouts = await HK.queryWorkoutSamples({
    limit: 50,
    ascending: false,
    distanceUnit: "m",
  });
  const workout = workouts.find((w) => String(w.uuid) === workoutId);
  if (!workout) {
    throw new Error("선택한 운동을 찾을 수 없습니다.");
  }

  const startAt = new Date(workout.startDate).getTime();
  const endAt = new Date(workout.endDate).getTime();

  let points: RoutePoint[] = [];
  try {
    const routes = await workout.getWorkoutRoutes();
    const locations = routes?.[0]?.locations ?? [];
    points = locations.map((loc) => ({
      lat: loc.latitude,
      lng: loc.longitude,
      ele: loc.altitude,
      time: loc.date ? new Date(loc.date).getTime() : undefined,
    }));
  } catch {
    points = [];
  }

  if (points.length === 0) {
    throw new Error(
      "이 운동에는 저장된 GPS 경로가 없습니다. GPX 파일로 가져와 주세요.",
    );
  }

  const photos = await matchPhotosFromLibrary({ startAt, endAt });

  return {
    id: String(workout.uuid),
    source: "healthkit",
    title: workout.workoutActivityType
      ? `운동 · ${String(workout.workoutActivityType)}`
      : "애플 건강 운동",
    kind: kindFromSport(workoutKind(workout.workoutActivityType)),
    startAt,
    endAt,
    distanceM: workout.totalDistance?.quantity,
    hasRoute: true,
    points,
    photos,
  };
}

export function isHealthkitSupported(): boolean {
  return true;
}
