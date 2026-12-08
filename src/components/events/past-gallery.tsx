import Image from "next/image";
import Link from "next/link";
import type { ChurchEvent } from "@/content/types";
import { splitByTime } from "@/lib/events";
import { formatShortDate } from "@/lib/format";
import { isPlaceholder } from "@/lib/utils";

const monthFmt = new Intl.DateTimeFormat("en-GB", { month: "short" });

/**
 * Recent programmes that have already been held, shown at the foot of a past
 * event page so the page still leads somewhere. Uses the event's banner image
 * when the media team uploaded one and falls back to a date tile, which keeps
 * the grid even for text-only events.
 */
export function PastGallery({
  events,
  currentId,
  now,
  limit = 3,
}: {
  events: ChurchEvent[];
  currentId: string;
  now: number;
  limit?: number;
}) {
  const { past } = splitByTime(events, now);
  const items = past.filter((event) => event.id !== currentId).slice(0, limit);

  if (items.length === 0) return null;

  return (
    <section
      aria-labelledby="past-gallery"
      className="mx-auto mt-16 max-w-5xl border-t border-white/10 pt-10"
    >
      <p className="eyebrow">Past programmes</p>
      <h2
        id="past-gallery"
        className="font-display mt-4 text-3xl leading-tight font-light text-white md:text-4xl"
      >
        What we have held before
      </h2>
      <p className="text-muted mt-3 max-w-prose text-sm leading-relaxed md:text-base">
        A look back at recent gatherings in the life of the church.
      </p>

      <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((event) => {
          const start = new Date(event.startsAt);
          return (
            <li key={event.id}>
              <Link
                href={`/events/${event.slug}`}
                className="group bg-charcoal/40 hover:border-orange/45 block h-full border border-white/10 transition-colors duration-500"
              >
                {event.bannerImageUrl ? (
                  <div className="relative aspect-[16/9] overflow-hidden">
                    <Image
                      src={event.bannerImageUrl}
                      alt=""
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 420px"
                      quality={75}
                      className="object-cover opacity-75 transition duration-700 group-hover:scale-[1.03] group-hover:opacity-100"
                    />
                  </div>
                ) : (
                  <div className="border-orange/20 flex aspect-[16/9] flex-col items-center justify-center border-b">
                    <span className="font-display text-ember/70 text-5xl leading-none font-light">
                      {start.getDate()}
                    </span>
                    <span className="text-orange/70 mt-1 text-[0.62rem] tracking-[0.3em] uppercase">
                      {monthFmt.format(start)}
                    </span>
                  </div>
                )}

                <div className="p-5">
                  <p className="text-white/45 text-xs tracking-[0.14em] uppercase">
                    {formatShortDate(event.startsAt)}
                  </p>
                  <h3 className="font-display group-hover:text-ember mt-2 text-lg leading-snug font-normal text-white/85 transition-colors duration-500">
                    {isPlaceholder(event.title) ? (
                      <span className="placeholder-chip">{event.title}</span>
                    ) : (
                      event.title
                    )}
                  </h3>
                  <p className="text-muted mt-1 truncate text-sm">{event.venue}</p>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
