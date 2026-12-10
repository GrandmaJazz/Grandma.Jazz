import { randomUUID, createHash, randomBytes } from "node:crypto";
import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { FAMILY_TITLES, type FamilyTitle } from "../shared/family-original/familyTitles";
import { rateLimit, requireSameOrigin } from "./events/security";

const COOKIE = "gj_family_brick";
const PATH = "/api/members/access";
const TOKEN = /^[A-Za-z0-9_-]{43}$/;
const LINK_MINUTES = 15, SHORT_MINUTES = 30, REMEMBER_MINUTES = 30 * 24 * 60;
const emailSchema = z.string().trim().max(160).regex(/^[^\s<>@,;]+@[^\s<>@,;]+\.[^\s<>@,;]+$/).transform(x => x.toLowerCase());
const proofSchema = z.object({ token: z.string().regex(TOKEN), remember: z.boolean().default(false) }).strict();
const titleSchema = z.object({ title: z.enum(FAMILY_TITLES), expectedTitle: z.string().min(1).max(100) }).strict();
export type FamilyBrickIdentity = { id: string; title: string; name: string };
export type FamilyTitleOutcome =
  | { kind: "saved"; member: FamilyBrickIdentity }
  | { kind: "expired" | "taken" | "changed" };
export type FamilyAccessRepository = {
  issue(email: string, tokenHash: string, expiryMinutes: number): Promise<boolean>;
  exchange(tokenHash: string, sessionHash: string, expiryMinutes: number): Promise<FamilyBrickIdentity | null>;
  current(sessionHash: string): Promise<FamilyBrickIdentity | null>;
  changeTitle(sessionHash: string, title: FamilyTitle, expectedTitle: string): Promise<FamilyTitleOutcome>;
  signOut(sessionHash: string): Promise<void>;
};
type AccessDependencies = {
  repository: FamilyAccessRepository;
  enabled(): boolean;
  send(input: { id: string; recipient: string; subject: string; html: string; text_body: string }): Promise<unknown>;
  wait?: (work: Promise<unknown>) => void;
};
const failure = "Couldn't open your brick. Please try again.";
const expired = "This link or session has expired. Request a fresh link to your brick.";
const hash = (token: string) => createHash("sha256").update(token).digest("hex");
const randomToken = () => randomBytes(32).toString("base64url");
const cookieOptions = { path: PATH, httpOnly: true, sameSite: "strict" as const, secure: true };
export const readFamilyBrickSessionHash = (req: Request) => {
  const token = (req.headers.cookie || "").split(/;\s*/).find(value => value.startsWith(COOKIE + "="))?.slice(COOKIE.length + 1);
  return token && TOKEN.test(token) ? hash(token) : null;
};
const safeMember = ({ id, title, name }: FamilyBrickIdentity) => ({ id, title, name });

export function familyMemberAccessRouter(dependencies: AccessDependencies) {
  const router = Router();
  let pending = 0;
  const { repository } = dependencies;
  router.use((_req, res, next) => { res.set("Cache-Control", "no-store"); next(); });
  router.use((req, res, next) => {
    // The public Next.js rewrite may pass the platform origin as Host.
    if (req.headers.origin === "https://www.grandmajazz.com") return next();
    return requireSameOrigin(req, res, next);
  });
  router.get("/session", rateLimit("family-brick-session", 30, 1), async (req, res) => {
    const session = readFamilyBrickSessionHash(req);
    if (!dependencies.enabled() || !session) { res.json({ enabled: dependencies.enabled(), member: null }); return; }
    try {
      const member = await repository.current(session);
      if (!member) res.clearCookie(COOKIE, cookieOptions);
      res.json({ enabled: true, member: member ? safeMember(member) : null });
    } catch { res.status(503).json({ error: failure }); }
  });

  router.post("/request", rateLimit("family-brick-link", 5, 1 / 30), (req, res) => {
    if (!dependencies.enabled()) { res.status(503).json({ error: "Brick links are unavailable right now. Please try again later." }); return; }
    const email = emailSchema.safeParse(req.body?.email);
    if (!email.success) { res.status(400).json({ error: "Enter the email you used to join the Family." }); return; }
    if (pending >= 20) { res.status(429).json({ error: "Please wait a moment and try again." }); return; }
    // Identical response and latency for known, unknown and ambiguous addresses.
    // Do not run this on a serverless HTTP function; the platform is long-lived.
    pending++;
    res.status(202).json({ accepted: true });
    const work = (async () => {
      const token = randomToken();
      if (!await repository.issue(email.data, hash(token), LINK_MINUTES)) return;
      const url = "https://www.grandmajazz.com/family/#brick-access=" + token;
      await dependencies.send({
        id: randomUUID(), recipient: email.data, subject: "Open your Grandma Jazz Family brick",
        text_body: "Open your brick: " + url + "\n\nThis one-time link expires in 15 minutes. If you didn’t request it, you can ignore this email.",
        html: '<p><a href="' + url + '">Open your Family brick</a></p><p>This one-time link expires in 15 minutes. If you didn’t request it, you can ignore this email.</p>',
      });
    })().catch(() => { console.warn("[Family] An access link could not be issued."); }).finally(() => { pending--; });
    dependencies.wait?.(work);
  });

  router.post("/verify", rateLimit("family-brick-verify", 10, 1 / 10), async (req, res) => {
    if (!dependencies.enabled()) { res.status(503).json({ error: failure }); return; }
    const parsed = proofSchema.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: expired }); return; }
    const session = randomToken();
    const minutes = parsed.data.remember ? REMEMBER_MINUTES : SHORT_MINUTES;
    try {
      const member = await repository.exchange(hash(parsed.data.token), hash(session), minutes);
      if (!member) { res.status(401).json({ error: expired }); return; }
      res.cookie(COOKIE, session, parsed.data.remember ? { ...cookieOptions, maxAge: minutes * 60_000 } : cookieOptions);
      res.json({ member: safeMember(member) });
    } catch { res.status(503).json({ error: failure }); }
  });

  function noSession(res: Response) {
    res.clearCookie(COOKIE, cookieOptions);
    res.status(401).json({ code: "family_session_expired", error: expired });
  }
  router.post("/title", rateLimit("family-brick-title", 10, 1 / 10), async (req, res) => {
    if (!dependencies.enabled()) { res.status(503).json({ error: failure }); return; }
    const session = readFamilyBrickSessionHash(req), parsed = titleSchema.safeParse(req.body);
    if (!session) { noSession(res); return; }
    if (!parsed.success) { res.status(400).json({ error: "Choose a Family title." }); return; }
    try {
      const result = await repository.changeTitle(session, parsed.data.title, parsed.data.expectedTitle);
      if (result.kind === "saved") res.json({ member: safeMember(result.member) });
      else if (result.kind === "expired") noSession(res);
      else if (result.kind === "taken") res.status(409).json({ code: "family_name_taken", error: "That Family name is already on the Wall. Try another title." });
      else res.status(409).json({ code: "family_title_changed", error: "Your title changed in another session. Reopen your brick before trying again." });
    } catch { res.status(503).json({ error: "Couldn’t save your title. Please try again." }); }
  });

  router.post("/sign-out", rateLimit("family-brick-sign-out", 15, 1 / 10), async (req, res) => {
    const session = readFamilyBrickSessionHash(req);
    try {
      if (session) await repository.signOut(session);
      res.clearCookie(COOKIE, cookieOptions);
      res.json({ ok: true });
    } catch { res.status(503).json({ error: "Couldn’t sign you out. Please try again." }); }
  });
  return router;
}
