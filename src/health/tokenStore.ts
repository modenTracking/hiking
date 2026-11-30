import { Platform } from "react-native";

const STRAVA_KEY = "strava.tokens.v1";

export type StravaTokens = {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  athleteId?: number;
};

async function storage() {
  if (Platform.OS === "web") {
    return {
      getItem: async (key: string) => {
        try {
          return globalThis.localStorage?.getItem(key) ?? null;
        } catch {
          return null;
        }
      },
      setItem: async (key: string, value: string) => {
        try {
          globalThis.localStorage?.setItem(key, value);
        } catch {
          // ignore
        }
      },
      deleteItem: async (key: string) => {
        try {
          globalThis.localStorage?.removeItem(key);
        } catch {
          // ignore
        }
      },
    };
  }
  const SecureStore = await import("expo-secure-store");
  return {
    getItem: (key: string) => SecureStore.getItemAsync(key),
    setItem: (key: string, value: string) => SecureStore.setItemAsync(key, value),
    deleteItem: (key: string) => SecureStore.deleteItemAsync(key),
  };
}

export async function loadStravaTokens(): Promise<StravaTokens | null> {
  const store = await storage();
  const raw = await store.getItem(STRAVA_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as StravaTokens;
  } catch {
    return null;
  }
}

export async function saveStravaTokens(tokens: StravaTokens): Promise<void> {
  const store = await storage();
  await store.setItem(STRAVA_KEY, JSON.stringify(tokens));
}

export async function clearStravaTokens(): Promise<void> {
  const store = await storage();
  await store.deleteItem(STRAVA_KEY);
}
