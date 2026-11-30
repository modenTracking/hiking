import { withCumulativeDistance } from "./geo";
import type { TrackPoint } from "./types";

function decodeXmlEntities(value: string): string {
  return value
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function tagText(xml: string, tag: string): string | undefined {
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "i");
  const match = re.exec(xml);
  return match ? decodeXmlEntities(match[1].trim()) : undefined;
}

function parseTime(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : undefined;
}

/** Parse GPX XML string into track points with cumulative distance. */
export function parseGpx(xml: string): {
  name: string;
  points: TrackPoint[];
} {
  const name =
    tagText(xml, "name")?.split("\n")[0]?.trim() || "Untitled path";

  const pointRe =
    /<(trkpt|rtept)\b([^>]*)>([\s\S]*?)<\/\1>/gi;
  const raw: Omit<TrackPoint, "distanceM">[] = [];
  let match: RegExpExecArray | null;
  while ((match = pointRe.exec(xml)) !== null) {
    const attrs = match[2];
    const body = match[3];
    const latM = /\blat\s*=\s*["']?(-?\d+(?:\.\d+)?)/i.exec(attrs);
    const lonM = /\blon\s*=\s*["']?(-?\d+(?:\.\d+)?)/i.exec(attrs);
    if (!latM || !lonM) continue;
    const lat = Number(latM[1]);
    const lng = Number(lonM[1]);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    const eleText = tagText(body, "ele");
    const ele = eleText ? Number(eleText) : undefined;
    raw.push({
      lat,
      lng,
      ele: Number.isFinite(ele) ? ele : undefined,
      time: parseTime(tagText(body, "time")),
    });
  }

  if (raw.length < 2) {
    throw new Error("경로 포인트가 충분하지 않습니다.");
  }

  return { name, points: withCumulativeDistance(raw) };
}
