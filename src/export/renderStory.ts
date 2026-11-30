import { interpolateAlongTrack } from "@/core/geo";
import type { Story } from "@/core/types";
import { colors } from "@/theme/tokens";

export const EXPORT_WIDTH = 1080;
export const EXPORT_HEIGHT = 1920;
export const EXPORT_FPS = 30;
export const EXPORT_DURATION_SEC = 8;

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function project(
  story: Story,
  lng: number,
  lat: number,
  pad = 80,
): { x: number; y: number } {
  const { minLat, maxLat, minLng, maxLng } = story.bounds;
  const w = EXPORT_WIDTH - pad * 2;
  const h = EXPORT_HEIGHT * 0.58;
  const top = 220;
  const x = pad + ((lng - minLng) / (maxLng - minLng || 1)) * w;
  const y = top + (1 - (lat - minLat) / (maxLat - minLat || 1)) * h;
  return { x, y };
}

async function loadImage(uri: string): Promise<HTMLImageElement | null> {
  if (typeof Image === "undefined") return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = uri;
  });
}

export async function renderStoryFrame(
  ctx: CanvasRenderingContext2D,
  story: Story,
  t: number,
  photoImages: Map<string, HTMLImageElement>,
) {
  const { width, height } = ctx.canvas;
  const grd = ctx.createLinearGradient(0, 0, 0, height);
  grd.addColorStop(0, "#FFF8F0");
  grd.addColorStop(0.45, "#F7EFE4");
  grd.addColorStop(1, "#F0D5C4");
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = "rgba(0,112,74,0.16)";
  ctx.beginPath();
  ctx.ellipse(width * 0.5, height * 0.42, width * 0.42, height * 0.18, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = colors.brand;
  ctx.font = "700 42px Nunito, sans-serif";
  ctx.fillText("모두의 하이킹", 64, 96);
  ctx.fillStyle = colors.paper;
  ctx.font = "600 28px Nunito, sans-serif";
  ctx.fillText(story.name, 64, 148);

  // route
  ctx.lineWidth = 8;
  ctx.strokeStyle = "rgba(201,148,74,0.35)";
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.beginPath();
  story.points.forEach((p, i) => {
    const { x, y } = project(story, p.lng, p.lat);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  ctx.lineWidth = 4;
  ctx.strokeStyle = colors.brand;
  ctx.beginPath();
  const until = Math.max(1, Math.floor(t * (story.points.length - 1)));
  story.points.slice(0, until + 1).forEach((p, i) => {
    const { x, y } = project(story, p.lng, p.lat);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  // photos
  for (const photo of story.photos) {
    if (photo.t > t + 0.02) continue;
    const { x, y } = project(story, photo.lng, photo.lat);
    const img = photoImages.get(photo.id);
    const size = 120;
    drawRoundedRect(ctx, x - size / 2, y - size - 24, size, size, 16);
    ctx.save();
    ctx.clip();
    if (img) {
      ctx.drawImage(img, x - size / 2, y - size - 24, size, size);
    } else {
      ctx.fillStyle = colors.pineLift;
      ctx.fillRect(x - size / 2, y - size - 24, size, size);
    }
    ctx.restore();
    ctx.strokeStyle = colors.brand;
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, x - size / 2, y - size - 24, size, size, 16);
    ctx.stroke();
  }

  const head = interpolateAlongTrack(story.points, t);
  const hp = project(story, head.lng, head.lat);
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(hp.x, hp.y, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors.brand;
  ctx.beginPath();
  ctx.arc(hp.x, hp.y, 9, 0, Math.PI * 2);
  ctx.fill();

  // stats footer
  drawRoundedRect(ctx, 48, height - 280, width - 96, 180, 28);
  ctx.fillStyle = "rgba(0,112,74,0.92)";
  ctx.fill();
  ctx.fillStyle = "#FFF8F0";
  ctx.font = "700 48px sans-serif";
  ctx.fillText(`${story.stats.distanceKm.toFixed(2)} km`, 88, height - 180);
  ctx.font = "28px sans-serif";
  ctx.fillStyle = "rgba(255,248,240,0.82)";
  ctx.fillText(
    `↑ ${Math.round(story.stats.elevGainM)} m   ·   ${story.stats.photoCount} photos`,
    88,
    height - 120,
  );
}

export async function preloadPhotoImages(
  story: Story,
): Promise<Map<string, HTMLImageElement>> {
  const map = new Map<string, HTMLImageElement>();
  await Promise.all(
    story.photos.map(async (p) => {
      const img = await loadImage(p.uri);
      if (img) map.set(p.id, img);
    }),
  );
  return map;
}
