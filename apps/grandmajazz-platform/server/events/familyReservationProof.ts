import { createHmac, timingSafeEqual, randomUUID } from "node:crypto";
import { eventsConfig } from "./config";
import { sendQuizHostSmtp, HostDeliveryUncertain } from "./quizHostSmtp";

export const FAMILY_CONFIRM_PREFIX = "family-reservation-confirmation:";
export function familyReservationEmailMode(): "smtp" | "capture" | "disabled" {
  if (!eventsConfig.tokenSecret) return "disabled";
  const mode = process.env.FAMILY_RESERVATION_EMAIL_MODE;
  if (mode === "smtp") return mode;
  return mode === "capture" && process.env.NODE_ENV === "test" ? mode : "disabled";
}
export const familyReservationsEnabled = () => familyReservationEmailMode() !== "disabled";
export const validReservationEmail = (email: string) => email.length <= 160 && /^[^\s<>@,;]+@[^\s<>@,;]+\.[^\s<>@,;]+$/.test(email);
const INTERVAL = 10 * 60 * 1000;
const TIME_KEY = (now: number) => Math.floor(now / INTERVAL);

function digest(eventId: string, email: string, formKey: string, bucket: number) {
  return createHmac("sha256", eventsConfig.tokenSecret)
    .update(JSON.stringify(["grandma-jazz/family-reservation/v1", eventId, email, formKey, bucket]))
    .digest("hex").slice(0, 12).toUpperCase();
}
export function makeFamilyReservationCode(eventId: string, email: string, formKey: string, now = Date.now()) {
  return digest(eventId, email, formKey, TIME_KEY(now));
}
export function validateFamilyReservationCode(eventId: string, email: string, formKey: string, value: string, now = Date.now()) {
  if (!eventsConfig.tokenSecret || !validReservationEmail(email)) return false;
  const code = value.toUpperCase().replace(/[ -]/g, "");
  if (!/^[A-F0-9]{12}$/.test(code)) return false;
  const provided = Buffer.from(code);
  const bucket = TIME_KEY(now);
  return [bucket, bucket - 1].some(key => timingSafeEqual(provided, Buffer.from(digest(eventId, email, formKey, key))));
}

// This platform runs one PM2 worker. The route also has its own IP limit.
// Set the recipient cooldown before awaiting SMTP to cover overlapping calls.
const cooldowns = new Map<string, number>();
export async function sendFamilyReservationCode(input: {eventId: string; email: string; formKey: string}) {
  const mode = familyReservationEmailMode();
  if (mode === "disabled") throw new Error("Family booking email is not configured");
  const now = Date.now();
  cooldowns.forEach((until, key) => { if (until <= now) cooldowns.delete(key); });
  const key = createHmac("sha256", eventsConfig.tokenSecret).update(input.email).digest("hex");
  if (cooldowns.has(key) || cooldowns.size >= 1024) return "limited" as const;
  cooldowns.set(key, now + 60_000);
  const raw = makeFamilyReservationCode(input.eventId, input.email, input.formKey, now);
  const code = raw.match(/.{4}/g)!.join("-");
  const subject = "Your Grandma Jazz reservation code";
  const text = `Enter this code on your Grandma Jazz event reservation form: ${code}. It is for this booking form only and expires soon. If you did not request this, ignore this email.`;
  if (mode === "capture") return "sent" as const;
  try {
    await sendQuizHostSmtp({id: randomUUID(), recipient: input.email, subject, text_body: text, html: `<p>Your Grandma Jazz reservation code:</p><p><strong>${code}</strong></p><p>Enter it on the form that requested it. If this wasn’t you, ignore this email.</p>`});
  } catch (error) {
    if (!(error instanceof HostDeliveryUncertain)) throw error;
  }
  return "sent" as const;
}
