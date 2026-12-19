import { randomUUID } from "node:crypto";
import { Router } from "express";
import { and, eq } from "drizzle-orm";
import { db, pool } from "../../db";
import { businesses, events } from "@shared/events-schema";
import { readFamilyBrickSessionHash } from "../../familyMemberAccess";
import { familyMemberAccessStore } from "../../familyMemberAccessStore";
import { eventsConfig } from "../config";
import { uniqueFamilyRecordForEmail } from "../familyIdentity";
import { emailOnlyFamilyBookingEnabled, makeFamilyBookingLink, readFamilyBookingLink } from "../familyBookingLink";
import { FERRY_SLUG } from "../ferryBooking";
import { familyReservationEmailMode, validReservationEmail } from "../familyReservationProof";
import { sendQuizHostSmtp } from "../quizHostSmtp";
import { registerAttendee } from "../registrationService";
import { usesQuizDirectTicket } from "../quizDirectTicket";
import { rateLimit, requireSameOrigin, sha256, ticketToken } from "../security";

const TWENTY_MINUTES = 20 * 60_000;
const TWO_DAYS = 2 * 24 * 60 * 60_000;
const invalidLink = "This ticket link has expired or is no longer valid. Start again with the email you joined with.";

export function familyEmailBookingRouter(
  send: typeof sendQuizHostSmtp = sendQuizHostSmtp,
  wait?: (work: Promise<void>) => void,
  current = familyMemberAccessStore.current,
) {
  const router = Router();
  let pending = 0;
  const recent = new Map<string, number>();
  router.use((_req,res,next) => { res.set("Cache-Control", "private, no-store"); next(); });
  router.use((req,res,next) => {
    if (req.headers.origin === "https://www.grandmajazz.com") return next();
    return requireSameOrigin(req,res,next);
  });

  async function findEvent(slug: string, allowClosed = false) {
    if (!emailOnlyFamilyBookingEnabled() || slug === FERRY_SLUG || !/^[a-z0-9][a-z0-9-]{0,149}$/.test(slug)) return null;
    const [row] = await db.select({ event:events }).from(events).innerJoin(businesses,eq(businesses.id,events.businessId))
      .where(and(eq(events.slug,slug),eq(businesses.slug,"grandma-jazz"))).limit(1);
    if (!row || !["published", ...(allowClosed ? ["registration_closed","completed"] : [])].includes(row.event.status)) return null;
    return row.event;
  }

  router.post("/:slug/start", rateLimit("family-email-booking-start", 5, 1 / 25), async (req,res,next) => {
    try {
      const event = await findEvent(req.params.slug);
      if (!event) { res.status(404).json({error:"Booking isn’t available here."}); return; }
      const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
      const idempotencyKey = typeof req.body?.idempotencyKey === "string" ? req.body.idempotencyKey : "";
      const ageConfirmed = req.body?.ageConfirmed === true;
      if (!validReservationEmail(email) || !/^[0-9a-f-]{36}$/i.test(idempotencyKey) || req.body?.termsAccepted !== true ||
          (event.minAge != null && !ageConfirmed) || String(req.body?.website || "").trim()) {
        res.status(400).json({error:"Enter your signup email and confirm the booking details."}); return;
      }
      const direct = usesQuizDirectTicket(event, "grandma-jazz");
      const sessionHash = direct ? null : readFamilyBrickSessionHash(req);
      const session = sessionHash && process.env.FAMILY_MEMBER_ACCESS_MODE === "smtp" ? await current(sessionHash) : null;
      if (session) {
        const member = await uniqueFamilyRecordForEmail(email);
        if (member?.id === session.id) {
          const result = await registerAttendee({eventId:event.id, fullName:"", email, phone:"",
            source:"public", termsAccepted:true, ageConfirmed, familyIdentityBooking:true, verifiedFamilyMemberId:member.id, idempotencyKey});
          if (!result.ok) { res.status(409).json({code:result.code,error:result.message}); return; }
          res.status(201).json({status:"booked",familyName:member.displayName,brick:{title:member.title,name:member.name},ticketToken:result.ticketToken,duplicate:result.duplicate}); return;
        }
      }
      // Known, unknown and ambiguous addresses get the same reply. No booking or
      // waiting-list hold happens merely because an address was entered.
      if (pending >= 20) { res.status(429).json({error:"Please wait a moment and try again."}); return; }
      const now = Date.now();
      if ((event.registrationOpensAt && now < +event.registrationOpensAt) ||
          (event.registrationClosesAt && now > +event.registrationClosesAt) || now > +event.startsAt) {
        res.status(409).json({error:"Reservations aren’t open."}); return;
      }
      res.status(202).json({status:direct ? "check-quiz-inbox" : "check-inbox"});
      recent.forEach((until, key) => { if (until <= now) recent.delete(key); });
      const recipientKey = sha256(event.id + ":" + email);
      if (recent.has(recipientKey) || recent.size >= 1024) return;
      recent.set(recipientKey,now + 60_000);
      pending++;
      const work = (async () => {
        if (direct) {
          // Never return the identity, ticket token or whether this email matched.
          // The completed ticket goes only to the saved address.
          await registerAttendee({eventId:event.id, fullName:"", email, phone:"",
            source:"public", termsAccepted:true, ageConfirmed, familyIdentityBooking:true,
            quizDirectTicket:true, idempotencyKey});
          return;
        }
        const member = await uniqueFamilyRecordForEmail(email);
        if (!member) return;
        const token = makeFamilyBookingLink({purpose:"event-ticket", eventId:event.id, memberId:member.id,
          email, ageConfirmed, issuedAt:now, expiresAt:+event.endsAt + TWO_DAYS});
        // The fragment stays out of HTTP requests, access logs and referrers.
        const url = `${eventsConfig.publicUrl}/events/${event.slug}/register/?embedded=1#event-ticket=${token}`;
        const instructions = "Open this link within 20 minutes to confirm your seat and see your ticket. Once confirmed, the same link reopens your ticket. If you didn’t request it, ignore this email.";
        const message = {id:randomUUID(), recipient:email, subject:"Your Grandma Jazz event ticket",
          text_body:`Open your ticket: ${url}\n\n${instructions}`,
          html:`<p><a href="${url}">Open my ticket</a></p><p>${instructions}</p>`};
        if (familyReservationEmailMode() === "smtp" || wait) await send(message);
      })().catch(() => { console.warn("[events] Family ticket email could not be issued."); }).finally(() => { pending--; });
      wait?.(work);
    } catch (err) { next(err); }
  });

  router.post("/:slug/claim", rateLimit("family-email-booking-claim", 8, 1 / 10), async (req,res,next) => {
    try {
      const event = await findEvent(req.params.slug, true);
      if (!event) { res.status(404).json({error:"This booking is no longer available."}); return; }
      const proof = readFamilyBookingLink(req.body?.token,"event-ticket");
      if (!proof || proof.eventId !== event.id) { res.status(401).json({error:invalidLink}); return; }
      const member = await uniqueFamilyRecordForEmail(proof.email);
      if (!member || member.id !== proof.memberId) { res.status(401).json({error:invalidLink}); return; }
      const key = "family-link-" + sha256(req.body.token);
      const { rows:[prior] } = await pool.query<{ ticket_id:string }>(`SELECT t.id AS ticket_id FROM ev_registrations r
        JOIN ev_tickets t ON t.registration_id=r.id
        WHERE r.event_id=$1 AND r.email_normalized=$2 AND r.family_member_id=$3 AND r.idempotency_key=$4
        AND r.status='confirmed' AND t.status='valid'`, [event.id,proof.email,member.id,key]);
      if (prior) {
        res.json({status:"booked",familyName:member.displayName,brick:{title:member.title,name:member.name},ticketToken:ticketToken(prior.ticket_id),duplicate:true}); return;
      }
      if (Date.now() > proof.issuedAt + TWENTY_MINUTES || event.status !== "published") {
        res.status(401).json({error:invalidLink}); return;
      }
      const result = await registerAttendee({eventId:event.id, fullName:"", email:proof.email, phone:"",
        source:"public", termsAccepted:true, ageConfirmed:proof.ageConfirmed, idempotencyKey:key,
        familyIdentityBooking:true, verifiedFamilyMemberId:member.id, ticketDeliveredByClaimLink:true});
      if (!result.ok) { res.status(409).json({code:result.code,error:result.message}); return; }
      res.json({status:"booked",familyName:member.displayName,brick:{title:member.title,name:member.name},ticketToken:result.ticketToken,duplicate:result.duplicate});
    } catch (err) { next(err); }
  });

  return router;
}
