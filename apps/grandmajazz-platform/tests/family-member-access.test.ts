import express from "express";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createHash } from "node:crypto";
import { familyMemberAccessRouter, type FamilyAccessRepository, type FamilyBrickIdentity, type FamilyTitleOutcome } from "../server/familyMemberAccess";
import { resetRateLimits } from "../server/events/security";

const MEMBER = {id:"member-1", title:"Grandma", name:"Ari"};
const HASH = (token: string) => createHash("sha256").update(token).digest("hex");
function fixture(enabled = true) {
  const links = new Set<string>(), sessions = new Set<string>();
  const repository: FamilyAccessRepository = {
    issue: vi.fn(async (email, hash) => { if (email !== "fixture@example.invalid") return false; links.add(hash); return true; }),
    exchange: vi.fn(async (tokenHash, sessionHash) => {
      if (!links.delete(tokenHash)) return null;
      sessions.add(sessionHash);
      return { ...MEMBER, email: "DO NOT LEAK" } as FamilyBrickIdentity;
    }),
    current: vi.fn(async hash => sessions.has(hash) ? MEMBER : null),
    changeTitle: vi.fn(async (hash, title, expectedTitle): Promise<FamilyTitleOutcome> => {
      if (!sessions.has(hash)) return {kind:"expired"};
      if (title === "Sister") return {kind:"taken"};
      if (expectedTitle !== MEMBER.title) return {kind:"changed"};
      return {kind:"saved", member:{...MEMBER,title}};
    }),
    signOut: vi.fn(async hash => {sessions.delete(hash);}),
  };
  const work: Promise<unknown>[] = [];
  const send = vi.fn(async (_input: {id:string;recipient:string;subject:string;html:string;text_body:string}) => {});
  const app = express();
  app.use(express.json(), familyMemberAccessRouter({repository, enabled: () => enabled, send, wait: x => work.push(x)}));
  return {app, work, repository, send};
}

beforeEach(resetRateLimits);
describe("returning Family brick access", () => {
  it("responds alike for unknown and matching email, and never discloses a member before confirmation", async () => {
    const { app, send, work, repository } = fixture();
    const known = await request(app).post("/request").send({email:" Fixture@Example.invalid "});
    const unknown = await request(app).post("/request").send({email:"unknown@example.invalid"});
    expect(known.status).toBe(202);
    expect(unknown.status).toBe(known.status);
    expect(known.body).toEqual(unknown.body);
    expect(known.body).toEqual({ accepted: true });
    expect(known.headers["cache-control"]).toBe("no-store");
    await Promise.all(work);
    expect(send).toHaveBeenCalledTimes(1);
    expect(repository.issue).toHaveBeenCalledWith("fixture@example.invalid", expect.stringMatching(/^[a-f0-9]{64}$/), 15);
    expect((await request(app).get("/session")).body).toEqual({enabled:true, member:null});
  });

  it("accepts a single verification, returns only alias fields, and uses a secure scoped session", async () => {
    const {app, work, send, repository} = fixture();
    await request(app).post("/request").send({email:"fixture@example.invalid"});
    await Promise.all(work);
    const token = send.mock.calls[0][0].text_body.match(/#brick-access=([A-Za-z0-9_-]{43})/)![1];
    const check = () => request(app).post("/verify").send({token, remember:true});
    const [one, other] = await Promise.all([check(), check()]);
    const winner = one.status === 200 ? one : other;
    const loser = one.status === 200 ? other : one;
    expect(winner.status).toBe(200);
    expect(loser.status).toBe(401);
    expect(winner.body).toEqual({member:MEMBER});
    const cookie = (winner.headers["set-cookie"] as unknown as string[])[0];
    expect(cookie).toMatch(/Path=\/api\/members\/access.*HttpOnly.*Secure.*SameSite=Strict/);
    const [nameValue] = cookie.split(";");
    const stored = HASH(nameValue.split("=")[1]);
    expect(repository.exchange).toHaveBeenCalledWith(HASH(token), stored, 43200);
    expect((await request(app).get("/session").set("Cookie",nameValue)).body).toEqual({enabled:true, member:MEMBER});

    const denied = await request(app).post("/title").set("Origin","https://not-grandmajazz.invalid").set("Cookie",nameValue)
      .send({title:"Auntie",expectedTitle:"Grandma"});
    expect(denied.status).toBe(403);
    const arbitraryMember = await request(app).post("/title").set("Cookie",nameValue).send({title:"Auntie",expectedTitle:"Grandma",id:"someone-else"});
    expect(arbitraryMember.status).toBe(400);
    expect(repository.changeTitle).not.toHaveBeenCalled();
    const taken = await request(app).post("/title").set("Cookie",nameValue).send({title:"Sister",expectedTitle:"Grandma"});
    expect(taken.body.code).toBe("family_name_taken");
    const stale = await request(app).post("/title").set("Cookie",nameValue).send({title:"Auntie",expectedTitle:"Brother"});
    expect(stale.body.code).toBe("family_title_changed");
    const changed = await request(app).post("/title").set("Cookie",nameValue).send({title:"Auntie",expectedTitle:"Grandma"});
    expect(changed.body).toEqual({member:{...MEMBER,title:"Auntie"}});
    expect(repository.changeTitle).toHaveBeenLastCalledWith(stored,"Auntie","Grandma");

    const out = await request(app).post("/sign-out").set("Cookie",nameValue).send({});
    expect(out.status).toBe(200);
    expect((await request(app).get("/session").set("Cookie",nameValue)).body.member).toBeNull();
  });

  it("fail closes without access, proof or feature configuration", async () => {
    const active = fixture();
    const bare = await request(active.app).post("/title").send({title:"Brother",expectedTitle:"Grandma"});
    expect(bare.status).toBe(401);
    expect(bare.body.code).toBe("family_session_expired");
    expect(active.repository.changeTitle).not.toHaveBeenCalled();
    expect(active.send).not.toHaveBeenCalled();
    expect((await request(active.app).post("/verify").send({token:"bad"})).status).toBe(400);
    const inactive = fixture(false);
    expect((await request(inactive.app).get("/session")).body).toEqual({enabled:false,member:null});
    expect((await request(inactive.app).post("/request").send({email:"fixture@example.invalid"})).status).toBe(503);
    expect(inactive.send).not.toHaveBeenCalled();
  });
});
