import type { Story } from "@/core/types";
import { colors } from "@/theme/tokens";

/** Runs mp4 encode inside a WebView (Chromium) and posts base64 back. */
export function buildNativeExportHtml(story: Story): string {
  const payload = JSON.stringify({
    name: story.name,
    points: story.points,
    photos: story.photos.map((p) => ({
      id: p.id,
      uri: p.uri,
      lat: p.lat,
      lng: p.lng,
      t: p.t,
    })),
    stats: story.stats,
    bounds: story.bounds,
    colors,
  });

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8" />
<script type="module">
import { Muxer, ArrayBufferTarget } from 'https://cdn.jsdelivr.net/npm/mp4-muxer@5.1.3/+esm';

const STORY = ${payload};
const W = 1080, H = 1920, FPS = 30, DURATION = 8;

function project(lng, lat) {
  const { minLat, maxLat, minLng, maxLng } = STORY.bounds;
  const pad = 80;
  const w = W - pad * 2;
  const h = H * 0.58;
  const top = 220;
  return {
    x: pad + ((lng - minLng) / (maxLng - minLng || 1)) * w,
    y: top + (1 - (lat - minLat) / (maxLat - minLat || 1)) * h
  };
}

function interpolate(t) {
  const pts = STORY.points;
  if (!pts.length) return { lat:0,lng:0 };
  if (t <= 0) return pts[0];
  if (t >= 1) return pts[pts.length-1];
  const target = pts[pts.length-1].distanceM * t;
  for (let i=1;i<pts.length;i++){
    const a=pts[i-1], b=pts[i];
    if (target <= b.distanceM){
      const u=(target-a.distanceM)/((b.distanceM-a.distanceM)||1);
      return { lat:a.lat+(b.lat-a.lat)*u, lng:a.lng+(b.lng-a.lng)*u };
    }
  }
  return pts[pts.length-1];
}

async function loadImg(uri){
  return new Promise((resolve)=>{
    const img=new Image();
    img.crossOrigin='anonymous';
    img.onload=()=>resolve(img);
    img.onerror=()=>resolve(null);
    img.src=uri;
  });
}

function post(msg){
  const raw = JSON.stringify(msg);
  if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(raw);
}

async function run(){
  try {
    if (!window.VideoEncoder) throw new Error('VideoEncoder unavailable');
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    const photos = new Map();
    for (const p of STORY.photos) {
      const img = await loadImg(p.uri);
      if (img) photos.set(p.id, img);
    }
    const target = new ArrayBufferTarget();
    const muxer = new Muxer({
      target,
      video: { codec: 'avc', width: W, height: H },
      fastStart: 'in-memory'
    });
    const encoder = new VideoEncoder({
      output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
      error: (e) => { throw e; }
    });
    encoder.configure({
      codec: 'avc1.42001f',
      width: W, height: H,
      bitrate: 6000000,
      framerate: FPS
    });
    const total = DURATION * FPS;
    for (let i=0;i<total;i++){
      const t = i / (total - 1);
      const grd = ctx.createLinearGradient(0,0,0,H);
      grd.addColorStop(0,'#FFF8F0');
      grd.addColorStop(0.45,'#F7EFE4');
      grd.addColorStop(1,'#F0D5C4');
      ctx.fillStyle = grd;
      ctx.fillRect(0,0,W,H);
      ctx.fillStyle = '${colors.brand}';
      ctx.font = '700 42px Nunito, sans-serif';
      ctx.fillText('모두의 하이킹', 64, 96);
      ctx.fillStyle = '${colors.paper}';
      ctx.font = '600 28px Nunito, sans-serif';
      ctx.fillText(STORY.name, 64, 148);
      ctx.lineWidth = 4;
      ctx.strokeStyle = '${colors.brand}';
      ctx.beginPath();
      STORY.points.forEach((p, idx) => {
        const {x,y} = project(p.lng, p.lat);
        if (idx===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
      });
      ctx.stroke();
      for (const photo of STORY.photos) {
        if (photo.t > t + 0.02) continue;
        const {x,y} = project(photo.lng, photo.lat);
        const img = photos.get(photo.id);
        ctx.fillStyle = '${colors.pineLift}';
        ctx.fillRect(x-60, y-144, 120, 120);
        if (img) ctx.drawImage(img, x-60, y-144, 120, 120);
      }
      const head = interpolate(t);
      const hp = project(head.lng, head.lat);
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(hp.x, hp.y, 14, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '${colors.brand}';
      ctx.beginPath(); ctx.arc(hp.x, hp.y, 9, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = 'rgba(0,112,74,0.92)';
      ctx.fillRect(48, H-280, W-96, 180);
      ctx.fillStyle = '#FFF8F0';
      ctx.font = '700 48px sans-serif';
      ctx.fillText(STORY.stats.distanceKm.toFixed(2) + ' km', 88, H-180);
      const frame = new VideoFrame(canvas, {
        timestamp: (i * 1000000) / FPS,
        duration: 1000000 / FPS
      });
      encoder.encode(frame, { keyFrame: i % 30 === 0 });
      frame.close();
      if (i % 5 === 0) post({ type: 'progress', t });
      await new Promise(r => setTimeout(r, 0));
    }
    await encoder.flush();
    muxer.finalize();
    encoder.close();
    const bytes = new Uint8Array(target.buffer);
    let binary = '';
    const chunk = 0x8000;
    for (let i=0;i<bytes.length;i+=chunk){
      binary += String.fromCharCode(...bytes.subarray(i, i+chunk));
    }
    post({ type: 'done', base64: btoa(binary), fileName: 'modu-hiking.mp4' });
  } catch (e) {
    post({ type: 'error', message: String(e && e.message ? e.message : e) });
  }
}
run();
</script></head><body style="background:#0F1C17;color:#C8D5CE;font-family:sans-serif;padding:24px">Encoding…</body></html>`;
}
