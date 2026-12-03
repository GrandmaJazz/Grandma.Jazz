import { afterEach, expect, test } from "vitest";
import { createBusinessWithOwner, createPublishedEvent, getApp, pool, registrationPayload, resetDb } from "./helpers";
import { makeFamilyReservationCode, validateFamilyReservationCode } from "../server/events/familyReservationProof";
import { drainOutbox } from "../server/events/outboxWorker";
import { eventsConfig } from "../server/events/config";
import request from "supertest";

afterEach(() => { delete process.env.FAMILY_RESERVATION_EMAIL_MODE; });

test("code is bound to the event, inbox, and form; expired or wrong codes do not work", () => {
  const timestamp = Date.UTC(2026, 11, 3, 12);
  const code = makeFamilyReservationCode("event-id", "holder@example.invalid", "form-id", timestamp);
  expect(validateFamilyReservationCode("event-id", "holder@example.invalid", "form-id", code, timestamp + 600_000)).toBe(true);
  expect(validateFamilyReservationCode("event-id", "holder@example.invalid", "form-id", code, timestamp + 1_200_000)).toBe(false);
  expect(validateFamilyReservationCode("event-other", "holder@example.invalid", "form-id", code, timestamp)).toBe(false);
  expect(validateFamilyReservationCode("event-id", "other@example.invalid", "form-id", code, timestamp)).toBe(false);
  expect(validateFamilyReservationCode("event-id", "holder@example.invalid", "form-another", code, timestamp)).toBe(false);
  expect(validateFamilyReservationCode("event-id", "holder@example.invalid", "form-id", "0000", timestamp)).toBe(false);
});

test("across public events, only verified members reserve, their brick email is queued, no legacy mail is released", async () => {
  await resetDb();
  process.env.FAMILY_RESERVATION_EMAIL_MODE = "capture";
  const oldMode = eventsConfig.emailMode;
  eventsConfig.emailMode = "disabled";
  try {
    const owner = await createBusinessWithOwner({name:"Fixture family events"});
    await pool.query("UPDATE ev_businesses SET slug = 'seed-family-test' WHERE slug = 'grandma-jazz'");
    await pool.query("UPDATE ev_businesses SET slug = 'grandma-jazz' WHERE id = $1",[owner.businessId]);
    const a = await createPublishedEvent(owner,{title:"Public show A", capacity:10});
    const b = await createPublishedEvent(owner,{title:"Public show B", capacity:10});
    await pool.query("INSERT INTO family_members(id,title,name,email) VALUES('route-test-family','Sister','Fixture','route-member@example.invalid') ON CONFLICT (id) DO NOTHING");
    const api=request(await getApp());
    const base = (event: typeof a) => "/events/api/v1/events/" + event.slug;
    const member = registrationPayload({email:"route-member@example.invalid"});
    const unknown = registrationPayload({email:"route-new@example.invalid"});
    expect((await api.get(base(a))).body.event.familyRequired).toBe(true);
    const challenge=await api.post(base(a)+"/family-code").send(member);
    expect(challenge.status).toBe(202);
    expect(challenge.body).toEqual({ok:true});
    const unverified = await api.post(base(a)+"/register").send(member);
    expect(unverified.status).toBe(403);
    expect(unverified.body.code).toBe("verification_required");
    const proof=makeFamilyReservationCode(a.id, member.email, member.idempotencyKey);
    const unknownProof=makeFamilyReservationCode(a.id, unknown.email, unknown.idempotencyKey);
    expect((await api.post(base(a)+"/register").send({...unknown,familyCode:unknownProof})).body.code).toBe("family_required");
    expect((await api.post(base(b)+"/register").send({...member,familyCode:proof})).body.code).toBe("verification_required");
    const reply=await api.post(base(a)+"/register").send({...member,familyCode:proof});
    expect(reply.status).toBe(201);
    expect(reply.body.ticketToken).toEqual(expect.any(String));
    expect((await api.post(base(a)+"/register").send(member)).body.code).toBe("verification_required");
    const retry=await api.post(base(a)+"/register").send({...member,familyCode:proof});
    expect(retry.body).toMatchObject({duplicate:true,ticketToken:reply.body.ticketToken});
    const ticket=await api.get("/events/api/v1/t/"+reply.body.ticketToken);
    expect(ticket.body.ticket.attendeeName).toBe("Sister Fixture");
    expect(ticket.body.emailAvailable).toBe(true);
    const {rows:[stored]}=await pool.query("SELECT full_name, family_member_id FROM ev_registrations WHERE event_id=$1", [a.id]);
    expect(stored).toEqual({full_name:"Sister Fixture",family_member_id:"route-test-family"});
    const {rows:[confirmation]}=await pool.query("SELECT * FROM ev_email_outbox WHERE dedupe_key LIKE 'family-reservation-confirmation:%'");
    expect(confirmation.recipient).toBe(member.email);
    expect(confirmation.html).toContain("artwork=badge-v1");
    expect(confirmation.html).toContain(reply.body.ticketToken);
    await pool.query(`INSERT INTO ev_email_outbox(template,recipient,subject,html,text_body,dedupe_key)
       VALUES('registration_confirmation','historical@example.invalid','Old','old','old','confirmation:historical-fixture')`);
    await drainOutbox();
    expect((await pool.query("SELECT status FROM ev_email_outbox WHERE id=$1",[confirmation.id])).rows[0].status).toBe("sent");
    expect((await pool.query("SELECT status FROM ev_email_outbox WHERE dedupe_key='confirmation:historical-fixture'")).rows[0].status).toBe("pending");
    expect((await api.post("/events/api/v1/events/ferry-christmas/family-code").send(member)).status).toBe(404);
  } finally { eventsConfig.emailMode = oldMode; }
});
