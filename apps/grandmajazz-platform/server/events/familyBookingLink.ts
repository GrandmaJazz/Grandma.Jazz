import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";
import { z } from "zod";
import { eventsConfig } from "./config";
import { familyReservationsEnabled, validReservationEmail } from "./familyReservationProof";

export function emailOnlyFamilyBookingEnabled() {
  return process.env.FAMILY_EMAIL_ONLY_BOOKING === "true" && familyReservationsEnabled();
}

const payloadSchema = z.object({
  purpose: z.enum(["new-member", "event-ticket"]),
  memberId: z.string().min(1).max(100),
  email: z.string().refine(validReservationEmail),
  eventId: z.string().max(100),
  ageConfirmed: z.boolean(),
  issuedAt: z.number().int(),
  expiresAt: z.number().int(),
}).strict();
export type FamilyBookingLink = z.infer<typeof payloadSchema>;
const domain = "grandma-jazz/email-family-booking/v1";
const key = () => createHmac("sha256", eventsConfig.tokenSecret).update(domain).digest();

export function makeFamilyBookingLink(payload: FamilyBookingLink): string {
  if (!eventsConfig.tokenSecret) throw new Error("Family booking links are disabled.");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  cipher.setAAD(Buffer.from(domain));
  const data = Buffer.concat([cipher.update(JSON.stringify(payload)), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64url");
}

export function readFamilyBookingLink(token: unknown, purpose: FamilyBookingLink["purpose"], now = Date.now()): FamilyBookingLink | null {
  if (!eventsConfig.tokenSecret || typeof token !== "string" || !/^[A-Za-z0-9_-]{40,1100}$/.test(token)) return null;
  try {
    const packed = Buffer.from(token, "base64url");
    if (packed.toString("base64url") !== token) return null;
    const cipher = createDecipheriv("aes-256-gcm", key(), packed.subarray(0, 12));
    cipher.setAAD(Buffer.from(domain));
    cipher.setAuthTag(packed.subarray(12, 28));
    const parsed = payloadSchema.parse(JSON.parse(Buffer.concat([cipher.update(packed.subarray(28)), cipher.final()]).toString()));
    return parsed.purpose === purpose && parsed.issuedAt <= now && parsed.expiresAt > now ? parsed : null;
  } catch { return null; }
}
