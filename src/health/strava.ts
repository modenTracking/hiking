import * as AuthSession from "expo-auth-session";
import * as WebBrowser from "expo-web-browser";
import type { PhotoInput } from "@/core/types";
import { getStravaAuthProxyUrl, getStravaClientId } from "./config";
import { DEMO_STRAVA_ACTIVITIES } from "./demoActivities";
import { kindFromSport } from "./kindFromSport";
import {
  clearStravaTokens,
  loadStravaTokens,
  saveStravaTokens,
  type StravaTokens,
} from "./tokenStore";
import type { ActivitySummary, ImportedActivity, RoutePoint } from "./types";
import { matchPhotosFromLibrary, mergePhotos } from "./matchPhotos";

WebBrowser.maybeCompleteAuthSession();

const STRAVA_AUTH = "https://www.strava.com/oauth/mobile/authorize";
const STRAVA_API = "https://www.strava.com/api/v3";

function redirectUri(): string {
  return AuthSession.makeRedirectUri({
    scheme: "moduhiking",
    path: "strava-auth",
  });
}

async function exchangeCode(code: string): Promise<StravaTokens> {
  const clientId = getStravaClientId();
  if (!clientId) {
    throw new Error(
      "Strava Client ID가 없습니다. EXPO_PUBLIC_STRAVA_CLIENT_ID를 설정하세요.",
    );
  }
  const res = await fetch(`${getStravaAuthProxyUrl()}/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: clientId,
      code,
      grant_type: "authorization_code",
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Strava 토큰 교환 실패: ${text || res.status}`);
  }
  const data = (await res.json()) as {
    access_token: string;
    refresh_token: string;
    expires_at: number;
    athlete?: { id: number };
  };
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresAt: data.expires_at * 1000,
    athleteId: data.athlete?.id,
  };
}

async function refreshTokens(tokens: StravaTokens): Promise<StravaTokens> {
  const clientId = getStravaClientId();
  const res = await fetch(`${getStravaAuthProxyUrl()}/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: clientId,
      refresh_token: tokens.refreshToken,
      grant_type: "refresh_token",
    }),
  });
  if (!res.ok) {
    await clearStravaTokens();
    throw new Error("Strava 세션이 만료되었습니다. 다시 연결하세요.");
  }
  const data = (await res.json()) as {
    access_token: string;
    refresh_token: string;
    expires_at: number;
  };
  const next: StravaTokens = {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresAt: data.expires_at * 1000,
    athleteId: tokens.athleteId,
  };
  await saveStravaTokens(next);
  return next;
}

export async function getValidStravaTokens(): Promise<StravaTokens | null> {
  const tokens = await loadStravaTokens();
  if (!tokens) return null;
  if (tokens.expiresAt > Date.now() + 60_000) return tokens;
  return refreshTokens(tokens);
}

export async function connectStrava(): Promise<StravaTokens> {
  const clientId = getStravaClientId();
  if (!clientId) {
    throw new Error(
      "Strava Client ID가 없습니다. EXPO_PUBLIC_STRAVA_CLIENT_ID를 설정하세요.",
    );
  }

  const discovery = {
    authorizationEndpoint: STRAVA_AUTH,
    tokenEndpoint: `${getStravaAuthProxyUrl()}/oauth/token`,
  };

  const request = new AuthSession.AuthRequest({
    clientId,
    scopes: ["read", "activity:read_all"],
    redirectUri: redirectUri(),
    usePKCE: false,
    extraParams: {
      approval_prompt: "auto",
    },
  });

  const result = await request.promptAsync(discovery);
  if (result.type !== "success" || !result.params.code) {
    throw new Error("Strava 로그인이 취소되었습니다.");
  }
  const tokens = await exchangeCode(String(result.params.code));
  await saveStravaTokens(tokens);
  return tokens;
}

export async function disconnectStrava(): Promise<void> {
  await clearStravaTokens();
}

async function stravaFetch<T>(path: string, accessToken: string): Promise<T> {
  const res = await fetch(`${STRAVA_API}${path}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    throw new Error(`Strava API 오류 (${res.status})`);
  }
  return res.json() as Promise<T>;
}

type StravaActivity = {
  id: number;
  name: string;
  sport_type?: string;
  type?: string;
  start_date: string;
  elapsed_time: number;
  distance: number;
  map?: { summary_polyline?: string | null };
};

export async function listStravaActivities(
  perPage = 30,
): Promise<ActivitySummary[]> {
  if (!getStravaClientId()) {
    return DEMO_STRAVA_ACTIVITIES;
  }
  let tokens = await getValidStravaTokens();
  if (!tokens) {
    tokens = await connectStrava();
  }
  const rows = await stravaFetch<StravaActivity[]>(
    `/athlete/activities?per_page=${perPage}`,
    tokens.accessToken,
  );
  return rows.map((row) => {
    const startAt = Date.parse(row.start_date);
    const endAt = startAt + row.elapsed_time * 1000;
    return {
      id: String(row.id),
      source: "strava" as const,
      title: row.name || "Strava 활동",
      kind: kindFromSport(row.sport_type || row.type),
      startAt,
      endAt,
      distanceM: row.distance,
      hasRoute: Boolean(row.map?.summary_polyline),
    };
  });
}

async function importDemoActivity(activityId: string): Promise<ImportedActivity> {
  const summary = DEMO_STRAVA_ACTIVITIES.find((a) => a.id === activityId);
  if (!summary) {
    throw new Error("데모 활동을 찾을 수 없습니다.");
  }
  const { getSampleCourse } = await import("@/samples/courses");
  const courseId = activityId === "demo-coast" ? "gangneung-coast" : "namsan-loop";
  const course = getSampleCourse(courseId);
  if (!course) {
    throw new Error("데모 코스 데이터가 없습니다.");
  }
  const { parseGpx } = await import("@/core/gpx");
  const parsed = parseGpx(course.gpxText);
  return {
    ...summary,
    points: parsed.points.map((p) => ({
      lat: p.lat,
      lng: p.lng,
      ele: p.ele,
      time: p.time,
    })),
    photos: course.photos,
  };
}

type StreamSet = {
  latlng?: { data: [number, number][] };
  altitude?: { data: number[] };
  time?: { data: number[] };
};

async function fetchStravaPhotos(
  activityId: string,
  accessToken: string,
): Promise<PhotoInput[]> {
  try {
    const photos = await stravaFetch<
      {
        unique_id?: string;
        urls?: Record<string, string>;
        created_at?: string;
      }[]
    >(`/activities/${activityId}/photos?size=600`, accessToken);
    return photos
      .map((p, index) => {
        const uri =
          p.urls?.["600"] ||
          p.urls?.["1000"] ||
          Object.values(p.urls ?? {})[0];
        if (!uri) return null;
        return {
          id: `strava-photo-${p.unique_id ?? index}`,
          uri,
          name: `strava-${index + 1}.jpg`,
          takenAt: p.created_at ? Date.parse(p.created_at) : undefined,
        } satisfies PhotoInput;
      })
      .filter((p): p is PhotoInput => p !== null);
  } catch {
    return [];
  }
}

export async function importStravaActivity(
  activityId: string,
): Promise<ImportedActivity> {
  if (activityId.startsWith("demo-") || !getStravaClientId()) {
    return importDemoActivity(activityId);
  }

  let tokens = await getValidStravaTokens();
  if (!tokens) tokens = await connectStrava();

  const detail = await stravaFetch<StravaActivity>(
    `/activities/${activityId}`,
    tokens.accessToken,
  );
  const streams = await stravaFetch<StreamSet>(
    `/activities/${activityId}/streams?keys=latlng,altitude,time&key_by_type=true`,
    tokens.accessToken,
  );

  const latlng = streams.latlng?.data ?? [];
  if (latlng.length === 0) {
    throw new Error(
      "이 활동에는 GPS 경로가 없습니다. GPX 파일로 가져와 주세요.",
    );
  }

  const startAt = Date.parse(detail.start_date);
  const endAt = startAt + detail.elapsed_time * 1000;
  const points: RoutePoint[] = latlng.map((pair, i) => ({
    lat: pair[0],
    lng: pair[1],
    ele: streams.altitude?.data?.[i],
    time:
      streams.time?.data?.[i] !== undefined
        ? startAt + streams.time.data[i] * 1000
        : undefined,
  }));

  const stravaPhotos = await fetchStravaPhotos(activityId, tokens.accessToken);
  const libraryPhotos = await matchPhotosFromLibrary({ startAt, endAt });

  return {
    id: String(detail.id),
    source: "strava",
    title: detail.name || "Strava 활동",
    kind: kindFromSport(detail.sport_type || detail.type),
    startAt,
    endAt,
    distanceM: detail.distance,
    hasRoute: true,
    points,
    photos: mergePhotos(stravaPhotos, libraryPhotos),
  };
}
