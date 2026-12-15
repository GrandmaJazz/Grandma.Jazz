import { afterEach, describe, expect, it, vi } from "vitest";
import { enqueueFamilyWelcome, familySignupEmailChoiceEnabled, familyWelcomeEnabled, renderFamilyWelcome, invitationHash, FAMILY_WELCOME_CONSENT_VERSION } from "../server/familyWelcome";
import { hasRecordedMarketingPermission } from "../shared/family-original/marketingChoice";
const fixture={id:"fixture",title:"Cousin",name:"Fixture",email:Buffer.from("fixture@example.invalid").toString("base64"),createdAt:new Date(),mailchimpAdded:false,welcomeEmailSent:false,followupScheduled:false};

afterEach(()=>{delete process.env.FAMILY_WELCOME_EMAIL_MODE;delete process.env.MAILCHIMP_WELCOME_ENABLED;delete process.env.FAMILY_SIGNUP_EMAIL_CHOICE;});
describe("independent Family welcome",()=>{
  it("defaults to disabled and refuses duplicate provider welcome mode",()=>{
    expect(familyWelcomeEnabled()).toBe(false);
    process.env.FAMILY_WELCOME_EMAIL_MODE="smtp";
    process.env.MAILCHIMP_WELCOME_ENABLED="true";
    expect(familyWelcomeEnabled()).toBe(false);
    process.env.MAILCHIMP_WELCOME_ENABLED="false";
    expect(familyWelcomeEnabled()).toBe(true);
  });
  it("queues an essential welcome without adding a marketing permission",async()=>{
    process.env.FAMILY_WELCOME_EMAIL_MODE="smtp";
    process.env.MAILCHIMP_WELCOME_ENABLED="false";
    const query=vi.fn(async (_sql:string,_params?:unknown[])=>({rows:[]}));
    await enqueueFamilyWelcome({query} as any,fixture);
    expect(query).toHaveBeenCalledTimes(2);
    expect(query.mock.calls[0][1]).toEqual(expect.arrayContaining(["fixture",expect.stringMatching(/^[a-f0-9]{64}$/)]));
    expect(query.mock.calls[1][1]).toEqual(expect.arrayContaining(["family_member_welcome","fixture@example.invalid","family-member-welcome:fixture"]));
    expect(query.mock.calls.map(c=>c[0]).join(" ")).not.toContain("INSERT INTO family_marketing_permissions");
  });
  it("keeps marketing optional and puts the token in a fragment",()=>{
    const msg=renderFamilyWelcome(fixture,"a".repeat(43));
    expect(msg.html).toContain("/family/email-preferences/#invite=");
    expect(msg.html).toContain("Your membership is yours either way");
    expect(msg.text).toContain("Your brick");
    expect(invitationHash("a".repeat(43))).toMatch(/^[a-f0-9]{64}$/);
    expect(hasRecordedMarketingPermission({consented:true,copyVersion:FAMILY_WELCOME_CONSENT_VERSION,recordedAt:new Date()})).toBe(true);
  });
});

describe("one-step signup welcome",()=>{
  it("advertises the new option only with the independent welcome running",()=>{
    process.env.FAMILY_SIGNUP_EMAIL_CHOICE="true";
    expect(familySignupEmailChoiceEnabled()).toBe(false);
    process.env.FAMILY_WELCOME_EMAIL_MODE="smtp";
    process.env.MAILCHIMP_WELCOME_ENABLED="false";
    expect(familySignupEmailChoiceEnabled()).toBe(true);
    process.env.MAILCHIMP_WELCOME_ENABLED="true";
    expect(familySignupEmailChoiceEnabled()).toBe(false);
  });
  it("queues one essential welcome without any second opt-in link",async()=>{
    process.env.FAMILY_WELCOME_EMAIL_MODE="smtp";
    process.env.MAILCHIMP_WELCOME_ENABLED="false";
    const query=vi.fn(async (_sql:string,_params?:unknown[])=>({rows:[]}));
    await enqueueFamilyWelcome({query} as any,fixture,false);
    expect(query).toHaveBeenCalledTimes(1);
    const [sql,params]=query.mock.calls[0];
    expect(sql).toContain("ev_email_outbox");
    expect(params?.join(" ")).toContain("Save your brick");
    expect(params?.join(" ")).not.toContain("email-preferences/#invite=");
  });
});
