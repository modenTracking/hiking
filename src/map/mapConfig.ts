import { colors } from "@/theme/tokens";

export const MAP_RASTER_STYLE = {
  version: 8 as const,
  sources: {
    osm: {
      type: "raster" as const,
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      attribution: "© OpenStreetMap",
    },
  },
  layers: [{ id: "osm", type: "raster" as const, source: "osm" }],
};

export const MAP_ROUTE_PAINT = {
  glow: {
    "line-color": colors.amber,
    "line-width": 10,
    "line-opacity": 0.25,
  },
  line: {
    "line-color": colors.amber,
    "line-width": 4,
    "line-opacity": 0.95,
  },
} as const;

export function bearingBetween(
  from: [number, number],
  to: [number, number],
): number {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  return (Math.atan2(dx, dy) * 180) / Math.PI;
}
