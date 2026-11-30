import { Platform } from "react-native";
import type { Story } from "@/core/types";
import {
  EXPORT_DURATION_SEC,
  EXPORT_FPS,
  EXPORT_HEIGHT,
  EXPORT_WIDTH,
  preloadPhotoImages,
  renderStoryFrame,
} from "./renderStory";

export type ExportResult = {
  blob: Blob;
  fileName: string;
  mimeType: string;
};

/**
 * Encode a vertical story mp4 on web via Canvas + mp4-muxer.
 * Native callers should open the web export path or receive a guided fallback.
 */
export async function exportStoryMp4(
  story: Story,
  onProgress?: (t: number) => void,
): Promise<ExportResult> {
  if (Platform.OS !== "web") {
    throw new Error(
      "네이티브에서는 웹 내보내기 브리지를 사용하세요.",
    );
  }
  if (typeof document === "undefined") {
    throw new Error("Canvas를 사용할 수 없습니다.");
  }

  const { Muxer, ArrayBufferTarget } = await import("mp4-muxer");
  const canvas = document.createElement("canvas");
  canvas.width = EXPORT_WIDTH;
  canvas.height = EXPORT_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D 컨텍스트를 만들 수 없습니다.");

  const photos = await preloadPhotoImages(story);
  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: {
      codec: "avc",
      width: EXPORT_WIDTH,
      height: EXPORT_HEIGHT,
    },
    fastStart: "in-memory",
  });

  const encoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (e) => {
      throw e;
    },
  });

  encoder.configure({
    codec: "avc1.42001f",
    width: EXPORT_WIDTH,
    height: EXPORT_HEIGHT,
    bitrate: 6_000_000,
    framerate: EXPORT_FPS,
  });

  const totalFrames = EXPORT_DURATION_SEC * EXPORT_FPS;
  for (let i = 0; i < totalFrames; i++) {
    const t = i / (totalFrames - 1);
    await renderStoryFrame(ctx, story, t, photos);
    const frame = new VideoFrame(canvas, {
      timestamp: (i * 1_000_000) / EXPORT_FPS,
      duration: 1_000_000 / EXPORT_FPS,
    });
    encoder.encode(frame, { keyFrame: i % 30 === 0 });
    frame.close();
    onProgress?.(t);
    if (i % 5 === 0) {
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  await encoder.flush();
  muxer.finalize();
  encoder.close();

  const buffer = target.buffer;
  const blob = new Blob([buffer], { type: "video/mp4" });
  const safe =
    story.name.replace(/[^\w\-]+/g, "_").slice(0, 40) || "modu-hiking";
  return {
    blob,
    fileName: `${safe}.mp4`,
    mimeType: "video/mp4",
  };
}

export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}
