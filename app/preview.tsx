import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { BRAND } from "@/brand";
import { PrimaryButton } from "@/components/PrimaryButton";
import { ShareTips } from "@/components/ShareTips";
import { StoryMap } from "@/map/StoryMap";
import { downloadBlob, exportStoryMp4 } from "@/export/exportMp4";
import { buildNativeExportHtml } from "@/export/nativeExportHtml";
import { usePlayback } from "@/hooks/usePlayback";
import { useStoryStore } from "@/store/storyStore";
import { colors, fonts, radii, spacing } from "@/theme/tokens";

export default function PreviewScreen() {
  const router = useRouter();
  const story = useStoryStore((s) => s.story);
  const progress = useStoryStore((s) => s.progress);
  const playing = useStoryStore((s) => s.playing);
  const setPlaying = useStoryStore((s) => s.setPlaying);
  const setProgress = useStoryStore((s) => s.setProgress);
  const exportProgress = useStoryStore((s) => s.exportProgress);
  const setExportProgress = useStoryStore((s) => s.setExportProgress);
  const [exportError, setExportError] = useState<string | null>(null);
  const [shareNote, setShareNote] = useState<string | null>(null);
  const [nativeHtml, setNativeHtml] = useState<string | null>(null);
  const exportRef = useRef<WebView>(null);

  usePlayback();

  if (!story) {
    return (
      <SafeAreaView style={styles.safe}>
        <Text style={styles.missing}>스토리가 없습니다.</Text>
        <PrimaryButton label="가져오기로" onPress={() => router.replace("/import")} />
      </SafeAreaView>
    );
  }

  const onExport = async () => {
    setExportError(null);
    setShareNote(null);
    setExportProgress(0);
    try {
      if (Platform.OS === "web") {
        const result = await exportStoryMp4(story, setExportProgress);
        downloadBlob(result.blob, result.fileName);
        setExportProgress(null);
        setShareNote(
          "영상이 저장되었습니다. 인스타 릴스 · 유튜브 쇼츠 · 틱톡 · 치지직에 올려 보세요.",
        );
        return;
      }
      setNativeHtml(buildNativeExportHtml(story));
    } catch (e) {
      setExportProgress(null);
      setExportError(e instanceof Error ? e.message : "내보내기 실패");
    }
  };

  const onNativeMessage = async (raw: string) => {
    try {
      const msg = JSON.parse(raw) as {
        type: string;
        t?: number;
        base64?: string;
        fileName?: string;
        message?: string;
      };
      if (msg.type === "progress" && typeof msg.t === "number") {
        setExportProgress(msg.t);
      }
      if (msg.type === "error") {
        setNativeHtml(null);
        setExportProgress(null);
        setExportError(msg.message ?? "내보내기 실패");
      }
      if (msg.type === "done" && msg.base64) {
        const path = `${FileSystem.cacheDirectory}${msg.fileName ?? `${BRAND.fileSlug}.mp4`}`;
        await FileSystem.writeAsStringAsync(path, msg.base64, {
          encoding: FileSystem.EncodingType.Base64,
        });
        setNativeHtml(null);
        setExportProgress(null);
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(path, {
            mimeType: "video/mp4",
            dialogTitle: `${BRAND.name} · 릴스/쇼츠 공유`,
          });
          setShareNote("공유 시트를 열었습니다. 원하는 SNS 앱을 골라 업로드하세요.");
        }
      }
    } catch (e) {
      setNativeHtml(null);
      setExportProgress(null);
      setExportError(e instanceof Error ? e.message : "내보내기 실패");
    }
  };

  return (
    <View style={styles.root}>
      <StoryMap story={story} progress={progress} />
      <SafeAreaView style={styles.overlay} pointerEvents="box-none">
        <View style={styles.topBar}>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.back}>뒤로</Text>
          </Pressable>
          <Text style={styles.title} numberOfLines={1}>
            {story.name}
          </Text>
        </View>

        <View style={styles.dock}>
          <ShareTips />
          <View style={styles.statsRow}>
            <Text style={styles.stat}>
              {story.stats.distanceKm.toFixed(2)} km
            </Text>
            <Text style={styles.statMuted}>
              ↑ {Math.round(story.stats.elevGainM)} m · 사진{" "}
              {story.stats.photoCount}장
            </Text>
          </View>

          <View style={styles.scrubberTrack}>
            <View
              style={[styles.scrubberFill, { width: `${progress * 100}%` }]}
            />
          </View>

          <View style={styles.actions}>
            <PrimaryButton
              label={playing ? "일시정지" : progress >= 1 ? "다시 재생" : "재생"}
              onPress={() => {
                if (progress >= 1) setProgress(0);
                setPlaying(!playing);
              }}
              variant="ghost"
              style={styles.flexBtn}
            />
            <PrimaryButton
              label={
                exportProgress !== null
                  ? `만드는 중 ${Math.round(exportProgress * 100)}%`
                  : "릴스/쇼츠로 공유"
              }
              onPress={onExport}
              disabled={exportProgress !== null}
              style={styles.flexBtn}
            />
          </View>
          {shareNote ? <Text style={styles.note}>{shareNote}</Text> : null}
          {exportError ? <Text style={styles.error}>{exportError}</Text> : null}
        </View>
      </SafeAreaView>

      {nativeHtml ? (
        <View style={styles.hiddenExport}>
          <WebView
            ref={exportRef}
            source={{ html: nativeHtml }}
            onMessage={(e) => onNativeMessage(e.nativeEvent.data)}
            originWhitelist={["*"]}
            style={styles.hiddenWeb}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.pine },
  safe: {
    flex: 1,
    backgroundColor: colors.pine,
    padding: spacing.lg,
    gap: spacing.md,
    justifyContent: "center",
  },
  missing: {
    fontFamily: fonts.display,
    color: colors.paper,
    fontSize: 28,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "space-between",
  },
  topBar: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    gap: 4,
  },
  back: {
    fontFamily: fonts.bodyMedium,
    color: colors.pineMid,
    textShadowColor: "rgba(0,0,0,0.35)",
    textShadowRadius: 6,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 26,
    color: colors.pineMid,
    textShadowColor: "rgba(0,0,0,0.4)",
    textShadowRadius: 8,
  },
  dock: {
    margin: spacing.md,
    padding: spacing.md,
    borderRadius: radii.lg,
    backgroundColor: "rgba(255,248,240,0.95)",
    gap: spacing.sm,
    borderBottomWidth: 5,
    borderBottomColor: "rgba(0,112,74,0.16)",
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    gap: spacing.sm,
  },
  stat: {
    fontFamily: fonts.bodyBold,
    color: colors.paper,
    fontSize: 20,
  },
  statMuted: {
    fontFamily: fonts.body,
    color: colors.mist,
    fontSize: 13,
  },
  scrubberTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: "rgba(59,42,34,0.08)",
    overflow: "hidden",
  },
  scrubberFill: {
    height: "100%",
    backgroundColor: colors.brand,
  },
  actions: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  flexBtn: { flex: 1 },
  note: {
    fontFamily: fonts.body,
    color: colors.mist,
    fontSize: 13,
    lineHeight: 18,
  },
  error: {
    fontFamily: fonts.body,
    color: colors.danger,
    fontSize: 13,
  },
  hiddenExport: {
    position: "absolute",
    width: 1,
    height: 1,
    opacity: 0.01,
    left: 0,
    top: 0,
  },
  hiddenWeb: { width: 1, height: 1 },
});
