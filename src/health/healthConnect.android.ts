import { kindFromSport } from "./kindFromSport";
import { matchPhotosFromLibrary } from "./matchPhotos";
import type { ActivitySummary, ImportedActivity, RoutePoint } from "./types";

type HCModule = {
  SdkAvailabilityStatus: { SDK_AVAILABLE: number };
  getSdkStatus: () => Promise<number>;
  initialize: () => Promise<boolean>;
  requestPermission: (
    permissions: { accessType: string; recordType: string }[],
  ) => Promise<unknown[]>;
  readRecords: (
    recordType: string,
    options: Record<string, unknown>,
  ) => Promise<{
    records?: {
      startTime: string;
      endTime: string;
      title?: string;
      exerciseType?: number | string;
      metadata?: { id?: string };
      exerciseRoute?: {
        type?: number;
        route?: {
          time: string;
          latitude: number;
          longitude: number;
          altitude?: { inMeters?: number };
        }[];
      };
    }[];
  }>;
  requestExerciseRoute: (recordId: string) => Promise<{
    type?: number;
    route?: {
      time: string;
      latitude: number;
      longitude: number;
      altitude?: { inMeters?: number };
    }[];
  }>;
};

async function loadHc(): Promise<HCModule> {
  try {
    return (await import(
      "react-native-health-connect"
    )) as unknown as HCModule;
  } catch {
    throw new Error(
      "Health Connect 모듈이 없습니다. prebuild 후 Android 개발 빌드를 설치하세요.",
    );
  }
}

function altitudeM(
  altitude: { inMeters?: number } | number | undefined,
): number | undefined {
  if (typeof altitude === "number") return altitude;
  if (altitude && typeof altitude.inMeters === "number") return altitude.inMeters;
  return undefined;
}

export async function listHealthConnectActivities(
  limit = 30,
): Promise<ActivitySummary[]> {
  const HC = await loadHc();
  const status = await HC.getSdkStatus();
  if (status !== HC.SdkAvailabilityStatus.SDK_AVAILABLE) {
    throw new Error(
      "기기에서 Health Connect를 사용할 수 없습니다. Play 스토어에서 Health Connect를 설치하세요.",
    );
  }

  await HC.initialize();
  const granted = await HC.requestPermission([
    { accessType: "read", recordType: "ExerciseSession" },
  ]);
  if (!granted?.length) {
    throw new Error("Health Connect 권한이 거부되었습니다.");
  }

  const result = await HC.readRecords("ExerciseSession", {
    timeRangeFilter: {
      operator: "between",
      startTime: new Date(Date.now() - 1000 * 60 * 60 * 24 * 90).toISOString(),
      endTime: new Date().toISOString(),
    },
    ascendingOrder: false,
    pageSize: limit,
  });

  return (result.records ?? []).map((row) => {
    const startAt = Date.parse(row.startTime);
    const endAt = Date.parse(row.endTime);
    const title =
      row.title ||
      (row.exerciseType
        ? `운동 · ${String(row.exerciseType)}`
        : "Health Connect 운동");
    const routeLen = row.exerciseRoute?.route?.length ?? 0;
    return {
      id: String(row.metadata?.id ?? `${row.startTime}-${row.endTime}`),
      source: "health_connect" as const,
      title,
      kind: kindFromSport(String(row.exerciseType ?? title)),
      startAt,
      endAt,
      hasRoute: routeLen > 0,
    };
  });
}

export async function importHealthConnectActivity(
  sessionId: string,
): Promise<ImportedActivity> {
  const HC = await loadHc();
  await HC.initialize();
  await HC.requestPermission([
    { accessType: "read", recordType: "ExerciseSession" },
  ]);

  const result = await HC.readRecords("ExerciseSession", {
    timeRangeFilter: {
      operator: "between",
      startTime: new Date(Date.now() - 1000 * 60 * 60 * 24 * 90).toISOString(),
      endTime: new Date().toISOString(),
    },
    ascendingOrder: false,
    pageSize: 50,
  });

  const session = (result.records ?? []).find(
    (row) =>
      String(row.metadata?.id ?? `${row.startTime}-${row.endTime}`) ===
      sessionId,
  );
  if (!session) {
    throw new Error("선택한 운동을 찾을 수 없습니다.");
  }

  const startAt = Date.parse(session.startTime);
  const endAt = Date.parse(session.endTime);

  let points: RoutePoint[] = [];
  const embedded = session.exerciseRoute?.route ?? [];
  if (embedded.length > 0) {
    points = embedded.map((p) => ({
      lat: p.latitude,
      lng: p.longitude,
      ele: altitudeM(p.altitude),
      time: p.time ? Date.parse(p.time) : undefined,
    }));
  } else {
    try {
      const route = await HC.requestExerciseRoute(
        session.metadata?.id ?? sessionId,
      );
      const routePoints = route?.route ?? [];
      points = routePoints.map((p) => ({
        lat: p.latitude,
        lng: p.longitude,
        ele: altitudeM(p.altitude),
        time: p.time ? Date.parse(p.time) : undefined,
      }));
    } catch {
      points = [];
    }
  }

  if (points.length === 0) {
    throw new Error(
      "이 운동에는 저장된 GPS 경로가 없거나 경로 읽기 권한이 없습니다. GPX 파일로 가져와 주세요.",
    );
  }

  const photos = await matchPhotosFromLibrary({ startAt, endAt });
  const title =
    session.title ||
    (session.exerciseType
      ? `운동 · ${String(session.exerciseType)}`
      : "Health Connect 운동");

  return {
    id: sessionId,
    source: "health_connect",
    title,
    kind: kindFromSport(String(session.exerciseType ?? title)),
    startAt,
    endAt,
    hasRoute: true,
    points,
    photos,
  };
}

export function isHealthConnectSupported(): boolean {
  return true;
}
