import availableImages from "../data/images.json";
import { imagePath } from "./image-path";

export function normalizeHandle(value?: string | null) {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed;
}

export function normalizeSocialLink(value: string | null | undefined, type: "twitch" | "tiktok" | "twitter" | "youtube") {
  const handle = normalizeHandle(value);
  if (!handle) return null;
  if (handle.startsWith("http://") || handle.startsWith("https://")) {
    return handle;
  }
  const cleaned = handle.replace(/^@/, "");
  if (type === "twitch") {
    return `https://twitch.tv/${cleaned}`;
  }
  if (type === "twitter") {
    return `https://x.com/${cleaned}`;
  }
  if (type === "youtube") {
    return `https://youtube.com/@${cleaned}`;
  }
  return `https://tiktok.com/@${cleaned}`;
}

export const DEFAULT_PLAYER_PHOTO = "/images/default-player.svg";
export const DEFAULT_TEAM_LOGO = "/images/default-team.svg";

const AVAILABLE_IMAGES = new Set(availableImages);

/** Local copy of an upstream photo or logo, or null when scripts/build-images.ts could not fetch it. */
export function imageUrl(upstreamUrl?: string | null, options?: { size?: number }) {
  if (!upstreamUrl) return null;
  const path = imagePath(upstreamUrl.trim(), options?.size);
  return AVAILABLE_IMAGES.has(path) ? path : null;
}
