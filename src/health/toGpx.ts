import type { RoutePoint } from "./types";

function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Serialize route points to GPX 1.1 for the existing story pipeline. */
export function pointsToGpx(name: string, points: RoutePoint[]): string {
  if (points.length === 0) {
    throw new Error("경로 포인트가 없습니다.");
  }
  const trkpts = points
    .map((p) => {
      const ele =
        p.ele !== undefined && Number.isFinite(p.ele)
          ? `<ele>${p.ele}</ele>`
          : "";
      const time =
        p.time !== undefined && Number.isFinite(p.time)
          ? `<time>${new Date(p.time).toISOString()}</time>`
          : "";
      return `      <trkpt lat="${p.lat}" lon="${p.lng}">${ele}${time}</trkpt>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="모두의 하이킹">
  <metadata><name>${esc(name)}</name></metadata>
  <trk>
    <name>${esc(name)}</name>
    <trkseg>
${trkpts}
    </trkseg>
  </trk>
</gpx>`;
}
