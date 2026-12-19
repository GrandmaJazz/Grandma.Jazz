import { Router } from "express";
import { and, asc, eq, gte, inArray, ne, sql } from "drizzle-orm";
import { db } from "../../db";
import { businesses, events, registrations, tickets, venues } from "@shared/events-schema";
import { normalizePhone, rateLimit } from "../security";
import { registerAttendee } from "../registrationService";
import { enqueueTicketResend } from "../emails";
import { eventsConfig } from "../config";
import { emailOnlyFamilyBookingEnabled, readFamilyBookingLink } from "../familyBookingLink";
import { usesQuizDirectTicket } from "../quizDirectTicket";
import { createHash } from "node:crypto";
import { FERRY_SLUG, ferryAuthorized } from "../ferryBooking";
import { familyReservationsEnabled, sendFamilyReservationCode, validReservationEmail, validateFamilyReservationCode } from "../familyReservationProof";

/**
 * Public (unauthenticated) API: event listing/detail, registration, resend.
 * Never exposes draft/archived events, attendee data, or database internals.
 */

const PUBLIC_STATUSES = ["published", "registration_closed", "cancelled", "completed"] as const;

export function publicRouter(): Router {
  const r = Router();

  r.get("/events", async (_req, res, next) => {
    try {
      const rows = await db
        .select({ event: events, venue: venues })
        .from(events)
        .leftJoin(venues, eq(venues.id, events.venueId))
        .where(and(
          inArray(events.status, ["published", "registration_closed"]),
          gte(events.endsAt, new Date()),
          ne(events.slug, FERRY_SLUG),
        ))
        .orderBy(asc(events.startsAt));
      const counts = await confirmedCounts(rows.map((row) => row.event.id));
      res.set("Cache-Control", "public, max-age=60");
      res.json({ events: rows.map(({ event, venue }) => publicEventSummary(event, venue, counts.get(event.id) ?? 0)) });
    } catch (err) { next(err); }
  });

  r.get("/events/:slug", async (req, res, next) => {
    try {
      if (req.params.slug === FERRY_SLUG) { res.status(404).json({error:"Event not found"}); return; }
      let [row] = await db
        .select({ event: events, venue: venues })
        .from(events)
        .leftJoin(venues, eq(venues.id, events.venueId))
        .where(and(eq(events.slug, req.params.slug), inArray(events.status, [...PUBLIC_STATUSES])))
        .limit(1);
      if (!row) {
        // authorized draft preview: an organizer of the owning business may view
        const preview = await draftForOrganizer(req, req.params.slug);
        if (preview) {
          res.set("Cache-Control", "private, no-store");
          res.json({ event: publicEventDetail(preview.event, preview.venue, 0), preview: true });
          return;
        }
        res.status(404).json({ error: "Event not found" });
        return;
      }
      const counts = await confirmedCounts([row.event.id]);
      res.set("Cache-Control", "public, max-age=30");
      res.json({ event: publicEventDetail(row.event, row.venue, counts.get(row.event.id) ?? 0, await requiresFamily(row.event.businessId)) });
    } catch (err) { next(err); }
  });

  r.post("/events/:slug/family-code", rateLimit("family-code", 4, 1 / 40), async (req, res, next) => {
    res.set("Cache-Control", "private, no-store");
    try {
      if (req.params.slug === FERRY_SLUG || !familyReservationsEnabled() || emailOnlyFamilyBookingEnabled()) { res.status(404).json({error: "Event not found"}); return; }
      const [event] = await db.select().from(events)
        .where(and(eq(events.slug, req.params.slug), eq(events.status, "published"))).limit(1);
      if (!event || !await requiresFamily(event.businessId)) { res.status(404).json({error: "Event not found"}); return; }
      const counts = await confirmedCounts([event.id]);
      const state = registrationState(event, counts.get(event.id) ?? 0).state;
      if (state !== "open" && state !== "limited") { res.status(409).json({error:"Reservations are not open."}); return; }
      const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
      const formKey = sanitizeIdempotencyKey(req.body?.idempotencyKey);
      if (!validReservationEmail(email) || !formKey || String(req.body?.website || "").trim()) {
        res.status(400).json({error:"Enter a valid email for this reservation."}); return;
      }
      const result = await sendFamilyReservationCode({eventId:event.id, email, formKey});
      if (result === "limited") { res.status(429).json({error:"Please wait a minute before asking for another code."}); return; }
      res.status(202).json({ok:true});
    } catch (err) { next(err); }
  });

  // No inbox detour: match the same private email and exact chosen name used
  // for Family bookings. A matching pair is not proof of inbox ownership, so
  // return no ticket token, QR, reference, personal data or duplicate metadata.
  r.post("/events/:slug/family-reserve", rateLimit("family-reserve", 5, 1 / 30), async (req, res, next) => {
    res.set("Cache-Control", "private, no-store");
    try {
      if (req.params.slug === FERRY_SLUG || !familyReservationsEnabled()) { res.status(404).json({error:"Event not found"}); return; }
      const [event] = await db.select().from(events)
        .where(and(eq(events.slug, req.params.slug),eq(events.status,"published"))).limit(1);
      if (!event || !await requiresFamily(event.businessId)) { res.status(404).json({error:"Event not found"}); return; }
      const name = typeof req.body?.familyName === "string" ? req.body.familyName.trim() : "";
      const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
      const idempotencyKey = sanitizeIdempotencyKey(req.body?.idempotencyKey);
      if (!name || name.length > 100 || /[\x00-\x1f\x7f]/.test(name) ||
          !validReservationEmail(email) || !idempotencyKey || String(req.body?.website || "").trim() ||
          req.body?.termsAccepted !== true || (event.minAge != null && req.body?.ageConfirmed !== true)) {
        res.status(400).json({error:"Enter your Family name and email and confirm the booking details."}); return;
      }
      const verified = emailOnlyFamilyBookingEnabled()
        ? readFamilyBookingLink(req.body?.eventBookingProof, "new-member") : null;
      if (emailOnlyFamilyBookingEnabled() && (verified?.email !== email || verified?.eventId !== event.slug)) {
        res.status(401).json({error:"Please refresh and use your signup email under “I’m already Family.”"}); return;
      }
      const result = await registerAttendee({eventId:event.id,fullName:name,email,phone:"",
        verifiedFamilyMemberId:verified?.memberId,
        termsAccepted:true,ageConfirmed:req.body.ageConfirmed === true,marketingConsent:false,
        idempotencyKey,source:"public",familyIdentityBooking:true});
      if (!result.ok) {
        const status = result.code === "family_required" ? 403 : result.code === "invalid" ? 400 : 409;
        res.status(status).json({error:result.message,code:result.code}); return;
      }
      res.status(201).json({ok:true});
    } catch (error) { next(error); }
  });

  r.post("/events/:slug/register", rateLimit("register", 8, 1 / 20), async (req, res, next) => {
    try {
      if (req.params.slug === FERRY_SLUG) { res.status(404).json({error:"Event not found"}); return; }
      const [event] = await db.select().from(events)
        .where(and(eq(events.slug, req.params.slug), eq(events.status, "published"))).limit(1);
      if (!event) {
        res.status(404).json({ error: "Event not found" });
        return;
      }
      // Honeypot: bots fill every field; humans never see this one.
      if (String(req.body?.website || "").trim() !== "") {
        res.status(400).json({ error: "Registration could not be processed" });
        return;
      }
      const email = String(req.body?.email || "").trim().toLowerCase();
      const formKey = sanitizeIdempotencyKey(req.body?.idempotencyKey);
      const proof = typeof req.body?.familyCode === "string" ? req.body.familyCode.slice(0, 24) : "";
      const familyEmailVerified = Boolean(formKey && validateFamilyReservationCode(event.id, email, formKey, proof));
      const result = await registerAttendee({
        eventId: event.id,
        familyEmailVerified,
        fullName: String(req.body?.fullName || ""),
        email: String(req.body?.email || ""),
        phone: String(req.body?.phone || ""),
        notes: String(req.body?.notes || "").slice(0, 2000) || undefined,
        ageConfirmed: Boolean(req.body?.ageConfirmed),
        termsAccepted: Boolean(req.body?.termsAccepted),
        marketingConsent: Boolean(req.body?.marketingConsent),
        idempotencyKey: formKey,
        source: "public",
      });
      if (!result.ok) {
        const status = result.code === "full" || result.code === "duplicate_email" || result.code === "family_name_booked" ? 409
          : result.code === "invalid" ? 400 : 403;
        res.status(status).json({ error: result.message, code: result.code });
        return;
      }
      res.status(201).json({
        ticketToken: result.ticketToken,
        ticketReference: result.ticketReference,
        duplicate: result.duplicate,
      });
    } catch (err) { next(err); }
  });

  // Server-to-server private endpoint; never returns a ticket token or member record.
  r.post("/private/ferry/register", rateLimit("ferry-register", 20, 1 / 5), async (req,res,next) => {
    res.set("Cache-Control","private, no-store");
    res.set("X-Robots-Tag","noindex, nofollow");
    const key = req.get("X-GJ-Ferry-Key");
    if (!ferryAuthorized(key)) { res.status(404).json({error:"Not found"}); return; }
    try {
      const name = typeof req.body?.family === "string" ? req.body.family.trim() : "";
      const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
      const phone = typeof req.body?.phone === "string" ? req.body.phone.trim() : "";
      if (!name || name.length>100 || email.length>160 || phone.length>35 || /[\x00-\x1f\x7f]/.test(name+email+phone) || !/^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(email) || req.body?.termsAccepted!==true || req.body?.ageConfirmed!==true) {
        res.status(400).json({error:"Please complete your Family name, email, phone and confirmations."}); return;
      }
      if (!normalizePhone(phone)) {res.status(400).json({error:"Enter a valid mobile number, including your country code if needed."});return;}
      const [event] = await db.select().from(events).where(and(eq(events.slug,FERRY_SLUG),eq(events.status,"draft"))).limit(1);
      if (!event) {res.status(503).json({error:"Private reservations are not available. Contact AC."});return;}
      const result=await registerAttendee({eventId:event.id,fullName:name,email,phone,termsAccepted:true,ageConfirmed:true,source:"public",marketingConsent:false,privateFerryKey:key,idempotencyKey:"ferry-"+createHash("sha256").update(email).digest("hex")});
      if (!result.ok) {res.status(result.code==="full"||result.code==="duplicate_email"||result.code==="family_name_booked"?409:result.code==="invalid"?400:503).json({error:result.message});return;}
      res.status(201).json({ok:true,duplicate:result.duplicate});
    } catch(err) {next(err);}
  });

  // Resend the ticket for an event+email pair. Response never reveals whether
  // the registration exists.
  r.post("/events/:slug/resend-ticket", rateLimit("resend", 5, 1 / 120), async (req, res, next) => {
    try {
      const generic = { ok: true, message: "If a registration exists for that email, the ticket has been resent." };
      const email = String(req.body?.email || "").trim().toLowerCase();
      if (!email || req.params.slug === FERRY_SLUG) { res.json(generic); return; }
      const [event] = await db.select({ id: events.id, businessId: events.businessId }).from(events)
        .where(eq(events.slug, req.params.slug)).limit(1);
      if (event) {
        const [reg] = await db.select({ id: registrations.id }).from(registrations)
          .where(and(
            eq(registrations.eventId, event.id),
            eq(registrations.emailNormalized, email),
            eq(registrations.status, "confirmed"),
          )).limit(1);
        if (reg) await enqueueTicketResend(reg.id, await requiresFamily(event.businessId));
      }
      res.json(generic);
    } catch (err) { next(err); }
  });

  r.get("/health", async (_req, res) => {
    try {
      await db.execute(sql`SELECT 1`);
      res.json({ status: "ok", module: "events" });
    } catch {
      res.status(503).json({ status: "degraded", module: "events" });
    }
  });

  return r;
}

/** Draft/archived events are visible only to active staff of the owning business. */
async function draftForOrganizer(req: import("express").Request, slug: string) {
  const userId = req.session?.userId;
  if (!userId) return null;
  const [row] = await db
    .select({ event: events, venue: venues })
    .from(events)
    .leftJoin(venues, eq(venues.id, events.venueId))
    .where(eq(events.slug, slug))
    .limit(1);
  if (!row) return null;
  const { businessMemberships } = await import("@shared/events-schema");
  const [membership] = await db.select({ id: businessMemberships.id })
    .from(businessMemberships)
    .where(and(
      eq(businessMemberships.userId, userId),
      eq(businessMemberships.businessId, row.event.businessId),
      eq(businessMemberships.status, "active"),
    ))
    .limit(1);
  return membership ? row : null;
}

async function confirmedCounts(eventIds: string[]): Promise<Map<string, number>> {
  if (eventIds.length === 0) return new Map();
  const rows = await db
    .select({ eventId: registrations.eventId, count: sql<number>`count(*)::int` })
    .from(registrations)
    .where(and(inArray(registrations.eventId, eventIds), eq(registrations.status, "confirmed")))
    .groupBy(registrations.eventId);
  return new Map(rows.map((r) => [r.eventId, r.count]));
}

export type RegistrationState =
  | "not_yet_open" | "open" | "limited" | "full" | "closed" | "cancelled" | "completed";

export function registrationState(event: typeof events.$inferSelect, confirmed: number): {
  state: RegistrationState;
  remaining: number | null;
} {
  const now = new Date();
  const remaining = event.capacity == null ? null : Math.max(0, event.capacity - confirmed);
  if (event.status === "cancelled") return { state: "cancelled", remaining };
  if (event.status === "completed" || now > event.endsAt) return { state: "completed", remaining };
  if (event.status === "registration_closed") return { state: "closed", remaining };
  if (event.status !== "published") return { state: "closed", remaining };
  if (event.registrationOpensAt && now < event.registrationOpensAt) return { state: "not_yet_open", remaining };
  if ((event.registrationClosesAt && now > event.registrationClosesAt) || now > event.startsAt) {
    return { state: "closed", remaining };
  }
  if (remaining !== null && remaining <= 0) return { state: "full", remaining: 0 };
  if (remaining !== null && event.capacity != null && remaining <= Math.max(3, Math.ceil(event.capacity * 0.1))) {
    return { state: "limited", remaining };
  }
  return { state: "open", remaining };
}

function publicVenue(venue: typeof venues.$inferSelect | null) {
  if (!venue) return null;
  return {
    name: venue.name,
    addressLine1: venue.addressLine1,
    addressLine2: venue.addressLine2,
    city: venue.city,
    country: venue.country,
    mapUrl: venue.mapUrl,
    latitude: venue.latitude,
    longitude: venue.longitude,
    accessibilityNotes: venue.accessibilityNotes,
  };
}

function publicEventSummary(event: typeof events.$inferSelect, venue: typeof venues.$inferSelect | null, confirmed: number) {
  const reg = registrationState(event, confirmed);
  return {
    slug: event.slug,
    title: event.title,
    subtitle: event.subtitle,
    heroImagePath: event.heroImagePath,
    heroImageAlt: event.heroImageAlt,
    startsAt: event.startsAt.toISOString(),
    endsAt: event.endsAt.toISOString(),
    timezone: event.timezone,
    venueName: venue?.name ?? null,
    city: venue?.city ?? null,
    status: event.status,
    registration: {
      state: reg.state,
      remaining: event.showRemainingCapacity ? reg.remaining : null,
    },
  };
}

async function requiresFamily(businessId: string) {
  if (!familyReservationsEnabled()) return false;
  const [business] = await db.select({id: businesses.id}).from(businesses)
    .where(and(eq(businesses.id,businessId), eq(businesses.slug,"grandma-jazz"))).limit(1);
  return Boolean(business);
}

function publicEventDetail(event: typeof events.$inferSelect, venue: typeof venues.$inferSelect | null, confirmed: number, familyRequired = false) {
  const reg = registrationState(event, confirmed);
  return {
    slug: event.slug,
    title: event.title,
    subtitle: event.subtitle,
    descriptionHtml: event.descriptionHtml, // sanitized at write time
    heroImagePath: event.heroImagePath,
    heroImageAlt: event.heroImageAlt,
    gallery: event.gallery,
    startsAt: event.startsAt.toISOString(),
    endsAt: event.endsAt.toISOString(),
    timezone: event.timezone,
    registrationOpensAt: event.registrationOpensAt?.toISOString() ?? null,
    registrationClosesAt: event.registrationClosesAt?.toISOString() ?? null,
    dressCode: event.dressCode,
    minAge: event.minAge,
    faqs: event.faqs,
    contactEmail: event.contactEmail,
    contactPhone: event.contactPhone,
    venue: publicVenue(venue),
    status: event.status,
    canonicalUrl: `${eventsConfig.publicUrl}/events/${event.slug}`,
    familyRequired,
    familyIdentityBooking: familyRequired,
    familyEmailBooking: familyRequired && emailOnlyFamilyBookingEnabled(),
    quizDirectTicket: familyRequired && emailOnlyFamilyBookingEnabled() && usesQuizDirectTicket(event, "grandma-jazz"),
    emailAvailable: familyRequired || eventsConfig.emailMode === "resend",
    registration: {
      state: reg.state,
      remaining: event.showRemainingCapacity ? reg.remaining : null,
    },
  };
}

function sanitizeIdempotencyKey(value: unknown): string | undefined {
  const s = String(value || "").trim();
  return /^[A-Za-z0-9_-]{8,64}$/.test(s) ? s : undefined;
}

export { publicEventDetail, publicEventSummary, confirmedCounts };
