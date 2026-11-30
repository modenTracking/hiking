import { getSampleCourse } from "./courses";

const fallback = getSampleCourse("namsan-loop")!;

/** Default demo GPX used by import screen "샘플로 시작". */
export const SAMPLE_GPX = fallback.gpxText;

/** Colored placeholder photos aligned to SAMPLE_GPX times. */
export const SAMPLE_PHOTOS = fallback.photos;
