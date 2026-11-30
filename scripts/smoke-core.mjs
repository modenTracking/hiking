import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

// Lightweight smoke without TS transpile: duplicate minimal GPX parse checks via dynamic import after build is heavy.
// Instead validate sample GPX shape and distance math inline.

function parseGpx(xml) {
  const pointRe = /<(trkpt|rtept)\b([^>]*)>([\s\S]*?)<\/\1>/gi;
  const raw = [];
  let match;
  while ((match = pointRe.exec(xml)) !== null) {
    const attrs = match[2];
    const latM = /\blat\s*=\s*["']?(-?\d+(?:\.\d+)?)/i.exec(attrs);
    const lonM = /\blon\s*=\s*["']?(-?\d+(?:\.\d+)?)/i.exec(attrs);
    if (!latM || !lonM) continue;
    raw.push({ lat: Number(latM[1]), lng: Number(lonM[1]) });
  }
  return raw;
}

function haversineM(a, b) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

const samplePath = new URL("../src/samples/sampleStory.ts", import.meta.url);
const text = readFileSync(samplePath, "utf8");
const gpxMatch = text.match(/export const SAMPLE_GPX = `([\s\S]*?)`;/);
if (!gpxMatch) throw new Error("SAMPLE_GPX missing");
const points = parseGpx(gpxMatch[1]);
if (points.length < 2) throw new Error("not enough points");
let distance = 0;
for (let i = 1; i < points.length; i++) distance += haversineM(points[i - 1], points[i]);
if (!(distance > 500 && distance < 5000)) {
  throw new Error(`unexpected sample distance ${distance}`);
}
console.log(
  JSON.stringify(
    {
      ok: true,
      points: points.length,
      distanceM: Math.round(distance),
      sample: pathToFileURL(samplePath.pathname).href,
    },
    null,
    2,
  ),
);
