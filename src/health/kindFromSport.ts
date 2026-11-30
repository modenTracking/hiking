import type { CourseKind } from "@/core/types";

/** Map provider sport strings to hiking/drive. */
export function kindFromSport(sport: string | undefined | null): CourseKind {
  const s = (sport ?? "").toLowerCase();
  if (
    s.includes("ride") ||
    s.includes("drive") ||
    s.includes("virtualride") ||
    s.includes("ebikeride") ||
    s.includes("motorcycle") ||
    s.includes("car") ||
    s.includes("cycling") ||
    s.includes("biking")
  ) {
    return "drive";
  }
  return "hiking";
}
