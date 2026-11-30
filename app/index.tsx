import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BRAND } from "@/brand";
import { HeroPath } from "@/components/HeroPath";
import { PrimaryButton } from "@/components/PrimaryButton";
import { colors, fonts, radii, spacing } from "@/theme/tokens";

export default function LandingScreen() {
  const router = useRouter();

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={[colors.skySoft, colors.pine, colors.blush]}
        locations={[0, 0.55, 1]}
        style={StyleSheet.absoluteFill}
      />
      <HeroPath />
      <SafeAreaView style={styles.safe}>
        <View style={styles.hero}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>코스 · 릴스 · 쇼츠</Text>
          </View>
          <Text style={styles.brand}>{BRAND.name}</Text>
          <Text style={styles.tagline}>{BRAND.tagline}</Text>
          <PrimaryButton
            label="코스 만들기"
            onPress={() => router.push("/import")}
          />
          <PrimaryButton
            label="코스 둘러보기"
            onPress={() => router.push("/browse")}
            variant="ghost"
          />
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.pine,
  },
  safe: {
    flex: 1,
    justifyContent: "flex-end",
  },
  hero: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
    maxWidth: 520,
  },
  badge: {
    alignSelf: "flex-start",
    backgroundColor: colors.pineMid,
    borderRadius: radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderBottomWidth: 3,
    borderBottomColor: "rgba(44,36,30,0.08)",
  },
  badgeText: {
    fontFamily: fonts.bodyBold,
    color: colors.brand,
    fontSize: 13,
  },
  brand: {
    fontFamily: fonts.display,
    fontSize: 46,
    lineHeight: 54,
    color: colors.brand,
    letterSpacing: -0.8,
  },
  tagline: {
    fontFamily: fonts.body,
    fontSize: 17,
    lineHeight: 26,
    color: colors.mist,
    marginBottom: spacing.sm,
    maxWidth: 360,
  },
});
