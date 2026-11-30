import { StyleSheet, Text, View } from "react-native";
import { BRAND, SNS_TARGETS } from "@/brand";
import { colors, fonts, radii, spacing } from "@/theme/tokens";

export function ShareTips() {
  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>릴스 · 쇼츠로 공유</Text>
      <Text style={styles.copy}>{BRAND.shareHint}</Text>
      <View style={styles.row}>
        {SNS_TARGETS.map((item) => (
          <View key={item.id} style={styles.chip}>
            <Text style={styles.chipLabel}>{item.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: colors.skySoft,
    borderRadius: radii.md,
    padding: spacing.md,
    gap: spacing.sm,
    borderBottomWidth: 4,
    borderBottomColor: "rgba(0,112,74,0.18)",
  },
  title: {
    fontFamily: fonts.bodyBold,
    color: colors.brand,
    fontSize: 15,
  },
  copy: {
    fontFamily: fonts.body,
    color: colors.mist,
    fontSize: 13,
    lineHeight: 20,
  },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    backgroundColor: colors.pineMid,
    borderRadius: radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderBottomWidth: 3,
    borderBottomColor: "rgba(44,36,30,0.08)",
  },
  chipLabel: {
    fontFamily: fonts.bodyMedium,
    color: colors.paper,
    fontSize: 12,
  },
});
