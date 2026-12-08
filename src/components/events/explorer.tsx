"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { ChurchEvent } from "@/content/types";
import { formatEventRange } from "@/lib/format";
import { downloadIcs } from "./add-to-calendar";
import { cn, isPlaceholder } from "@/lib/utils";
import { isPastEvent, splitByTime } from "@/lib/events";
import { ThisWeekBadge } from "./this-week-badge";

function monthKey(iso: string) {
  return iso.slice(0, 7);
}

function prettyMonth(key: string) {
  const [y, m] = key.split("-").map(Number);
  return new Intl.DateTimeFormat("en-GB", {
    month: "long",
    year: "numeric",
  }).format(new Date(y, (m || 1) - 1, 1));
}

function useCalendarGrid(key: string) {
  return useMemo(() => {
    const [y, m] = key.split("-").map(Number);
    const first = new Date(y, (m || 1) - 1, 1);
    const startOffset = (first.getDay() + 6) % 7; // Monday-first
    const daysInMonth = new Date(y, m || 1, 0).getDate();
    const cells: (number | null)[] = Array.from({ length: startOffset }, () => null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [key]);
}

/** True when `day` of the given month falls inside the event's date span. */
function spansDay(event: ChurchEvent, month: string, day: number) {
  const [y, m] = month.split("-").map(Number);
  const target = new Date(y, (m || 1) - 1, day).getTime();
  const start = new Date(event.startsAt);
  const end = new Date(event.endsAt);
  const firstDay = new Date(
    start.getFullYear(),
    start.getMonth(),
    start.getDate(),
  ).getTime();
  const lastDay = new Date(end.getFullYear(), end.getMonth(), end.getDate()).getTime();
  return target >= firstDay && target <= lastDay;
}

function MultiDayBadge() {
  return (
    <span className="text-orange/80 border-orange/40 mt-1 inline-block border px-2 py-0.5 text-[0.6rem] tracking-[0.2em] uppercase">
      Multi-day
    </span>
  );
}

function DailyScheduleNote({ event }: { event: ChurchEvent }) {
  if (!event.dailySchedule) return null;
  return (
    <p className="text-muted mt-2 text-sm leading-relaxed">
      <span className="text-orange/80">Daily schedule: </span>
      {isPlaceholder(event.dailySchedule) ? (
        <span className="placeholder-chip">{event.dailySchedule}</span>
      ) : (
        event.dailySchedule
      )}
    </p>
  );
}

function EventRow({
  event,
  now,
  past = false,
}: {
  event: ChurchEvent;
  now: number;
  past?: boolean;
}) {
  return (
    <Link
      href={`/events/${event.slug}`}
      className={cn(
        "group flex flex-col gap-3 border border-white/10 p-6 transition-colors duration-700 md:flex-row md:items-center md:gap-8",
        past
          ? "bg-charcoal/30 hover:border-white/25 hover:bg-charcoal/50"
          : "bg-charcoal/40 hover:border-orange/45 hover:bg-charcoal/70",
      )}
    >
      <div className="md:w-56">
        <p className={cn("text-sm", past ? "text-white/55" : "text-orange")}>
          {formatEventRange(event.startsAt, event.endsAt)}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {!past && <ThisWeekBadge event={event} now={now} />}
          {event.isMultiDay && <MultiDayBadge />}
        </div>
      </div>
      <div className={cn("flex-1", past && "opacity-70")}>
        <h3
          className={cn(
            "font-display text-xl font-normal transition-colors duration-500 md:text-2xl",
            past ? "text-white/75" : "text-white group-hover:text-ember",
          )}
        >
          {isPlaceholder(event.title) ? (
            <span className="placeholder-chip">{event.title}</span>
          ) : (
            event.title
          )}
        </h3>
        <p className="text-muted mt-1 text-sm">
          {isPlaceholder(event.venue) ? (
            <span className="placeholder-chip">{event.venue}</span>
          ) : (
            event.venue
          )}
        </p>
        <DailyScheduleNote event={event} />
      </div>
      {past ? (
        <span className="self-start border border-white/20 px-2 py-0.5 text-[0.6rem] tracking-[0.2em] text-white/50 uppercase md:self-center">
          Past
        </span>
      ) : (
        <span
          className="text-orange transition-transform duration-500 group-hover:translate-x-1.5"
          aria-hidden
        >
          →
        </span>
      )}
    </Link>
  );
}

export function EventExplorer({ events, now }: { events: ChurchEvent[]; now: number }) {
  const { upcoming, past } = useMemo(() => splitByTime(events, now), [events, now]);
  const months = useMemo(
    () => [...new Set(upcoming.map((e) => monthKey(e.startsAt)))],
    [upcoming],
  );
  const [view, setView] = useState<"list" | "month">("list");
  const [cursor, setCursor] = useState(
    months[0] ?? monthKey(new Date(now).toISOString()),
  );
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  const byMonth = useMemo(() => {
    const map = new Map<string, ChurchEvent[]>();
    for (const e of upcoming) {
      const key = monthKey(e.startsAt);
      map.set(key, [...(map.get(key) ?? []), e]);
    }
    return map;
  }, [upcoming]);

  const cells = useCalendarGrid(cursor);

  const eventsOnDay = (day: number) => events.filter((e) => spansDay(e, cursor, day));

  const moveMonth = (delta: number) => {
    const [y, m] = cursor.split("-").map(Number);
    const next = new Date(y, (m || 1) - 1 + delta, 1);
    const key = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}`;
    setCursor(key);
    setSelectedDay(null);
  };

  const selectedEvents = selectedDay ? eventsOnDay(selectedDay) : [];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex rounded-full border border-white/15 p-1">
          {(["list", "month"] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              aria-pressed={view === v}
              className={cn(
                "min-h-10 rounded-full px-5 text-xs tracking-[0.2em] uppercase transition-colors duration-500",
                view === v ? "bg-orange text-black" : "text-white/70 hover:text-white",
              )}
            >
              {v === "list" ? "List" : "Month"}
            </button>
          ))}
        </div>
        <p className="text-xs tracking-[0.2em] text-white/50 uppercase">
          {upcoming.length} upcoming
          {past.length > 0 && (
            <span className="text-white/35"> · {past.length} past</span>
          )}
        </p>
      </div>

      {view === "list" ? (
        <div className="mt-10 space-y-12">
          {upcoming.length === 0 && (
            <div className="border border-white/10 bg-charcoal/40 p-6 md:p-8">
              <p className="font-display text-xl font-normal text-white">
                Nothing on the calendar just yet
              </p>
              <p className="text-muted mt-2 max-w-prose text-sm leading-relaxed">
                New programmes are announced here as soon as they are confirmed. The
                services on our weekly schedule run every week in the meantime.
              </p>
            </div>
          )}

          {[...byMonth.entries()].map(([key, list]) => (
            <div key={key}>
              <h2 className="font-display text-ember mb-5 flex items-center gap-4 text-2xl font-light">
                {prettyMonth(key)}
                <span className="bg-orange/25 h-px flex-1" aria-hidden />
              </h2>
              <ul className="space-y-5">
                {list.map((event) => (
                  <li key={event.id}>
                    <EventRow event={event} now={now} />
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {past.length > 0 && (
            <section
              aria-labelledby="past-programs"
              className="border-t border-white/10 pt-10"
            >
              <h2
                id="past-programs"
                className="font-display text-2xl font-light text-white/70"
              >
                Past programs
              </h2>
              <p className="text-muted mt-2 mb-6 max-w-prose text-sm leading-relaxed">
                Already held — kept here so the details stay easy to find.
              </p>
              <ul className="space-y-5">
                {past.map((event) => (
                  <li key={event.id}>
                    <EventRow event={event} now={now} past />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      ) : (
        <div className="mt-10 grid gap-8 lg:grid-cols-[1.3fr_1fr]">
          <div className="surface p-5 md:p-7">
            <div className="mb-5 flex items-center justify-between">
              <button
                type="button"
                onClick={() => moveMonth(-1)}
                className="hover:border-orange/60 hover:text-ember flex size-10 items-center justify-center rounded-full border border-white/15 text-white transition-colors duration-500"
                aria-label="Previous month"
              >
                ←
              </button>
              <p className="font-display text-xl font-light text-white md:text-2xl">
                {prettyMonth(cursor)}
              </p>
              <button
                type="button"
                onClick={() => moveMonth(1)}
                className="hover:border-orange/60 hover:text-ember flex size-10 items-center justify-center rounded-full border border-white/15 text-white transition-colors duration-500"
                aria-label="Next month"
              >
                →
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center" aria-hidden>
              {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
                <span
                  key={i}
                  className="text-orange/70 pb-2 text-[0.6rem] tracking-[0.2em] uppercase"
                >
                  {d}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {cells.map((day, i) => {
                const dayEvents = day ? eventsOnDay(day) : [];
                const has = dayEvents.length > 0;
                const onlyPast = has && dayEvents.every((e) => isPastEvent(e, now));
                const active = day !== null && selectedDay === day;
                return (
                  <button
                    key={i}
                    type="button"
                    disabled={!day || !has}
                    onClick={() => setSelectedDay(day)}
                    className={cn(
                      "relative flex aspect-square items-center justify-center border text-sm transition-colors duration-300",
                      !day && "border-transparent",
                      day && !has && "border-white/8 text-white/45",
                      has &&
                        !onlyPast &&
                        "border-orange/40 hover:bg-orange/15 cursor-pointer text-white",
                      onlyPast &&
                        "cursor-pointer border-white/15 text-white/55 hover:bg-white/5",
                      active && "bg-orange/25 border-orange text-ember",
                    )}
                    aria-label={
                      day
                        ? `${day}${has ? (onlyPast ? " — past event" : " — has events") : ""}`
                        : undefined
                    }
                  >
                    {day}
                    {has && (
                      <span
                        className={cn(
                          "absolute bottom-1.5 size-1 rounded-full",
                          onlyPast ? "bg-white/40" : "bg-orange",
                        )}
                        aria-hidden
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="eyebrow mb-4">
              {selectedDay
                ? `${prettyMonth(cursor)} ${selectedDay}`
                : "Select a highlighted day"}
            </p>
            {selectedDay && selectedEvents.length === 0 && (
              <p className="text-muted text-sm">No events on this day.</p>
            )}
            {!selectedDay && (
              <p className="text-muted max-w-sm text-sm leading-relaxed">
                Days with an orange marker have events. Choose one to see the details, or
                switch to the list view.
              </p>
            )}
            <ul className="space-y-4">
              {selectedEvents.map((event) => {
                const past = isPastEvent(event, now);
                return (
                  <li
                    key={event.id}
                    className={cn(
                      "border p-5",
                      past
                        ? "bg-charcoal/30 border-white/10"
                        : "border-orange/30 bg-charcoal/50",
                    )}
                  >
                    <p className={cn("text-xs", past ? "text-white/55" : "text-orange")}>
                      {formatEventRange(event.startsAt, event.endsAt)}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {!past && <ThisWeekBadge event={event} now={now} />}
                      {event.isMultiDay && <MultiDayBadge />}
                    </div>
                    <h3
                      className={cn(
                        "font-display mt-2 text-lg font-normal",
                        past ? "text-white/75" : "text-white",
                      )}
                    >
                      {event.title}
                    </h3>
                    <p className="text-muted mt-1 text-sm">{event.venue}</p>
                    <DailyScheduleNote event={event} />
                    <div className="mt-4 flex flex-wrap items-center gap-3">
                      <Link
                        href={`/events/${event.slug}`}
                        className={cn(
                          "text-xs tracking-[0.2em] uppercase",
                          past
                            ? "text-white/60 hover:text-white"
                            : "text-orange hover:text-ember",
                        )}
                      >
                        Details →
                      </Link>
                      {past ? (
                        <span className="border border-white/20 px-2 py-0.5 text-[0.6rem] tracking-[0.2em] text-white/50 uppercase">
                          Past
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => downloadIcs(event)}
                          className="hover:text-ember text-xs tracking-[0.2em] text-white/70 uppercase"
                        >
                          Add to calendar
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
