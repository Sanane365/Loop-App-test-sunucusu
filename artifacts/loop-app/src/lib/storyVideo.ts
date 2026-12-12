const STORY_VIDEO_LIMIT_MS = 60_000;
const VIDEO_MEDIA_URL_PATTERN = /\.(?:mp4|webm|mov|m4v|avi|ogg|ogv|3gp|mkv)(?:[?#]|$)/i;

export type StoryVideoFile = File & { storyDuration?: number };

export function withStoryDuration(file: File, storyDuration?: number): StoryVideoFile {
  const duration = typeof storyDuration === "number" &&
    Number.isFinite(storyDuration) && storyDuration > 0
    ? storyDuration
    : undefined;
  return Object.assign(file, { storyDuration: duration });
}

export function appendStoryDurationToUrl(mediaUrl: string, storyDuration?: number) {
  if (
    typeof storyDuration !== "number" ||
    !Number.isFinite(storyDuration) ||
    storyDuration <= 0
  ) return mediaUrl;
  const hashIndex = mediaUrl.indexOf("#");
  const url = hashIndex < 0 ? mediaUrl : mediaUrl.slice(0, hashIndex);
  const hash = hashIndex < 0 ? "" : mediaUrl.slice(hashIndex + 1);
  const parameters = new URLSearchParams(hash);
  parameters.set("story-duration", String(storyDuration));
  return `${url}#${parameters.toString()}`;
}

export function getStoryDurationFromUrl(mediaUrl?: string | null) {
  if (!mediaUrl) return undefined;
  const hashIndex = mediaUrl.indexOf("#");
  if (hashIndex < 0) return undefined;
  const duration = Number(new URLSearchParams(mediaUrl.slice(hashIndex + 1)).get("story-duration"));
  return Number.isFinite(duration) && duration > 0 ? duration : undefined;
}

export function isVideoStory(mediaType?: string | null, mediaUrl?: string | null) {
  return mediaType?.toLowerCase().startsWith("video") === true || VIDEO_MEDIA_URL_PATTERN.test(mediaUrl ?? "");
}

export function getSupportedStoryRecorderMimeType() {
  const candidates = [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
    "video/mp4",
  ];
  return typeof MediaRecorder.isTypeSupported === "function"
    ? candidates.find((type) => MediaRecorder.isTypeSupported(type)) || ""
    : "";
}

export async function splitVideoForStories(source: File | string, durationHint?: number): Promise<StoryVideoFile[]> {
  if (typeof MediaRecorder === "undefined") return [withStoryDuration(typeof source === "string" ? new File([], "video.webm", { type: "video/webm" }) : source, durationHint)];

  const blob = typeof source === "string"
    ? await fetch(source, { credentials: "include" }).then((response) => {
        if (!response.ok) throw new Error("Video yüklenemedi");
        return response.blob();
      })
    : source;
  const sourceUrl = URL.createObjectURL(blob);
  const video = document.createElement("video");
  video.src = sourceUrl;
  video.muted = false;
  video.playsInline = true;
  video.preload = "auto";
  await new Promise<void>((resolve, reject) => {
    video.onloadedmetadata = () => resolve();
    video.onerror = () => reject(new Error("Video okunamadı"));
  });

  const sourceDuration = Number.isFinite(video.duration) && video.duration > 0
    ? video.duration
    : durationHint;
  if (
    typeof sourceDuration !== "number" ||
    !Number.isFinite(sourceDuration) ||
    sourceDuration <= 60
  ) {
    URL.revokeObjectURL(sourceUrl);
    return [withStoryDuration(typeof source === "string" ? new File([blob], "story-video.webm", { type: blob.type || "video/webm" }) : source, sourceDuration)];
  }

  const stream = (video as HTMLVideoElement & { captureStream?: () => MediaStream }).captureStream?.();
  if (!stream) {
    URL.revokeObjectURL(sourceUrl);
    return [withStoryDuration(typeof source === "string" ? new File([blob], "story-video", { type: blob.type || "video/mp4" }) : source, sourceDuration)];
  }
  const mimeType = getSupportedStoryRecorderMimeType();
  const output: File[] = [];
  let segmentIndex = 0;
  let segmentStartedAt = 0;
  let recorder: MediaRecorder | null = null;
  let finished = false;

  await new Promise<void>((resolve, reject) => {
    const startSegment = () => {
      const chunks: Blob[] = [];
      recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      recorder.ondataavailable = (event) => { if (event.data.size > 0) chunks.push(event.data); };
      recorder.onerror = () => reject(new Error("Video bölünemedi"));
      recorder.onstop = () => {
        const recordedType = recorder?.mimeType || mimeType || chunks.find((chunk) => chunk.type)?.type || blob.type || "video/webm";
        const extension = recordedType.includes("mp4") ? "mp4" : "webm";
        if (chunks.length > 0) output.push(new File(chunks, `story-part-${segmentIndex + 1}.${extension}`, { type: recordedType }));
        segmentIndex += 1;
        recorder = null;
        if (finished) resolve();
        else { segmentStartedAt = video.currentTime; startSegment(); void video.play().catch(reject); }
      };
      recorder.start(250);
    };
    video.onended = () => {
      finished = true;
      if (recorder?.state !== "inactive") recorder?.stop(); else resolve();
    };
    video.ontimeupdate = () => {
      if (!finished && video.currentTime - segmentStartedAt >= STORY_VIDEO_LIMIT_MS / 1000 && recorder?.state === "recording") {
        video.pause();
        recorder.stop();
      }
    };
    startSegment();
    void video.play().catch(reject);
  });

  stream.getTracks().forEach((track: MediaStreamTrack) => track.stop());
  URL.revokeObjectURL(sourceUrl);
  if (output.length === 0) {
    return [withStoryDuration(typeof source === "string" ? new File([blob], "story-video.webm", { type: blob.type || "video/webm" }) : source, sourceDuration)];
  }
  return output.map((file, index) => withStoryDuration(
    file,
    Math.min(STORY_VIDEO_LIMIT, sourceDuration - index * STORY_VIDEO_LIMIT),
  ));
}

export const STORY_VIDEO_LIMIT = 60;
