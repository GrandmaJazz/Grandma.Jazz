import { createHash, timingSafeEqual } from "node:crypto";
import type { PoolClient } from "pg";
import type { EventFamilyIdentity } from "@shared/events-familyIdentity";
import { escapeHtml } from "./content";
import { normalizeFamilyDisplayName } from "../familyDisplayNameUniqueness";

export const FERRY_SLUG = "ferry-christmas";
export const FERRY_CAPACITY = 10;
export const FERRY_CLOSES_AT = Date.parse("2026-12-25T13:30:00+07:00");
export const FERRY_CONFIRM_PREFIX = "ferry-confirmation:";
export function ferryEmailMode() {
  const mode = process.env.FERRY_GUEST_EMAIL_MODE;
  return mode === "smtp" || (mode === "capture" && process.env.NODE_ENV !== "production") ? mode : "disabled";
}
export function ferryAuthorized(value: unknown): boolean {
  const secret = process.env.PRIVATE_FERRY_BACKEND_KEY;
  if (process.env.FERRY_BOOKINGS_ENABLED !== "true" || !secret || secret.length < 32 || typeof value !== "string" || value.length > 256) return false;
  const hash = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(hash(value), hash(secret));
}
export function ferryIdentityMatches(identity: EventFamilyIdentity | null | undefined, name: string): identity is EventFamilyIdentity {
  return !!identity && normalizeFamilyDisplayName(identity.displayName) === normalizeFamilyDisplayName(name);
}
export function renderFerryGuestConfirmation(identity: EventFamilyIdentity, reference: string) {
  const name = escapeHtml(identity.displayName);
  const tile = escapeHtml(identity.tileUrl);
  const details = "Friday, 25 December 2026 · Meet 13:30 · Depart 14:00 · Return 19:00 · Klong Mudong Pier, Phuket";
  const payment = "฿2,000 per guest for the cruise and food. Pay AC in person or follow the private invitation payment instructions. Reservation confirmation is not payment confirmation.";
  const html = '<!doctype html><html><body style="margin:0;background:#101010;color:#F5F1E6;font-family:Arial,sans-serif;"><table role="presentation" width="100%" style="background:#101010;"><tr><td align="center" style="padding:30px 16px;"><div style="max-width:520px;text-align:center;"><p style="color:#B49B73;letter-spacing:3px;">GRANDMA JAZZ FAMILY</p><h1 style="font-weight:400;">Ferry Christmas</h1><p>Same Family. Different tide.</p><img src="'+tile+'" width="280" alt="'+name+'" style="display:block;width:100%;max-width:280px;height:auto;margin:28px auto;"><p>Welcome aboard, '+name+'. Your individual seat is reserved.</p><p>'+escapeHtml(details)+'</p><p style="color:#B49B73;">Reservation '+escapeHtml(reference)+'</p><p>'+escapeHtml(payment)+'</p><p>See you on the water.</p></div></td></tr></table></body></html>';
  return {subject:"Your Ferry Christmas reservation",html,text:[identity.displayName,"Your individual seat is reserved.",details,"Reservation "+reference,payment,"Your Family brick: "+identity.tileUrl].join("\n")};
}
export async function enqueueFerryGuest(client: PoolClient, input: {businessId:string,eventId:string,registrationId:string,email:string,identity:EventFamilyIdentity,reference:string}) {
  const m = renderFerryGuestConfirmation(input.identity,input.reference);
  await client.query(`INSERT INTO ev_email_outbox(business_id,event_id,registration_id,template,recipient,subject,html,text_body,dedupe_key)
    VALUES($1,$2,$3,'registration_confirmation',$4,$5,$6,$7,$8) ON CONFLICT (dedupe_key) DO NOTHING`,
    [input.businessId,input.eventId,input.registrationId,input.email,m.subject,m.html,m.text,FERRY_CONFIRM_PREFIX+input.registrationId]);
}
