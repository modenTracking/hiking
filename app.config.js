const appJson = require("./app.json");

module.exports = ({ config }) => {
  const base = appJson.expo;
  return {
    ...config,
    ...base,
    extra: {
      ...(base.extra ?? {}),
      stravaClientId: process.env.EXPO_PUBLIC_STRAVA_CLIENT_ID ?? "",
      stravaAuthProxyUrl:
        process.env.EXPO_PUBLIC_STRAVA_AUTH_PROXY_URL ??
        "http://localhost:8787",
    },
    plugins: [
      "expo-router",
      "expo-font",
      "expo-secure-store",
      [
        "expo-media-library",
        {
          photosPermission:
            "운동 시간대에 찍은 사진을 코스에 자동으로 맞추기 위해 사진 접근이 필요합니다.",
          savePhotosPermission: false,
          isAccessMediaLocationEnabled: true,
        },
      ],
      [
        "expo-build-properties",
        {
          android: {
            minSdkVersion: 26,
            compileSdkVersion: 35,
            targetSdkVersion: 35,
          },
          ios: {
            deploymentTarget: "15.1",
          },
        },
      ],
      "react-native-health-connect",
      [
        "@kingstinct/react-native-healthkit",
        {
          NSHealthShareUsageDescription:
            "애플 건강에 저장된 운동 경로를 가져와 코스 스토리를 만들기 위해 사용합니다.",
          NSHealthUpdateUsageDescription:
            "운동 데이터는 읽기만 하며 건강 기록을 수정하지 않습니다.",
        },
      ],
    ],
    ios: {
      ...base.ios,
      infoPlist: {
        ...(base.ios?.infoPlist ?? {}),
        NSHealthShareUsageDescription:
          "애플 건강에 저장된 운동 경로를 가져와 코스 스토리를 만들기 위해 사용합니다.",
        NSHealthUpdateUsageDescription:
          "운동 데이터는 읽기만 하며 건강 기록을 수정하지 않습니다.",
        NSPhotoLibraryUsageDescription:
          "운동 시간대 사진을 코스에 자동으로 맞추기 위해 사진 접근이 필요합니다.",
      },
    },
    android: {
      ...base.android,
      permissions: [
        ...(base.android?.permissions ?? []),
        "android.permission.health.READ_EXERCISE",
        "android.permission.health.READ_EXERCISE_ROUTES",
        "android.permission.READ_MEDIA_IMAGES",
      ],
    },
  };
};
