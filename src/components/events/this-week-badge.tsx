import type { ChurchEvent } from "@/content/types";
import { eventCountdown } from "@/lib/events";
import { cn } from "@/lib/utils";

/**
 * Countdown chip for events happening within the week ("Today", "Tomorrow",
 * "In 3 days", "Happening now"). Renders nothing otherwise, so it can be
 * dropped into any event card without a condition.
 *
 * `now` is passed in by pages that already resolved the date on the server, so
 * the badge does not flip between the server render and hydration.
 */
export function ThisWeekBadge({
  event,
  now,
  className,
}: {
  event: ChurchEvent;
  now?: number;
  className?: string;
}) {
  const label = eventCountdown(event, now);
  if (!label) return null;

  const imminent = label === "Today" || label === "Happening now";

  return (
    <span
      className={cn(
        "inline-block border px-2 py-0.5 text-[0.6rem] tracking-[0.2em] uppercase",
        imminent
          ? "border-orange bg-orange text-black"
          : "border-orange/40 text-orange/80",
        className,
      )}
    >
      {label}
    </span>
  );
}
