import { Router } from "express";
import { pool } from "./db";
import { storage } from "./storage";
import { addSubscriberToList } from "./mailchimp";
import { rateLimit } from "./events/security";
import { familyWelcomeEnabled, familySignupEmailChoiceEnabled, invitationHash, FAMILY_WELCOME_CONSENT_COPY, FAMILY_WELCOME_CONSENT_VERSION } from "./familyWelcome";

import { FAMILY_SIGNUP_EMAIL_VERSION } from "../shared/family-original/marketingChoice";

export function familyWelcomeInvitationRouter() {
  const router = Router();
  router.get("/welcome-mode", (_req,res) => {
    res.set("Cache-Control","no-store");
    res.json({ invitation: familyWelcomeEnabled(), ...(familySignupEmailChoiceEnabled() ? { signupEmailChoice: FAMILY_SIGNUP_EMAIL_VERSION } : {}) });
  });
  router.post("/email-permission",rateLimit("family-email-invitation",10,1/10),async (req,res) => {
    res.set("Cache-Control","no-store");
    if (req.headers.origin !== "https://www.grandmajazz.com") { res.status(403).json({error:"Please open the invitation on Grandma Jazz."}); return; }
    if (!familyWelcomeEnabled()) { res.status(503).json({error:"Email preferences are temporarily unavailable."}); return; }
    const token=req.body?.token;
    if (req.body?.confirmed !== true || typeof token !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(token)) { res.status(400).json({error:"Please confirm using your private invitation."}); return; }
    const client = await pool.connect();
    let member: {id:string; title:string; name:string; email:string} | undefined;
    let recordedAt: Date | undefined;
    try {
      await client.query("BEGIN");
      const r=await client.query(`SELECT f.id,f.title,f.name,f.email FROM family_email_invitations i JOIN family_members f ON f.id=i.member_id
        WHERE i.token_hash=$1 AND i.expires_at>now() AND i.confirmed_at IS NULL
        AND NOT EXISTS (SELECT 1 FROM family_member_moderation x WHERE x.member_id=f.id) FOR UPDATE OF i`,[invitationHash(token)]);
      member=r.rows[0];
      if (!member) { await client.query("ROLLBACK"); res.status(410).json({error:"This invitation is no longer available."}); return; }
      await client.query(`UPDATE family_email_invitations SET confirmed_at=now(),previous_permission=(SELECT to_jsonb(p) FROM family_marketing_permissions p WHERE p.member_id=$1) WHERE member_id=$1`,[member.id]);
      const choice=await client.query(`INSERT INTO family_marketing_permissions(member_id,consented,copy_version,copy_text,recorded_at)
        VALUES($1,true,$2,$3,now()) ON CONFLICT(member_id) DO UPDATE SET consented=true,copy_version=EXCLUDED.copy_version,copy_text=EXCLUDED.copy_text,recorded_at=EXCLUDED.recorded_at RETURNING recorded_at`,[member.id,FAMILY_WELCOME_CONSENT_VERSION,FAMILY_WELCOME_CONSENT_COPY]);
      recordedAt=choice.rows[0].recorded_at;
      await client.query("COMMIT");
    } catch { await client.query("ROLLBACK").catch(()=>{}); res.status(503).json({error:"We couldn't save your choice. Please try again."}); return; }
    finally {client.release();}
    try {
      const email = member!.email.includes("@") ? member!.email : Buffer.from(member!.email,"base64").toString("utf8");
      const result=await addSubscriberToList(email,member!.title,member!.name,{consented:true,copyVersion:FAMILY_WELCOME_CONSENT_VERSION,recordedAt:recordedAt!});
      if(result.success) await storage.updateMailchimpStatus(member!.id,true);
      res.json({recorded:true,enrolled:result.success});
    } catch { res.json({recorded:true,enrolled:false}); }
  });
  return router;
}
