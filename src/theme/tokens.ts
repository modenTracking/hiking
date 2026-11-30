/**
 * Brand: Starbucks Green + bright warm companions only.
 * Cool blues removed; cream / sand / honey keep the warm light feel.
 */
export const colors = {
  /** Page background — warm cream */
  pine: "#FFF8F0",
  /** Cards / surfaces */
  pineMid: "#FFFFFF",
  /** Soft sand lift */
  pineLift: "#F3E6D6",
  /** Soft leaf accent */
  moss: "#5CB88A",
  /** Muted warm text */
  mist: "#7A6A5C",
  /** Primary text */
  paper: "#2C241E",
  /** Brand CTA — Starbucks Green */
  amber: "#00704A",
  /** Brand hover / hot */
  amberHot: "#1A8F62",
  /** Deep warm ink */
  ink: "#1F1814",
  danger: "#D3543F",
  /** Warm sand (replaces cool sky) */
  sky: "#E8D5BC",
  skySoft: "#F7EFE4",
  /** Honey highlight */
  sun: "#E8C07A",
  /** Soft peach wash */
  blush: "#F0D5C4",
  /** Brand aliases */
  brand: "#00704A",
  brandDeep: "#005538",
  shadow: "rgba(44, 36, 30, 0.14)",
} as const;

export const fonts = {
  display: "Fredoka_700Bold",
  displayItalic: "Fredoka_500Medium",
  body: "Nunito_400Regular",
  bodyMedium: "Nunito_600SemiBold",
  bodyBold: "Nunito_700Bold",
} as const;

export const spacing = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 24,
  xl: 40,
  xxl: 64,
} as const;

export const radii = {
  sm: 14,
  md: 20,
  lg: 28,
  pill: 999,
} as const;
