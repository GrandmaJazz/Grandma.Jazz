/**
 * Renders the Apple Wallet pass assets (icon, logo @1x/@2x) in the Grandma
 * Jazz brick style. Square monograms are separate from the approved heavier
 * wide badge. Output: server/events/wallet/apple-assets/
 *
 * Run once (and re-run only if the brand changes):
 *   npx tsx script/generate-wallet-assets.ts
 */
import { createCanvas, registerFont, type CanvasRenderingContext2D } from "canvas";
import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";

const OUT = path.resolve("server/events/wallet/apple-assets");

function ensureFont(): string {
  const family = "GrandmaSans";
  const candidates = [
    process.env.GRANDMA_FONT_PATH,
    path.resolve(process.cwd(), "server/fonts/Galvji-Light.ttf"),
  ].filter(Boolean) as string[];
  for (const p of candidates) {
    if (existsSync(p)) {
      registerFont(p, { family, weight: "100" });
      return family;
    }
  }
  console.warn("[wallet-assets] Galvji font not found; falling back to sans-serif");
  return "sans-serif";
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** icon: square, black tile with white "GJ" monogram (Apple crops it round in some UIs). */
function renderIcon(size: number): Buffer {
  const family = ensureFont();
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, size, size);
  const inset = Math.round(size * 0.08);
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.lineWidth = Math.max(2, Math.round(size * 0.055));
  roundRect(ctx, inset, inset, size - inset * 2, size - inset * 2, Math.round(size * 0.17));
  ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.font = `100 ${Math.round(size * 0.42)}px ${family}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("GJ", size / 2, size / 2 + size * 0.02);
  return canvas.toBuffer("image/png");
}

/** Google's circular mask needs a square logo with generous safe margins. */
function renderGoogleLogo(): Buffer {
  const size = 800;
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = "#fff";
  ctx.font = `100 300px ${ensureFont()}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("GJ", size / 2, size / 2, size * 0.7);
  return canvas.toBuffer("image/png");
}

const master = path.resolve(process.cwd(), "../../public/images/Grandma-Jazz-Logo-Heavier.png");
if (!existsSync(master)) throw new Error("Approved heavier brand badge is missing");
mkdirSync(OUT, { recursive: true });
writeFileSync(path.join(OUT, "icon.png"), renderIcon(29));
writeFileSync(path.join(OUT, "icon@2x.png"), renderIcon(58));
writeFileSync(path.join(OUT, "icon@3x.png"), renderIcon(87));
writeFileSync(path.join(OUT, "logo-google-square.png"), renderGoogleLogo());
// Derive every wide logo from the approved site master. Never redraw
// a lighter substitute if it is missing.
async function deriveLogos() {
  const sharp = (await import("sharp")).default;
  // Preserve the entire badge. Use transparent padding for the wide Google size.
  await sharp(master).resize({ height: 45 }).png().toFile(path.join(OUT, "logo.png"));
  await sharp(master).resize({ height: 90 }).png().toFile(path.join(OUT, "logo@2x.png"));
  await sharp(master).resize({ height: 130 }).png().toFile(path.join(OUT, "logo-web.png"));
  await sharp(master).resize(1280, 400, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png().toFile(path.join(OUT, "logo-google.png"));
}
await deriveLogos();
console.log(`[wallet-assets] wrote icon/logo assets to ${OUT}`);
