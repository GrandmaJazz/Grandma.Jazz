import { describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { GRANDMA_JAZZ_BADGE_PNG, GRANDMA_JAZZ_BADGE_WEBP } from "../../../shared/site/brandBadge";

describe("approved Grandma Jazz wordmark", () => {
  const root = path.resolve(import.meta.dirname, "../../..");
  const app = path.resolve(import.meta.dirname, "..");
  const art = path.join(root, "public", GRANDMA_JAZZ_BADGE_PNG);
  const wallet = path.join(app, "server/events/wallet/apple-assets");

  it("uses the published heavier variant in ticket and host mail, and preserves aliases without the light asset", async () => {
    expect(GRANDMA_JAZZ_BADGE_PNG).toContain("Logo-Heavier");
    expect(GRANDMA_JAZZ_BADGE_WEBP).toContain("Logo-Heavier");
    for (const file of ["emails.ts", "quizHostNotifications.ts"]) {
      const text = await readFile(path.join(app, "server/events", file), "utf8");
      expect(text).toContain("GRANDMA_JAZZ_BADGE_PNG");
      expect(text).not.toContain("/events/assets/logo.png");
    }
    const aliases = await readFile(path.join(app, "server/events/index.ts"), "utf8");
    expect(aliases).toContain("eventsConfig.publicUrl + GRANDMA_JAZZ_BADGE_PNG");
    const editor = await readFile(path.join(app, "client/src/garments/GarmentsManage.tsx"), "utf8");
    expect(editor).toContain("GRANDMA_JAZZ_BADGE_WEBP");
    expect(editor).not.toContain("/garments/brand/grandma-jazz.webp");
  });

  it("derives the server's wide pass assets from the heavier master without changing dimensions", async () => {
    for (const [name, width, height] of [["logo.png",138,45],["logo@2x.png",276,90],["logo-web.png",399,130],["logo-google.png",1280,400]] as const) {
      const current = sharp(path.join(wallet,name));
      expect(await current.metadata()).toMatchObject({width,height,format:"png"});
      const expected = name==="logo-google.png"
        ? sharp(art).resize(width,height,{fit:"contain",background:{r:0,g:0,b:0,alpha:0}})
        : sharp(art).resize({height});
      // Allow minor libvips rounding differences across OS/builds, not a lighter wordmark.
      const [actual,wanted] = await Promise.all([current.raw().toBuffer(),expected.raw().toBuffer()]);
      expect(actual.length).toBe(wanted.length);
      let mean = 0;
      for (let i=0;i<actual.length;i++) mean += Math.abs(actual[i]-wanted[i]);
      expect(mean / actual.length).toBeLessThan(0.8);
    }
  });
});
