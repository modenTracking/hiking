import { createElement, useEffect, useRef } from "react";
import { StyleSheet, View } from "react-native";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { interpolateAlongTrack } from "@/core/geo";
import type { Story } from "@/core/types";
import { colors } from "@/theme/tokens";
import { bearingBetween, MAP_RASTER_STYLE, MAP_ROUTE_PAINT } from "./mapConfig";

type Props = {
  story: Story;
  progress: number;
};

function createDot(size: number, fill: string, border: string) {
  const el = document.createElement("div");
  el.style.width = `${size}px`;
  el.style.height = `${size}px`;
  el.style.borderRadius = "50%";
  el.style.background = fill;
  el.style.border = border;
  el.style.boxShadow = `0 0 0 2px ${colors.amber}`;
  return el;
}

function applyProgress(
  map: maplibregl.Map,
  marker: maplibregl.Marker,
  story: Story,
  progress: number,
) {
  if (story.points.length === 0) return;
  const head = interpolateAlongTrack(story.points, progress);
  const coords = story.points.map((p) => [p.lng, p.lat] as [number, number]);
  const i = Math.min(
    coords.length - 1,
    Math.max(0, Math.round(progress * (coords.length - 1))),
  );
  const current = coords[i];
  const next = coords[Math.min(coords.length - 1, i + 1)];
  marker.setLngLat([head.lng, head.lat]);
  map.easeTo({
    center: [head.lng, head.lat],
    bearing: bearingBetween(current, next),
    pitch: 50,
    duration: 280,
    essential: true,
  });
}

/** Web map: MapLibre GL mounted directly (no iframe). */
export function StoryMap({ story, progress }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);
  const photoMarkersRef = useRef<maplibregl.Marker[]>([]);
  const progressRef = useRef(progress);
  progressRef.current = progress;

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;

    const coords = story.points.map((p) => [p.lng, p.lat] as [number, number]);
    const center = coords[Math.floor(coords.length / 2)] ?? ([0, 0] as [
      number,
      number,
    ]);

    const map = new maplibregl.Map({
      container: node,
      style: MAP_RASTER_STYLE,
      center,
      zoom: 13,
      pitch: 45,
      bearing: 0,
      interactive: true,
    });
    mapRef.current = map;

    const onLoad = () => {
      map.addSource("route", {
        type: "geojson",
        data: {
          type: "Feature",
          properties: {},
          geometry: { type: "LineString", coordinates: coords },
        },
      });
      map.addLayer({
        id: "route-glow",
        type: "line",
        source: "route",
        paint: { ...MAP_ROUTE_PAINT.glow },
      });
      map.addLayer({
        id: "route-line",
        type: "line",
        source: "route",
        paint: { ...MAP_ROUTE_PAINT.line },
      });

      photoMarkersRef.current = story.photos.map((photo) => {
        const el = createDot(14, colors.mist, `2px solid ${colors.pine}`);
        return new maplibregl.Marker({ element: el })
          .setLngLat([photo.lng, photo.lat])
          .addTo(map);
      });

      const head = document.createElement("div");
      head.style.width = "18px";
      head.style.height = "18px";
      head.style.borderRadius = "50%";
      head.style.background = colors.amber;
      head.style.border = "3px solid #fff";
      head.style.boxShadow = "0 4px 16px rgba(0,0,0,0.35)";
      const marker = new maplibregl.Marker({ element: head })
        .setLngLat(coords[0] ?? [0, 0])
        .addTo(map);
      markerRef.current = marker;

      map.fitBounds(
        [
          [story.bounds.minLng, story.bounds.minLat],
          [story.bounds.maxLng, story.bounds.maxLat],
        ],
        { padding: 56, duration: 0, maxZoom: 15 },
      );

      applyProgress(map, marker, story, progressRef.current);
    };

    map.on("load", onLoad);

    return () => {
      photoMarkersRef.current.forEach((m) => m.remove());
      photoMarkersRef.current = [];
      markerRef.current?.remove();
      markerRef.current = null;
      map.remove();
      mapRef.current = null;
    };
  }, [story]);

  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!map || !marker || !map.isStyleLoaded()) return;
    applyProgress(map, marker, story, progress);
  }, [progress, story]);

  return (
    <View style={styles.fill}>
      {createElement("div", {
        ref: containerRef,
        style: {
          width: "100%",
          height: "100%",
          backgroundColor: colors.pine,
        },
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    backgroundColor: colors.pine,
    overflow: "hidden",
  },
});
