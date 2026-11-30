import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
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
import type { CourseKind } from "@/core/types";
import { SAMPLE_COURSES, type SampleCourse } from "@/samples/courses";
import { useStoryStore } from "@/store/storyStore";
import { colors, fonts, radii, spacing } from "@/theme/tokens";

export default function BrowseScreen() {
  const router = useRouter();
  const setStory = useStoryStore((s) => s.setStory);
  const [kind, setKind] = useState<CourseKind | "all">("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(
    () =>
      kind === "all"
        ? SAMPLE_COURSES
        : SAMPLE_COURSES.filter((c) => c.kind === kind),
    [kind],
  );

  const openCourse = async (course: SampleCourse) => {
    setError(null);
    setBusyId(course.id);
    try {
      const story = await buildStoryFromFiles({
        gpxText: course.gpxText,
        photos: course.photos,
        kind: course.kind,
        name: course.title,
        id: course.id,
      });
      setStory(story);
      router.push("/preview");
    } catch (e) {
      setError(e instanceof Error ? e.message : "코스를 열지 못했습니다.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>뒤로</Text>
        </Pressable>
        <Text style={styles.title}>코스 둘러보기</Text>
        <Text style={styles.copy}>
          테스트용 하이킹·드라이브 코스 {SAMPLE_COURSES.length}개를 미리
          넣어 두었습니다.
        </Text>

        <View style={styles.tabs}>
          {(
            [
              ["all", "전체"],
              ["hiking", COURSE_KIND_LABEL.hiking],
              ["drive", COURSE_KIND_LABEL.drive],
            ] as const
          ).map(([value, label]) => {
            const active = kind === value;
            return (
              <Pressable
                key={value}
                onPress={() => setKind(value)}
                style={[styles.tab, active && styles.tabActive]}
              >
                <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {filtered.map((course) => (
          <Pressable
            key={course.id}
            onPress={() => openCourse(course)}
            style={styles.card}
            disabled={busyId !== null}
          >
            <Text style={styles.kind}>
              {COURSE_KIND_LABEL[course.kind]} · {course.region}
            </Text>
            <Text style={styles.cardTitle}>{course.title}</Text>
            <Text style={styles.cardSummary}>{course.summary}</Text>
            <Text style={styles.cardMeta}>
              {course.distanceLabel}
              {course.elevLabel ? ` · ${course.elevLabel}` : ""}
            </Text>
            {busyId === course.id ? (
              <ActivityIndicator color={colors.amber} style={styles.loader} />
            ) : null}
          </Pressable>
        ))}

        <PrimaryButton
          label="내 코스 만들기"
          onPress={() => router.push("/import")}
        />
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
  tabs: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  tab: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: radii.pill,
    borderWidth: 2,
    borderColor: "rgba(0,112,74,0.22)",
    backgroundColor: colors.pineMid,
    borderBottomWidth: 3,
    borderBottomColor: "rgba(44,36,30,0.08)",
  },
  tabActive: {
    backgroundColor: colors.brand,
    borderColor: colors.brand,
  },
  tabLabel: {
    fontFamily: fonts.bodyMedium,
    color: colors.mist,
    fontSize: 14,
  },
  tabLabelActive: {
    color: colors.pineMid,
  },
  card: {
    backgroundColor: colors.pineMid,
    borderRadius: radii.md,
    padding: spacing.md,
    gap: 6,
    borderBottomWidth: 4,
    borderBottomColor: "rgba(44,36,30,0.08)",
  },
  kind: {
    fontFamily: fonts.bodyBold,
    color: colors.brand,
    fontSize: 12,
    letterSpacing: 0.5,
  },
  cardTitle: {
    fontFamily: fonts.display,
    fontSize: 24,
    color: colors.paper,
  },
  cardSummary: {
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 22,
    color: colors.mist,
  },
  cardMeta: {
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
    color: colors.paper,
    marginTop: 4,
  },
  loader: { marginTop: spacing.sm },
  error: {
    fontFamily: fonts.body,
    color: colors.danger,
    fontSize: 14,
  },
});
