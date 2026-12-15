export const FAMILY_CAFE_FRAGMENT = "cafe-family";
export const FAMILY_EMAIL_UPDATES_TAG = "family-email-updates";
export const FAMILY_CAFE_REVIEW_TAG = "family-cafe-google-review-v1";
export type FamilySignupEmailSource = "online" | "cafe";

export function isFamilyCafeKey(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{43}$/.test(value);
}
