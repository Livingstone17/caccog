import Image from "next/image";
import { Reveal } from "@/components/ui/reveal";

/**
 * Photos uploaded for an event in Sanity. Server component: the URLs are
 * already sized by `imageUrl` in `src/lib/sanity.ts`, and each tile opens the
 * full-size photo in a new tab, so no lightbox dependency is needed.
 */
export function EventGallery({
  photos,
}: {
  photos: { url: string; alt?: string }[];
}) {
  if (photos.length === 0) return null;

  return (
    <section
      aria-labelledby="event-gallery"
      className="mx-auto mt-16 max-w-5xl border-t border-white/10 pt-10"
    >
      <Reveal>
        <p className="eyebrow">Gallery</p>
        <h2
          id="event-gallery"
          className="font-display mt-4 text-3xl leading-tight font-light text-white md:text-4xl"
        >
          Photos from the day
        </h2>
        <p className="text-muted mt-3 max-w-prose text-sm leading-relaxed md:text-base">
          Moments from the programme. Select a photo to open it full size.
        </p>
      </Reveal>

      <ul className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
        {photos.map((photo, i) => (
          <Reveal as="li" key={photo.url} delay={Math.min(i, 6) * 0.06}>
            <a
              href={photo.url}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-charcoal/40 group hover:border-orange/45 relative block aspect-square overflow-hidden border border-white/10 transition-colors duration-500"
            >
              <Image
                src={photo.url}
                alt={photo.alt ?? ""}
                fill
                sizes="(max-width: 768px) 50vw, 320px"
                quality={75}
                className="object-cover transition duration-700 group-hover:scale-[1.04]"
              />
            </a>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}
