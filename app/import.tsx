import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { COURSE_KIND_LABEL } from "@/brand";
import { PrimaryButton } from "@/components/PrimaryButton";
import { buildStoryFromFiles } from "@/core/story";
import type { CourseKind, PhotoInput } from "@/core/types";
import { isOsHealthAvailable, osHealthLabel } from "@/health";
import { useStoryStore } from "@/store/storyStore";
import { colors, fonts, radii, spacing } from "@/theme/tokens";

async function readTextFromUri(uri: string): Promise<string> {
  if (Platform.OS === "web" && uri.startsWith("blob:")) {
    const res = await fetch(uri);
    return res.text();
  }
  const FileSystem = await import("expo-file-system/legacy");
  return FileSystem.readAsStringAsync(uri);
}

export default function ImportScreen() {
  const router = useRouter();
  const setStory = useStoryStore((s) => s.setStory);
  const [kind, setKind] = useState<CourseKind>("hiking");
  const [gpxName, setGpxName] = useState<string | null>(null);
  const [gpxText, setGpxText] = useState<string | null>(null);
  const [photos, setPhotos] = useState<PhotoInput[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const showOsHealth = isOsHealthAvailable();

  const pickGpx = async () => {
    setError(null);
    const result = await DocumentPicker.getDocumentAsync({
      type: ["application/gpx+xml", "text/xml", "application/xml", "*/*"],
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (result.canceled || !result.assets?.[0]) return;
    const asset = result.assets[0];
    try {
      const text = await readTextFromUri(asset.uri);
      if (!text.includes("<gpx") && !text.includes("<GPX")) {
        throw new Error("GPX 형식이 아닙니다.");
      }
      setGpxText(text);
      setGpxName(asset.name ?? "route.gpx");
    } catch (e) {
      setError(e instanceof Error ? e.message : "GPX를 읽지 못했습니다.");
    }
  };

  const pickPhotos = async () => {
    setError(null);
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      quality: 0.85,
      exif: true,
    });
    if (result.canceled) return;
    const next: PhotoInput[] = result.assets.map((asset, index) => {
      const exifTime = asset.exif?.DateTimeOriginal as string | undefined;
      let takenAt: number | undefined;
      if (exifTime && /^\d{4}:\d{2}:\d{2}/.test(exifTime)) {
        const normalized = exifTime.replace(
          /^(\d{4}):(\d{2}):(\d{2})/,
          "$1-$2-$3",
        );
        const ms = Date.parse(normalized);
        takenAt = Number.isFinite(ms) ? ms : undefined;
      }
      return {
        id: `photo-${Date.now()}-${index}`,
        uri: asset.uri,
        name: asset.fileName ?? `photo-${index + 1}.jpg`,
        takenAt,
      };
    });
    setPhotos(next);
  };

  const loadSample = async () => {
    setError(null);
    setBusy(true);
    try {
      const sample = await import("@/samples/sampleStory");
      setGpxText(sample.SAMPLE_GPX);
      setGpxName("sample-trail.gpx");
      setPhotos(sample.SAMPLE_PHOTOS);
    } catch (e) {
      setError(e instanceof Error ? e.message : "샘플을 불러오지 못했습니다.");
    } finally {
      setBusy(false);
    }
  };

  const build = async () => {
    if (!gpxText) {
      setError("먼저 GPX를 선택하세요.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const story = await buildStoryFromFiles({ gpxText, photos, kind });
      setStory(story);
      router.push("/preview");
    } catch (e) {
      setError(e instanceof Error ? e.message : "코스를 만들지 못했습니다.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>뒤로</Text>
        </Pressable>
        <Text style={styles.title}>코스 만들기</Text>
        <Text style={styles.copy}>
          Strava·헬스 앱에서 가져오거나, GPX와 사진을 직접 올리면 지도 스토리
          영상을 만듭니다.
        </Text>

        <View style={styles.panel}>
          <Text style={styles.panelLabel}>연동해서 가져오기</Text>
          <PrimaryButton
            label="Strava에서 가져오기"
            onPress={() =>
              router.push({
                pathname: "/import-health",
                params: { provider: "strava" },
              })
            }
          />
          {showOsHealth ? (
            <PrimaryButton
              label={`${osHealthLabel()}에서 가져오기`}
              onPress={() =>
                router.push({
                  pathname: "/import-health",
                  params: { provider: "os_health" },
                })
              }
              variant="ghost"
            />
          ) : (
            <Text style={styles.hint}>
              애플 건강 / Health Connect는 iOS·Android 개발 빌드에서 사용할 수
              있습니다. 웹에서는 Strava 또는 GPX를 이용하세요.
            </Text>
          )}
        </View>

        <View style={styles.panel}>
          <Text style={styles.panelLabel}>코스 종류</Text>
          <View style={styles.kindRow}>
            {(["hiking", "drive"] as const).map((value) => {
              const active = kind === value;
              return (
                <Pressable
                  key={value}
                  onPress={() => setKind(value)}
                  style={[styles.kindChip, active && styles.kindChipActive]}
                >
                  <Text
                    style={[
                      styles.kindChipLabel,
                      active && styles.kindChipLabelActive,
                    ]}
                  >
                    {COURSE_KIND_LABEL[value]}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.panel}>
          <Text style={styles.panelLabel}>GPX (직접 선택)</Text>
          <Text style={styles.panelValue}>{gpxName ?? "선택되지 않음"}</Text>
          <PrimaryButton label="GPX 선택" onPress={pickGpx} variant="ghost" />
        </View>

        <View style={styles.panel}>
          <Text style={styles.panelLabel}>사진 (직접 선택)</Text>
          <Text style={styles.panelValue}>
            {photos.length > 0 ? `${photos.length}장` : "선택되지 않음"}
          </Text>
          <PrimaryButton label="사진 선택" onPress={pickPhotos} variant="ghost" />
        </View>

        <PrimaryButton label="샘플로 시작" onPress={loadSample} variant="ghost" />
        <PrimaryButton
          label={busy ? "만드는 중…" : "미리보기 열기"}
          onPress={build}
          disabled={busy || !gpxText}
        />
        {busy ? <ActivityIndicator color={colors.amber} /> : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.pine },
  content: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxl,
  },
  back: {
    fontFamily: fonts.bodyMedium,
    color: colors.mist,
    marginBottom: spacing.sm,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 40,
    color: colors.paper,
  },
  copy: {
    fontFamily: fonts.body,
    fontSize: 16,
    lineHeight: 24,
    color: colors.mist,
    marginBottom: spacing.sm,
  },
  panel: {
    backgroundColor: colors.pineMid,
    borderRadius: radii.md,
    padding: spacing.md,
    gap: spacing.sm,
    borderBottomWidth: 4,
    borderBottomColor: "rgba(44,36,30,0.08)",
  },
  panelLabel: {
    fontFamily: fonts.bodyBold,
    color: colors.brand,
    fontSize: 13,
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
  panelValue: {
    fontFamily: fonts.body,
    color: colors.paper,
    fontSize: 16,
  },
  hint: {
    fontFamily: fonts.body,
    color: colors.mist,
    fontSize: 13,
    lineHeight: 20,
  },
  kindRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  kindChip: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: radii.pill,
    borderWidth: 2,
    borderColor: "rgba(0,112,74,0.28)",
    backgroundColor: colors.pine,
  },
  kindChipActive: {
    backgroundColor: colors.brand,
    borderColor: colors.brand,
  },
  kindChipLabel: {
    fontFamily: fonts.bodyBold,
    color: colors.paper,
    fontSize: 15,
  },
  kindChipLabelActive: {
    color: colors.pineMid,
  },
  error: {
    fontFamily: fonts.body,
    color: colors.danger,
    fontSize: 14,
  },
});
