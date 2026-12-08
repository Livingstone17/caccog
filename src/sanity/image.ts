import { createImageUrlBuilder, type SanityImageSource } from "@sanity/image-url";
import { dataset, projectId } from "./env";

const builder = createImageUrlBuilder({ projectId, dataset });

/**
 * Build an optimised Sanity CDN URL for an image field.
 *
 * Returns `null` for an empty field so components can skip the image instead of
 * rendering a broken one. Pair the result with `next/image`: `cdn.sanity.io` is
 * already listed in `images.remotePatterns` in next.config.ts, and the Sanity
 * CDN resizes/encodes on their side, which keeps `/_next/image` cheap.
 */
/** True when the field actually points at an uploaded asset. */
function hasImageAsset(source: SanityImageSource): boolean {
  if (typeof source === "string") return source.length > 0;
  if (!source || typeof source !== "object") return false;
  if ("asset" in source && source.asset) return true;
  // An asset document itself (has an id or a CDN url), not an empty image field.
  return "_id" in source || "url" in source;
}

export function imageUrl(
  source: SanityImageSource | null | undefined,
  { width, height, quality = 80 }: { width: number; height?: number; quality?: number },
): string | null {
  // An image field can be saved with alt text and no file. The URL builder
  // throws on that, which must not discard the rest of the document.
  if (!source || !hasImageAsset(source)) return null;

  let image = builder
    .image(source)
    .width(width)
    .auto("format")
    .fit("max")
    .quality(quality);
  if (height) image = image.height(height);

  try {
    return image.url();
  } catch {
    return null;
  }
}
