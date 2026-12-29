// Downloads every photo, logo and bracket image named in the CSV data, and saves small WebP copies in
// web/public/images. Run it after adding images to the CSVs, then commit the result.
//   bun run build:images
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readdir, writeFile } from "node:fs/promises";
import { connectDb } from "../src/db";
import { IMAGE_SIZES, imagePath } from "../web/src/utils/image-path";

const PUBLIC_DIR = "web/public";
const MANIFEST = "web/src/data/images.json";
// Copies saved by the old image proxy. The originals on rlesport.gg no longer exist.
const OLD_CACHE_DIR = "cache/images";
const REQUEST_GAP_MS = 1500; // be polite to Liquipedia

async function fetchImage(url: string): Promise<Buffer | null> {
  await Bun.sleep(REQUEST_GAP_MS);
  const response = await fetch(url, { headers: { "User-Agent": "rlcs-stats image builder", Referer: "https://liquipedia.net/" } });
  if (!response.ok || !response.headers.get("content-type")?.startsWith("image/")) return null;
  return Buffer.from(await response.arrayBuffer());
}

/** The largest copy the old proxy kept, for any size it was requested in. */
function fromOldCache(url: string): string | null {
  const hash = createHash("sha256").update(url).digest("hex");
  return [1024, 512, 256, 128, 64].map((size) => `${OLD_CACHE_DIR}/${hash}-${size}.webp`).find(existsSync) ?? null;
}

const db = await connectDb();
const { rows } = await db.query<{ url: string; sizes: number[] }>(`
  SELECT DISTINCT TRIM("Photo URL") AS url, ARRAY[128, 512] AS sizes FROM players WHERE "Photo URL" LIKE 'http%'
  UNION SELECT DISTINCT TRIM("Logo Link"), ARRAY[128, 512] FROM team_profiles WHERE "Logo Link" LIKE 'http%'
  UNION SELECT DISTINCT TRIM(bracket_image_url), ARRAY[1024] FROM brackets WHERE bracket_image_url LIKE 'http%'
`);
await db.end();
await mkdir(`${PUBLIC_DIR}/images`, { recursive: true });

const failed: string[] = [];
for (const { url, sizes } of rows) {
  const missing = sizes.filter((size) => !existsSync(PUBLIC_DIR + imagePath(url, size)));
  if (missing.length === 0) continue;
  const source = fromOldCache(url) ?? (await fetchImage(url));
  if (!source) {
    failed.push(url);
    continue;
  }
  for (const size of missing) {
    const webp = await new Bun.Image(source)
      .resize(size, size, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 80 })
      .buffer();
    await writeFile(PUBLIC_DIR + imagePath(url, size), webp);
  }
}

const files = (await readdir(`${PUBLIC_DIR}/images`)).filter((name) => name.endsWith(".webp")).sort();
await writeFile(MANIFEST, `${JSON.stringify(files.map((name) => `/images/${name}`), null, 2)}\n`);
console.log(`${rows.length} images in the data, ${files.length} files saved, ${failed.length} unavailable (sizes: ${IMAGE_SIZES.join(", ")})`);
if (failed.length) console.log(failed.join("\n"));
