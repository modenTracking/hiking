import type { Story } from "@/core/types";
import { colors } from "@/theme/tokens";

/** Self-contained MapLibre page driven by postMessage. */
export function buildMapHtml(story: Story): string {
  const coords = story.points.map((p) => [p.lng, p.lat]);
  const photos = story.photos.map((p) => ({
    lng: p.lng,
    lat: p.lat,
    name: p.name,
    uri: p.uri,
  }));
  const center = coords[Math.floor(coords.length / 2)] ?? [0, 0];

  const payload = JSON.stringify({
    coords,
    photos,
    center,
    bounds: story.bounds,
    colors: {
      pine: colors.pine,
      moss: colors.moss,
      amber: colors.amber,
      mist: colors.mist,
    },
  });

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
  <link href="https://unpkg.com/maplibre-gl@5.6.0/dist/maplibre-gl.css" rel="stylesheet" />
  <style>
    html, body, #map { margin:0; padding:0; width:100%; height:100%; background:${colors.pine}; }
    .maplibregl-ctrl-attrib { font-size:10px; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script src="https://unpkg.com/maplibre-gl@5.6.0/dist/maplibre-gl.js"></script>
  <script>
    const DATA = ${payload};
    const map = new maplibregl.Map({
      container: 'map',
      style: {
        version: 8,
        sources: {
          osm: {
            type: 'raster',
            tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
            tileSize: 256,
            attribution: '© OpenStreetMap'
          }
        },
        layers: [{ id: 'osm', type: 'raster', source: 'osm' }]
      },
      center: DATA.center,
      zoom: 13,
      pitch: 45,
      bearing: 0,
      interactive: true
    });

    let marker;
    function fit() {
      const b = new maplibregl.LngLatBounds(
        [DATA.bounds.minLng, DATA.bounds.minLat],
        [DATA.bounds.maxLng, DATA.bounds.maxLat]
      );
      map.fitBounds(b, { padding: 56, duration: 0, maxZoom: 15 });
    }

    map.on('load', () => {
      map.addSource('route', {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: { type: 'LineString', coordinates: DATA.coords }
        }
      });
      map.addLayer({
        id: 'route-glow',
        type: 'line',
        source: 'route',
        paint: {
          'line-color': DATA.colors.amber,
          'line-width': 10,
          'line-opacity': 0.25
        }
      });
      map.addLayer({
        id: 'route-line',
        type: 'line',
        source: 'route',
        paint: {
          'line-color': DATA.colors.amber,
          'line-width': 4,
          'line-opacity': 0.95
        }
      });

      DATA.photos.forEach((p) => {
        const el = document.createElement('div');
        el.style.width = '14px';
        el.style.height = '14px';
        el.style.borderRadius = '50%';
        el.style.background = DATA.colors.mist;
        el.style.border = '2px solid ' + DATA.colors.pine;
        el.style.boxShadow = '0 0 0 2px ' + DATA.colors.amber;
        new maplibregl.Marker({ element: el }).setLngLat([p.lng, p.lat]).addTo(map);
      });

      const head = document.createElement('div');
      head.style.width = '18px';
      head.style.height = '18px';
      head.style.borderRadius = '50%';
      head.style.background = DATA.colors.amber;
      head.style.border = '3px solid #fff';
      head.style.boxShadow = '0 4px 16px rgba(0,0,0,0.35)';
      marker = new maplibregl.Marker({ element: head }).setLngLat(DATA.coords[0]).addTo(map);
      fit();
      window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'ready' }));
      window.parent && window.parent.postMessage({ type: 'pathframe-map', event: 'ready' }, '*');
    });

    function setProgress(t) {
      if (!DATA.coords.length) return;
      const i = Math.min(DATA.coords.length - 1, Math.max(0, Math.round(t * (DATA.coords.length - 1))));
      const c = DATA.coords[i];
      const next = DATA.coords[Math.min(DATA.coords.length - 1, i + 1)];
      marker && marker.setLngLat(c);
      const dx = next[0] - c[0];
      const dy = next[1] - c[1];
      const bearing = Math.atan2(dx, dy) * 180 / Math.PI;
      map.easeTo({
        center: c,
        bearing: bearing,
        pitch: 50,
        duration: 280,
        essential: true
      });
    }

    function onMessage(raw) {
      try {
        const msg = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (msg.type === 'progress') setProgress(msg.t);
        if (msg.type === 'fit') fit();
      } catch (e) {}
    }

    document.addEventListener('message', (e) => onMessage(e.data));
    window.addEventListener('message', (e) => onMessage(e.data));
  </script>
</body>
</html>`;
}
