import { randomUUID } from "node:crypto";
import { pool } from "../db";
import { generateTicketReference, normalizeEmail, normalizePhone, ticketToken, ticketTokenHash } from "./security";
import { enqueueRegistrationConfirmation, enqueueFamilyReservationTicket } from "./emails";
import { enqueueQuizHostSignup } from "./quizHostNotifications";
import type { PoolClient } from "pg";
import { indexFamilyIdentities, selectFamilyRecordForEmail, selectUniqueFamilyRecordForEmail } from "./familyIdentity";
import { FERRY_SLUG, FERRY_CAPACITY, FERRY_CLOSES_AT, FERRY_CONFIRM_PREFIX, ferryAuthorized, ferryEmailMode, ferryIdentityMatches, enqueueFerryGuest } from "./ferryBooking";
import { quizHostConfig } from "./quizHostNotifications";
import { FAMILY_EVENT_NAME_BOOKED, familyDisplayNameBooked } from "../familyDisplayNameUniqueness";
import { familyReservationsEnabled, validReservationEmail } from "./familyReservationProof";
import { usesQuizDirectTicket } from "./quizDirectTicket";

export type RegistrationInput = {
  eventId: string;
  fullName: string;
  email: string;
  phone: string;
  notes?: string;
  ageConfirmed?: boolean;
  termsAccepted: boolean;
  marketingConsent?: boolean;
  idempotencyKey?: string;
  source: "public" | "manual";
  createdByUserId?: string;
  /** manual adds by staff may bypass the registration window (never capacity) */
  overrideWindow?: boolean;
  /** Server-to-server only; never accepted from the public form. */
  privateFerryKey?: string;
  /** Set only by the verified public route, never copied from the request. */
  familyEmailVerified?: boolean;
  /** Dedicated name-and-email route. It must never expose the returned ticket credentials. */
  familyIdentityBooking?: boolean;
  /** These can only come from an authenticated route, never a submitted name or id. */
  verifiedFamilyMemberId?: string;
  ticketDeliveredByClaimLink?: boolean;
  /** Internal public-quiz email delivery mode. Does not authenticate a member. */
  quizDirectTicket?: boolean;
};

export type RegistrationResult =
  | { ok: true; registrationId: string; ticketId: string; ticketReference: string; ticketToken: string; duplicate: boolean }
  | { ok: false; code: "event_not_open" | "window_closed" | "window_not_open" | "full" | "duplicate_email" | typeof FAMILY_EVENT_NAME_BOOKED | "family_required" | "verification_required" | "invalid"; message: string };

/**
 * Concurrency-safe registration. The event row is locked FOR UPDATE for the
 * capacity check + insert, so two competitors for the last place serialize and
 * exactly one succeeds. Retries with the same idempotency key return the
 * original registration (and the same deterministic ticket token).
 */
export async function registerAttendee(input: RegistrationInput): Promise<RegistrationResult> {
  const emailNorm = normalizeEmail(input.email);
  const phoneNorm = normalizePhone(input.phone);
  if ((!input.fullName.trim() && !input.verifiedFamilyMemberId && !input.quizDirectTicket) || !emailNorm.includes("@") || (!input.familyIdentityBooking && !input.phone.trim())) {
    return { ok: false, code: "invalid", message: input.familyIdentityBooking ? "Enter your Family name and email." : "Name, email and phone are required" };
  }
  if (!input.termsAccepted) {
    return { ok: false, code: "invalid", message: "You must accept the event terms" };
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const { rows: [event] } = await client.query(
      `SELECT id, business_id, status, capacity, min_age, slug, title, timezone,
              registration_opens_at, registration_closes_at, starts_at,
              (SELECT slug FROM ev_businesses WHERE id=ev_events.business_id) AS business_slug
         FROM ev_events WHERE id = $1 FOR UPDATE`,
      [input.eventId],
    );
    const ferry = event?.slug === FERRY_SLUG;
    const enforceFamily = !ferry && event?.business_slug === "grandma-jazz" && familyReservationsEnabled();
    if (input.quizDirectTicket && (!event || !enforceFamily || input.source !== "public" || !input.familyIdentityBooking
      || !usesQuizDirectTicket(event, event.business_slug))) {
      await client.query("ROLLBACK");
      return {ok:false, code:"event_not_open", message:"Quiz ticket delivery isn’t available for this event."};
    }
    if (input.familyIdentityBooking && (!enforceFamily || input.source !== "public" || event.status !== "published")) {
      await client.query("ROLLBACK");
      return { ok: false, code:"event_not_open", message:"Family reservations aren’t available for this event." };
    }
    let familyIdentity: import("@shared/events-familyIdentity").EventFamilyIdentity | null = null;
    if (ferry) {
      if (!ferryAuthorized(input.privateFerryKey) || event.status !== "draft" || event.capacity !== FERRY_CAPACITY || Date.now() >= FERRY_CLOSES_AT || ferryEmailMode() === "disabled" || !quizHostConfig().enabled || (process.env.NODE_ENV === "production" && quizHostConfig().mode !== "smtp") || !phoneNorm || !/^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(emailNorm) || !input.ageConfirmed) {
        await client.query("ROLLBACK");
        return {ok:false,code:"event_not_open",message:"Private reservations are not available. Contact AC."};
      }
      const { rows: tenant } = await client.query("SELECT id FROM ev_businesses WHERE id=$1 AND slug='grandma-jazz'",[event.business_id]);
      if (!tenant.length) {await client.query("ROLLBACK");return {ok:false,code:"event_not_open",message:"Private reservations are not available."};}
      const { rows: members } = await client.query(`SELECT f.title,f.name,f.email,f.created_at AS "createdAt" FROM family_members f LEFT JOIN family_member_moderation m ON m.member_id=f.id WHERE m.member_id IS NULL`);
      const identity = indexFamilyIdentities(members).get(emailNorm);
      if (!ferryIdentityMatches(identity,input.fullName)) {await client.query("ROLLBACK");return {ok:false,code:"invalid",message:"Use your exact active Family name and the email you joined with, or join the Family first."};}
      familyIdentity = identity;
      // Reconcile an existing confirmed seat by exact email; no second seat or
      // repeated message is issued. A previous RSVP is not overwritten by a retry.
      const {rows:[prior]} = await client.query(`SELECT r.id registration_id,t.id ticket_id,t.reference,
        EXISTS(SELECT 1 FROM ev_email_outbox o WHERE o.dedupe_key=$3||r.id::text) AS rsvp_completed
        FROM ev_registrations r JOIN ev_tickets t ON t.registration_id=r.id
        WHERE r.event_id=$1 AND r.email_normalized=$2 AND r.status='confirmed' AND t.status='valid'`,
        [event.id,emailNorm,FERRY_CONFIRM_PREFIX]);
      if (prior) {
        if (!prior.rsvp_completed) {
          await client.query(`UPDATE ev_registrations SET full_name=$2,phone=$3,phone_normalized=$4,updated_at=now() WHERE id=$1`,
            [prior.registration_id,identity.displayName,input.phone.trim(),phoneNorm]);
          await enqueueFerryGuest(client,{businessId:event.business_id,eventId:event.id,registrationId:prior.registration_id,email:emailNorm,identity,reference:prior.reference});
          await enqueueQuizHostSignup(client,prior.registration_id,"registered",prior.registration_id+":ferry-rsvp");
        }
        await client.query("COMMIT");
        return {ok:true,registrationId:prior.registration_id,ticketId:prior.ticket_id,ticketReference:prior.reference,ticketToken:ticketToken(prior.ticket_id),duplicate:prior.rsvp_completed};
      }
      const {rows:[cancelled]}=await client.query("SELECT id FROM ev_registrations WHERE event_id=$1 AND email_normalized=$2 AND status='cancelled' LIMIT 1",[event.id,emailNorm]);
      if(cancelled) {await client.query("ROLLBACK");return {ok:false,code:"invalid",message:"Please contact AC to reconcile your previous reservation."};}
    }
    if (enforceFamily && input.source === "public" && input.familyEmailVerified !== true && !input.familyIdentityBooking) {
      await client.query("ROLLBACK");
      return { ok: false, code: "verification_required", message: "Enter the code sent to your email to reserve." };
    }
    // Private retries are resolved only against valid confirmed seats above.
    if (!ferry && !input.familyIdentityBooking && input.idempotencyKey) {
      const existing = await findByIdempotency(client, input.eventId, input.idempotencyKey, emailNorm);
      if (existing) { await client.query("COMMIT"); return existing; }
    }
    if (!event || (!ferry && event.status !== "published")) {
      await client.query("ROLLBACK");
      return { ok: false, code: "event_not_open", message: "This event is not open for registration" };
    }
    const now = new Date();
    if (!input.overrideWindow || ferry) {
      if (event.registration_opens_at && now < event.registration_opens_at) {
        await client.query("ROLLBACK");
        return { ok: false, code: "window_not_open", message: "Registration has not opened yet" };
      }
      if (event.registration_closes_at && now > event.registration_closes_at) {
        await client.query("ROLLBACK");
        return { ok: false, code: "window_closed", message: "Registration has closed" };
      }
      if (now > event.starts_at) {
        await client.query("ROLLBACK");
        return { ok: false, code: "window_closed", message: "This event has already started" };
      }
    }
    if (event.min_age != null && (input.source === "public" || ferry) && !input.ageConfirmed) {
      await client.query("ROLLBACK");
      return { ok: false, code: "invalid", message: `You must confirm you are ${event.min_age} or older` };
    }

    let familyMemberId: string | null = null;
    if (enforceFamily) {
      const { rows } = await client.query(`SELECT f.id,f.title,f.name,f.email,f.created_at AS "createdAt"
        FROM family_members f LEFT JOIN family_member_moderation m ON m.member_id=f.id WHERE m.member_id IS NULL`);
      const family = input.verifiedFamilyMemberId
        ? selectUniqueFamilyRecordForEmail(emailNorm, rows)
        : selectFamilyRecordForEmail(emailNorm, rows);
      if (!family || (input.verifiedFamilyMemberId
        ? input.verifiedFamilyMemberId !== family.id
        : input.familyIdentityBooking && !input.quizDirectTicket && !ferryIdentityMatches(family, input.fullName))) {
        await client.query("ROLLBACK");
        return { ok: false, code: "family_required", message: input.verifiedFamilyMemberId ? "We couldn’t verify your booking. Start again with the email you joined with." : input.familyIdentityBooking
          ? "We couldn’t match that pair. Try the Family name on your brick and the email you joined with."
          : "Every attendee needs their own Family name. Please join the Family or use your existing Family email." };
      }
      familyMemberId = family.id;
      if (!validReservationEmail(emailNorm)) {
        await client.query("ROLLBACK");
        return {ok:false,code:"invalid",message:"Use a valid Family email address."};
      }
      familyIdentity = family;
    }

    // The simpler path checks both details even on a retry. Only a confirmed,
    // valid seat can be reported back; the public response never includes its ticket.
    if (input.familyIdentityBooking) {
      const { rows: [existing] } = await client.query(
        `SELECT r.id AS registration_id, t.id AS ticket_id, t.reference
         FROM ev_registrations r JOIN ev_tickets t ON t.registration_id=r.id
         WHERE r.event_id=$1 AND r.email_normalized=$2 AND r.status='confirmed' AND t.status='valid'`,
        [event.id,emailNorm],
      );
      if (existing) {
        await client.query("COMMIT");
        return {ok:true,registrationId:existing.registration_id,ticketId:existing.ticket_id,
          ticketReference:existing.reference,ticketToken:ticketToken(existing.ticket_id),duplicate:true};
      }
    }

    if (familyIdentity && await familyDisplayNameBooked(client, event.id, familyIdentity)) {
      await client.query("ROLLBACK");
      return { ok:false, code:FAMILY_EVENT_NAME_BOOKED,
        message:"There’s already a seat under that Family name. Each guest needs a different Family name. If both bricks have the same name, please choose a different title or ask Grandma Jazz to help." };
    }

    if (event.capacity != null) {
      const { rows: [{ count }] } = await client.query(
        `SELECT count(*)::int AS count FROM ev_registrations WHERE event_id = $1 AND status = 'confirmed'`,
        [input.eventId],
      );
      if (count >= event.capacity) {
        await client.query("ROLLBACK");
        return { ok: false, code: "full", message: "This event is fully booked" };
      }
    }

    let registrationId: string;
    try {
      const { rows: [reg] } = await client.query(
        `INSERT INTO ev_registrations
           (business_id, event_id, full_name, email, email_normalized, phone, phone_normalized,
            notes, terms_accepted_at, age_confirmed_at, marketing_consent, source, status,
            idempotency_key, created_by_user_id, family_member_id)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,now(),$9,$10,$11,'confirmed',$12,$13,$14)
         RETURNING id`,
        [
          event.business_id, input.eventId, familyIdentity?.displayName || input.fullName.trim(), input.email.trim(), emailNorm,
          input.phone.trim(), phoneNorm, input.notes?.trim() || null,
          input.ageConfirmed ? new Date() : null, ferry ? false : (input.marketingConsent ?? false),
          input.source, input.idempotencyKey || null, input.createdByUserId || null, familyMemberId,
        ],
      );
      registrationId = reg.id;
    } catch (err: any) {
      await client.query("ROLLBACK");
      if (err?.code === "23505" && /confirmed_(email|family)/.test(String(err?.constraint || ""))) {
        return {
          ok: false, code: "duplicate_email",
          message: "This email address is already registered for this event. Use the ticket link saved after booking, or contact Grandma Jazz.",
        };
      }
      if (!ferry && err?.code === "23505" && String(err?.constraint || "").includes("idempotency")) {
        // Raced against our own retry: re-read inside a fresh transaction.
        const client2 = await pool.connect();
        try {
          const existing = await findByIdempotency(client2, input.eventId, input.idempotencyKey!, emailNorm);
          if (existing) return existing;
          return { ok: false, code: "invalid", message: "This reservation attempt has already been used. Please start again." };
        } finally {
          client2.release();
        }
      }
      throw err;
    }

    // Issue the ticket in the same transaction (registration+ticket are atomic).
    // The id is generated app-side because the token is HMAC(ticketId).
    let ticketId = "";
    let reference = "";
    for (let attempt = 0; attempt < 5; attempt++) {
      ticketId = randomUUID();
      reference = generateTicketReference();
      try {
        await client.query("SAVEPOINT ticket_insert");
        await client.query(
          `INSERT INTO ev_tickets (id, business_id, event_id, registration_id, reference, token_hash, status)
           VALUES ($1,$2,$3,$4,$5,$6,'valid')`,
          [ticketId, event.business_id, input.eventId, registrationId, reference, ticketTokenHash(ticketId)],
        );
        break;
      } catch (err: any) {
        // retry only on a (rare) human-reference collision
        if (err?.code === "23505" && String(err?.constraint || "").includes("reference") && attempt < 4) {
          await client.query("ROLLBACK TO SAVEPOINT ticket_insert");
          continue;
        }
        throw err;
      }
    }
    await enqueueQuizHostSignup(client, registrationId);
    if (ferry && familyIdentity) await enqueueFerryGuest(client,{businessId:event.business_id,eventId:event.id,registrationId,email:emailNorm,identity:familyIdentity,reference});
    if (enforceFamily && familyIdentity && !input.ticketDeliveredByClaimLink) await enqueueFamilyReservationTicket(client,{
      businessId:event.business_id, eventId:event.id, registrationId, email:emailNorm,
      ticketId, reference, eventTitle:event.title, startsAt:event.starts_at, timezone:event.timezone, identity:familyIdentity,
      quizDirectTicket:input.quizDirectTicket,
    });
    await client.query("COMMIT");

    // Preserve the previous guest-notification behavior while the rollout is off.
    if (!enforceFamily && !ferry && !/^quiz-session-\d{4}-\d{2}-\d{2}$/.test(event.slug || '')) {
      enqueueRegistrationConfirmation(registrationId).catch((err) =>
        console.error("[events] failed to enqueue confirmation email:", err),
      );
    }

    return {
      ok: true,
      registrationId,
      ticketId,
      ticketReference: reference,
      ticketToken: ticketToken(ticketId),
      duplicate: false,
    };
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

async function findByIdempotency(
  client: PoolClient,
  eventId: string,
  key: string,
  email: string,
): Promise<Extract<RegistrationResult, { ok: true }> | null> {
  const { rows: [row] } = await client.query(
    `SELECT r.id AS registration_id, t.id AS ticket_id, t.reference
       FROM ev_registrations r
       JOIN ev_tickets t ON t.registration_id = r.id
      WHERE r.event_id = $1 AND r.idempotency_key = $2 AND r.email_normalized = $3`,
    [eventId, key, email],
  );
  if (!row) return null;
  return {
    ok: true,
    registrationId: row.registration_id,
    ticketId: row.ticket_id,
    ticketReference: row.reference,
    ticketToken: ticketToken(row.ticket_id),
    duplicate: true,
  };
}

/** Cancel a registration and invalidate its ticket atomically. */
export async function cancelRegistration(opts: {
  registrationId: string;
  businessId: string;
  reason?: string;
}): Promise<{ ok: boolean; eventId?: string }> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    // Serialize roster updates with signup and restore for the same event.
    await client.query(`SELECT e.id FROM ev_events e JOIN ev_registrations r ON r.event_id=e.id WHERE r.id=$1 AND r.business_id=$2 FOR UPDATE OF e`, [opts.registrationId, opts.businessId]);
    const { rows: [reg] } = await client.query(
      `UPDATE ev_registrations
          SET status = 'cancelled', cancelled_at = now(), cancelled_reason = $3, updated_at = now()
        WHERE id = $1 AND business_id = $2 AND status = 'confirmed'
        RETURNING id, event_id`,
      [opts.registrationId, opts.businessId, opts.reason || null],
    );
    if (!reg) {
      await client.query("ROLLBACK");
      return { ok: false };
    }
    await client.query(
      `UPDATE ev_tickets SET status = 'cancelled', cancelled_at = now(), updated_at = now()
        WHERE registration_id = $1 AND status = 'valid'`,
      [opts.registrationId],
    );
    await enqueueQuizHostSignup(client, opts.registrationId, "cancelled", randomUUID());
    await client.query("COMMIT");
    return { ok: true, eventId: reg.event_id };
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

/** Restore a cancelled registration if capacity permits (re-checked under lock). */
export async function restoreRegistration(opts: {
  registrationId: string;
  businessId: string;
}): Promise<{ ok: boolean; reason?: string }> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows: [reg] } = await client.query(
      `SELECT r.id, r.event_id, r.email_normalized, e.capacity, e.status AS event_status, e.slug AS event_slug,
              (SELECT slug FROM ev_businesses WHERE id=e.business_id) AS business_slug
         FROM ev_registrations r JOIN ev_events e ON e.id = r.event_id
        WHERE r.id = $1 AND r.business_id = $2 AND r.status = 'cancelled'
        FOR UPDATE OF e`,
      [opts.registrationId, opts.businessId],
    );
    if (!reg) {
      await client.query("ROLLBACK");
      return { ok: false, reason: "Registration not found or not cancelled" };
    }
    if (["cancelled", "archived", "completed"].includes(reg.event_status)) {
      await client.query("ROLLBACK");
      return { ok: false, reason: "Registrations cannot be restored for this event" };
    }
    let familyMemberId: string | null = null;
    if (reg.event_slug !== FERRY_SLUG && reg.business_slug === "grandma-jazz" && familyReservationsEnabled()) {
      const { rows } = await client.query(`SELECT f.id,f.title,f.name,f.email,f.created_at AS "createdAt"
        FROM family_members f LEFT JOIN family_member_moderation m ON m.member_id=f.id WHERE m.member_id IS NULL`);
      const family = selectFamilyRecordForEmail(reg.email_normalized, rows);
      if (!family) {
        await client.query("ROLLBACK");
        return { ok: false, reason: "The attendee must have an active Family name before restoring their reservation" };
      }
      if (await familyDisplayNameBooked(client, reg.event_id, family, reg.id)) {
        await client.query("ROLLBACK");
        return { ok: false, reason: "Another confirmed seat already uses this Family name. Resolve the name before restoring this seat." };
      }
      familyMemberId = family.id;
    }
    if (reg.capacity != null) {
      const { rows: [{ count }] } = await client.query(
        `SELECT count(*)::int AS count FROM ev_registrations WHERE event_id = $1 AND status = 'confirmed'`,
        [reg.event_id],
      );
      if (count >= reg.capacity) {
        await client.query("ROLLBACK");
        return { ok: false, reason: "Event is at capacity" };
      }
    }
    await client.query(
      `UPDATE ev_registrations SET status = 'confirmed', cancelled_at = NULL, cancelled_reason = NULL, updated_at = now(), family_member_id = COALESCE($2, family_member_id) WHERE id = $1`,
      [opts.registrationId, familyMemberId],
    );
    await client.query(
      `UPDATE ev_tickets SET status = 'valid', cancelled_at = NULL, updated_at = now() WHERE registration_id = $1`,
      [opts.registrationId],
    );
    await enqueueQuizHostSignup(client, opts.registrationId, "restored", randomUUID());
    await client.query("COMMIT");
    return { ok: true };
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}
