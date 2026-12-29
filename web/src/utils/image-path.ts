export const IMAGE_SIZES = [128, 512, 1024] as const;

/** Static file for an upstream image. Shared by the browser and scripts/build-images.ts. */
export function imagePath(upstreamUrl: string, size = 512) {
  const bucket = IMAGE_SIZES.find((candidate) => size <= candidate) ?? 1024;
  return `/images/${imageKey(upstreamUrl)}-${bucket}.webp`;
}

/** File name plus a short hash of the full URL (FNV-1a), so equal names from different sites differ. */
export function imageKey(upstreamUrl: string) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < upstreamUrl.length; i += 1) {
    hash = Math.imul(hash ^ upstreamUrl.charCodeAt(i), 0x01000193);
  }
  const name = decodeURIComponent(upstreamUrl.split("/").at(-1) ?? "")
    .replace(/\.\w+$/, "")
    .replace(/[^a-z0-9]+/gi, "-")
    .toLowerCase()
    .slice(0, 60);
  return `${name}-${(hash >>> 0).toString(16)}`;
}
