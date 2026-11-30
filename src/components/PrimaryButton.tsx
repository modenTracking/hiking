import {
  Pressable,
  StyleSheet,
  Text,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { colors, fonts, radii, spacing } from "@/theme/tokens";

type Props = {
  label: string;
  onPress: () => void;
  variant?: "amber" | "ghost";
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function PrimaryButton({
  label,
  onPress,
  variant = "amber",
  disabled,
  style,
}: Props) {
  const solid = variant === "amber";
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        solid ? styles.solid : styles.ghost,
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      <Text style={[styles.label, solid ? styles.labelSolid : styles.labelGhost]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.md,
    alignItems: "center",
    justifyContent: "center",
  },
  solid: {
    backgroundColor: colors.brand,
    borderBottomWidth: 4,
    borderBottomColor: colors.brandDeep,
    shadowColor: colors.ink,
    shadowOpacity: 0.16,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  ghost: {
    backgroundColor: colors.pineMid,
    borderWidth: 2,
    borderColor: "rgba(0,112,74,0.28)",
    borderBottomWidth: 4,
    borderBottomColor: "rgba(44,36,30,0.08)",
  },
  pressed: {
    transform: [{ translateY: 2 }],
    borderBottomWidth: 2,
  },
  disabled: {
    opacity: 0.45,
  },
  label: {
    fontFamily: fonts.bodyBold,
    fontSize: 16,
    letterSpacing: 0.2,
  },
  labelSolid: {
    color: colors.pineMid,
  },
  labelGhost: {
    color: colors.brand,
  },
});
