import { afterEach, expect, test } from "vitest";
import { createBusinessWithOwner, createPublishedEvent, getApp, pool, registrationPayload, resetDb } from "./helpers";
import { makeFamilyReservationCode, validateFamilyReservationCode } from "../server/events/familyReservationProof";
import { drainOutbox } from "../server/events/outboxWorker";
import { resetRateLimits } from "../server/events/security";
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

test("name-and-email booking confirms immediately without exposing ticket details or weakening the old endpoint", async () => {
  await resetDb();
  process.env.FAMILY_RESERVATION_EMAIL_MODE="capture";
  const owner=await createBusinessWithOwner({name:"Fixture streamlined bookings"});
  await pool.query("UPDATE ev_businesses SET slug='seed-family-test' WHERE slug='grandma-jazz'");
  await pool.query("UPDATE ev_businesses SET slug='grandma-jazz' WHERE id=$1",[owner.businessId]);
  const a=await createPublishedEvent(owner,{title:"Family Quiz V2",capacity:3});
  const b=await createPublishedEvent(owner,{title:"Other V2",capacity:3});
  await pool.query(`INSERT INTO family_members(id,title,name,email)
    VALUES('stream-existing','Sister','Casey',$1),('stream-new','Cousin','Robin',$2),('stream-removed','Our','Removed',$3)
    ON CONFLICT(id) DO NOTHING`,[
       Buffer.from('stream-existing@example.invalid').toString('base64'),
       'stream-new@example.invalid','stream-removed@example.invalid']);
  await pool.query("INSERT INTO family_member_moderation(member_id) VALUES('stream-removed') ON CONFLICT DO NOTHING");
  const http=request(await getApp());
  const path=(slug:string)=>"/events/api/v1/events/"+slug;
  const body={familyName:"Sister Casey",email:"stream-existing@example.invalid",
    termsAccepted:true,ageConfirmed:true,idempotencyKey:"fixture-stream-submit",website:""};
  expect((await http.get(path(a.slug))).body.event.familyIdentityBooking).toBe(true);
  const register=(payload:object)=>http.post(path(a.slug)+"/family-reserve").send({...body,...payload});
  expect((await register({familyName:"Sister Not Casey"})).status).toBe(403);
  expect((await register({email:"stream-unknown@example.invalid"})).status).toBe(403);
  expect((await register({familyName:"Our Removed",email:"stream-removed@example.invalid"})).status).toBe(403);
  expect((await register({termsAccepted:false})).status).toBe(400);
  expect((await pool.query("SELECT count(*)::int n FROM ev_registrations")).rows[0].n).toBe(0);
  resetRateLimits();
  const first=await register({});
  expect(first.status).toBe(201);
  expect(first.body).toEqual({ok:true});
  expect((await register({familyName:"Sister Wrong"})).status).toBe(403);
  expect((await register({idempotencyKey:"fixture-second-tab"})).body).toEqual({ok:true});
  expect((await http.post(path(a.slug)+"/register").send({...body,fullName:"Sister Casey",phone:"0000"})).body.code).toBe("verification_required");
  const second=await http.post(path(b.slug)+"/family-reserve").send({...body,familyName:"Cousin Robin",email:"stream-new@example.invalid"});
  expect(second.status).toBe(201);
  expect(second.body).toEqual({ok:true});
  const {rows}=await pool.query("SELECT full_name, family_member_id, phone FROM ev_registrations ORDER BY full_name");
  expect(rows).toEqual([{full_name:"Cousin Robin",family_member_id:"stream-new",phone:""},{full_name:"Sister Casey",family_member_id:"stream-existing",phone:""}]);
  const {rows:mail}=await pool.query("SELECT recipient,html FROM ev_email_outbox WHERE dedupe_key LIKE 'family-reservation-confirmation:%'");
  expect(mail).toHaveLength(2);
  expect(mail.every(row=>row.html.includes('/events/t/')&&row.html.includes('artwork=badge-v1'))).toBe(true);
  expect((await http.post(path("ferry-christmas")+"/family-reserve").send(body)).status).toBe(404);
});

test("legacy duplicate Family aliases cannot race to book two seats at one event", async () => {
  await resetDb();
  process.env.FAMILY_RESERVATION_EMAIL_MODE = "capture";
  const owner = await createBusinessWithOwner({name:"Fixture Family name uniqueness"});
  await pool.query("UPDATE ev_businesses SET slug='seed-family-test' WHERE slug='grandma-jazz'");
  await pool.query("UPDATE ev_businesses SET slug='grandma-jazz' WHERE id=$1",[owner.businessId]);
  const event = await createPublishedEvent(owner,{title:"Fixture duplicate names",capacity:10});
  const other = await createPublishedEvent(owner,{title:"Fixture independent event",capacity:10});
  await pool.query(`INSERT INTO family_members(id,title,name,email) VALUES
    ('fixture-alias-a','Sister','Reya','uni-a@example.invalid'),
    ('fixture-alias-b','sister','REYA','uni-b@example.invalid'),
    ('fixture-alias-c','Cousin','Reya','uni-c@example.invalid') ON CONFLICT(id) DO NOTHING`);
  const api = request(await getApp());
  const register = (slug:string, email:string, familyName:string, idempotencyKey:string) =>
    api.post("/events/api/v1/events/"+slug+"/family-reserve").send({
      email,familyName,termsAccepted:true,ageConfirmed:true,idempotencyKey,website:"",
    });
  const contenders = [
    {email:"uni-a@example.invalid",name:"Sister Reya",key:"test-unique-legacy-a"},
    {email:"uni-b@example.invalid",name:"sister REYA",key:"test-unique-legacy-b"},
  ];
  const results = await Promise.all(contenders.map(x=>register(event.slug,x.email,x.name,x.key)));
  expect(results.map(r=>r.status).sort()).toEqual([201,409]);
  expect(results.find(r=>r.status===409)?.body).toMatchObject({code:"family_name_booked"});
  expect(results.find(r=>r.status===409)?.body).not.toHaveProperty("ticketReference");
  const winner = contenders[results.findIndex(r=>r.status===201)];
  const loser = contenders[results.findIndex(r=>r.status===409)];
  expect((await register(event.slug,winner.email,winner.name,"test-unique-retry")).body).toEqual({ok:true});
  expect((await register(event.slug,"uni-c@example.invalid","Cousin Reya","test-unique-alias-c")).status).toBe(201);
  expect((await register(other.slug,loser.email,loser.name,"test-different-event")).status).toBe(201);
  const {rows: [counts]} = await pool.query(`SELECT
    (SELECT count(*)::int FROM ev_registrations WHERE event_id=$1 AND status='confirmed') seats,
    (SELECT count(*)::int FROM ev_tickets WHERE event_id=$1 AND status='valid') tickets`,[event.id]);
  expect(counts).toEqual({seats:2,tickets:2});
  const {rows: [message]} = await pool.query(`SELECT html,text_body FROM ev_email_outbox
    WHERE event_id=$1 AND dedupe_key LIKE 'family-reservation-confirmation:%' LIMIT 1`,[event.id]);
  expect(message.html).toContain("Your ticket reserves one seat.");
  expect(message.text_body).toContain("Your ticket reserves one seat.");
});
