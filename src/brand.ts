import type { CourseKind } from "@/core/types";

export const BRAND = {
  name: "모두의 하이킹",
  nameEn: "Modu Hiking",
  tagline:
    "나만의 코스를 남기고, 릴스·쇼츠로 유튜브·인스타·틱톡·치지직에 바로 공유하세요.",
  fileSlug: "modu-hiking",
  shareHint:
    "9:16 MP4로 내보내 인스타 릴스, 유튜브 쇼츠, 틱톡, 치지직 클립에 올려 보세요.",
} as const;

export const COURSE_KIND_LABEL: Record<CourseKind, string> = {
  hiking: "하이킹",
  drive: "드라이브",
};

export const SNS_TARGETS = [
  { id: "instagram", label: "인스타 릴스" },
  { id: "youtube", label: "유튜브 쇼츠" },
  { id: "tiktok", label: "틱톡" },
  { id: "chzzk", label: "치지직" },
] as const;
