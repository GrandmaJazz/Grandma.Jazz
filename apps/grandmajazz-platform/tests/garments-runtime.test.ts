import { paperForIssue } from "../client/src/garments/brandPaper";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fixtureIssue } from "../client/src/garments/fixtures";
const { failedPages, bufferFault } = vi.hoisted(() => ({ failedPages: new Set<number>(), bufferFault: { armed: false, reject: undefined as ((error: Error) => void) | undefined } }));
const { coverRequests } = vi.hoisted(() => ({ coverRequests: { paused: false, calls: [] as { image: string; height: number; release: () => void }[] } }));
const { textureBudgets } = vi.hoisted(() => ({ textureBudgets: [] as number[] }));
const { retainedWindows } = vi.hoisted(() => ({ retainedWindows: [] as { keep: number[]; visible: number[] }[] }));
const { gestureGate } = vi.hoisted(() => ({ gestureGate: { pages: new Set<number>(), releases: [] as (() => void)[] } }));
const { hintAssets } = vi.hoisted(() => ({ hintAssets: { previews: new Set<number>(), pending: false, releases: [] as (() => void)[], slowBuffer: false, bufferReleases: [] as (() => void)[] } }));
const { paperRequests } = vi.hoisted(() => ({ paperRequests: [] as string[] }));
const { rendered } = vi.hoisted(() => ({ rendered: { scene: undefined as any, camera: undefined as any, foldWidths: [] as number[], pageFrames: [] as Record<string, unknown>[], sizes: [] as number[][], poses: [] as { mode?: string; camera: number[] }[], mode: undefined as undefined | (() => string) } }));

vi.mock("three", async original => {
  const actual = await original<typeof import("three")>();
  return { ...actual, TextureLoader: class { load(_url: string, done: (texture: any) => void) { queueMicrotask(() => done(new actual.Texture())); } }, WebGLRenderer: class {
    domElement = document.createElement("canvas");
    shadowMap = {}; ratio = 1;
    capabilities = { maxTextureSize: 4096, getMaxAnisotropy: () => 8 };
    info = { render: { triangles: 0 }, memory: { textures: 0 } };
    setClearColor() {} setPixelRatio(value: number) { this.ratio = value; } getPixelRatio() { return this.ratio; }
    setSize(width: number, height: number) { rendered.sizes.push([width, height]); } render(scene: any, camera: any) {
      rendered.poses.push({ mode: rendered.mode?.(), camera: camera.position.toArray() });
      rendered.scene = scene; rendered.camera = camera; scene.updateMatrixWorld(); camera.updateMatrixWorld();
      const pageFrame: Record<string, unknown> = {};
      scene.traverse((mesh: any) => {
        if (mesh.name?.startsWith("garments-")) {
          let visible = true; for (let node = mesh; node; node = node.parent) visible &&= node.visible;
          if (visible) pageFrame[mesh.name] = mesh.material.map?.userData.paperReverse ? "paper" : mesh.material.map?.userData.pageIndex;
        }
        if (!mesh.isMesh || !mesh.material.isMeshBasicMaterial || mesh.material.color.getHexString() !== "0b0b0b") return;
        for (let ancestor = mesh; ancestor; ancestor = ancestor.parent) if (!ancestor.visible) return;
        const half = mesh.geometry.parameters.width / 2;
        const left = new actual.Vector3(-half, 0, 0).applyMatrix4(mesh.matrixWorld).project(camera);
        const right = new actual.Vector3(half, 0, 0).applyMatrix4(mesh.matrixWorld).project(camera);
        rendered.foldWidths.push(Math.abs(right.x - left.x) * this.domElement.getBoundingClientRect().width / 2);
      });
      rendered.pageFrames.push(pageFrame);
    }
    getContext() { return { getExtension: () => null, getParameter: () => "unit-test renderer" }; }
    dispose() {}
  } };
});
vi.mock("../client/src/garments/textures", async () => {
  const { Texture } = await import("three");
  return { warmPaperGrain: async () => undefined, pageTexture: async (page: any, _issue: any, height: number) => { if (page.id === "phone-paper-reverse") paperRequests.push(page.image); if (coverRequests.paused) await new Promise<void>(release => coverRequests.calls.push({ image: page.image, height, release })); const texture = new Texture(); texture.userData.paperReverse = page.id === "phone-paper-reverse"; return texture; }, PageTextures: class {
    constructor(_issue: any, _pages: any, resolution: number) { textureBudgets.push(resolution); }
    texture = new Texture(); pages = new Map<number, any>(); ensure = async (indices: number[]) => { if (indices.some(i => gestureGate.pages.has(i))) await new Promise<void>(resolve => { gestureGate.releases.push(resolve); }); if (bufferFault.armed && indices.length >= 4) return new Promise<void>((_, reject) => { bufferFault.reject = reject; }); if (indices.some(i => failedPages.has(i))) throw new Error("Page artwork could not be loaded"); indices.forEach(index => hintAssets.previews.delete(index)); }; seed() {} ensurePreview = async (indices: number[]) => { if (hintAssets.pending && indices.includes(1)) await new Promise<void>(resolve => hintAssets.releases.push(resolve)); if (hintAssets.slowBuffer && indices.length >= 4) await new Promise<void>(resolve => { hintAssets.bufferReleases.push(resolve); }); if (bufferFault.armed && indices.length >= 4) return new Promise<void>((_, reject) => { bufferFault.reject = reject; }); }; ensureAvailable = async (indices: number[]) => this.ensure(indices); ready = (index: number) => !hintAssets.previews.has(index) && !!this.get(index); get = (index: number) => { if (hintAssets.pending && index === 1) return undefined; if (gestureGate.pages.has(index)) return undefined; if (index < 0) return undefined; if (!this.pages.has(index)) { const texture = new Texture(); texture.userData.pageIndex = index; this.pages.set(index, texture); } return this.pages.get(index); }; retain(keep: number[], visible: number[]) { retainedWindows.push({ keep, visible }); } dispose() {} sizes = () => [];
  } };
});

describe("reader runtime scheduling without a browser", () => {
  afterEach(() => { hintAssets.previews.clear(); hintAssets.pending = false; hintAssets.releases.splice(0).forEach(resolve => resolve()); hintAssets.slowBuffer = false; hintAssets.bufferReleases.splice(0).forEach(resolve => resolve()); gestureGate.pages.clear(); gestureGate.releases.length = 0; paperRequests.length = 0; retainedWindows.length = 0; textureBudgets.length = 0; coverRequests.paused = false; coverRequests.calls.length = 0; bufferFault.armed = false; bufferFault.reject = undefined; failedPages.clear(); vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });
  it("holds a pinch on the same artwork and consumes releases, cancels and leftover fingers", async () => {
    const width = 390, height = 732;
    let now = 0, nextFrame = 0;
    const frames = new Map<number, FrameRequestCallback>();
    class Canvas extends EventTarget {
      clientWidth = width; clientHeight = height;
      capture = new Set<number>();
      setAttribute() {} remove() {} getContext() { return { fillRect() {} }; }
      getBoundingClientRect() { return { left: 0, top: 0, width, height }; }
      setPointerCapture(id: number) { this.capture.add(id); }
      hasPointerCapture(id: number) { return this.capture.has(id); }
      releasePointerCapture(id: number) { this.capture.delete(id); }
    }
    let canvas!: Canvas;
    const host = Object.assign(new EventTarget(), {
      dataset: {} as Record<string, string>, append(c: Canvas) { canvas = c; },
      clientWidth: width, clientHeight: height, getBoundingClientRect: () => ({ width, height }),
    });
    rendered.mode = () => host.dataset.mode;
    vi.stubGlobal("devicePixelRatio", 2);
    vi.stubGlobal("document", { createElement: () => new Canvas() });
    vi.stubGlobal("window", Object.assign(new EventTarget(), { innerHeight: height }));
    vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => { frames.set(++nextFrame, cb); return nextFrame; });
    vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.delete(id));
    vi.spyOn(performance, "now").mockImplementation(() => now);
    const flush = (count = 1) => {
      for (let i = 0; i < count; i++) {
        now += 16;
        const callbacks = [...frames.values()]; frames.clear();
        callbacks.forEach(cb => cb(now));
      }
    };
    const drain = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };
    const touch = (type: string, pointerId: number, clientX: number, clientY = 340) => {
      canvas.dispatchEvent(Object.assign(new Event(type), { pointerId, clientX, clientY, pointerType: "touch", button: 0 }));
    };
    const { createReader } = await import("../client/src/garments/runtime");
    const { Vector2, Raycaster } = await import("three");
    const reader = createReader(host as any, [fixtureIssue], { status() {}, selected() {}, closed() {}, fallback() {} });
    const spread = () => {
      touch("pointerdown", 1, 130); touch("pointerdown", 2, 200);
      touch("pointermove", 1, 113, 354); touch("pointermove", 2, 253, 354);
      flush();
    };
    try {
      await reader.select(fixtureIssue.slug);
      flush(30); await drain(); flush();
      expect(host.dataset.mode).toBe("reading");
      expect(host.dataset.page).toBe("0");

      const sheet = rendered.scene.getObjectByName("garments-resting-artwork");
      const hit = new Raycaster();
      hit.setFromCamera(new Vector2((165 / width) * 2 - 1, 1 - (340 / height) * 2), rendered.camera);
      const point = sheet.worldToLocal(hit.intersectObject(sheet)[0].point);
      spread();
      expect(reader.metrics().zoom).toBeCloseTo(2);
      const anchored = sheet.localToWorld(point.clone()).project(rendered.camera);
      expect((anchored.x + 1) * width / 2).toBeCloseTo(183, -1);
      expect((1 - anchored.y) * height / 2).toBeCloseTo(354, -1);
      reader.command("next");
      await drain(); flush();
      expect(host.dataset.page).toBe("0");

      // A finger outside the original pair cannot end the pinch.
      touch("pointerdown", 3, 30); touch("pointerup", 3, 30);
      flush();
      expect(reader.metrics().zoom).toBeCloseTo(2);
      touch("pointerup", 2, 253);
      flush(5);
      expect(reader.metrics().zoom).toBeGreaterThan(1);
      expect(reader.metrics().zoom).toBeLessThan(2);
      touch("pointermove", 1, 380);
      reader.command("next");
      await drain(); flush(20);
      expect(reader.metrics().zoom).toBe(1);
      expect(host.dataset.page).toBe("0");
      touch("pointerup", 1, 380);

      // A second finger can interrupt the early one-finger lift. Cancellation
      // then restores the same page even when the other finger is still held.
      touch("pointerdown", 1, 369);
      touch("pointermove", 1, 326); flush(2);
      expect(host.dataset.mode).toBe("dragging");
      touch("pointerdown", 2, 220);
      touch("pointermove", 2, 128); flush();
      expect(host.dataset.mode).toBe("reading");
      expect(reader.metrics().zoom).toBeGreaterThan(1.6);
      touch("pointercancel", 2, 128);
      touch("pointermove", 1, 12);
      touch("pointerup", 1, 12);
      flush(16);
      expect(reader.metrics().zoom).toBe(1);
      expect(host.dataset.page).toBe("0");

      // A fresh touch does not have to wait for the return animation.
      spread();
      touch("pointerup", 1, 113); touch("pointerup", 2, 253);
      expect(reader.metrics().zoom).toBeCloseTo(2);
      touch("pointerdown", 4, 369);
      expect(reader.metrics().zoom).toBe(1);
      now += 22; touch("pointermove", 4, 143); flush(5);
      touch("pointerup", 4, 143);
      await drain(); flush(55);
      expect(host.dataset.mode).toBe("reading");
      expect(host.dataset.page).toBe("1");

      // Losing viewport focus must also clear all held gesture state.
      spread();
      window.dispatchEvent(new Event("blur"));
      flush();
      expect(reader.metrics().zoom).toBe(1);
      expect(canvas.capture.size).toBe(0);
      expect(host.dataset.page).toBe("1");
    } finally { reader.dispose(); }
  });
  it.each([320, 390, 1050, 1440].flatMap(width => [0, 1].map(row => ({ width, row }))))("loops only shelf $row without an empty face at $width pixels", async ({ width: initialWidth, row }) => {
    let width = initialWidth, height = 844, now = 0, nextFrame = 0;
    const frames = new Map<number, FrameRequestCallback>();
    class Canvas extends EventTarget {
      get clientWidth() { return width; } get clientHeight() { return height; }
      setAttribute() {} remove() {} getContext() { return { fillRect() {} }; }
      getBoundingClientRect() { return { left: 0, top: 0, width, height }; }
    }
    const host = Object.assign(new EventTarget(), { dataset: {} as Record<string, string>, append() {}, getBoundingClientRect: () => ({ width, height }) });
    Object.defineProperties(host, { clientWidth: { get: () => width }, clientHeight: { get: () => height } });
    vi.stubGlobal("devicePixelRatio", 2); vi.stubGlobal("document", { createElement: () => new Canvas() });
    vi.stubGlobal("window", new EventTarget()); vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => { frames.set(++nextFrame, cb); return nextFrame; });
    vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.delete(id));
    vi.spyOn(performance, "now").mockImplementation(() => now);
    const flush = () => { for (let i = 0; i < (initialWidth < 900 ? 65 : 40); i++) { now += 16; const callbacks = [...frames.values()]; frames.clear(); callbacks.forEach(cb => cb(now)); } };
    const drain = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };
    const top = { ...fixtureIssue, issueNumber: "001" };
    const second = { ...fixtureIssue, id: "second-loop", slug: "second-loop", issueNumber: "003" };
    const bottom = { ...fixtureIssue, id: "bottom-loop", slug: "bottom-loop", issueNumber: "002" };
    const bottomSecond = { ...fixtureIssue, id: "bottom-second-loop", slug: "bottom-second-loop", issueNumber: "004" };
    const issues = [top, bottom, second, bottomSecond];
    const rowIssues = row === 0 ? [top, second] : [bottom, bottomSecond];
    const { createReader } = await import("../client/src/garments/runtime");
    const reader = createReader(host as any, issues, { status() {}, selected() {}, closed() {}, fallback() {} });
    const single = initialWidth < 900;
    try {
      await drain(); flush(); await drain();
      const openingOffsets = host.dataset.railOffsets;
      host.dispatchEvent(Object.assign(new Event("animationend"), { animationName: "garments-shelf-reveal" }));
      expect(host.dataset.entrance).toBe("ready");
      expect(host.dataset.shelfBusy).toBe("false");
      flush(); flush();
      expect(host.dataset.railOffsets).toBe(openingOffsets);
      const before = JSON.parse(host.dataset.railOffsets);
      reader.driftRows(18);
      const after = JSON.parse(host.dataset.railOffsets);
      // Each fixture lane contains two issues. Compare signed circular offsets
      // so the lower shelf moving left through zero is not mistaken for a jump.
      const signedDelta = (index: number) => ((after[index] - before[index] + 3) % 2) - 1;
      expect(signedDelta(0)).toBeGreaterThan(0);
      expect(signedDelta(1)).toBeLessThan(0);
      expect(signedDelta(0)).toBeCloseTo(-signedDelta(1), 8);
      await reader.select(rowIssues[0].slug); flush(); await drain();
      const readingOffsets = host.dataset.railOffsets;
      reader.driftRows(180);
      expect(host.dataset.railOffsets).toBe(readingOffsets);
      expect(host.dataset.shelfRow).toBe(String(row));
      expect(host.dataset.globalCount).toBe("16");
      expect(JSON.parse(host.dataset.readingSlugs)).toEqual(rowIssues.map(issue => issue.slug));
      for (let circuit = 0; circuit < 2; circuit++) {
        const order = single ? [1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,0] : [1,2,3,4,5,6,8,9,10,11,12,13,14,0];
        for (const expected of order) {
          reader.command("next"); await drain(); flush(); await drain();
          expect(host.dataset.mode).toBe("reading");
          expect(host.dataset.page).toBe(String(expected));
          expect(host.dataset.slug).toBe(rowIssues[Math.floor(expected / 8)].slug);
          expect(rendered.pageFrames.at(-1)?.["garments-resting-artwork"]).toBe(expected);
          if (expected === (single ? 7 : 6)) expect(paperRequests).toContain(paperForIssue(row === 0 ? "003" : "004").reverseImage);
        }
        expect(retainedWindows.at(-1)?.keep).toContain(15);
        expect(retainedWindows.at(-1)?.keep).toContain(0);
        if (!single) {
          expect(rendered.pageFrames.at(-1)?.["garments-resting-paper-reverse"]).toBe(15);
          expect(retainedWindows.at(-1)?.visible).toEqual([0, 15]);
        }
      }
      reader.command("previous"); await drain(); flush(); await drain();
      expect(host.dataset.page).toBe(single ? "15" : "14");
      if (single) {
        // Rotating the final phone closing page into a desktop spread must
        // reveal the first cover immediately, rather than an empty right side.
        width = 1440; reader.resize(); flush(); await drain();
        expect(host.dataset.page).toBe("0");
        expect(rendered.pageFrames.at(-1)).toMatchObject({ "garments-resting-paper-reverse": 15, "garments-resting-artwork": 0 });
      }
      reader.command("close"); flush(); await drain();
      await reader.select(issues[1 - row].slug); flush(); await drain();
      expect(host.dataset.shelfRow).toBe(String(1 - row));
      expect(JSON.parse(host.dataset.readingSlugs)).toEqual((row === 0 ? [bottom, bottomSecond] : [fixtureIssue, second]).map(issue => issue.slug));
    } finally { reader.dispose(); }
  });
  it("prioritizes only visible thumbnails before revealing a stocked phone shelf", async () => {
    let width = 390, height = 732;
    class Canvas extends EventTarget {
      get clientWidth() { return width; } get clientHeight() { return height; }
      setAttribute() {} remove() {} getContext() { return { fillRect() {} }; }
      getBoundingClientRect() { return { left: 0, top: 0, width, height }; }
    }
    const host = Object.assign(new EventTarget(), { dataset: {} as Record<string, string>, append() {}, getBoundingClientRect: () => ({ width, height }) });
    Object.defineProperties(host, { clientWidth: { get: () => width }, clientHeight: { get: () => height } });
    vi.stubGlobal("devicePixelRatio", 2); vi.stubGlobal("document", { createElement: () => new Canvas() });
    vi.stubGlobal("window", new EventTarget()); vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
    vi.stubGlobal("requestAnimationFrame", () => 1); vi.stubGlobal("cancelAnimationFrame", () => {});
    coverRequests.paused = true;
    const issues = Array.from({ length: 12 }, (_, index) => ({ ...fixtureIssue, id: `study-${index}`, slug: `study-${index}`, cover: { ...fixtureIssue.cover, image: `/large-${index}.webp`, thumbnail: `/thumb-${index}.webp` } }));
    const { createReader } = await import("../client/src/garments/runtime");
    const reader = createReader(host as any, issues, { status() {}, selected() {}, closed() {}, fallback() {} });
    try {
      expect(coverRequests.calls).toHaveLength(6);
      expect(coverRequests.calls.map(call => call.image).sort()).toEqual(["/thumb-0.webp", "/thumb-1.webp", "/thumb-2.webp", "/thumb-3.webp", "/thumb-4.webp", "/thumb-5.webp"]);
      expect(coverRequests.calls.every(call => call.height === 1024)).toBe(true);
      expect(host.dataset.entrance).toBe("loading");
      coverRequests.calls.slice(0, 5).forEach(call => call.release());
      for (let i = 0; i < 12; i++) await Promise.resolve();
      expect(host.dataset.entrance).toBe("loading");
      expect(coverRequests.calls).toHaveLength(6);
      coverRequests.calls[5].release();
      for (let i = 0; i < 18; i++) await Promise.resolve();
      expect(host.dataset.entrance).toBe("revealing");
      expect(host.dataset.coversLoaded).toBe("6");
      // Offscreen thumbnails plus paper can now warm; none is required
      // to display or select the already complete shelf.
      expect(coverRequests.calls.filter(call => call.image.startsWith("/thumb-"))).toHaveLength(8);
      expect(coverRequests.calls.some(call => call.image.startsWith("/large-"))).toBe(false);
      coverRequests.paused = false; coverRequests.calls.forEach(call => call.release());
      width = 1512; height = 430;
      Object.assign(window, { innerHeight: 900 }); reader.resize();
      await reader.select(issues[0].slug);
      // This shelf alone would classify as single-page; the opened desktop
      // reader must nevertheless receive full detail for its taller viewport.
      expect(textureBudgets.at(-1)).toBe(2048);
    } finally { reader.dispose(); coverRequests.calls.forEach(call => call.release()); }
  });
  it.each([
    { onboarding: false, adjacent: "ready" }, { onboarding: true, adjacent: "ready" },
    { onboarding: true, adjacent: "preview" }, { onboarding: true, adjacent: "late" }, { onboarding: true, adjacent: "buffer-refresh" },
  ])("coalesces drag meshes and preserves navigation with onboarding=$onboarding adjacent=$adjacent", async ({ onboarding, adjacent }) => {
    let width = 390, height = 732, visualScale = 1, now = 0, nextFrame = 0;
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const frames = new Map<number, FrameRequestCallback>();
    const context = { fillStyle: "", fillRect() {} };
    class Canvas extends EventTarget {
      get clientWidth() { return width; } get clientHeight() { return height; }
      capture = new Set<number>();
      setAttribute() {} remove() {} getContext() { return context; }
      getBoundingClientRect() { return { left: 0, top: 0, width, height }; }
      setPointerCapture(id: number) { this.capture.add(id); }
      hasPointerCapture(id: number) { return this.capture.has(id); }
      releasePointerCapture(id: number) { this.capture.delete(id); }
    }
    let canvas: Canvas;
    const host = Object.assign(new EventTarget(), { dataset: {} as Record<string, string>, append(c: Canvas) { canvas = c; }, getBoundingClientRect: () => ({ width: width * visualScale, height: height * visualScale }) });
    Object.defineProperties(host, { clientWidth: { get: () => width }, clientHeight: { get: () => height } });
    rendered.mode = () => host.dataset.mode;
    vi.stubGlobal("devicePixelRatio", 2);
    vi.stubGlobal("document", { createElement: () => new Canvas() });
    vi.stubGlobal("window", new EventTarget());
    vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => { frames.set(++nextFrame, cb); return nextFrame; });
    vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.delete(id));
    vi.spyOn(performance, "now").mockImplementation(() => now);
    const flush = (count = 1) => {
      for (let i = 0; i < count; i++) { now += 16; const callbacks = Array.from(frames.values()); frames.clear(); callbacks.forEach(cb => cb(now)); }
    };
    const drainLoads = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };
    let acknowledgeHint = true;
    const centreTap = vi.fn(), hint = vi.fn(value => { if (value && acknowledgeHint) host.dispatchEvent(new Event("garments:hint-visible")); }); let currentZoom = 1; let lastError: string | null = null;
    const { createReader } = await import("../client/src/garments/runtime");
    const secondIssue = { ...fixtureIssue, id: "second-study", slug: "second-study" };
    const otherRowIssue = { ...fixtureIssue, id: "other-row", slug: "other-row" };
    const reader = createReader(host as any, [fixtureIssue, otherRowIssue, secondIssue], { status(s) { currentZoom = s.zoom; lastError = s.error; }, selected() {}, closed() {}, fallback() {}, centreTap, hint: onboarding ? hint : undefined });
    try {
      expect(host.dataset.entrance).toBe("loading");
      await drainLoads(); await drainLoads();
      expect(host.dataset.entrance).toBe("revealing");
      expect(host.dataset.coversLoaded).toBe("3");
      host.dispatchEvent(Object.assign(new Event("animationend"), { animationName: "garments-shelf-reveal" }));
      expect(host.dataset.entrance).toBe("ready");
      // Failed speculative pages never hold up opening the already loaded cover.
      failedPages.add(1);
      const flightStart = rendered.poses.length;
      if (adjacent !== "ready") hintAssets.previews.add(1);
      hintAssets.pending = adjacent === "late";
      hintAssets.slowBuffer = adjacent === "buffer-refresh";
      await reader.select(fixtureIssue.slug); flush(10);
      const pickupFrames = rendered.poses.slice(flightStart).filter(frame => frame.mode === "selecting");
      expect(pickupFrames.length).toBeGreaterThan(1);
      expect(new Set(pickupFrames.map(frame => JSON.stringify(frame.camera))).size).toBe(1);
      visualScale = .25; reader.resize(); flush();
      expect(rendered.sizes.at(-1)).toEqual([width, height]);
      visualScale = 1; reader.resize(); flush();
      expect(host.dataset.entrance).toBe("ready");
      expect(host.dataset.mode).toBe("selecting");
      failedPages.clear();
      flush(60);
      expect(host.dataset.mode).toBe("reading"); expect(host.dataset.page).toBe("0");
      const visibleFolds = () => {
        const folds: any[] = [];
        rendered.scene.traverse((mesh: any) => {
          if (!mesh.isMesh || !mesh.material.isMeshBasicMaterial || mesh.material.color.getHexString() !== "0b0b0b") return;
          for (let ancestor = mesh; ancestor; ancestor = ancestor.parent) if (!ancestor.visible) return;
          folds.push(mesh);
        });
        return folds;
      };
      const { Vector3, Raycaster } = await import("three");
      const spineHit = () => {
        const fold = visibleFolds()[0];
        const point = new Vector3().applyMatrix4(fold.matrixWorld).project(rendered.camera);
        const ray = new Raycaster(); ray.setFromCamera({ x: point.x, y: point.y }, rendered.camera);
        const surfaces: any[] = [];
        fold.parent.traverse((mesh: any) => {
          if (!mesh.isMesh) return;
          for (let ancestor = mesh; ancestor; ancestor = ancestor.parent) if (!ancestor.visible) return;
          mesh.geometry.computeBoundingSphere(); surfaces.push(mesh);
        });
        return ray.intersectObjects(surfaces, false)[0]?.object;
      };
      // Phone pages and desktop spreads share a black fold, never a white spine.
      expect(visibleFolds()).toHaveLength(1);
      expect(rendered.foldWidths.at(-1)).toBeCloseTo(6, 6);
      expect(visibleFolds()[0].material.depthTest).toBe(true);
      expect(visibleFolds()[0].material.depthWrite).toBe(true);
      expect(visibleFolds()[0].renderOrder).toBe(0);
      expect(reader.metrics().deformationCount).toBe(0);
      if (onboarding) {
        host.dispatchEvent(Object.assign(new Event("garments:viewport"), { detail: true }));
        await vi.advanceTimersByTimeAsync(400); flush(40);
        expect(hint).not.toHaveBeenCalled();
        acknowledgeHint = false;
        host.dispatchEvent(Object.assign(new Event("garments:viewport"), { detail: false }));
        if (adjacent === "late") {
          await vi.advanceTimersByTimeAsync(4500); flush(40);
          expect(hint).not.toHaveBeenCalled();
          hintAssets.pending = false; hintAssets.releases.splice(0).forEach(resolve => resolve());
          await drainLoads(); await drainLoads();
        }
        await vi.advanceTimersByTimeAsync(100); flush(40);
        if (adjacent !== "ready") expect(hintAssets.previews.has(1)).toBe(true);
        expect(hint).toHaveBeenLastCalledWith({ x: expect.any(Number), y: expect.any(Number) });
        await vi.advanceTimersByTimeAsync(1500); flush();
        expect(Number(host.dataset.progress)).toBe(0);
        acknowledgeHint = true; host.dispatchEvent(new Event("garments:hint-visible")); flush(20);
        expect(Number(host.dataset.progress)).toBeGreaterThan(.03);
        expect(rendered.pageFrames.at(-1)).toMatchObject({
          "garments-turn-artwork": 0, "garments-turn-paper-reverse": "paper", "garments-resting-artwork": 1,
        });
        if (adjacent === "buffer-refresh") {
          expect(hintAssets.bufferReleases.length).toBeGreaterThan(0);
          hintAssets.slowBuffer = false;
          const paintAfterRefresh = rendered.pageFrames.length;
          hintAssets.bufferReleases.splice(0).forEach(resolve => resolve());
          await drainLoads(); await drainLoads(); flush(2);
          const revealed = rendered.pageFrames.slice(paintAfterRefresh);
          expect(revealed.length).toBeGreaterThan(0);
          expect(revealed.every(frame => frame["garments-turn-artwork"] === 0 && frame["garments-resting-artwork"] === 1)).toBe(true);
        }
        expect(Number(host.dataset.progress)).toBeLessThan(.09);
        flush(20);
        expect(reader.metrics().deformationCount).toBeGreaterThan(0);
        expect(Number(host.dataset.progress)).toBeCloseTo(.12);
        expect(host.dataset.mode).toBe("reading"); expect(host.dataset.page).toBe("0");
        await vi.advanceTimersByTimeAsync(900); flush(32);
        expect(Number(host.dataset.progress)).toBeCloseTo(0);
        await vi.advanceTimersByTimeAsync(900); flush(40);
        expect(Number(host.dataset.progress)).toBeCloseTo(.12);
        await vi.advanceTimersByTimeAsync(900); flush(32);
        expect(Number(host.dataset.progress)).toBeCloseTo(0);
        await vi.advanceTimersByTimeAsync(520); flush();
        expect(hint).toHaveBeenLastCalledWith(null);
        expect(reader.metrics().turn).toBeNull(); expect(host.dataset.page).toBe("0");
        expect(rendered.pageFrames.at(-1)).toMatchObject({ "garments-resting-artwork": 0 });
        expect(rendered.pageFrames.at(-1)?.["garments-turn-artwork"]).toBeUndefined();
      }
      reader.command("previous"); await drainLoads(); flush(65); expect(host.dataset.page).toBe("15");
      reader.command("next"); await drainLoads(); flush(65); expect(host.dataset.page).toBe("0");
      rendered.pageFrames.length = 0;
      rendered.foldWidths.length = 0;
      reader.command("next"); await drainLoads(); flush(65);
      expect(host.dataset.page).toBe("1");
      const firstCurl = rendered.pageFrames.filter(frame => frame["garments-turn-paper-reverse"]);
      expect(firstCurl.length).toBeGreaterThan(0);
      expect(firstCurl.every(frame => frame["garments-turn-paper-reverse"] === "paper" && frame["garments-resting-artwork"] === 1)).toBe(true);
      expect(rendered.pageFrames.at(-1)?.["garments-resting-artwork"]).toBe(1);
      expect(reader.metrics().deformationCount).toBeGreaterThan(0);
      reader.command("next"); await drainLoads(); flush(65); expect(host.dataset.page).toBe("2");
      const pointer = (name: string, x: number, y = height / 2) => {
        const event = new Event(name); Object.assign(event, { clientX: x, clientY: y, button: 0, pointerType: "touch", pointerId: 1 }); canvas!.dispatchEvent(event);
      };
      const swipe = (forward: boolean, cancel = false) => {
        pointer("pointerdown", forward ? 375 : 15);
        now += 1000;
        pointer("pointermove", forward ? 15 : 375);
        flush();
        expect(visibleFolds()).toHaveLength(1);
        pointer(cancel ? "pointercancel" : "pointerup", forward ? 15 : 375);
        flush(65);
        expect(visibleFolds()).toHaveLength(1);
      };
      // Crossing an odd face must show the even face (including a chapter cover),
      // not turn another whole sheet and skip it. Index changes only on completion.
      for (let page = 3; page <= 7; page++) {
        const before = reader.metrics().deformationCount;
        swipe(true); expect(host.dataset.page).toBe(String(page));
        expect(reader.metrics().deformationCount).toBeGreaterThan(before);
      }
      swipe(true, true); expect(host.dataset.page).toBe("7");
      pointer("pointerdown", 375); now += 1000; pointer("pointermove", 15); flush();
      expect(host.dataset.page).toBe("7");
      pointer("pointerup", 15); flush(65);
      expect(host.dataset.page).toBe("8"); expect(host.dataset.slug).toBe(secondIssue.slug);
      swipe(true); expect(host.dataset.page).toBe("9");
      reader.command("next"); await drainLoads(); flush(2);
      expect(host.dataset.mode).toBe("settling");
      expect(visibleFolds()).toHaveLength(1);
      pointer("pointerdown", 375); pointer("pointerup", 375);
      pointer("pointerdown", 375); pointer("pointerup", 375);
      for (let i = 0; i < 3; i++) { flush(65); await drainLoads(); }
      expect(host.dataset.page).toBe("11");
      reader.command("next"); await drainLoads(); flush(65); expect(host.dataset.page).toBe("12");
      // Backward turns return the previous artwork around the same left spine,
      // with the current artwork underneath until the returning sheet lands.
      pointer("pointerdown", 15); now += 1000; pointer("pointermove", 190); flush();
      expect(reader.metrics().turn).toMatchObject({ front: 11, right: 12, direction: "backward" });
      const backwardMesh = rendered.scene.getObjectByName("garments-turn-artwork");
      const backwardPositions = backwardMesh.geometry.attributes.position;
      for (let vertex = 0; vertex < backwardPositions.count; vertex += backwardMesh.geometry.parameters.widthSegments + 1) {
        expect(backwardPositions.getX(vertex)).toBeCloseTo(0, 6);
        expect(backwardPositions.getZ(vertex)).toBeCloseTo(.013, 6);
      }
      expect(rendered.pageFrames.at(-1)?.["garments-turn-artwork"]).toBe(11);
      expect(rendered.pageFrames.at(-1)?.["garments-resting-artwork"]).toBe(12);
      pointer("pointercancel", 190); flush(65); expect(host.dataset.page).toBe("12");
      for (let i = 0; i < 3; i++) swipe(false);
      expect(host.dataset.page).toBe("9");
      swipe(false); expect(host.dataset.page).toBe("8");
      swipe(false); expect(host.dataset.page).toBe("7"); expect(host.dataset.slug).toBe(fixtureIssue.slug);
      for (let page = 6; page >= 2; page--) {
        swipe(false); expect(host.dataset.page).toBe(String(page));
      }
      pointer("pointerdown", 375); expect(host.dataset.mode).toBe("reading");
      flush(); const before = reader.metrics().deformationCount;
      for (let i = 0; i < 100; i++) pointer("pointermove", 374 - i);
      expect(reader.metrics().deformationCount).toBe(before);
      expect(host.dataset.mode).toBe("dragging");
      flush(); expect(reader.metrics().deformationCount).toBe(before + 1);
      pointer("pointercancel", 275); flush(65);
      expect(host.dataset.mode).toBe("reading"); expect(host.dataset.page).toBe("2");
      // A quick flick finishes promptly, changes exactly one page, and can
      // immediately reverse; it must not inherit the old 520ms minimum.
      pointer("pointerdown", 375); now += 16; pointer("pointermove", 195); flush();
      pointer("pointerup", 195); flush(22);
      expect(host.dataset.page).toBe("3"); expect(host.dataset.mode).toBe("reading");
      await drainLoads();
      pointer("pointerdown", 15); now += 16; pointer("pointermove", 195); flush();
      pointer("pointerup", 195); flush(22);
      expect(host.dataset.page).toBe("2"); expect(host.dataset.mode).toBe("reading");
      width = 1440; height = 888; reader.resize(); flush();
      expect(host.dataset.page).toBe("2"); expect(host.dataset.mode).toBe("reading");
      expect(visibleFolds()).toHaveLength(1);
      expect(rendered.foldWidths.every(value => Math.abs(value - 6) < .000001)).toBe(true);
      pointer("pointerdown", width / 2); pointer("pointerup", width / 2);
      await vi.advanceTimersByTimeAsync(300); expect(centreTap).toHaveBeenCalledTimes(1); expect(host.dataset.page).toBe("2");
      pointer("pointerdown", width / 2); pointer("pointerup", width / 2); now += 100;
      pointer("pointerdown", width / 2); pointer("pointerup", width / 2); flush(20);
      expect(currentZoom).toBe(1);
      reader.command("next"); await drainLoads(); flush(30);
      expect(host.dataset.page).toBe("3");
      const returnStart = rendered.poses.length;
      reader.command("close"); flush(60); expect(host.dataset.mode).toBe("browsing");
      expect(rendered.camera.position.y).toBeCloseTo(.07);
      const returnFrames = rendered.poses.slice(returnStart).filter(frame => frame.mode === "returning");
      expect(returnFrames.length).toBeGreaterThan(1);
      expect(new Set(returnFrames.map(frame => JSON.stringify(frame.camera))).size).toBe(1);
      await reader.select(fixtureIssue.slug); flush(40);
      rendered.foldWidths.length = 0;
      if (onboarding) { await vi.advanceTimersByTimeAsync(300); flush(40); expect(reader.metrics().turn).not.toBeNull(); }
      const coverEdge = width / 2 + Number(host.dataset.pageWidthPixels) / 2 - 5;
      pointer("pointerdown", coverEdge); expect(host.dataset.mode).toBe("reading");
      if (onboarding) { expect(hint).toHaveBeenLastCalledWith(null); expect(reader.metrics().turn).toBeNull(); }
      pointer("pointermove", coverEdge - 100); expect(host.dataset.mode).toBe("dragging"); flush();
      expect(visibleFolds()).toHaveLength(1);
      expect(spineHit()).toBe(visibleFolds()[0]);
      // Vertical motion keeps the very same material point under the touch.
      const heldCameraBefore = rendered.camera.position.clone();
      pointer("pointermove", coverEdge - 100, height / 2 - 80); flush();
      expect(rendered.camera.position.distanceTo(heldCameraBefore)).toBeLessThan(.000001);
      const grip = JSON.parse(host.dataset.touchGripStats);
      expect(grip.errorPixels).toBeLessThan(.5);
      expect(Math.abs(grip.actual.x - grip.target.x)).toBeLessThan(.5);
      expect(Math.abs(grip.actual.y - grip.target.y)).toBeLessThan(.5);
      // Cross the physical binding, rather than assuming a drag percentage.
      pointer("pointermove", width / 2 - Number(host.dataset.pageWidthPixels) * .70); flush(20);
      // The continuous binding stays behind the uncut sheet. Paper crossing
      // the crease must cover it naturally, without a black line through text.
      expect(visibleFolds()).toHaveLength(1);
      expect(spineHit()).not.toBe(visibleFolds()[0]);
      const turningPaper = spineHit();
      expect(turningPaper.name).toMatch(/^garments-turn-/);
      expect(turningPaper.material.clippingPlanes).toBeNull();
      pointer("pointercancel", coverEdge - 100); flush(30);
      expect(host.dataset.page).toBe("0");
      expect(visibleFolds()).toHaveLength(1);
      expect(rendered.foldWidths.length).toBeGreaterThan(0);
      expect(rendered.foldWidths.every(value => Math.abs(value - 6) < .000001)).toBe(true);
      // A vertical-only corner pickup bends under the finger without
      // advancing the edition, and cancellation restores the original sheet.
      pointer("pointerdown", coverEdge, height * .88);
      pointer("pointermove", coverEdge, height * .88 - 60); flush();
      expect(host.dataset.mode).toBe("dragging");
      const verticalGrip = JSON.parse(host.dataset.touchGripStats);
      expect(Math.abs(verticalGrip.actual.x - verticalGrip.target.x)).toBeLessThan(20);
      expect(Math.abs(verticalGrip.actual.y - verticalGrip.target.y)).toBeLessThan(10);
      pointer("pointercancel", coverEdge, height * .88 - 60); flush(30);
      expect(host.dataset.page).toBe("0");
      // The closed-cover frame stays fixed while held. It opens into the
      // spread continuously during the release, without a pickup-time zoom.
      pointer("pointerdown", coverEdge);
      pointer("pointermove", coverEdge - Number(host.dataset.pageWidthPixels) * 3); flush(20);
      expect(Number(host.dataset.progress)).toBeLessThan(.96);
      const heldFold = new Vector3().applyMatrix4(visibleFolds()[0].matrixWorld).project(rendered.camera).x;
      const heldCamera = rendered.camera.position.clone();
      expect(heldFold).toBeLessThan(0);
      expect(rendered.camera.position.distanceTo(heldCameraBefore)).toBeLessThan(.000001);
      pointer("pointerup", coverEdge - Number(host.dataset.pageWidthPixels) * 3); flush(40);
      expect(host.dataset.page).toBe("1");
      expect(new Vector3().applyMatrix4(visibleFolds()[0].matrixWorld).project(rendered.camera).x).toBeCloseTo(0, 6);
      reader.command("close"); flush(60);
      await reader.select(fixtureIssue.slug); flush(40);
      // Desktop's first curl and its resting spread show exactly the same next
      // artwork. The moving reverse and settled left page stay brown throughout.
      rendered.pageFrames.length = 0;
      reader.command("next"); await drainLoads(); flush(30);
      expect(host.dataset.page).toBe("1");
      const desktopCurl = rendered.pageFrames.filter(frame => frame["garments-turn-paper-reverse"]);
      expect(desktopCurl.length).toBeGreaterThan(0);
      expect(desktopCurl.every(frame => frame["garments-turn-paper-reverse"] === "paper" && frame["garments-resting-artwork"] === 1 && (frame["garments-resting-paper-reverse"] === undefined || frame["garments-resting-paper-reverse"] === "paper"))).toBe(true);
      expect(rendered.pageFrames.at(-1)?.["garments-resting-artwork"]).toBe(1);
      expect(rendered.pageFrames.at(-1)?.["garments-resting-paper-reverse"]).toBe("paper");
      reader.command("next"); await drainLoads(); flush(30); expect(host.dataset.page).toBe("2");
      rendered.pageFrames.length = 0;
      reader.command("previous"); await drainLoads(); flush(30); expect(host.dataset.page).toBe("1");
      expect(rendered.pageFrames.filter(frame => frame["garments-turn-paper-reverse"]).every(frame => frame["garments-turn-paper-reverse"] === "paper" && frame["garments-turn-artwork"] === 1)).toBe(true);
      expect(rendered.pageFrames.at(-1)?.["garments-resting-artwork"]).toBe(1);
      for (let index = 2; index <= 6; index++) { reader.command("next"); await drainLoads(); flush(30); }
      rendered.pageFrames.length = 0;
      reader.command("next"); await drainLoads(); flush(30);
      expect(host.dataset.page).toBe("8");
      const closingCurl = rendered.pageFrames.filter(frame => frame["garments-turn-paper-reverse"] !== undefined);
      expect(closingCurl.length).toBeGreaterThan(0);
      expect(closingCurl.every(frame => frame["garments-turn-paper-reverse"] === 7 && frame["garments-resting-artwork"] === 8)).toBe(true);
      expect(rendered.pageFrames.at(-1)).toMatchObject({ "garments-resting-paper-reverse": 7, "garments-resting-artwork": 8 });
      reader.command("previous"); await drainLoads(); flush(30); expect(host.dataset.page).toBe("6");
      for (let index = 5; index >= 1; index--) { reader.command("previous"); await drainLoads(); flush(30); }
      reader.command("previous"); await drainLoads(); flush(30); expect(host.dataset.page).toBe("0");
      // The final edition wraps to the first cover, with its closing page on
      // the left during every curl frame and in the settled spread.
      reader.command("previous"); await drainLoads(); flush(30); expect(host.dataset.page).toBe("14");
      rendered.pageFrames.length = 0;
      reader.command("next"); await drainLoads(); flush(30); expect(host.dataset.page).toBe("0");
      const wrappedCurl = rendered.pageFrames.filter(frame => frame["garments-turn-paper-reverse"] !== undefined);
      expect(wrappedCurl.length).toBeGreaterThan(0);
      expect(wrappedCurl.every(frame => frame["garments-turn-paper-reverse"] === 15 && frame["garments-resting-artwork"] === 0)).toBe(true);
      expect(rendered.pageFrames.at(-1)).toMatchObject({ "garments-resting-paper-reverse": 15, "garments-resting-artwork": 0 });
      // A reversed, incomplete pull across the seam returns to the same spread.
      pointer("pointerdown", width / 2);
      pointer("pointermove", width / 2 - 90); flush();
      pointer("pointermove", width / 2 + 100); flush();
      expect(reader.metrics().turn).toMatchObject({ direction: "forward", source: 0 });
      pointer("pointerup", width / 2 + 100); flush(40);
      expect(host.dataset.mode).toBe("reading"); expect(host.dataset.page).toBe("0");
      // A cold adjacent page cannot discard a completed quick swipe.
      rendered.pageFrames.length = 0;
      gestureGate.pages.add(1);
      pointer("pointerdown", width - 25);
      pointer("pointermove", width / 2 - 200); flush();
      await drainLoads();
      pointer("pointerup", width / 2 - 200);
      expect(host.dataset.mode).toBe("dragging");
      expect(host.dataset.page).toBe("0");
      flush(12);
      expect(rendered.pageFrames.at(-1)).toMatchObject({ "garments-resting-artwork": 0 });
      expect(rendered.pageFrames.every(frame => frame["garments-turn-artwork"] === undefined)).toBe(true);
      gestureGate.pages.clear(); gestureGate.releases.splice(0).forEach(resolve => resolve());
      await drainLoads(); flush(40);
      expect(host.dataset.page).toBe("1");
      expect(host.dataset.mode).toBe("reading");
      expect(rendered.pageFrames.at(-1)).toMatchObject({ "garments-resting-artwork": 1 });
      rendered.pageFrames.length = 0; flush(20);
      expect(rendered.pageFrames.every(frame => frame["garments-resting-artwork"] === 1)).toBe(true);
      reader.command("previous"); await drainLoads(); flush(30);
      expect(host.dataset.page).toBe("0");
      failedPages.add(1);
      reader.command("next"); await drainLoads(); flush(30);
      expect(host.dataset.mode).toBe("error"); expect(host.dataset.page).toBe("0");
      failedPages.clear();
      reader.command("retry"); await drainLoads(); await Promise.resolve(); flush(30);
      expect(host.dataset.mode).toBe("reading");
      reader.command("close"); flush(60); expect(host.dataset.mode).toBe("browsing");
      if (onboarding) {
        for (const dismiss of [() => reader.resize(), () => window.dispatchEvent(new Event("blur")), () => reader.command("close")]) {
          await reader.select(fixtureIssue.slug); flush(40);
          await vi.advanceTimersByTimeAsync(300); flush(40);
          expect(reader.metrics().turn).not.toBeNull();
          dismiss(); flush(60);
          expect(hint).toHaveBeenLastCalledWith(null); expect(reader.metrics().turn).toBeNull();
          reader.command("close"); flush(60);
          await vi.advanceTimersByTimeAsync(6000); flush();
          expect(host.dataset.mode).toBe("browsing");
        }
        await reader.select(fixtureIssue.slug); flush(40);
      }
      reader.command("close"); flush(60);
      await reader.select(fixtureIssue.slug); flush(40);
      bufferFault.armed = true;
      reader.command("next"); await drainLoads(); flush(30);
      expect(bufferFault.reject).toBeTypeOf("function");
      reader.command("close"); flush(60);
      bufferFault.reject!(new DOMException("signal is aborted without reason", "AbortError"));
      await drainLoads(); await Promise.resolve(); flush();
      expect(host.dataset.mode).toBe("browsing"); expect(lastError).toBeNull();
      bufferFault.armed = false;
      expect(reader.metrics().deformationCount).toBeLessThanOrEqual(reader.metrics().frameNumber);
    } finally { reader.dispose(); }
    const callsAfterDispose = hint.mock.calls.length;
    await vi.advanceTimersByTimeAsync(6000);
    expect(hint).toHaveBeenCalledTimes(callsAfterDispose);
  });
});


