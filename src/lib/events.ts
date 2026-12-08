import type { ChurchEvent } from "@/content/types";

/** When an event finishes. Falls back to the start for events with no end. */
export function eventEndTime(event: ChurchEvent): number {
  return new Date(event.endsAt || event.startsAt).getTime();
}

/**
 * True once an event has finished. The single boundary used by the events page,
 * the footer and the event detail page, so an event flips to "past" everywhere
 * at the same moment.
 */
export function isPastEvent(event: ChurchEvent, now: number = Date.now()): boolean {
  return eventEndTime(event) < now;
}

/**
 * Split a soonest-first list into what is still coming and what has already
 * run. Past events come back most recent first, so the newest programme leads.
 */
export function splitByTime(
  events: ChurchEvent[],
  now: number,
): { upcoming: ChurchEvent[]; past: ChurchEvent[] } {
  const upcoming: ChurchEvent[] = [];
  const past: ChurchEvent[] = [];

  for (const event of events) {
    (isPastEvent(event, now) ? past : upcoming).push(event);
  }

  return { upcoming, past: past.reverse() };
}

const DAY_MS = 86_400_000;

/** Local midnight for an instant, so day counts ignore the time of day. */
function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

/**
 * Short countdown for events in the coming week: "Happening now", "Today",
 * "Tomorrow", "In 3 days". Returns null for events further out or already
 * over, so callers can render the badge unconditionally.
 */
export function eventCountdown(event: ChurchEvent, now: number = Date.now()): string | null {
  if (isPastEvent(event, now)) return null;

  const start = new Date(event.startsAt).getTime();
  if (start <= now) return "Happening now";

  const days = Math.round((startOfDay(new Date(start)) - startOfDay(new Date(now))) / DAY_MS);
  if (days <= 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days <= 6) return `In ${days} days`;
  return null;
}
