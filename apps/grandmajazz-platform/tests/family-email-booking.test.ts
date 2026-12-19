import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import express from "express";
import request from "supertest";

const fixture = vi.hoisted(() => ({ pg: null as any, db: null as any }));
vi.mock("../server/db", () => ({
  get db() { return fixture.db; },
  pool: {
    query: (sql: string, args?: unknown[]) => fixture.pg.query(sql,args),
    connect: async () => ({ query:(sql:string,args?:unknown[])=>fixture.pg.query(sql,args), release:()=>{} }),
  },
}));
vi.mock("../server/familyMemberAccessStore", () => ({ familyMemberAccessStore:{ current:async()=>null } }));
import { eventsConfig } from "../server/events/config";
import { familyEmailBookingRouter } from "../server/events/routes/familyEmailBooking";
import { publicRouter } from "../server/events/routes/publicRoutes";
import { makeFamilyBookingLink, readFamilyBookingLink } from "../server/events/familyBookingLink";
import { resetRateLimits } from "../server/events/security";

const eventId = "11111111-1111-4111-8111-111111111111", otherId = "22222222-2222-4222-8222-222222222222";
const businessId = "33333333-3333-4333-8333-333333333333";
const holder = "holder@example.invalid";
const startPath = "/events/quiz-fixture/start";
const claimPath = "/events/quiz-fixture/claim";
const payload = () => ({email:holder,termsAccepted:true,ageConfirmed:true,idempotencyKey:randomUUID()});
const rows = async (table: string) => (await fixture.pg.query(`SELECT * FROM ${table}`)).rows;
const fixtureApp = () => {
  const background:Promise<void>[]=[];
  const mail = vi.fn(async (_: Parameters<NonNullable<Parameters<typeof familyEmailBookingRouter>[0]>>[0])=>"fixture-message");
  const current = vi.fn(async()=>({id:"family-fixture",title:"Sister",name:"Fixture"}));
  const app = express();
  app.use(express.json());
  app.use("/events",familyEmailBookingRouter(mail,work=>background.push(work),current));
  app.use(publicRouter());
  app.use((err: any, _req: any, res: any, _next: any) => { console.error(err, err.cause); res.status(500).end(); });
  return {app,mail,current,drain: ()=>Promise.all(background)};
};

beforeAll(async()=>{
  vi.useFakeTimers({toFake:["Date"]});
  eventsConfig.tokenSecret = "fixture-only-no-production-access";
  fixture.pg = new PGlite();
  await fixture.pg.waitReady;
  fixture.db = drizzle(fixture.pg);
  await fixture.pg.exec("CREATE TABLE family_members(id varchar PRIMARY KEY,title text,name text,email text,created_at timestamptz DEFAULT now()); CREATE TABLE family_member_moderation(member_id varchar);");
  for (const file of ["0000_events_foundation.sql", "0001_events_invariants.sql", "0002_pass_updates.sql", "0003_event_family_member.sql"]) {
    await fixture.pg.exec(readFileSync(new URL("../migrations/"+file,import.meta.url),"utf8"));
  }
});
beforeEach(async()=>{
  vi.setSystemTime(new Date("2026-12-10T09:00:00.000Z"));
  vi.stubEnv("FAMILY_RESERVATION_EMAIL_MODE","capture");
  vi.stubEnv("FAMILY_EMAIL_ONLY_BOOKING","true");
  vi.stubEnv("QUIZ_DIRECT_TICKET_EMAIL","false");
  vi.stubEnv("FAMILY_MEMBER_ACCESS_MODE","smtp");
  vi.stubEnv("QUIZ_HOST_EMAIL_MODE","disabled");
  resetRateLimits();
  await fixture.pg.exec("TRUNCATE ev_businesses, family_members, family_member_moderation CASCADE");
  await fixture.pg.query("INSERT INTO ev_businesses(id,name,slug) VALUES($1,'Grandma Jazz','grandma-jazz')",[businessId]);
  for (const [id,slug] of [[eventId,"quiz-fixture"],[otherId,"session-fixture"]]) {
    await fixture.pg.query(`INSERT INTO ev_events(id,business_id,title,slug,status,min_age,capacity,starts_at,ends_at) VALUES
      ($1,$2,'Fixture event',$3,'published',21,4,'2026-12-12T09:20Z','2026-12-12T11:00Z')`,[id,businessId,slug]);
  }
  await fixture.pg.query("INSERT INTO family_members(id,title,name,email) VALUES('family-fixture','Sister','Fixture',$1)",
    [Buffer.from('Holder@Example.INVALID').toString("base64")]);
});
afterAll(async()=>{vi.useRealTimers();vi.unstubAllEnvs();await fixture.pg?.close();});

test("a known signup inbox gets one ticket link; unknown or ambiguous inboxes get nothing and no seat is held",async()=>{
  await fixture.pg.exec("INSERT INTO family_members(id,title,name,email) VALUES('one','Sister','One','shared@example.invalid'),('two','Cousin','Two','shared@example.invalid')");
  const f = fixtureApp();
  for (const email of ["typo@example.invalid","shared@example.invalid"," HOLDER@example.invalid "]) {
    const r = await request(f.app).post(startPath).send({...payload(),email});
    expect(r.status).toBe(202);
    expect(r.body).toEqual({status:"check-inbox"});
  }
  await f.drain();
  expect(f.mail).toHaveBeenCalledOnce();
  const mail = f.mail.mock.calls[0][0];
  expect(mail.recipient).toBe(holder);
  expect(mail.text_body).not.toContain(holder);
  expect(mail.text_body).not.toContain("Sister Fixture");
  const link = new URL(mail.text_body.match(/https?:\/\/[^\s]+/)![0]);
  const token = new URLSearchParams(link.hash.slice(1)).get("event-ticket");
  expect(link.pathname).toBe("/events/quiz-fixture/register/");
  expect(link.searchParams.has("token")).toBe(false);
  expect(token).toBeTruthy();
  expect(await rows("ev_registrations")).toHaveLength(0);
  expect((await request(f.app).post("/events/session-fixture/claim").send({token})).status).toBe(401);
  const claimed = await request(f.app).post(claimPath).send({token});
  expect(claimed.body).toMatchObject({status:"booked",familyName:"Sister Fixture",ticketToken:expect.any(String),duplicate:false});
  expect(await rows("ev_registrations")).toMatchObject([{full_name:"Sister Fixture", family_member_id:"family-fixture"}]);
  expect(await rows("ev_tickets")).toHaveLength(1);
  expect(await rows("ev_email_outbox")).toHaveLength(0);
  vi.setSystemTime(new Date("2026-12-11T09:00:00.000Z"));
  const retry = await request(f.app).post(claimPath).send({token});
  expect(retry.body).toMatchObject({ticketToken:claimed.body.ticketToken,duplicate:true});
  expect(await rows("ev_tickets")).toHaveLength(1);
});

test("on a verified device the exact signup address books the existing brick and queues the normal ticket",async()=>{
  const f = fixtureApp();
  const cookie = "gj_family_brick=" + "a".repeat(43);
  const reply = await request(f.app).post(startPath).set("Cookie",cookie).send(payload());
  expect(reply.status).toBe(201);
  expect(reply.body).toMatchObject({status:"booked",familyName:"Sister Fixture",ticketToken:expect.any(String)});
  expect(f.current).toHaveBeenCalledOnce();
  const other = await request(f.app).post(startPath).set("Cookie",cookie).send({...payload(),email:"someone-else@example.invalid"});
  expect(other.body).toEqual({status:"check-inbox"});
  await f.drain();
  expect(f.mail).not.toHaveBeenCalled();
  expect(await rows("ev_registrations")).toHaveLength(1);
  expect(await rows("ev_email_outbox")).toMatchObject([{recipient:holder,template:"registration_confirmation"}]);
});

test("direct public quiz booking reserves immediately and mails only one final ticket to the signup inbox", async()=>{
  vi.stubEnv("QUIZ_DIRECT_TICKET_EMAIL","true");
  const slug = "quiz-session-2026-12-12";
  await fixture.pg.query("UPDATE ev_events SET slug=$1,title='Quiz Session' WHERE id=$2",[slug,eventId]);
  await fixture.pg.exec("INSERT INTO family_members(id,title,name,email,created_at) VALUES('older','Cousin','Older','holder@example.invalid','2026-01-01')");
  const f = fixtureApp();
  const start = `/events/${slug}/start`;
  for(const email of ["typo@example.invalid",holder,holder]){
    const r=await request(f.app).post(start).send({...payload(),email});
    expect(r.status).toBe(202);
    expect(r.body).toEqual({status:"check-quiz-inbox"});
    await f.drain();
  }
  expect(await rows("ev_registrations")).toMatchObject([{full_name:"Sister Fixture",family_member_id:"family-fixture",status:"confirmed"}]);
  expect(await rows("ev_tickets")).toHaveLength(1);
  expect(await rows("ev_email_outbox")).toMatchObject([{recipient:holder,template:"registration_confirmation",text_body:expect.stringContaining("No need to confirm")}]);
  expect((await rows("ev_email_outbox"))[0].html).toContain("Apple Wallet option");
  expect(f.mail).not.toHaveBeenCalled();
  expect(f.current).not.toHaveBeenCalled();
});

test("direct mode does not apply to other sessions and honors capacity without disclosing membership", async()=>{
  vi.stubEnv("QUIZ_DIRECT_TICKET_EMAIL","true");
  const f = fixtureApp();
  expect((await request(f.app).post("/events/session-fixture/start").send(payload())).body).toEqual({status:"check-inbox"});
  await f.drain();
  expect(await rows("ev_registrations")).toHaveLength(0);
  expect(f.mail).toHaveBeenCalledOnce();
  await fixture.pg.query("UPDATE ev_events SET slug='quiz-session-2026-12-12',title='Quiz Session',capacity=1 WHERE id=$1",[eventId]);
  await fixture.pg.exec("INSERT INTO family_members(id,title,name,email) VALUES('other','Brother','Other','other@example.invalid')");
  for(const email of [holder,"other@example.invalid"]){
    expect((await request(f.app).post("/events/quiz-session-2026-12-12/start").send({...payload(),email})).body).toEqual({status:"check-quiz-inbox"});
    await f.drain();
  }
  expect(await rows("ev_registrations")).toHaveLength(1);
  expect(await rows("ev_email_outbox")).toHaveLength(1);
});

test("claim verifies age, expiry and active membership and does not book a closed or full event",async()=>{
  const f = fixtureApp();
  expect((await request(f.app).post(startPath).send({...payload(),ageConfirmed:false})).status).toBe(400);
  const draft = "44444444-4444-4444-8444-444444444444";
  await fixture.pg.query("INSERT INTO ev_events(id,business_id,title,slug,status,starts_at,ends_at) VALUES($1,$2,'Private','ferry-christmas','draft','2026-12-25T09:00Z','2026-12-25T10:00Z')",[draft,businessId]);
  expect((await request(f.app).post("/events/ferry-christmas/start").send(payload())).status).toBe(404);
  const proof = (t:number) => makeFamilyBookingLink({purpose:"event-ticket",memberId:"family-fixture",email:holder,
    eventId,ageConfirmed:true,issuedAt:t,expiresAt:Date.now()+86_400_000});
  const stale=await request(f.app).post(claimPath).send({token:proof(Date.now()-21*60_000)});
  expect(stale.status).toBe(401);
  await fixture.pg.query("UPDATE ev_events SET capacity=1 WHERE id=$1",[eventId]);
  await fixture.pg.exec("INSERT INTO family_members(id,title,name,email) VALUES('other-family','Brother','Other','other@example.invalid')");
  const other = makeFamilyBookingLink({purpose:"event-ticket",memberId:"other-family",email:"other@example.invalid",
    eventId,ageConfirmed:true,issuedAt:Date.now(),expiresAt:Date.now()+86_400_000});
  expect((await request(f.app).post(claimPath).send({token:other})).status).toBe(200);
  expect((await request(f.app).post(claimPath).send({token:proof(Date.now())})).body.code).toBe("full");
  await fixture.pg.exec("INSERT INTO family_member_moderation VALUES('family-fixture')");
  expect((await request(f.app).post(claimPath).send({token:proof(Date.now())})).status).toBe(401);
  expect(await rows("ev_registrations")).toHaveLength(1);
});

test("website signup still joins and reserves in one flow; a pre-existing brick cannot use the old name field alone",async()=>{
  const f = fixtureApp();
  const body={...payload(),familyName:"Sister Fixture"};
  expect((await request(f.app).post("/events/quiz-fixture/family-reserve").send(body)).status).toBe(401);
  const eventBookingProof=makeFamilyBookingLink({purpose:"new-member",memberId:"family-fixture",email:holder,
    eventId:"quiz-fixture",ageConfirmed:false,issuedAt:Date.now(),expiresAt:Date.now()+60_000});
  expect(readFamilyBookingLink(eventBookingProof,"event-ticket")).toBeNull();
  expect((await request(f.app).post("/events/session-fixture/family-reserve").send({...body,eventBookingProof})).status).toBe(401);
  expect((await request(f.app).post("/events/quiz-fixture/family-reserve").send({...body,eventBookingProof})).status).toBe(201);
  expect(await rows("ev_registrations")).toMatchObject([{family_member_id:"family-fixture", full_name:"Sister Fixture"}]);
});
