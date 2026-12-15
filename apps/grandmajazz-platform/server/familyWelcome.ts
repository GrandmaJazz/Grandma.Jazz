import { randomBytes, createHash } from "node:crypto";
import type { PoolClient } from "pg";
import type { FamilyMember } from "../shared/schema";
import { familyDisplayName, familyTileUrl } from "./familyEmailIdentity";
import { escapeHtml } from "./events/content";

export const FAMILY_WELCOME_TEMPLATE = "family_member_welcome";
export const FAMILY_WELCOME_PREFIX = "family-member-welcome:";
export { FAMILY_WELCOME_CONSENT_VERSION, FAMILY_WELCOME_CONSENT_COPY } from "../shared/family-original/marketingChoice";

export function familyWelcomeEnabled() {
  // The operator must pause the legacy provider welcome before enabling SMTP.
  return process.env.FAMILY_WELCOME_EMAIL_MODE === "smtp" && process.env.MAILCHIMP_WELCOME_ENABLED !== "true";
}

export function familySignupEmailChoiceEnabled() {
  return familyWelcomeEnabled() && process.env.FAMILY_SIGNUP_EMAIL_CHOICE === "true";
}

export const invitationHash = (token: string) => createHash("sha256").update(token).digest("hex");

export function renderFamilyWelcome(member: Pick<FamilyMember,"title"|"name">, token: string | null) {
  const name = familyDisplayName(member.title, member.name);
  const link = "https://www.grandmajazz.com/family/email-preferences/#invite=" + token;
  const brick = familyTileUrl(member.title, member.name);
  const logo = "https://mcusercontent.com/a0ac9b0f4aca65e91620c65b9/images/b0c7d543-bf19-57d7-b70a-488f474813d6.gif";
  const subject = "Welcome to the Family";
  if (token === null) {
    const text = "Welcome to the Family, " + name + ".\n\nSave your brick: " + brick + "\n\nWith love, Grandma 🤎";
    const html = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"></head><body style="margin:0;background:#000;color:#eee7db;font:18px/1.65 Arial,sans-serif"><table role="presentation" width="100%" bgcolor="#000"><tr><td align="center" style="padding:24px;color:#eee7db"><img src="'+logo+'" width="150" alt="Grandma Jazz"><h1 style="font-weight:400;font-size:26px">Welcome to the Family, '+escapeHtml(name)+'.</h1><img src="'+escapeHtml(brick)+'" width="320" alt="'+escapeHtml(name)+'" style="display:block;width:320px;max-width:100%;height:auto"><p><a style="color:#eee7db" href="'+escapeHtml(brick)+'">Save your brick</a></p><p>With love,<br>Grandma 🤎</p><p style="font-size:12px">Grandma Jazz · Kamala, Phuket<br><a style="color:#eee7db" href="https://www.grandmajazz.com/privacy/">Privacy choices</a></p></td></tr></table></body></html>';
    return {subject,html,text};
  }
  const text = "Welcome to the Family, " + name + ".\n\nYour brick is yours: " + brick + "\n\nA little something for the Family.\nWould you like Grandma to keep in touch? Exclusive merchandise discounts, first looks at YouTube releases and early event invitations. Confirm your optional choice: " + link + "\n\nYour membership is yours either way. With love, Grandma 🤎";
  const html = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"></head><body style="margin:0;background:#000;color:#eee7db;font:18px/1.65 Arial,sans-serif"><table role="presentation" width="100%" bgcolor="#000"><tr><td align="center"><table role="presentation" width="100%" style="max-width:600px"><tr><td align="center" style="padding:24px;color:#eee7db"><img src="'+logo+'" width="150" alt="Grandma Jazz"><h1 style="font-weight:400;font-size:26px">Welcome to the Family, '+escapeHtml(name)+'.</h1><img src="'+escapeHtml(brick)+'" width="320" alt="'+escapeHtml(name)+'" style="display:block;width:320px;max-width:100%;height:auto"><p><a style="color:#eee7db" href="'+escapeHtml(brick)+'">Save your brick</a></p><h2 style="font-size:22px;font-weight:400;color:#b49b73">A little something for the Family.</h2><p>Would you like Grandma to keep in touch? Exclusive merchandise discounts, first looks at YouTube releases and early event invitations.</p><p><a href="'+escapeHtml(link)+'" style="display:inline-block;padding:13px 20px;background:#fff;color:#161616;text-decoration:none;border-radius:7px">Of course, Grandma 🤎</a></p><p style="font-size:14px">Your membership is yours either way. Optional email updates require your confirmation; ignore this invitation if you prefer not to receive them.</p><p>With love,<br>Grandma 🤎</p><p style="font-size:12px">Grandma Jazz · Kamala, Phuket<br><a style="color:#eee7db" href="https://www.grandmajazz.com/privacy/">Privacy choices</a></p></td></tr></table></td></tr></table></body></html>';
  return {subject,html,text};
}

/** Queue only the newly created member in the signup transaction. */
export async function enqueueFamilyWelcome(client: Pick<PoolClient,"query">, member: FamilyMember, includeInvitation = true) {
  if (!familyWelcomeEnabled()) return;
  const recipient = /^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(member.email) ? member.email : Buffer.from(member.email,"base64").toString("utf8");
  if (!/^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(recipient)) throw new Error("Invalid Family welcome recipient");
  const token = includeInvitation ? randomBytes(32).toString("base64url") : null;
  const message = renderFamilyWelcome(member,token);
  if (token !== null) await client.query(`INSERT INTO family_email_invitations(member_id, token_hash, expires_at) VALUES ($1,$2,now()+interval '30 days') ON CONFLICT (member_id) DO NOTHING`,[member.id,invitationHash(token)]);
  await client.query(`INSERT INTO ev_email_outbox(template,recipient,subject,html,text_body,dedupe_key) VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (dedupe_key) DO NOTHING`,[FAMILY_WELCOME_TEMPLATE,recipient,message.subject,message.html,message.text,FAMILY_WELCOME_PREFIX+member.id]);
}
