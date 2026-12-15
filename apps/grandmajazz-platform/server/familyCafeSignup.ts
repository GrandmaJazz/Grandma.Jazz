import { timingSafeEqual } from "node:crypto";
import { isFamilyCafeKey, type FamilySignupEmailSource } from "../shared/family-original/cafeSignup";
import { familySignupEmailChoiceEnabled } from "./familyWelcome";

export function familySignupEmailSource(value: unknown): FamilySignupEmailSource | null {
  // Keep admissions off until the isolated journey has been tested separately.
  if (!familySignupEmailChoiceEnabled() || process.env.FAMILY_SIGNUP_EMAIL_AUDIENCE_READY !== "true") return null;
  const expected = process.env.FAMILY_CAFE_SIGNUP_KEY;
  if (!isFamilyCafeKey(expected) || !isFamilyCafeKey(value)) return "online";
  // This marks the café QR as a source; it is not a membership or access credential.
  return timingSafeEqual(Buffer.from(expected), Buffer.from(value)) ? "cafe" : "online";
}
