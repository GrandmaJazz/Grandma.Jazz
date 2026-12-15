import { emailOnlyFamilyBookingEnabled, makeFamilyBookingLink } from "./events/familyBookingLink";
import { familyWelcomeEnabled } from "./familyWelcome";
import { Router } from "express";
import { z } from "zod";
import { insertFamilyMemberSchema, type FamilyMember, type InsertFamilyMember } from "../shared/schema";
import {
  FAMILY_SIGNUP_EMAIL_VERSION, familyMarketingChoiceSchema, hasRecordedMarketingPermission,
  type FamilyMarketingChoice, type RecordedMarketingPermission,
} from "../shared/family-original/marketingChoice";
import { FAMILY_DISPLAY_NAME_TAKEN, FamilyDisplayNameTakenError } from "./familyDisplayNameUniqueness";
import type { AdmissionResult } from "./mailchimpAdmission";
import type { FamilySignupEmailSource } from "../shared/family-original/cafeSignup";

export type FamilySignupStore = {
  findMemberByEmail(email: string): Promise<FamilyMember | null>;
  createMember(member: InsertFamilyMember, options?: { includeWelcomeInvitation: false }): Promise<FamilyMember>;
};

type SignupDependencies = {
  storage: {
    findMemberByEmail(email: string): Promise<FamilyMember | null>;
    createMember(member: InsertFamilyMember): Promise<FamilyMember>;
    updateMailchimpStatus(memberId: string, added: boolean): Promise<void>;
  };
  withMemberEmailLock<T>(email: string, work: (members: FamilySignupStore) => Promise<T>): Promise<T>;
  recordChoice(memberId: string, choice: FamilyMarketingChoice): Promise<RecordedMarketingPermission | null>;
  admitSubscriber(email: string, title: string, name: string, permission: RecordedMarketingPermission, source?: FamilySignupEmailSource): Promise<AdmissionResult>;
  signupEmailSource?(key: unknown): FamilySignupEmailSource | null;
  welcomeEnabled(): boolean;
};

const memberSchema = insertFamilyMemberSchema.extend({ email: z.string().trim().email().transform(email => email.toLowerCase()) });
const emailSchema = z.string().trim().email().transform(email => email.toLowerCase());

export function familySignupRouter(dependencies: SignupDependencies) {
  const app = Router();

  // Legacy clients may still call this during rollout. Give the same reply for
  // every valid address; proving inbox ownership happens in the returning flow.
  app.post("/api/members/check-email", (req, res) => {
    res.set("Cache-Control", "private, no-store");
    if (!emailSchema.safeParse(req.body?.email).success) {
      res.status(400).json({ error: "A valid email is required" }); return;
    }
    res.json({ ok: true });
  });

  app.post("/api/members", async (req, res) => {
    const validation = memberSchema.safeParse(req.body);
    const choice = familyMarketingChoiceSchema.safeParse(req.body);
    if (!validation.success) { res.status(400).json({ error: validation.error.message }); return; }
    if (!choice.success) { res.status(400).json({ error: "Please review the email updates choice." }); return; }
    const oneStepChoice = choice.data.marketingConsentVersion === FAMILY_SIGNUP_EMAIL_VERSION;
    try {
      // Also protect clients that skip the lookup or retry the POST. Existing
      // Family records keep their original identity and recorded choice.
      const selection = await dependencies.withMemberEmailLock(validation.data.email, async members => {
        const existing = await members.findMemberByEmail(validation.data.email);
        return existing
          ? { member: existing, created: false }
          : { member: oneStepChoice
              ? await members.createMember(validation.data, { includeWelcomeInvitation: false })
              : await members.createMember(validation.data), created: true };
      });
      const member = selection.member;
      if (!selection.created) {
        res.set("Cache-Control", "no-store");
        res.status(409).json({ code: "family_return_required", error: "Already part of the Family? Open your existing brick to continue." });
        return;
      }

      // Only the request that created the member may record its actual choice
      // and attempt admission. Provider calls never run inside the email lock.
      let permission: RecordedMarketingPermission | null = null;
      try { permission = await dependencies.recordChoice(member.id, choice.data); }
      catch { console.warn("[Family] Email updates held: permission evidence could not be saved."); }

      let emailQueued = familyWelcomeEnabled();
      let mailchimpAdded = false;
      if (permission && hasRecordedMarketingPermission(permission)) {
        const args = [validation.data.email, member.title, member.name, permission] as const;
        const source = oneStepChoice ? dependencies.signupEmailSource?.(req.body?.cafeSignupKey) : null;
        // Only the new, verified routing can admit the new cohort. Old
        // clients and queued legacy emails keep their existing behavior.
        const admission = oneStepChoice
          ? (source && await dependencies.admitSubscriber(...args, source))
          : await dependencies.admitSubscriber(...args);
        if (admission?.success) {
          mailchimpAdded = true;
          await dependencies.storage.updateMailchimpStatus(member.id, true);
          if (!oneStepChoice) emailQueued = emailQueued || (admission.created && dependencies.welcomeEnabled());
        }
      }


      // Membership and the new transactional welcome are independent of optional marketing.
      res.set("Cache-Control", "no-store");
      const now = Date.now();
      const eventSlug = typeof req.body?.eventBookingSlug === "string" && /^[a-z0-9][a-z0-9-]{0,79}$/.test(req.body.eventBookingSlug)
        ? req.body.eventBookingSlug : null;
      const eventBookingProof = emailOnlyFamilyBookingEnabled() && eventSlug
        ? makeFamilyBookingLink({ purpose:"new-member", memberId:member.id, email:validation.data.email,
          eventId:eventSlug, ageConfirmed:false, issuedAt:now, expiresAt:now + 15 * 60_000 }) : undefined;
      res.status(201).json({ ...member, mailchimpAdded, emailSent: false, emailQueued, eventBookingProof });
    } catch (error) {
      res.set("Cache-Control", "private, no-store");
      if (error instanceof FamilyDisplayNameTakenError) {
        res.status(409).json({ code: FAMILY_DISPLAY_NAME_TAKEN, error: error.message });
        return;
      }
      res.status(500).json({ error: "Failed to create member" });
    }
  });
  return app;
}
