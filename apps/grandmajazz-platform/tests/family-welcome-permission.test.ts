import { beforeEach,afterEach,expect,it,vi } from "vitest";
import express from "express";
import request from "supertest";
const mocks=vi.hoisted(()=>({query:vi.fn(),release:vi.fn(),admit:vi.fn(),update:vi.fn()}));
vi.mock("../server/db",()=>({pool:{connect:async()=>({query:mocks.query,release:mocks.release})}}));
vi.mock("../server/storage",()=>({storage:{updateMailchimpStatus:mocks.update}}));
vi.mock("../server/mailchimp",()=>({addSubscriberToList:mocks.admit}));
import {familyWelcomeInvitationRouter} from "../server/familyWelcomeInvitation";
const token="a".repeat(43);
const origin="https://www.grandmajazz.com";
const app=express();app.use(express.json(),familyWelcomeInvitationRouter());
let fresh=true;
beforeEach(()=>{
  vi.clearAllMocks();fresh=true;
  process.env.FAMILY_WELCOME_EMAIL_MODE="smtp";process.env.MAILCHIMP_WELCOME_ENABLED="false";
  mocks.query.mockImplementation(async(sql:string)=>{
    if(sql.includes("SELECT f.id,f.title")) return {rows:fresh?[{id:"fixture",title:"Cousin",name:"Fixture",email:"fixture@example.invalid"}]:[]};
    if(sql.includes("UPDATE family_email_invitations")) {fresh=false;return {rows:[]};}
    if(sql.includes("INSERT INTO family_marketing_permissions"))return {rows:[{recorded_at:new Date()}]};
    return {rows:[]};
  });
  mocks.admit.mockResolvedValue({success:true,created:true});
  mocks.update.mockResolvedValue(undefined);
});
afterEach(()=>{delete process.env.FAMILY_WELCOME_EMAIL_MODE;delete process.env.MAILCHIMP_WELCOME_ENABLED;});
it("does not record consent on readiness GET or unconfirmed request",async()=>{
  expect((await request(app).get("/welcome-mode")).body).toEqual({invitation:true});
  expect((await request(app).post("/email-permission").set("Origin",origin).send({token,confirmed:false})).status).toBe(400);
  expect(mocks.query).not.toHaveBeenCalled();expect(mocks.admit).not.toHaveBeenCalled();
});
it("records affirmative consent before provider admission and rejects replay",async()=>{
  const first=await request(app).post("/email-permission").set("Origin",origin).send({token,confirmed:true});
  expect(first.body).toEqual({recorded:true,enrolled:true});
  expect(mocks.query.mock.calls.some(([sql])=>String(sql).includes("INSERT INTO family_marketing_permissions"))).toBe(true);
  expect(mocks.admit).toHaveBeenCalledOnce();expect(mocks.update).toHaveBeenCalledWith("fixture",true);
  const repeat=await request(app).post("/email-permission").set("Origin",origin).send({token,confirmed:true});
  expect(repeat.status).toBe(410);expect(mocks.admit).toHaveBeenCalledOnce();
});
it("records permission but does not claim enrolment at a full or suppressed audience",async()=>{
  mocks.admit.mockResolvedValue({success:false,created:false});
  const r=await request(app).post("/email-permission").set("Origin",origin).send({token,confirmed:true});
  expect(r.body).toEqual({recorded:true,enrolled:false});expect(mocks.update).not.toHaveBeenCalled();
});
