import Constants from "expo-constants";

type Extra = {
  stravaClientId?: string;
  stravaAuthProxyUrl?: string;
};

function extra(): Extra {
  return (Constants.expoConfig?.extra ?? {}) as Extra;
}

export function getStravaClientId(): string {
  return (
    process.env.EXPO_PUBLIC_STRAVA_CLIENT_ID ||
    extra().stravaClientId ||
    ""
  );
}

/** Token exchange proxy base URL (no trailing slash). */
export function getStravaAuthProxyUrl(): string {
  return (
    process.env.EXPO_PUBLIC_STRAVA_AUTH_PROXY_URL ||
    extra().stravaAuthProxyUrl ||
    "http://localhost:8787"
  );
}
