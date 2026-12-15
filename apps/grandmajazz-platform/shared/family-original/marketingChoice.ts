import { z } from "zod";

// Keep the exact versioned copy with the recorded choice.
export const FAMILY_MARKETING_VERSION = "family-updates-2026-10-19";
export const FAMILY_MARKETING_COPY = "Keep me in the loop with Grandma Jazz emails about music, café news, events and the shop. I can unsubscribe any time.";
export const FAMILY_WELCOME_CONSENT_VERSION = "family-email-invitation-2026-12-06";
export const FAMILY_WELCOME_CONSENT_COPY = "Yes, Grandma — email me exclusive merchandise discounts, first looks at YouTube releases, early invitations to events, and occasional requests for feedback, including honest Google reviews. I can unsubscribe at any time.";
export const FAMILY_SIGNUP_EMAIL_VERSION = "family-signup-email-2026-12-15";
export const FAMILY_SIGNUP_EMAIL_LABEL = "Grandma Jazz can send me emails.";
export const FAMILY_SIGNUP_EMAIL_DETAIL = "Occasional news, new videos and requests for honest feedback, including Google reviews. Unsubscribe any time.";
export const FAMILY_SIGNUP_EMAIL_COPY = FAMILY_SIGNUP_EMAIL_LABEL + " " + FAMILY_SIGNUP_EMAIL_DETAIL;
export const FAMILY_MARKETING_COPIES = {
  [FAMILY_SIGNUP_EMAIL_VERSION]: FAMILY_SIGNUP_EMAIL_COPY,
  [FAMILY_WELCOME_CONSENT_VERSION]: FAMILY_WELCOME_CONSENT_COPY,
  "family-updates-2026-10-19": "Keep me in the loop with Grandma Jazz emails about music, café news, events and the shop. I can unsubscribe any time.",
  "family-updates-2026-10-20": "Email me my personal welcome, then occasional Grandma Jazz updates about music, café news, events and the shop. I can unsubscribe any time.",
  "family-join-email-2026-10-22": "“Join & email my brick” requests your personal welcome, then occasional Grandma Jazz emails about music, café news, events and the shop. Unsubscribe any time.",
} as const;
const copyVersionSchema = z.enum([FAMILY_SIGNUP_EMAIL_VERSION, FAMILY_WELCOME_CONSENT_VERSION, "family-updates-2026-10-19", "family-updates-2026-10-20", "family-join-email-2026-10-22"]);
export const familyMarketingChoiceSchema = z.object({
  marketingConsent: z.boolean().optional(),
  marketingConsentVersion: copyVersionSchema.optional(),
}).superRefine((value, context) => {
  if (value.marketingConsentVersion === FAMILY_SIGNUP_EMAIL_VERSION && typeof value.marketingConsent !== "boolean") {
    context.addIssue({ code: z.ZodIssueCode.custom, message: "A signup choice is required.", path: ["marketingConsent"] });
  }
  if (value.marketingConsent === true && !value.marketingConsentVersion) {
    context.addIssue({ code: z.ZodIssueCode.custom, message: "Please review the email updates choice.", path: ["marketingConsentVersion"] });
  }
});
export type FamilyMarketingChoice = z.infer<typeof familyMarketingChoiceSchema>;
export type RecordedMarketingPermission = { consented: boolean; copyVersion: string; recordedAt: string | Date };
export function familyMarketingCopy(version: string): string | null {
  return Object.hasOwn(FAMILY_MARKETING_COPIES, version)
    ? FAMILY_MARKETING_COPIES[version as keyof typeof FAMILY_MARKETING_COPIES]
    : null;
}
export function hasRecordedMarketingPermission(value: RecordedMarketingPermission | null | undefined): boolean {
  return value?.consented === true && familyMarketingCopy(value.copyVersion) !== null &&
    Number.isFinite(new Date(value.recordedAt).getTime());
}
