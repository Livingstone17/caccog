import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import { PageHeader } from "@/components/ui/page-header";
import { Section } from "@/components/ui/section";
import { EventExplorer } from "@/components/events/explorer";
import { loadEvents } from "@/content";

export const metadata: Metadata = pageMetadata("/events", {
  title: "Events",
  description:
    "Upcoming events, gatherings and special services at Citadel of Grace — browse by month and add them to your calendar.",
});

export default async function EventsPage() {
  const events = await loadEvents();
  // Resolved on the server so the upcoming/past split is identical on first
  // paint and after hydration (no date-dependent flicker).
  const now = Date.now();

  return (
    <>
      <PageHeader
        eyebrow="Calendar"
        title="Events"
        intro="Gatherings, special services and everything happening in the life of the church."
      />
      <Section id="events-list" align="left">
        <EventExplorer events={events} now={now} />
      </Section>
    </>
  );
}
