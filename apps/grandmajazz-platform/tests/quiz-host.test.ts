import { readFileSync } from "node:fs";
import { enqueueFamilyOwnerJoin, renderFamilyOwnerJoin, FAMILY_OWNER_RECIPIENT } from "../server/familyOwnerNotifications";
import { beforeAll, afterAll, beforeEach, test, expect, vi } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
const fixture=vi.hoisted(()=>({database:null as any, smtp:{verify:vi.fn(async()=>true), sendMail:vi.fn(), close:vi.fn()}, createTransport:vi.fn()}));
vi.mock('nodemailer',()=>({default:{createTransport:(options:unknown)=>{fixture.createTransport(options);return fixture.smtp;}}}));
vi.mock('../server/db',()=>({pool:{query:(sql:string,params?:unknown[])=>fixture.database.query(sql,params),connect:async()=>({query:(sql:string,params?:unknown[])=>fixture.database.query(sql,params),release:()=>{}})},db:{}}));
vi.mock('../server/events/emails',()=>({enqueueRegistrationConfirmation:vi.fn(async()=>{}),enqueueFamilyReservationTicket:vi.fn(async()=>{})}));
import { enqueueRegistrationConfirmation, enqueueFamilyReservationTicket } from '../server/events/emails';
import { registerAttendee, cancelRegistration, restoreRegistration } from '../server/events/registrationService';
import { exactFamilyIdentity, renderQuizHostEmail, enqueueSaturdayQuizRosters, saturdayRosterDate } from '../server/events/quizHostNotifications';
import { drainOutbox, deliver } from '../server/events/outboxWorker';
import { eventsConfig } from '../server/events/config';
import { verifyQuizHostSmtp, sendFamilyOwnerSmtp } from '../server/events/quizHostSmtp';

const eventId='11111111-1111-4111-8111-111111111111';
const businessId='22222222-2222-4222-8222-222222222222';
const quiz={id:eventId,business_id:businessId,title:'Quiz Session',slug:'quiz-session-2026-10-24',starts_at:new Date('2026-10-24T09:20:00Z'),timezone:'Asia/Bangkok'};
const members=[{id:'family-1',title:'Sister',name:'Sena',email:Buffer.from('sena@example.invalid').toString('base64')}];
const query=(sql:string,params?:unknown[])=>fixture.database.query(sql,params);
const signup=async(overrides: Record<string, unknown> = {})=>{
  const { skipFamily, ...payload } = overrides;
  const email = String(payload.email || "sena@example.invalid");
  if (email !== "sena@example.invalid" && !skipFamily) await query("INSERT INTO family_members(id,title,name,email) VALUES($1,$2,$3,$4)",[email,"Our",String(payload.fullName || "Guest"),email]);
  return registerAttendee({eventId,fullName:"Registration Name",email,phone:"+66000000000",termsAccepted:true,ageConfirmed:true,source:"public",familyEmailVerified:true,...payload});
};

beforeAll(async()=>{
  vi.useFakeTimers({toFake:['Date']});vi.setSystemTime(new Date('2026-10-19T06:00:00Z'));
  eventsConfig.tokenSecret='fixture-only-no-production-data';
  fixture.database=new PGlite();await fixture.database.waitReady;
  await fixture.database.exec(`
    CREATE TABLE ev_businesses(id uuid PRIMARY KEY,slug text);
    CREATE TABLE ev_events(id uuid PRIMARY KEY,business_id uuid,status text,capacity int,min_age int,registration_opens_at timestamptz,registration_closes_at timestamptz,starts_at timestamptz,title text,slug text,timezone text);
    CREATE TABLE ev_registrations(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),business_id uuid,event_id uuid,full_name text,email text,email_normalized text,phone text,phone_normalized text,notes text,terms_accepted_at timestamptz,age_confirmed_at timestamptz,marketing_consent boolean,source text,status text,idempotency_key text,created_by_user_id uuid,family_member_id text,created_at timestamptz DEFAULT now(),cancelled_at timestamptz,cancelled_reason text,updated_at timestamptz DEFAULT now());
    CREATE UNIQUE INDEX ev_registrations_idempotency_ux ON ev_registrations(event_id,idempotency_key);
    CREATE UNIQUE INDEX ev_registrations_confirmed_email_ux ON ev_registrations(event_id,email_normalized) WHERE status='confirmed';
    CREATE TABLE ev_tickets(id uuid PRIMARY KEY,business_id uuid,event_id uuid,registration_id uuid,reference text UNIQUE,token_hash text,status text,cancelled_at timestamptz,updated_at timestamptz DEFAULT now());
    CREATE TABLE family_members(id text,title text,name text,email text,created_at timestamptz DEFAULT now());
    CREATE TABLE family_member_moderation(member_id text,removed_at timestamptz);
    CREATE TABLE ev_email_outbox(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),business_id uuid,event_id uuid,registration_id uuid,template text,recipient text,subject text,html text,text_body text,dedupe_key text UNIQUE,status text DEFAULT 'pending',attempts int DEFAULT 0,next_attempt_at timestamptz DEFAULT now(),sent_at timestamptz,provider_message_id text,last_error text);
  `);
});
beforeEach(async()=>{
  delete process.env.FAMILY_OWNER_EMAIL_MODE;
  process.env.FAMILY_RESERVATION_EMAIL_MODE='capture';
  vi.mocked(enqueueFamilyReservationTicket).mockClear();
  delete process.env.PRIVATE_FERRY_BACKEND_KEY; delete process.env.FERRY_BOOKINGS_ENABLED; delete process.env.FERRY_GUEST_EMAIL_MODE;
  delete process.env.FAMILY_OWNER_SMTP_USER;
  delete process.env.FAMILY_OWNER_SMTP_PASSWORD;
  process.env.QUIZ_HOST_EMAIL_MODE='capture';process.env.QUIZ_HOST_EMAIL_TO='owner@example.invalid';eventsConfig.emailMode='disabled';
  process.env.QUIZ_HOST_SMTP_USER='ac@grandmajazz.com';process.env.QUIZ_HOST_SMTP_PASSWORD='fixture-only';
  fixture.smtp.sendMail.mockReset().mockImplementation(async(message:any)=>({accepted:['owner@example.invalid'],messageId:message.messageId}));fixture.createTransport.mockClear();vi.mocked(enqueueRegistrationConfirmation).mockClear();
  await fixture.database.exec('TRUNCATE ev_businesses,ev_events,ev_registrations,ev_tickets,family_members,family_member_moderation,ev_email_outbox');
  await query("INSERT INTO ev_businesses VALUES($1,'grandma-jazz')",[businessId]);
  await query(`INSERT INTO ev_events(id,business_id,status,capacity,min_age,starts_at,title,slug,timezone) VALUES($1,$2,'published',25,21,$3,$4,$5,$6)`,[eventId,businessId,quiz.starts_at,quiz.title,quiz.slug,quiz.timezone]);
  await query('INSERT INTO family_members(id,title,name,email) VALUES($1,$2,$3,$4)',Object.values(members[0]));
});
afterAll(async()=>{vi.useRealTimers();await fixture.database.close();});

test('uses exact normalized email, preserves chosen identity and never guesses an ambiguous match',()=>{
  expect(exactFamilyIdentity('SENA@example.invalid',members)?.displayName).toBe('Sister Sena');
  expect(exactFamilyIdentity('someone@example.invalid',members)).toBeNull();
  expect(exactFamilyIdentity('sena@example.invalid',[...members,{...members[0],id:'2',name:'Other'}])).toBeNull();
  const message=renderQuizHostEmail(quiz,[{full_name:'Ignored Name',email:'sena@example.invalid',reference:'FIX-1'},{full_name:'<script>guest</script>',email:'unknown@example.invalid',reference:'FIX-2'}],members,true);
  expect(message.html).toContain('title=Sister');expect(message.html).toContain('name=Sena');
  expect(message.html).not.toContain('sena@example.invalid');expect(message.html).not.toContain('<script>guest');
  expect(message.html).toContain('&lt;script&gt;guest');expect(message.text).toContain('2 confirmed attendees');
});
test('11:00 Bangkok Saturday boundary is independent of server timezone',()=>{
  expect(saturdayRosterDate(new Date('2026-10-24T03:59:59Z'))).toBeNull();
  expect(saturdayRosterDate(new Date('2026-10-24T04:00:00Z'))).toBe('2026-10-24');
  expect(saturdayRosterDate(new Date('2026-10-25T04:00:00Z'))).toBeNull();
});
test('real registration commits one tile notification and idempotent retry does not duplicate it',async()=>{
  const first=await signup({idempotencyKey:'one-booking'});expect(first.ok).toBe(true);
  const again=await signup({idempotencyKey:'one-booking'});expect(again.ok&&again.duplicate).toBe(true);
  const result=await query('SELECT * FROM ev_email_outbox');expect(result.rows).toHaveLength(1);
  expect(result.rows[0].template).toBe('quiz_host_signup');expect(result.rows[0].recipient).toBe('owner@example.invalid');
  expect(result.rows[0].html).toContain('Sister Sena');
});
test('all Grandma Jazz events enqueue notifications; disabled mode does not; removed Family cannot register',async()=>{
  await query("UPDATE ev_events SET slug='another-event'");await signup({email:'nonquiz@example.invalid'});
  expect((await query('SELECT * FROM ev_email_outbox')).rows).toHaveLength(1);
  await query('DELETE FROM ev_email_outbox');
  await query('UPDATE ev_events SET slug=$1',[quiz.slug]);process.env.QUIZ_HOST_EMAIL_MODE='disabled';await signup({email:'second@example.invalid'});
  expect((await query('SELECT * FROM ev_email_outbox')).rows).toHaveLength(0);
  process.env.QUIZ_HOST_EMAIL_MODE='capture';await query("INSERT INTO family_member_moderation VALUES('family-1',now())");
  const removed=await signup({idempotencyKey:"removed"});expect(removed).toMatchObject({ok:false,code:"family_required"});
  expect((await query("SELECT * FROM ev_email_outbox")).rows).toHaveLength(0);
});
test('Saturday list excludes cancellations, totals real bookings, deduplicates ticks and resumes after restart',async()=>{
  await signup();await signup({email:'guest@example.invalid',fullName:'Another Guest'});await signup({email:'cancelled@example.invalid',fullName:'Cancelled Guest'});
  await query("UPDATE ev_registrations SET status='cancelled' WHERE email='cancelled@example.invalid'");
  expect(await enqueueSaturdayQuizRosters(new Date('2026-10-24T03:59:59Z'))).toBe(0);
  await enqueueSaturdayQuizRosters(new Date('2026-10-24T04:00:00Z'));await enqueueSaturdayQuizRosters(new Date('2026-10-24T04:01:00Z'));
  const rows=(await query("SELECT * FROM ev_email_outbox WHERE template='quiz_host_roster'")).rows;
  expect(rows).toHaveLength(1);expect(rows[0].text_body).toContain('2 confirmed attendees');expect(rows[0].text_body).not.toContain('Cancelled Guest');
  await query("DELETE FROM ev_email_outbox WHERE template='quiz_host_roster'");
  expect(await enqueueSaturdayQuizRosters(new Date('2026-10-24T07:00:00Z'))).toBe(1);
  await query("DELETE FROM ev_email_outbox WHERE template='quiz_host_roster'");
  expect(await enqueueSaturdayQuizRosters(new Date('2026-10-24T09:21:00Z'))).toBe(0);
});
test('zero-booking Saturday still sends a useful zero total',async()=>{
  await enqueueSaturdayQuizRosters(new Date('2026-10-24T04:00:00Z'));
  expect((await query('SELECT text_body FROM ev_email_outbox')).rows[0].text_body).toContain('0 confirmed attendees');
});
test('host-only worker leaves every deferred customer email untouched',async()=>{
  await signup();await query("INSERT INTO ev_email_outbox(template,recipient,subject,html,text_body) VALUES('registration_confirmation','customer@example.invalid','deferred','<p>private</p>','deferred')");
  expect((await drainOutbox()).sent).toBe(1);expect((await drainOutbox()).sent).toBe(0);
  const rows=(await query('SELECT template,status,attempts FROM ev_email_outbox ORDER BY template')).rows;
  expect(rows.find((row:any)=>row.template==='registration_confirmation')).toMatchObject({status:'pending',attempts:0});
  expect(rows.find((row:any)=>row.template==='quiz_host_signup').status).toBe('sent');
});
test('host transport uses authenticated .com SMTP, one approved recipient and stable message identifiers',async()=>{
  process.env.QUIZ_HOST_EMAIL_MODE='smtp';
  const row={id:'fixture-outbox',template:'quiz_host_signup',recipient:'owner@example.invalid',subject:'setup fixture',html:'<p>fictional</p>',text_body:'fictional'};
  expect(await deliver(row)).toBe('<quiz-host-fixture-outbox@grandmajazz.com>');
  expect(fixture.createTransport.mock.calls[0][0]).toMatchObject({host:'smtp.gmail.com',secure:true,requireTLS:true,debug:false,tls:{rejectUnauthorized:true}});
  expect(fixture.smtp.sendMail.mock.calls[0][0]).toMatchObject({from:{address:'ac@grandmajazz.com'},to:'owner@example.invalid',envelope:{to:['owner@example.invalid']}});
  await expect(deliver({...row,recipient:'someone-else@example.invalid'})).rejects.toThrow('recipient');
  expect(fixture.smtp.sendMail).toHaveBeenCalledTimes(1);
  await verifyQuizHostSmtp();expect(fixture.smtp.verify).toHaveBeenCalled();
});
test('uncertain SMTP acceptance and stale sending claims are held instead of duplicated',async()=>{
  await signup();process.env.QUIZ_HOST_EMAIL_MODE='smtp';
  fixture.smtp.sendMail.mockRejectedValueOnce({code:'ETIMEDOUT',command:'DATA'});
  expect((await drainOutbox()).failed).toBe(1);
  expect((await query('SELECT status,attempts FROM ev_email_outbox')).rows[0]).toMatchObject({status:'failed',attempts:5});
  expect((await drainOutbox()).sent).toBe(0);expect(fixture.smtp.sendMail).toHaveBeenCalledTimes(1);
  await query("UPDATE ev_email_outbox SET status='sending', attempts=1, next_attempt_at=now()-interval '11 minutes'");
  await drainOutbox();expect((await query('SELECT attempts FROM ev_email_outbox')).rows[0].attempts).toBe(5);
  expect(fixture.smtp.sendMail).toHaveBeenCalledTimes(1);
});
test('retired Resend mode cannot enable or send host alerts',async()=>{
  process.env.QUIZ_HOST_EMAIL_MODE='resend';await signup();
  expect((await query('SELECT * FROM ev_email_outbox')).rows).toHaveLength(0);
  expect((await drainOutbox()).sent).toBe(0);expect(fixture.smtp.sendMail).not.toHaveBeenCalled();
});
test('host tiles follow the latest chosen identity, with tied choices falling back safely',()=>{
  const earlier={...members[0],createdAt:'2025-01-01T00:00:00Z'};
  const later={...members[0],name:'New Choice',createdAt:'2026-01-01T00:00:00Z'};
  expect(exactFamilyIdentity('sena@example.invalid',[earlier,later])?.displayName).toBe('Sister New Choice');
  expect(exactFamilyIdentity('sena@example.invalid',[later,{...earlier,createdAt:later.createdAt}])).toBeNull();
});


test('other businesses never send their attendees to Grandma Jazz',async()=>{
  await query("UPDATE ev_businesses SET slug='another-business'");await signup();
  await enqueueSaturdayQuizRosters(new Date('2026-10-24T04:00:00Z'));
  expect((await query('SELECT * FROM ev_email_outbox')).rows).toHaveLength(0);
});
test('Family lookup failure fails closed without creating a booking',async()=>{
  await fixture.database.exec('DROP TABLE family_member_moderation');
  try { await expect(signup()).rejects.toThrow();expect((await query('SELECT * FROM ev_registrations')).rows).toHaveLength(0); }
  finally {await fixture.database.exec('CREATE TABLE family_member_moderation(member_id text,removed_at timestamptz)');}
});

test('when rollout is off quiz guests are not queued and other event behavior is preserved',async()=>{
  delete process.env.FAMILY_RESERVATION_EMAIL_MODE;
  await signup();expect(enqueueRegistrationConfirmation).not.toHaveBeenCalled();
  process.env.QUIZ_HOST_EMAIL_MODE='disabled';await signup({email:'second@example.invalid'});
  expect(enqueueRegistrationConfirmation).not.toHaveBeenCalled();
  await query("UPDATE ev_events SET slug='another-event'");await signup({email:'third@example.invalid'});
  expect(enqueueRegistrationConfirmation).toHaveBeenCalledTimes(1);
});

const joined = { id: 'fixture-family-join', title: 'Cousin', name: 'Sena', createdAt: new Date('2026-10-21T12:00:00Z') };
test('Family join alert is durable, deduplicated and independent of marketing/quiz delivery',async()=>{
  process.env.FAMILY_OWNER_EMAIL_MODE='smtp';process.env.QUIZ_HOST_EMAIL_MODE='disabled';
  await query('BEGIN');await enqueueFamilyOwnerJoin({query} as any,joined);await enqueueFamilyOwnerJoin({query} as any,joined);await query('COMMIT');
  const rows=(await query('SELECT * FROM ev_email_outbox')).rows;expect(rows).toHaveLength(1);expect(rows[0]).toMatchObject({template:'family_owner_join',recipient:FAMILY_OWNER_RECIPIENT,status:'pending'});
  fixture.smtp.sendMail.mockImplementation(async(message:any)=>({accepted:[FAMILY_OWNER_RECIPIENT],messageId:message.messageId}));
  await query("INSERT INTO ev_email_outbox(template,recipient,subject,html,text_body) VALUES('registration_confirmed','guest@example.invalid','fixture','fixture','fixture')");
  expect(await drainOutbox()).toEqual({sent:1,failed:0});
  expect(fixture.smtp.sendMail).toHaveBeenCalledTimes(1);expect(fixture.smtp.sendMail.mock.calls[0][0].envelope.to).toEqual([FAMILY_OWNER_RECIPIENT]);
  expect((await query("SELECT status FROM ev_email_outbox WHERE template='registration_confirmed'")).rows[0].status).toBe('pending');
});
test('rolling back a Family signup rolls back its owner alert',async()=>{
  process.env.FAMILY_OWNER_EMAIL_MODE='smtp';await query('BEGIN');await enqueueFamilyOwnerJoin({query} as any,joined);await query('ROLLBACK');
  expect((await query('SELECT * FROM ev_email_outbox')).rows).toHaveLength(0);
});
test('disabled Family alerts neither queue nor piggyback on enabled guest transport',async()=>{
  await enqueueFamilyOwnerJoin({query} as any,joined);expect((await query('SELECT * FROM ev_email_outbox')).rows).toHaveLength(0);
  await expect(deliver({id:'fixture',template:'family_owner_join',recipient:FAMILY_OWNER_RECIPIENT,subject:'fixture',html:'fixture',text_body:'fixture'})).rejects.toThrow();
  process.env.FAMILY_OWNER_EMAIL_MODE='smtp';await expect(deliver({id:'fixture',template:'family_owner_join',recipient:'other@example.invalid',subject:'fixture',html:'fixture',text_body:'fixture'})).rejects.toThrow();
  expect(fixture.smtp.sendMail).not.toHaveBeenCalled();
});
test('owner alert escapes chosen names, omits private customer email and rejects header injection',()=>{
  const email=renderFamilyOwnerJoin({...joined,name:'<Sena & family>'});expect(email.html).toContain('&lt;Sena &amp; family&gt;');expect(email.html).not.toContain('<Sena');expect(email.text).toContain('Cousin <Sena & family>');expect(email.text).toContain('Bangkok');
  expect(()=>renderFamilyOwnerJoin({...joined,name:'Sena\r\nBcc: other@example.invalid'})).toThrow();
});
test('uncertain Family owner SMTP acceptance is held rather than automatically resent',async()=>{
  process.env.FAMILY_OWNER_EMAIL_MODE='smtp';process.env.QUIZ_HOST_EMAIL_MODE='disabled';await enqueueFamilyOwnerJoin({query} as any,joined);
  fixture.smtp.sendMail.mockRejectedValueOnce({code:'ETIMEDOUT',command:'DATA'});expect((await drainOutbox()).failed).toBe(1);
  expect((await query('SELECT attempts FROM ev_email_outbox')).rows[0].attempts).toBe(5);expect((await drainOutbox()).sent).toBe(0);
});

 test('dedicated Family SMTP uses Grandma identity without changing quiz host transport',async()=>{
  process.env.FAMILY_OWNER_SMTP_USER='grandma@grandmajazz.com';process.env.FAMILY_OWNER_SMTP_PASSWORD='fixture-family-only';
  fixture.smtp.sendMail.mockImplementation(async(message:any)=>({accepted:[message.to],messageId:message.messageId}));
  await sendFamilyOwnerSmtp({id:'fixture',recipient:'grandma@grandmajazz.com',subject:'fixture',html:'fixture',text_body:'fixture'});
  expect(fixture.createTransport.mock.calls[0][0].auth).toEqual({user:'grandma@grandmajazz.com',pass:'fixture-family-only'});
  expect(fixture.smtp.sendMail.mock.calls[0][0].from.address).toBe('grandma@grandmajazz.com');
  await verifyQuizHostSmtp();expect(fixture.createTransport.mock.calls[1][0].auth.user).toBe('ac@grandmajazz.com');
  process.env.FAMILY_OWNER_SMTP_USER='other@grandmajazz.com';
  await expect(sendFamilyOwnerSmtp({id:'fixture',recipient:'grandma@grandmajazz.com',subject:'fixture',html:'fixture',text_body:'fixture'})).rejects.toThrow('Grandma mailbox');
});

test('every event signup includes the complete current roster and remaining capacity',async()=>{
  await query("UPDATE ev_events SET slug='other-family-event',capacity=10");
  await signup({idempotencyKey:'first'});
  await signup({email:'another@example.invalid',fullName:'Another Guest',idempotencyKey:'second'});
  const rows=(await query("SELECT text_body FROM ev_email_outbox WHERE dedupe_key LIKE 'quiz-host-signup:%'")).rows;
  expect(rows).toHaveLength(2);
  const cumulative=rows.find((row:any)=>row.text_body.includes('2 confirmed attendees'));
  expect(cumulative?.text_body).toContain('8 places remaining');
  expect(cumulative?.text_body).toContain('Sister Sena');
  expect(cumulative?.text_body).toContain('Changed attendee: Our Another Guest');
});

test('cancellation and restoration send an updated roster without the cancelled attendee',async()=>{
  const first=await signup();
  expect(first.ok).toBe(true);
  if(!first.ok) throw new Error('fixture signup failed');
  await signup({email:'another@example.invalid',fullName:'Another Guest'});
  expect((await cancelRegistration({registrationId:first.registrationId,businessId})).ok).toBe(true);
  const cancelled=(await query("SELECT text_body FROM ev_email_outbox WHERE dedupe_key LIKE 'event-host-cancelled:%'")).rows[0];
  expect(cancelled.text_body).toContain('1 confirmed attendee');
  expect(cancelled.text_body).toContain('Changed attendee: Sister Sena');
  expect(cancelled.text_body).toContain('Another Guest');
  expect((await restoreRegistration({registrationId:first.registrationId,businessId})).ok).toBe(true);
  const restored=(await query("SELECT text_body FROM ev_email_outbox WHERE dedupe_key LIKE 'event-host-restored:%'")).rows[0];
  expect(restored.text_body).toContain('2 confirmed attendees');
});

const ferryFixtureKey="fixture-only-private-ferry-key-not-production";
async function enableFerryFixture(){
  process.env.PRIVATE_FERRY_BACKEND_KEY=ferryFixtureKey;
  process.env.FERRY_BOOKINGS_ENABLED='true';
  process.env.FERRY_GUEST_EMAIL_MODE='capture';
  await query("UPDATE ev_events SET slug='ferry-christmas',status='draft',capacity=10,starts_at='2026-12-25T07:00:00Z',title='Ferry Christmas'");
}
const ferrySignup=(overrides={})=>signup({skipFamily:true,fullName:'Sister Sena',privateFerryKey:ferryFixtureKey,idempotencyKey:'ferry-fixture',...overrides});

test('Ferry requires private authorization, exact active Family identity and valid contact information',async()=>{
  await enableFerryFixture();
  expect((await ferrySignup({privateFerryKey:undefined})).ok).toBe(false);
  expect((await ferrySignup({privateFerryKey:'wrong'})).ok).toBe(false);
  expect((await ferrySignup({fullName:'Wrong Name'})).ok).toBe(false);
  expect((await ferrySignup({email:'unknown@example.invalid'})).ok).toBe(false);
  expect((await ferrySignup({phone:'invalid'})).ok).toBe(false);
  await query("INSERT INTO family_member_moderation VALUES('family-1',now())");
  expect((await ferrySignup()).ok).toBe(false);
  expect((await query('SELECT * FROM ev_registrations')).rows).toHaveLength(0);
});
test('Ferry fresh attendee accepts cosmetic brick-name variants and international phone formatting without weakening identity',async()=>{
  await enableFerryFixture();
  // Legacy encoded Family email; a copied name may contain a non-breaking
  // space, an invisible separator or additional whitespace.
  const first=await ferrySignup({fullName:'  SISTER\u00a0\u200b  Sena  ',email:' SENA@example.invalid ',phone:'+33 (0)6 12 34 56 78'});
  expect(first.ok).toBe(true);
  const saved=(await query('SELECT full_name,email_normalized,phone_normalized,status FROM ev_registrations')).rows;
  expect(saved).toEqual([{full_name:'Sister Sena',email_normalized:'sena@example.invalid',phone_normalized:'+330612345678',status:'confirmed'}]);
  const retry=await ferrySignup({fullName:'Sister  Sena'});
  expect(retry.ok&&retry.duplicate).toBe(true);
  for(const wrong of [{fullName:'Sena'},{fullName:'Brother Sena'},{fullName:'Sister Séna'},{email:'unknown@example.invalid'}]){
    expect((await ferrySignup(wrong)).ok).toBe(false);
  }
  expect((await query('SELECT * FROM ev_registrations')).rows).toHaveLength(1);
  const messages=(await query('SELECT recipient,template,dedupe_key FROM ev_email_outbox')).rows;
  expect(messages).toHaveLength(2);
  expect(messages.find((r:any)=>r.dedupe_key.startsWith('ferry-confirmation:')).recipient).toBe('sena@example.invalid');
  expect((await drainOutbox()).sent).toBe(2);
});
test('newly joined Ferry attendees can reserve with their canonical name but legacy duplicate names still cannot take two seats',async()=>{
  await enableFerryFixture();
  await query("INSERT INTO family_members(id,title,name,email) VALUES('fresh','Cousin','Fresh','fresh@example.invalid'),('legacy-duplicate','Cousin','Fresh','other@example.invalid')");
  const first=await ferrySignup({email:'fresh@example.invalid',fullName:'Cousin Fresh',phone:'+33612345678',idempotencyKey:'fresh-seat'});
  expect(first.ok).toBe(true);
  const collision=await ferrySignup({email:'other@example.invalid',fullName:'Cousin\u00a0Fresh',phone:'+33687654321',idempotencyKey:'other-seat'});
  expect(collision).toMatchObject({ok:false,code:'family_name_booked'});
  expect((await query('SELECT * FROM ev_registrations')).rows).toHaveLength(1);
  expect((await query('SELECT * FROM ev_email_outbox')).rows).toHaveLength(2);
});
test('private Ferry RSVP reserves one seat, queues host and personal brick email, never releases old customer messages',async()=>{
  await enableFerryFixture();
  const first=await ferrySignup({marketingConsent:true});
  expect(first.ok).toBe(true);
  const retry=await ferrySignup();
  expect(retry.ok&&retry.duplicate).toBe(true);
  const regs=(await query('SELECT full_name,phone,marketing_consent FROM ev_registrations')).rows;
  expect(regs).toHaveLength(1);
  expect(regs[0]).toMatchObject({full_name:'Sister Sena',phone:'+66000000000',marketing_consent:false});
  const messages=(await query('SELECT * FROM ev_email_outbox')).rows;
  expect(messages).toHaveLength(2);
  const guest=messages.find((r:any)=>r.dedupe_key.startsWith('ferry-confirmation:'));
  expect(guest.recipient).toBe('sena@example.invalid');
  expect(guest.html).toContain('name=Sena');
  expect(guest.text_body).toContain('Reservation confirmation is not payment confirmation');
  expect(messages.find((r:any)=>r.template==='quiz_host_signup').text_body).toContain('9 places remaining');
  expect(enqueueRegistrationConfirmation).not.toHaveBeenCalled();
  await query("INSERT INTO ev_email_outbox(template,recipient,subject,html,text_body,dedupe_key) VALUES('registration_confirmation','old@example.invalid','old','old','old','old-email')");
  expect((await drainOutbox()).sent).toBe(2);
  expect((await query("SELECT status,attempts FROM ev_email_outbox WHERE dedupe_key='old-email'")).rows[0]).toMatchObject({status:'pending',attempts:0});
});
test('Ferry accepts ten distinct Family guests but rejects an eleventh',async()=>{
  await enableFerryFixture();
  for(let i=0;i<11;i++){
    const email='ferry-'+i+'@example.invalid',name='Guest'+i;
    await query('INSERT INTO family_members(id,title,name,email) VALUES($1,$2,$3,$4)',['ferry-'+i,'Cousin',name,email]);
    const result=await ferrySignup({email,fullName:'Cousin '+name,idempotencyKey:'seat-'+i});
    if(i<10) expect(result.ok).toBe(true);else expect(result).toMatchObject({ok:false,code:'full'});
  }
  expect((await query("SELECT * FROM ev_registrations WHERE status='confirmed'")).rows).toHaveLength(10);
  expect((await query("SELECT text_body FROM ev_email_outbox WHERE template='quiz_host_signup'")).rows.some((r:any)=>r.text_body.includes('0 places remaining'))).toBe(true);
});
test('a prior confirmed database seat is reconciled once, without allocating another seat',async()=>{
  await signup({idempotencyKey:'old-booking'});
  await enableFerryFixture();
  const result=await ferrySignup();
  expect(result.ok).toBe(true);
  const again=await ferrySignup();
  expect(again.ok&&again.duplicate).toBe(true);
  expect((await query('SELECT full_name FROM ev_registrations')).rows).toEqual([{full_name:'Sister Sena'}]);
  expect((await query("SELECT * FROM ev_email_outbox WHERE dedupe_key LIKE 'ferry-confirmation:%'")).rows).toHaveLength(1);
});
test('Ferry cannot register if guest email is disabled or the event has been made public',async()=>{
  await enableFerryFixture();
  delete process.env.FERRY_GUEST_EMAIL_MODE;
  expect((await ferrySignup()).ok).toBe(false);
  process.env.FERRY_GUEST_EMAIL_MODE='capture';
  await query("UPDATE ev_events SET status='published'");
  expect((await ferrySignup()).ok).toBe(false);
});

test('non-member cannot reserve, and the existing Family ID is stored for an eligible attendee',async()=>{
  const denied=await signup({email:"not-a-member@example.invalid",skipFamily:true});
  expect(denied).toMatchObject({ok:false,code:"family_required"});
  expect((await query("SELECT * FROM ev_registrations")).rows).toHaveLength(0);
  const member=await signup();
  expect(member.ok).toBe(true);
  expect((await query("SELECT family_member_id FROM ev_registrations")).rows[0].family_member_id).toBe("family-1");
});


test('migration preserves unknown historical names and links exact unambiguous Family records',async()=>{
  await query("INSERT INTO ev_registrations(business_id,event_id,email_normalized,email,full_name,status) VALUES($1,$2,'sena@example.invalid','sena@example.invalid','Historical','confirmed'),($1,$2,'unknown@example.invalid','unknown@example.invalid','Unknown','confirmed')",[businessId,eventId]);
  const sql=readFileSync(new URL('../migrations/0003_event_family_member.sql',import.meta.url),'utf8');
  await fixture.database.exec(sql);
  const rows=(await query("SELECT full_name,family_member_id FROM ev_registrations ORDER BY full_name")).rows;
  expect(rows).toEqual([{full_name:'Historical',family_member_id:'family-1'},{full_name:'Unknown',family_member_id:null}]);
});

test('Family migration leaves an existing private Ferry reservation untouched',async()=>{
  await query("UPDATE ev_events SET slug='ferry-christmas',status='draft'");
  await query("INSERT INTO ev_registrations(business_id,event_id,email_normalized,email,full_name,status) VALUES($1,$2,'sena@example.invalid','sena@example.invalid','Private Guest','confirmed')",[businessId,eventId]);
  const before=(await query('SELECT * FROM ev_registrations')).rows;
  const migration=readFileSync(new URL('../migrations/0003_event_family_member.sql',import.meta.url),'utf8');
  await fixture.database.exec(migration);
  expect((await query('SELECT * FROM ev_registrations')).rows).toEqual(before);
});

test('manual attendee adds require an active Family identity even when the booking window is overridden',async()=>{
  expect(await signup({source:'manual',overrideWindow:true,email:'unjoined@example.invalid',skipFamily:true})).toMatchObject({ok:false,code:'family_required'});
  expect((await query('SELECT * FROM ev_tickets')).rows).toHaveLength(0);
});

test('capacity remains enforced and a full event cannot restore a cancelled reservation',async()=>{
  await query('UPDATE ev_events SET capacity=1');
  const first=await signup();if(!first.ok)throw new Error('fixture failed');
  expect(await signup({email:'second@example.invalid'})).toMatchObject({ok:false,code:'full'});
  await cancelRegistration({registrationId:first.registrationId,businessId});
  expect((await signup({email:'second@example.invalid'})).ok).toBe(true);
  expect(await restoreRegistration({registrationId:first.registrationId,businessId})).toMatchObject({ok:false,reason:'Event is at capacity'});
});

test('restoration fails closed if the Family identity has been removed',async()=>{
  const first=await signup();if(!first.ok)throw new Error('fixture failed');
  await cancelRegistration({registrationId:first.registrationId,businessId});
  await query("INSERT INTO family_member_moderation VALUES('family-1',now())");
  expect((await restoreRegistration({registrationId:first.registrationId,businessId})).ok).toBe(false);
  expect((await query('SELECT status FROM ev_tickets')).rows[0].status).toBe('cancelled');
});

test('retrying a different email cannot return another attendee ticket',async()=>{
  const first=await signup({idempotencyKey:'fixture-shared-key'});expect(first.ok).toBe(true);
  const other=await signup({email:'another@example.invalid',idempotencyKey:'fixture-shared-key'});
  expect(other).toMatchObject({ok:false,code:'invalid'});
  expect((await query('SELECT * FROM ev_registrations')).rows).toHaveLength(1);
});

test('a tied Family name conflict is rejected and email aliases remain separate',async()=>{
  await query("INSERT INTO family_members(id,title,name,email) VALUES('conflict','Brother','Other',$1)",[members[0].email]);
  expect(await signup()).toMatchObject({ok:false,code:'family_required'});
  expect(await signup({email:'sena+guest@example.invalid',skipFamily:true})).toMatchObject({ok:false,code:'family_required'});
});

test('verification is checked before idempotency or any write for a public Family reservation',async()=>{
  expect(await signup({familyEmailVerified:false})).toMatchObject({ok:false,code:'verification_required'});
  expect((await query("SELECT * FROM ev_registrations")).rows).toHaveLength(0);
  const booked=await signup({idempotencyKey:'verified-booking'});
  expect(booked.ok).toBe(true);
  expect(await signup({idempotencyKey:'verified-booking',familyEmailVerified:false})).toMatchObject({ok:false,code:'verification_required'});
  expect(enqueueFamilyReservationTicket).toHaveBeenCalledTimes(1);
  expect(vi.mocked(enqueueFamilyReservationTicket).mock.calls[0][1].identity.displayName).toBe('Sister Sena');
});
