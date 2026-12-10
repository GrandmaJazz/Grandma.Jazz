import { readerPaperGrain } from './brandPaper';
import { READER_PREVIEW_EDGE } from './readerMemory';
import * as THREE from "three";
import type { GarmentsIssue, GarmentsPageAsset } from "./issues";

export function loadImage(url: string, signal?: AbortSignal): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.fetchPriority = url.includes("natural-paper-") ? "low" : "auto";
    const done = (error?: Error) => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", abort);
      image.onload = image.onerror = null;
      if (error) { image.src = ""; reject(error); } else resolve(image);
    };
    const abort = () => done(new Error("Image request cancelled"));
    const timer = window.setTimeout(() => done(new Error("Page artwork timed out")), 15000);
    image.onload = () => done();
    image.onerror = () => done(new Error("Page artwork could not be loaded"));
    signal?.addEventListener("abort", abort, { once: true });
    if (signal?.aborted) abort(); else image.src = url;
  });
}

let paperGrain: Promise<HTMLImageElement | undefined> | undefined;
export function warmPaperGrain() { return grainImage(); }
function grainImage() {
  return paperGrain ??= loadImage("/garments/paper/natural-paper-v2.webp").catch(() => { paperGrain = undefined; return undefined; });
}

export async function pageTexture(page: GarmentsPageAsset, issue: GarmentsIssue, maxHeight: number, signal?: AbortSignal, imageLoader = loadImage, paper = true) {
  // Decode before allocating the canvas, and never invent extra pixels above
  // the source artwork's native detail (especially during a 4096px zoom).
  const grainOpacity = readerPaperGrain(page, issue, paper);
  const [image, grain] = await Promise.all([
    page.image ? imageLoader(page.image, signal) : undefined,
    grainOpacity ? grainImage() : undefined,
  ]);
  const canvas = document.createElement("canvas");
  const nativeHeight = image ? Math.max(image.height, image.width * issue.height / issue.width) : Infinity;
  canvas.height = Math.max(1, Math.round(Math.min(nativeHeight, maxHeight / Math.max(1, issue.width / issue.height))));
  canvas.width = Math.max(1, Math.round(canvas.height * issue.width / issue.height));
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.fillStyle = page.blank && (page.blankColor || issue.blankColor) === "black" ? "#0a0a0a" : "#f5f1e6";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (image) {
    const img = image;
    // Preserve all artwork, including nonstandard page proportions.
    const scale = Math.min(canvas.width / img.width, canvas.height / img.height);
    ctx.drawImage(img, (canvas.width - img.width * scale) / 2, (canvas.height - img.height * scale) / 2, img.width * scale, img.height * scale);
  } else if (page.fixture) {
    await document.fonts.ready;
    const { number, color, photo } = page.fixture;
    ctx.scale(canvas.width / 1000, canvas.height / 1414);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1000, 1414);
    if (photo) {
      const img = await loadImage(photo, signal);
      const box = number % 2 === 0 ? { x: 0, y: 300, w: 1000, h: 930 } : { x: 76, y: 340, w: 848, h: 740 };
      const scale = Math.max(box.w / img.width, box.h / img.height);
      ctx.save(); ctx.beginPath(); ctx.rect(box.x, box.y, box.w, box.h); ctx.clip();
      ctx.drawImage(img, box.x + (box.w - img.width * scale) / 2, box.y + (box.h - img.height * scale) / 2, img.width * scale, img.height * scale);
      ctx.restore();
    }
    ctx.fillStyle = "#151515";
    ctx.font = '24px "Garments Mono", monospace';
    ctx.fillText("DEVELOPMENT / PAPER STUDY", 76, 74);
    ctx.font = '84px "Garments Display", serif';
    ctx.fillText(page.title, 76, 202, 850);
    ctx.font = '26px "Garments Sans", sans-serif';
    ctx.fillText("Grandma Jazz reference photography", 76, 264);
    ctx.font = '22px "Garments Mono", monospace';
    ctx.fillText("TEST ARTWORK / NOT A PUBLISHED ISSUE", 76, 1305);
    ctx.fillText(String(number).padStart(2, "0"), 864, 1360);
    ctx.lineWidth = 1; ctx.strokeStyle = "#777777";
    ctx.beginPath(); ctx.moveTo(76, 1330); ctx.lineTo(924, 1330); ctx.stroke();
  } else if (!page.blank) {
    throw new Error("Missing page artwork");
  }
  if (grain) {
    ctx.globalCompositeOperation = "soft-light";
    ctx.globalAlpha = grainOpacity;
    ctx.drawImage(grain, 0, 0, canvas.width, canvas.height);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
  }
  if (signal?.aborted) throw new Error("Image request cancelled");
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.userData.ownsPageCanvas = true;
  if (image) image.src = ''; // The canvas now owns the pixels; release the decoded source.
  return texture;
}

// Compressed artwork stays in this reading session, while large GPU textures
// are still released outside the nearby page window. No persistent cache.
export class SessionArtwork {
  private sources = new Map<string, { objectUrl: string; bytes: number }>();
  private pending = new Map<string, Promise<string>>();
  private bytes = 0;
  private disposed = false;
  constructor(private signal: AbortSignal, private limit = 32 * 1024 * 1024) {}
  stats() { return { bytes: this.bytes, sources: this.sources.size, pending: this.pending.size }; }
  async source(url: string): Promise<string> {
    if (this.disposed) throw new Error("Image request cancelled");
    const cached = this.sources.get(url);
    if (cached) { this.sources.delete(url); this.sources.set(url, cached); return cached.objectUrl; }
    const existing = this.pending.get(url); if (existing) return existing;
    const task = (async () => {
      const response = await fetch(url, { signal: this.signal, credentials: "same-origin" });
      if (!response.ok) throw new Error("Page artwork could not be loaded");
      const blob = await response.blob();
      if (this.disposed || this.signal.aborted) throw new Error("Image request cancelled");
      const objectUrl = URL.createObjectURL(blob);
      this.sources.set(url, { objectUrl, bytes: blob.size }); this.bytes += blob.size;
      while (this.bytes > this.limit && this.sources.size > 1) {
        const [key, source] = this.sources.entries().next().value!;
        this.sources.delete(key); this.bytes -= source.bytes; URL.revokeObjectURL(source.objectUrl);
      }
      return objectUrl;
    })();
    this.pending.set(url, task);
    try { return await task; } finally { this.pending.delete(url); }
  }
  dispose() {
    this.disposed = true; this.sources.forEach(source => URL.revokeObjectURL(source.objectUrl));
    this.sources.clear(); this.pending.clear(); this.bytes = 0;
  }
}

export class PageTextures {
  private cache = new Map<number, THREE.Texture>();
  private pending = new Map<string, Promise<THREE.Texture>>();
  private previews = new Set<number>();
  private resolutions = new Map<number, number>();
  private retired = new Set<THREE.Texture>();
  private retained: Set<number> | null = null;
  private abort = new AbortController();
  private artwork = new SessionArtwork(this.abort.signal, 16 * 1024 * 1024);
  private decoding = false;
  private foregroundDecodes: (() => Promise<void>)[] = [];
  private previewDecodes: (() => Promise<void>)[] = [];
  private drainDecodes() {
    if (this.decoding) return;
    const next = this.foregroundDecodes.shift() ?? this.previewDecodes.shift();
    if (!next) return;
    this.decoding = true;
    void next().finally(() => { this.decoding = false; this.drainDecodes(); });
  }
  private decode(load: () => Promise<THREE.Texture>, foreground: boolean) {
    return new Promise<THREE.Texture>((resolve, reject) => {
      (foreground ? this.foregroundDecodes : this.previewDecodes).push(async () => {
        try {
          if (this.abort.signal.aborted) throw new Error("Image request cancelled");
          resolve(await load());
        } catch (error) { reject(error); }
      });
      // Same single decoder/memory budget, but an actual page turn needn't
      // wait for every still-queued shelf/neighbor preview.
      queueMicrotask(() => this.drainDecodes());
    });
  }
  private release(texture: THREE.Texture) {
    texture.dispose();
    if (texture.userData.ownsPageCanvas && texture.image) {
      texture.image.width = texture.image.height = 1;
    }
  }
  constructor(private issue: GarmentsIssue, private pages: GarmentsPageAsset[], private maxHeight: number, private anisotropy: number) {}
  get(index: number) { return this.cache.get(index); }
  ready(index: number) { return this.cache.has(index) && !this.previews.has(index); }
  seed(index: number, preview: THREE.Texture) {
    if (this.cache.has(index)) return;
    const texture = preview.clone(); texture.userData.ownsPageCanvas = false; texture.needsUpdate = true; texture.anisotropy = this.anisotropy;
    this.cache.set(index, texture); this.previews.add(index);
  }
  async ensureAvailable(indices: number[]) {
    await this.ensure(indices.filter(index => !this.cache.has(index)));
  }
  async ensurePreview(indices: number[]) {
    await Promise.all(Array.from(new Set(indices)).filter(index => index >= 0 && index < this.pages.length && !this.cache.has(index)).map(async index => {
      const page = this.pages[index];
      if (!page.thumbnail) return;
      const key = `${index}:preview`;
      let request = this.pending.get(key);
      if (!request) {
        request = this.decode(() => pageTexture({ ...page, image: page.thumbnail }, this.issue, Math.min(READER_PREVIEW_EDGE, this.maxHeight), this.abort.signal,
          async url => loadImage(await this.artwork.source(url), this.abort.signal)), false);
        this.pending.set(key, request);
      }
      let texture: THREE.Texture;
      try { texture = await request; } finally { this.pending.delete(key); }
      if (this.cache.get(index) === texture) return;
      if (this.abort.signal.aborted || this.cache.has(index) || (this.retained && !this.retained.has(index))) { this.release(texture); return; }
      texture.anisotropy = this.anisotropy; this.cache.set(index, texture); this.previews.add(index);
    }));
  }
  sizes() { return Array.from(this.cache).map(([index, texture]) => ({ index, width: texture.image.width, height: texture.image.height })); }
  memory() { return { pages: this.cache.size, retired: this.retired.size, rgbaBytes: Array.from(new Set([...Array.from(this.cache.values()), ...Array.from(this.retired)])).reduce((sum, texture) => sum + texture.image.width * texture.image.height * 4, 0), encodedBytes: this.artwork.stats().bytes, pending: this.pending.size }; }
  // A material can still display the old preview until the renderer installs
  // its replacement. Disposing sooner lets WebGL upload that dead preview again.
  releaseRetired() { this.retired.forEach(texture => this.release(texture)); this.retired.clear(); }
  async ensure(indices: number[], resolution = this.maxHeight) {
    const settled = await Promise.allSettled(Array.from(new Set(indices)).filter(i => i >= 0 && i < this.pages.length).map(async i => {
      const current = this.cache.get(i);
      if (current && !this.previews.has(i) && (Math.max(current.image.width, current.image.height) >= resolution || (this.resolutions.get(i) ?? 0) >= resolution)) return;
      const key = `${i}:${resolution}`;
      let promise = this.pending.get(key);
      if (!promise) {
        promise = this.decode(() => pageTexture(this.pages[i], this.issue, resolution, this.abort.signal, async url => loadImage(await this.artwork.source(url), this.abort.signal)), true);
        this.pending.set(key, promise);
      }
      try {
        const texture = await promise;
        texture.anisotropy = this.anisotropy;
        return { i, texture };
      } finally { this.pending.delete(key); }
    }));
    const failure = settled.find(result => result.status === "rejected");
    if (failure?.status === "rejected") {
      for (const result of settled) if (result.status === "fulfilled" && result.value && this.cache.get(result.value.i) !== result.value.texture) this.release(result.value.texture);
      throw failure.reason;
    }
    const results = settled.flatMap(result => result.status === "fulfilled" ? [result.value] : []);
    for (const result of results) {
      if (!result) continue;
      const old = this.cache.get(result.i);
      if (old === result.texture) continue;
      if (this.abort.signal.aborted || (this.retained && !this.retained.has(result.i)) || (old && !this.previews.has(result.i) && Math.max(old.image.width, old.image.height) >= resolution)) { this.release(result.texture); continue; }
      this.cache.set(result.i, result.texture); this.previews.delete(result.i); this.resolutions.set(result.i, resolution); if (old) this.retired.add(old);
    }
  }
  retain(indices: number[], highDetailIndices: number[] = indices) {
    const keep = new Set(indices);
    this.retained = keep;
    const highDetail = new Set(highDetailIndices);
    this.cache.forEach((texture, index) => { if (!keep.has(index) || (!highDetail.has(index) && Math.max(texture.image.width, texture.image.height) > Math.min(READER_PREVIEW_EDGE, this.maxHeight))) { this.release(texture); this.cache.delete(index); this.previews.delete(index); this.resolutions.delete(index); } });
  }
  dispose() { this.abort.abort(); this.artwork.dispose(); this.cache.forEach(t => this.release(t)); this.cache.clear(); this.previews.clear(); this.resolutions.clear(); this.releaseRetired(); }
}
