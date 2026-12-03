import { GRANDMA_JAZZ_BADGE_PNG } from "../../../shared/site/brandBadge";
import { describe, expect, it, vi } from "vitest";

vi.mock("../server/db", () => ({ db: {} }));

import { enqueueFamilyReservationTicket, renderFamilyTicketEmail } from "../server/events/emails";
import { eventsConfig } from "../server/events/config";

const identity = {
  title: "Cousin", name: 'Fixture & Co.', displayName: 'Cousin Fixture & Co.',
  tileUrl: 'https://example.invalid/api/brick.png?title=Cousin&name=Fixture',
};

describe("Family reservation ticket visual", () => {
  it("removes all frames around the original artwork and uses a fluid mobile layout", () => {
    const html = renderFamilyTicketEmail({
      heading: "Your place is reserved", eventTitle: "Quiz Session", when: "Saturday at 4:20 PM",
      reference: "GJ-FIXTURE", ticketUrl: "https://example.invalid/events/t/fixture", identity,
    });
    expect(html).toContain('width="100%"');
    expect(html).toContain('max-width:440px');
    expect(html).toContain('bgcolor="#000000"');
    expect(html).not.toMatch(/gj-logo-frame|bgcolor="#ffffff"|class="gj-logo-inner"|max-width: ?600px/);
    expect(html).not.toMatch(/<img[^>]*border:(?!0)/);
    expect(html.match(/border:1px solid #ffffff/g)).toHaveLength(1); // rounded ticket CTA only
    expect(html).toContain('border-radius:9px');
    expect(html).toContain(eventsConfig.publicUrl + GRANDMA_JAZZ_BADGE_PNG);
    expect(html).not.toContain("/events/assets/logo.png");
    expect(html).toContain('https://example.invalid/api/brick.png?title=Cousin&amp;name=Fixture');
    expect(html).toContain('alt="Cousin Fixture &amp; Co."');
    expect(html).not.toContain('you’re on the list');
  });

  it("retains resend guidance, the calendar link and fallback name if brick identity is unavailable", () => {
    const html = renderFamilyTicketEmail({
      heading: "Your ticket", eventTitle: "<Fixture>", when: "Tomorrow (Asia/Bangkok)", reference: "GJ-FIXTURE",
      ticketUrl: "https://example.invalid/events/t/fixture", calendarUrl: "https://example.invalid/events/t/fixture/calendar.ics",
      where: "Grandma Jazz & Café", minAge: 18, attendeeName: "Fixture & Co.",
    });
    expect(html).toContain("&lt;Fixture&gt;");
    expect(html).toContain("Grandma Jazz &amp; Café");
    expect(html).toContain("Fixture &amp; Co.");
    expect(html).toContain("Your QR code is on the ticket page.");
    expect(html).toContain('href="https://example.invalid/events/t/fixture/calendar.ics"');
    expect(html).toContain("18+ event");
  });

  it("initial confirmation queues the compact renderer and preserves plaintext, subject and dedupe scope", async () => {
    const query = vi.fn(async () => ({ rows: [] }));
    const client = { query } as unknown as import("pg").PoolClient;
    await enqueueFamilyReservationTicket(client, {
      businessId: "business-1", eventId: "event-1", registrationId: "registration-1",
      email: "fixture@example.invalid", ticketId: "11111111-1111-4111-8111-111111111111", reference: "GJ-FIXTURE",
      eventTitle: "Quiz Session", startsAt: new Date("2026-12-05T09:20:00Z"), timezone: "Asia/Bangkok", identity,
    });
    expect(query).toHaveBeenCalledTimes(1);
    const [, args] = query.mock.calls[0] as unknown as [string, string[]];
    expect(args[3]).toBe("fixture@example.invalid");
    expect(args[4]).toBe("Your ticket — Quiz Session");
    expect(args[5]).toContain("Your place is reserved");
    expect(args[5]).not.toContain('bgcolor="#ffffff"');
    expect(args[6]).toContain("Cousin Fixture & Co., your place at Quiz Session is reserved.");
    expect(args[6]).toContain("Ticket GJ-FIXTURE");
    expect(args[6]).toContain("/events/t/");
    expect(args[7]).toBe("family-reservation-confirmation:registration-1");
  });
});
