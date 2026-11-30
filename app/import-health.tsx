import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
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
import {
  activityToGpx,
  connectStrava,
  disconnectStrava,
  getValidStravaTokens,
  importActivity,
  listActivities,
  osHealthLabel,
  type ActivitySummary,
  type HealthProvider,
} from "@/health";
import { getStravaClientId } from "@/health/config";
import { useStoryStore } from "@/store/storyStore";
import { colors, fonts, radii, spacing } from "@/theme/tokens";

function formatDistance(m?: number): string {
  if (m === undefined || !Number.isFinite(m)) return "";
  return `${(m / 1000).toFixed(1)} km`;
}

function formatWhen(startAt: number, endAt: number): string {
  const d = new Date(startAt);
  const date = `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`;
  const mins = Math.max(1, Math.round((endAt - startAt) / 60_000));
  return `${date} · ${mins}분`;
}

export default function ImportHealthScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ provider?: string }>();
  const provider: HealthProvider =
    params.provider === "os_health" ? "os_health" : "strava";
  const setStory = useStoryStore((s) => s.setStory);

  const [items, setItems] = useState<ActivitySummary[]>([]);
  const [busy, setBusy] = useState(false);
  const [loadingList, setLoadingList] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [stravaConnected, setStravaConnected] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const title =
    provider === "strava" ? "Strava에서 가져오기" : `${osHealthLabel()}에서 가져오기`;

  const refresh = useCallback(async () => {
    setLoadingList(true);
    setError(null);
    setInfo(null);
    try {
      if (provider === "strava") {
        const tokens = await getValidStravaTokens();
        setStravaConnected(Boolean(tokens));
      }
      const list = await listActivities(provider);
      setItems(list);
      if (list.length === 0) {
        setInfo("최근 활동이 없습니다.");
      }
    } catch (e) {
      setItems([]);
      setError(e instanceof Error ? e.message : "활동을 불러오지 못했습니다.");
    } finally {
      setLoadingList(false);
    }
  }, [provider]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const onConnectStrava = async () => {
    setBusy(true);
    setError(null);
    try {
      await connectStrava();
      setStravaConnected(true);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Strava 연결 실패");
    } finally {
      setBusy(false);
    }
  };

  const onDisconnectStrava = async () => {
    await disconnectStrava();
    setStravaConnected(false);
    setItems([]);
    setInfo("Strava 연결이 해제되었습니다.");
  };

  const onImport = async (item: ActivitySummary) => {
    setSelectedId(item.id);
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      if (!item.hasRoute && provider === "strava") {
        setInfo("경로 요약이 약할 수 있습니다. 상세 경로를 불러오는 중…");
      }
      const activity = await importActivity(provider, item.id);
      const gpxText = activityToGpx(activity);
      const story = await buildStoryFromFiles({
        gpxText,
        photos: activity.photos,
        kind: activity.kind,
        name: activity.title,
        id: `${activity.source}-${activity.id}`,
      });
      setStory(story);
      if (activity.photos.length === 0) {
        setInfo(
          "경로를 가져왔습니다. 매칭된 사진이 없어 미리보기에서 사진 없이 진행합니다.",
        );
      }
      router.push("/preview");
    } catch (e) {
      setError(e instanceof Error ? e.message : "가져오기에 실패했습니다.");
    } finally {
      setBusy(false);
      setSelectedId(null);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>뒤로</Text>
        </Pressable>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.copy}>
          최근 활동을 선택하면 GPS 경로와 시간대 사진을 맞춰 코스를 만듭니다.
          경로가 없는 활동은 GPX 파일로 가져와 주세요.
        </Text>

        {provider === "strava" ? (
          <View style={styles.panel}>
            <Text style={styles.panelLabel}>계정</Text>
            {!getStravaClientId() ? (
              <Text style={styles.panelValue}>
                Client ID 미설정 · 데모 활동으로 미리 볼 수 있습니다. `.env`에
                EXPO_PUBLIC_STRAVA_CLIENT_ID를 넣으면 실제 연동이 켜집니다.
              </Text>
            ) : (
              <>
                <Text style={styles.panelValue}>
                  {stravaConnected ? "연결됨" : "연결 안 됨"}
                </Text>
                {stravaConnected ? (
                  <PrimaryButton
                    label="연결 해제"
                    onPress={onDisconnectStrava}
                    variant="ghost"
                  />
                ) : (
                  <PrimaryButton
                    label={busy ? "연결 중…" : "Strava 연결"}
                    onPress={onConnectStrava}
                    disabled={busy}
                  />
                )}
              </>
            )}
          </View>
        ) : null}

        <PrimaryButton
          label={loadingList ? "불러오는 중…" : "목록 새로고침"}
          onPress={refresh}
          variant="ghost"
          disabled={loadingList || busy}
        />

        {loadingList ? <ActivityIndicator color={colors.amber} /> : null}

        {items.map((item) => (
          <Pressable
            key={`${item.source}-${item.id}`}
            style={styles.card}
            disabled={busy}
            onPress={() => onImport(item)}
          >
            <Text style={styles.kind}>
              {COURSE_KIND_LABEL[item.kind]}
              {item.hasRoute ? "" : " · 경로 없음?"}
            </Text>
            <Text style={styles.cardTitle}>{item.title}</Text>
            <Text style={styles.cardMeta}>
              {formatWhen(item.startAt, item.endAt)}
              {item.distanceM ? ` · ${formatDistance(item.distanceM)}` : ""}
            </Text>
            {selectedId === item.id && busy ? (
              <ActivityIndicator color={colors.amber} style={styles.loader} />
            ) : (
              <Text style={styles.cta}>가져와 미리보기</Text>
            )}
          </Pressable>
        ))}

        <PrimaryButton
          label="GPX 파일로 만들기"
          onPress={() => router.replace("/import")}
          variant="ghost"
        />

        {info ? <Text style={styles.info}>{info}</Text> : null}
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
    fontSize: 34,
    color: colors.paper,
  },
  copy: {
    fontFamily: fonts.body,
    fontSize: 16,
    lineHeight: 24,
    color: colors.mist,
  },
  panel: {
    backgroundColor: colors.pineMid,
    borderRadius: radii.md,
    padding: spacing.md,
    gap: spacing.sm,
    borderBottomWidth: 4,
    borderBottomColor: "rgba(59,42,34,0.08)",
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
  card: {
    backgroundColor: colors.pineMid,
    borderRadius: radii.md,
    padding: spacing.md,
    gap: 6,
    borderBottomWidth: 4,
    borderBottomColor: "rgba(59,42,34,0.08)",
  },
  kind: {
    fontFamily: fonts.bodyBold,
    color: colors.brand,
    fontSize: 12,
  },
  cardTitle: {
    fontFamily: fonts.display,
    fontSize: 22,
    color: colors.paper,
  },
  cardMeta: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.mist,
  },
  cta: {
    fontFamily: fonts.bodyMedium,
    color: colors.paper,
    marginTop: 6,
    fontSize: 14,
  },
  loader: { marginTop: spacing.sm },
  info: {
    fontFamily: fonts.body,
    color: colors.mist,
    fontSize: 14,
  },
  error: {
    fontFamily: fonts.body,
    color: colors.danger,
    fontSize: 14,
  },
});
