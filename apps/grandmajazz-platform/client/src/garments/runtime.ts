import { readerPixelRatio, zoomTextureEdge } from './readerMemory';
import type { ScreenRect, ShelfBackdrop } from "./readerFlight";
import { paperForIssue } from "./brandPaper";
import { fitReaderShadow } from "./readerShadow";
import * as THREE from "three";
import { buildCabinet, createCabinetMaterials, lightCabinet } from "./cabinet";
import { clamp01, curlPoint, cornerPeel, CORNER_PEEL_PEAK, paperFold, boundFold, mobilePaperFold, solveFoldGrip, pickupAmount, shouldCompleteGesture, type PaperFold, easeInOut, canTransition, type ReaderMode, type CurlDirection } from "./curl";
import { buildMasterArchive, getLogicalPages, type GarmentsIssue, type MasterArchive, type MasterPage } from "./issues";
import { PageTextures, pageTexture, warmPaperGrain } from "./textures";
import { DESKTOP_PAGE_TURNS_QUERY, DESKTOP_PAGE_TURN_GUTTER, desktopPageTurnInset, mousePageTurnTarget, fitReader, readerTiming, releaseDuration, boundedPan, tapZone, gestureDirection, phoneGestureDirection, latestFrameValue, mobilePeelStep, mobilePeelTarget, mobileReleasePhase, mobileBackPeelOpacity, heldPinchLayout, READER_PINCH_RETURN_MS } from "./readerLayout";
import { shelfSpacing, archiveIndex, archiveTurn, releaseProgress, shelfRails, shelfReadingOrder, shelfLoopOffset, shelfLoopCoast, shelfLoopSlot, shelfDriftDirection, type ArchiveTurn } from "./navigation";

export type ReaderStatus = { mode: ReaderMode; slug: string | null; page: number; count: number; zoom: number; error: string | null; coversPending?: number; globalPage?: number; globalCount?: number; issueNumber?: string; issueIndex?: number; pageType?: MasterPage["pageType"] };
export type ReaderCommand = "next" | "previous" | "close" | "retry";
export type RailStatus = { row: number; offset: number; count: number; slots: number; top: number; busy: boolean };
export type ReaderHint = { x: number; y: number };
export type Callbacks = { status: (status: ReaderStatus) => void; selected: (slug: string) => void; closed: () => void; fallback: () => void; centreTap?: () => void; backdrop?: (image: ShelfBackdrop) => void; hint?: (hint: ReaderHint | null) => void; rails?: (rows: RailStatus[], slugs: string[]) => void };
type Pose = { position: THREE.Vector3; rotation: THREE.Quaternion };
type Book = {
  issue: GarmentsIssue; shelfIssue: GarmentsIssue; group: THREE.Group; leftGroup: THREE.Group; rightGroup: THREE.Group;
  left: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>;
  right: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>;
  exterior: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>;
  leftStack: THREE.Mesh; rightStack: THREE.Mesh; binding: THREE.Mesh; home: Pose; cover?: THREE.Texture;
  width: number; height: number;
};

export function createReader(host: HTMLDivElement, issues: GarmentsIssue[], cb: Callbacks, shelfIssues = issues) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setClearColor("#000000");
  const touchDevice = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
  let nativePixelRatio = readerPixelRatio(devicePixelRatio, host.clientWidth || 390, host.clientHeight || 844, touchDevice);
  renderer.setPixelRatio(nativePixelRatio);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.localClippingEnabled = true;
  host.append(renderer.domElement);
  const canvas = renderer.domElement;
  const publicReader = host.closest?.(".garments-newsstand");
  const desktopPageTurns = publicReader ? window.matchMedia(DESKTOP_PAGE_TURNS_QUERY) : null;
  host.dataset.coversLoaded = "0";
  host.dataset.entrance = "loading";
  let entranceStarted = false;
  let coverWarmTask = 0;
  const loadingStarted = performance.now();
  canvas.setAttribute("aria-label", "Garments magazine newsstand");
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 60);
  host.dataset.readerInstance = camera.uuid;
  const light = new THREE.DirectionalLight("#ffffff", 2.05);
  light.position.set(-3, 5, 7);
  light.castShadow = true;
  light.shadow.mapSize.set(2048, 2048);
  Object.assign(light.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 0.1, far: 20 });
  light.shadow.normalBias = 0.009;
  light.shadow.bias = -0.00006;
  light.shadow.radius = 3;
  scene.add(light, light.target, new THREE.HemisphereLight("#ffffff", "#696961", 1.1));
  const fill = new THREE.DirectionalLight("#ffffff", 0.5);
  fill.position.set(3, 0, 5); scene.add(fill);

  const cabinetScene = new THREE.Scene();
  const rack = new THREE.Group(); cabinetScene.add(rack);
  let cabinetLights: ReturnType<typeof lightCabinet> | null = null;
  const cabinetShadowMaterial = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  const cabinetShadows: { book: Book; mesh: THREE.Mesh }[] = [];
  const shelfCopies = new Map<Book, { group: THREE.Group; right: THREE.Mesh }[]>();
  let shelfHits: THREE.Mesh[] = [];
  const shelfEdge = { value: 1 };
  const shelfFeather = { value: .03 };
  const books: Book[] = [];
  let archive: MasterArchive = buildMasterArchive(issues);
  let masterIssue = archive.issue;
  let shelfBooks: Book[] = [];
  let railLayout = shelfRails<Book>([], false);
  const railOffsets: number[] = [];
  let railMoving = false;
  let shelfPress: { x: number; y: number; row: number; book?: Book; pose?: THREE.Vector3; moved: boolean; pointerId: number; from: number; lastX: number; lastTime: number; velocity: number } | null = null;
  const railCoasts: ({ from: number; velocity: number; start: number } | null)[] = [null, null];
  let rackAspect = 0, rackVerticalScale = .84, slotWidth = 1.24;
  const paperTextures = new Map<string, THREE.Texture>();
  const paperLoads = new Map<string, Promise<THREE.Texture>>();
  let shelfClip: THREE.Plane[] = [];
  let railRenderBooks: Book[] = [];
  const coverLoads = new Map<Book, Promise<void>>();
  let railPreloadKey = "";
  const abort = new AbortController();
  const resources: THREE.Texture[] = [];
  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let disposed = false;
  let active: Book | null = null;
  let textures: PageTextures | null = null;
  let mode: ReaderMode = "browsing";
  let error: string | null = null;
  let logical = 0;
  let coverOnly = false;
  let turnCameraStart = 0;
  let zoom = 1;
  let narrow = false;
  let rackNarrow = false;
  let rackWidth = 1, rackHeight = 1;
  let resizePending = false;
  let frameNumber = 0, deformationCount = 0;
  let lastMotion: "drag" | "animation" | null = null;
  const dragFrameTimes: number[] = [];
  const animationFrameTimes: number[] = [];
  const pendingCurl = latestFrameValue<number>();
  let tap: { id: number; x: number; y: number; zone: ReturnType<typeof tapZone>; moved: boolean; mouseTurn?: CurlDirection } | null = null;
  let tapTimer: ReturnType<typeof setTimeout> | null = null;
  let lastTap: { x: number; y: number; time: number } | null = null;
  let qualityPending = false;
  let shelfDistance = 5.5;
  let cameraDistance = 5.5;
  let cameraRise = 0;
  let raf = 0;
  const cabinet = createCabinetMaterials(draw);
  let task = 0;
  let progress = 0;
  let corner = 0;
  const gripErrors: number[] = [];
  let grip: { x: number; y: number; tx: number; ty: number; fold: PaperFold; landing: number; targetX: number; targetY: number } | undefined;
  let direction: CurlDirection = "forward";
  let currentTurn: ArchiveTurn | null = null;
  let gestureTask = 0;
  let releaseDistance = 1;
  let busyPage = false;
  let queuedDirection: CurlDirection | null = null, queuedTurns = 0;
  let quickTap: { id: number; x: number; y: number; zone: ReturnType<typeof tapZone> } | null = null;
  let hovered: string | null = null;
  let closingRequested = false;
  let lastRender = 0;
  let qualityTier = 0;
  let qualitySamples = 0;
  const frameTimes: number[] = [];
  const renderTimes: number[] = [];
  let animation: { start: number; duration: number; update: (t: number) => void; done: () => void; raw: boolean } | null = null;
  let hintEligible = false, hintRetries = 0;
  let hintVisible = false;
  let hintAcknowledged = false;
  let hintMotion: { start: number; from: number; to: number; duration: number } | null = null;
  const hintTimers = new Set<ReturnType<typeof setTimeout>>();
  const pointers = new Map<number, { x: number; y: number; touch: boolean }>();
  let drag: { id: number; x: number; y: number; lastX: number; lastTime: number; velocity: number; distance: number; corner: number; direction: CurlDirection | null; committed: boolean; progress: number; edge: boolean; grabX: number; grabY: number; edgeDirection: CurlDirection; originX?: number; originY?: number; pickupAt?: number; dx?: number; dy?: number; softPhase?: number; softLift?: number; softAt?: number; softMoving?: boolean; released?: { complete: boolean; velocity: number } } | null = null;
  let pinch: { ids: [number, number]; initial: { x: number; y: number; distance: number }; dirty: boolean; detailRequested: boolean } | null = null;
  let pinchReturn: { start: number; zoom: number; panX: number; panY: number } | null = null;
  let pinchReleaseLock = false;
  const pan = new THREE.Vector2();
  const pageAt = (index: number) => archiveIndex(index, archive.pages.length);
  const chapterAt = (index: number) => archive.pages[pageAt(index)];
  let closingPages = archive.pages.filter(page => page.pageType === "closing").map(page => page.globalPageIndex);
  const readerTurn = (d: CurlDirection) => archiveTurn(logical, archive.pages.length, narrow, d, closingPages);
  const leftTexture = (index: number) => chapterAt(index)?.pageType === "closing" ? textures?.get(pageAt(index)) : reverseAt(index);
  const turnReverse = (turn: ArchiveTurn) => turn.reverse >= 0 ? textures?.get(turn.reverse) : reverseAt(turn.front);
  function displayPageIndex() {
    return logical;
  }

  const sheetColumns = 192, sheetRows = 128;
  const frontGeometry = new THREE.PlaneGeometry(1, 1, sheetColumns, sheetRows);
  frontGeometry.translate(0.5, 0, 0);
  const backGeometry = frontGeometry.clone();
  const base = new Float32Array(frontGeometry.attributes.position.array);
  const backUV = backGeometry.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < backUV.count; i++) backUV.setX(i, 1 - backUV.getX(i));
  const paperMaterial = (side: THREE.Side) => new THREE.MeshStandardMaterial({
    color: "#ffffff", roughness: 0.96, metalness: 0, side, shadowSide: THREE.DoubleSide,
  });
  const movingFront = new THREE.Mesh(frontGeometry, paperMaterial(THREE.FrontSide));
  const movingBack = new THREE.Mesh(backGeometry, paperMaterial(THREE.BackSide));
  // The front's double-sided shadow pass already represents the whole thin sheet.
  movingFront.material.transparent = movingBack.material.transparent = true;
  movingFront.castShadow = true; movingBack.castShadow = false;
  movingFront.receiveShadow = true; movingBack.receiveShadow = true;
  movingFront.name = "garments-turn-artwork"; movingBack.name = "garments-turn-paper-reverse";
  movingFront.frustumCulled = movingBack.frustumCulled = false;
  movingFront.visible = movingBack.visible = false;

  function status() {
    memoryStatus();
    host.dataset.mode = mode;
    const visibleIndex = displayPageIndex();
    host.dataset.page = String(visibleIndex);
    host.dataset.globalPage = String(visibleIndex);
    host.dataset.globalCount = String(archive.pages.length);
    host.dataset.slug = chapterAt(visibleIndex)?.issueSlug || "";
    host.dataset.progress = progress.toFixed(3);
    host.dataset.renderPixelRatio = String(renderer.getPixelRatio());
    const meta = active && archive.pages.length ? chapterAt(visibleIndex) : null;
    cb.status({ mode, slug: meta?.issueSlug ?? null, page: meta?.localPageIndex ?? 0, count: meta?.localPageCount ?? 0, zoom, error,
      globalPage: visibleIndex, globalCount: archive.pages.length, issueNumber: meta?.issueNumber, issueIndex: meta?.issueIndex, pageType: meta?.pageType,
      coversPending: shelfBooks.filter(b => !b.cover).length });
  }
  function memoryStatus() {
    const rgbaBytes = (texture: THREE.Texture) => (texture.image?.width || 0) * (texture.image?.height || 0) * 4;
    const covers = books.filter(book => book.cover).map(book => book.cover!);
    const pages = textures?.memory?.();
    const artworkBytes = covers.reduce((sum, texture) => sum + rgbaBytes(texture), 0) + Array.from(paperTextures.values()).reduce((sum, texture) => sum + rgbaBytes(texture), 0) + (pages?.rgbaBytes || 0);
    host.dataset.memoryStats = JSON.stringify({ covers: covers.length, pages: pages?.pages || 0, retired: pages?.retired || 0, paper: paperTextures.size,
      artworkCanvasMiB: +(artworkBytes / 1048576).toFixed(1), estimatedArtworkGpuMiB: +(artworkBytes * 4 / 3 / 1048576).toFixed(1), encodedMiB: +((pages?.encodedBytes || 0) / 1048576).toFixed(1), textures: renderer.info.memory.textures });
  }
  function state(next: ReaderMode) {
    if (!canTransition(mode, next)) throw new Error(`Invalid reader transition: ${mode} -> ${next}`);
    mode = next;
    if (next !== "reading") updateMouseTurnHint();
    const shelf = !active || !["selecting", "opening", "reading", "dragging", "settling", "closing", "returning"].includes(mode);
    rack.visible = shelf;
    renderer.setClearColor("#000000", shelf ? 1 : 0);
    books.forEach(book => { if (book !== active) book.group.visible = shelf && railRenderBooks.includes(book) && !!book.cover; });
    shelfCopies.forEach((copies, book) => copies.forEach(copy => { if (!shelf || book === active) copy.group.visible = false; }));
    if (mode === "reading") retainCovers();
    if (mode === "browsing") books.forEach(book => { book.left.material.map = null; });
    retainPaper(); status();
  }
  function draw() { if (!disposed && !raf) raf = requestAnimationFrame(tick); }
  function animate(duration: number, update: (t: number) => void, done: () => void, raw = false) {
    animation = { start: performance.now(), duration, update, done, raw }; draw();
  }
  function tick(now: number) {
    raf = 0;
    if (disposed) return;
    const start = performance.now(); frameNumber++;
    if (resizePending && !animation && mode !== "dragging") applyResize();
    const motion = mode === "dragging" || shelfPress?.moved ? "drag" : animation || railMoving ? "animation" : null;
    if (animation) {
      const current = animation;
      const t = clamp01((now - current.start) / current.duration);
      current.update(current.raw ? t : easeInOut(t));
      if (t === 1 && animation === current) { animation = null; current.done(); }
    }
    advanceRails(now);
    if (pinch?.dirty || pinchReturn) updatePinchView(now);
    if (hintMotion) {
      const t = clamp01((now - hintMotion.start) / hintMotion.duration);
      progress = THREE.MathUtils.lerp(hintMotion.from, hintMotion.to, easeInOut(t));
      pendingCurl.set(progress);
      if (t === 1) hintMotion = null;
    }
    if (mode === "dragging" && drag?.direction && !drag.released) updateGesture(now);
    const latestCurl = pendingCurl.take();
    if (latestCurl !== undefined && movingFront.visible) deformMesh(latestCurl);
    camera.position.set(0, cameraRise + (active ? 0 : 0.07), cameraDistance);
    camera.lookAt(0, cameraRise, 0);
    if (active && ["reading", "dragging", "settling", "opening"].includes(mode)) fitReaderShadow(light, active.group, active.width, active.height);
    else if (!active) {
      light.position.set(-3, 5, 7); light.target.position.set(0, 0, 0);
      Object.assign(light.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: .1, far: 20 });
      light.shadow.camera.updateProjectionMatrix();
    }
    if (active && ["reading", "dragging", "settling", "opening"].includes(mode)) {
      // Keep the fold at six screen pixels as the cover expands into a spread,
      // the camera refits, or the reader zooms.
      const depth = cameraDistance - active.group.position.z - active.binding.position.z * active.group.scale.z;
      const screenScale = canvas.clientHeight / (2 * depth * Math.tan(THREE.MathUtils.degToRad(18)));
      const gutter = 6 / (screenScale * active.group.scale.x);
      active.binding.scale.x = gutter / 0.018;
      placeGutter(active, gutter);
      // Both ends of a desktop turn meet their resting inner edge exactly.
      const hinge = hintVisible || currentTurn?.single ? gutter / 2 : gutter / 2 * (grip ? (direction === "forward" ? 1 : -1) * (1 - 2 * grip.landing) : Math.cos(Math.PI * (direction === "forward" ? progress : 1 - progress)));
      movingFront.position.x = movingBack.position.x = hinge;
    }
    const moving = !!animation || railMoving || !!shelfPress?.moved || mode === "dragging" || pinch !== null || pinchReturn !== null;
    // Change render targets only between gestures; settled text always restores native resolution.
    if (!moving) {
      if (qualityPending) {
        light.shadow.mapSize.setScalar(active ? (qualityTier >= 2 ? 1024 : 2048) : (qualityTier === 1 ? 1024 : 512));
        light.shadow.map?.dispose(); light.shadow.map = null; qualityPending = false;
      }
      if (renderer.getPixelRatio() !== nativePixelRatio) renderer.setPixelRatio(nativePixelRatio);
    }
    if (rack.visible) {
      rack.updateWorldMatrix(true, false);
      for (const { book, mesh } of cabinetShadows) {
        book.right.updateWorldMatrix(true, false);
        mesh.matrix.copy(rack.matrixWorld).invert().multiply(book.right.matrixWorld); mesh.visible = book.group.visible;
      }
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.render(cabinetScene, camera);
      renderer.toneMapping = THREE.NoToneMapping;
      renderer.autoClear = false;
      renderer.render(scene, camera);
      renderer.autoClear = true;
    } else renderer.render(scene, camera);
    if (lastRender && motion && motion === lastMotion) {
      const elapsed = now - lastRender;
      const samples = motion === "drag" ? dragFrameTimes : animationFrameTimes;
      if (elapsed < 250 || motion === "animation") {
        samples.push(elapsed); if (samples.length > 600) samples.shift();
        frameTimes.push(elapsed); renderTimes.push(performance.now() - start);
        if (frameTimes.length > 600) { frameTimes.shift(); renderTimes.shift(); }
        qualitySamples++;
        if (qualitySamples >= 20 && qualityTier < 3) {
          const recent = frameTimes.slice(-20).sort((a, b) => a - b);
          if (recent[10] > 25) { qualityTier++; qualitySamples = 0; qualityPending = true; }
        }
      }
    }
    if (!moving && lastMotion && frameTimes.length) {
      const timing = frameTimes.slice(-100).sort((a, b) => a - b);
      const cost = renderTimes.slice(-100).sort((a, b) => a - b);
      host.dataset.motionStats = JSON.stringify({ frames: timing.length, p50: timing[Math.floor(timing.length * .5)], p95: timing[Math.floor(timing.length * .95)], renderP95: cost[Math.floor(cost.length * .95)], longFrames: timing.filter(t => t > 25).length, qualityTier, pixelRatio: renderer.getPixelRatio(), textures: renderer.info.memory.textures });
      memoryStatus();
    }
    if (grip && active && mode === "dragging" && movingFront.visible && progress > .001 && progress < .999) {
      // Sample the rendered triangle at the grabbed material coordinate,
      // including tessellation error rather than only the ideal curl formula.
      const gx = grip.x / active.width * sheetColumns, gy = (.5 - grip.y / active.height) * sheetRows;
      const ix = Math.max(0, Math.min(sheetColumns - 1, Math.floor(gx))), iy = Math.max(0, Math.min(sheetRows - 1, Math.floor(gy)));
      const u = gx - ix, v = gy - iy, a = iy * (sheetColumns + 1) + ix, b = a + sheetColumns + 1, c = b + 1, d = a + 1;
      const vertices = u + v <= 1 ? [[a, 1 - u - v], [b, v], [d, u]] : [[b, 1 - u], [c, u + v - 1], [d, 1 - v]];
      const positions = frontGeometry.attributes.position as THREE.BufferAttribute;
      const projected = new THREE.Vector3();
      for (const [index, weight] of vertices) projected.addScaledVector(new THREE.Vector3().fromBufferAttribute(positions, index), weight);
      projected.applyMatrix4(movingFront.matrixWorld).project(camera);
      const actual = { x: (projected.x + 1) * canvas.clientWidth / 2, y: (1 - projected.y) * canvas.clientHeight / 2 };
      const error = Math.hypot(actual.x - grip.targetX, actual.y - grip.targetY);
      gripErrors.push(error); if (gripErrors.length > 200) gripErrors.shift();
      host.dataset.touchGripStats = JSON.stringify({ samples: gripErrors.length, maxErrorPixels: Math.max(...gripErrors),
        errorPixels: error, target: { x: grip.targetX, y: grip.targetY }, actual });
    }
    lastRender = motion ? now : 0; lastMotion = motion;
    host.dataset.progress = progress.toFixed(3);
    host.dataset.readerZoom = zoom.toFixed(3);
    host.dataset.renderPixelRatio = String(renderer.getPixelRatio());
    if (animation || pinchReturn || hintMotion || railMoving || (mode === "dragging" && drag?.pickupAt !== undefined && (narrow ? drag.softMoving : now - drag.pickupAt < 240))) draw();
  }
  function hintAfter(delay: number, run: () => void) {
    const timer = setTimeout(() => { hintTimers.delete(timer); if (!disposed) run(); }, delay);
    hintTimers.add(timer);
  }
  function clearHint(consume = true) {
    if (consume) hintEligible = false;
    hintTimers.forEach(clearTimeout); hintTimers.clear(); hintMotion = null; hintAcknowledged = false;
    if (hintVisible) {
      hintVisible = false; endSheet(); cb.hint?.(null);
    }
  }
  function queueHint(delay = 300) {
    if (!hintEligible || !cb.hint) return;
    clearHint(false);
    hintAfter(delay, () => {
      if (!hintEligible || !active || mode !== "reading" || drag || busyPage || animation) return;
      const next = readerTurn("forward");
      if (!next || next.right < 0 || next.right === next.front) return;
      // The invitation lifts a single cover with the camera unchanged. Wait
      // for its own art, paper and the revealed page, not the hidden left face
      // of a desktop spread. Decoded previews are enough for the cue.
      const cueFaces = [next.front, next.right];
      if (!turnReverse(next) || cueFaces.some(index => !textures?.get(index))) { if (++hintRetries < 20) queueHint(180); return; }
      cueFaces.forEach(index => { const texture = textures?.get(index); if (texture) renderer.initTexture?.(texture); });
      hintEligible = false; hintVisible = true; direction = "forward"; corner = 1;
      // Preview the actual sheet without changing the index or widening the cover camera.
      prepareSheet(0);
      camera.updateMatrixWorld(); active.group.updateWorldMatrix(true, false);
      const edge = active.group.localToWorld(new THREE.Vector3(active.width, -active.height / 2, .013)).project(camera);
      cb.hint?.({ x: Math.max(24, Math.min(canvas.clientWidth - 16, (edge.x + 1) * canvas.clientWidth / 2)),
        y: Math.max(96, Math.min(canvas.clientHeight - 16, (1 - edge.y) * canvas.clientHeight / 2)) });
    });
  }
  function onHintVisible() {
    if (!hintVisible || hintAcknowledged) return;
    hintAcknowledged = true;
    const lift = () => { hintMotion = { start: performance.now(), from: 0, to: CORNER_PEEL_PEAK, duration: 620 }; draw(); };
    const rest = () => { hintMotion = { start: performance.now(), from: progress, to: 0, duration: 480 }; draw(); };
    lift(); hintAfter(900, rest); hintAfter(1800, lift); hintAfter(2700, rest);
    hintAfter(3220, () => clearHint());
  }
  function buildRack() {
    const desktopColumns = 5;
    railLayout = shelfRails(books, rackNarrow, desktopColumns);
    const layout = buildCabinet(rack, books.length, rackNarrow, cabinet.materials, camera.aspect, desktopColumns);
    const { columns: cols, rows, width, height, rowY, bookX } = layout;
    cabinetLights?.dispose(); cabinetLights = lightCabinet(cabinetScene, layout);
    cabinetShadows.length = 0;
    rackWidth = width; rackHeight = height; rackAspect = camera.aspect;
    rackVerticalScale = layout.verticalScale; slotWidth = shelfSpacing(layout.slotWidth, books.map(book => book.width)); rack.scale.y = rackVerticalScale;
    host.parentElement?.style.setProperty("--cabinet-stage-aspect", String(width / height * .9 / .86));
    host.dataset.cabinetColumns = String(cols); host.dataset.cabinetRows = String(rows);
    shelfEdge.value = layout.interior / 2 - .025;
    shelfClip = [new THREE.Plane(new THREE.Vector3(1, 0, 0), layout.interior / 2 - .025), new THREE.Plane(new THREE.Vector3(-1, 0, 0), layout.interior / 2 - .025)];
    books.forEach(book => {
      const shadow = new THREE.Mesh(book.right.geometry.clone(), cabinetShadowMaterial);
      shadow.matrixAutoUpdate = false; shadow.castShadow = true;
      rack.add(shadow); cabinetShadows.push({ book, mesh: shadow });
    });
    const tan = Math.tan(THREE.MathUtils.degToRad(18));
    shelfDistance = Math.max(height / (2 * tan * .98), width / (2 * tan * camera.aspect * .96));
    railLayout.lanes.forEach((_, row) => setShelfOffset(row, railOffsets[row] || 0));
    positionRails();
    // Give visible covers the connection/decoding budget first. Offscreen
    // artwork and paper must not compete with the first occupied shelf.
    void Promise.all([cabinet.ready, ...shelfBooks.map(loadCover)]).then(async () => {
      if (disposed) return;
      if (mode === "browsing") await Promise.all([renderer.compileAsync?.(cabinetScene, camera), renderer.compileAsync?.(scene, camera)]);
      if (disposed) return;
      retainCovers(); status(); revealShelf();
      void warmPaperGrain();
      void warmCovers();
      void loadReverse().catch(() => {});
    }).catch(() => {
      if (!disposed && !entranceStarted) cb.fallback();
      if (!disposed) { error = "An issue cover could not be loaded. The accessible reader is available."; status(); }
    });
  }
  function clipBook(book: Book, enabled: boolean) {
    book.group.traverse(object => {
      if (object instanceof THREE.Mesh) {
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach(material => { material.clippingPlanes = enabled ? shelfClip : null; });
      }
    });
  }
  function publishRails() {
    const scale = canvas.clientHeight / (2 * Math.tan(THREE.MathUtils.degToRad(18)) * shelfDistance);
    cb.rails?.(railLayout.lanes.map((lane, row) => ({ row, offset: railOffsets[row] || 0, count: lane.length, slots: railLayout.columns,
      top: 50 - ((railLayout.rows - 1) * .89 - row * 1.78 - .79) * rackVerticalScale * scale / canvas.clientHeight * 100, busy: railMoving })), shelfBooks.map(book => book.shelfIssue.slug));
  }
  function positionRails() {
    shelfBooks = []; railRenderBooks = []; shelfHits = [];
    shelfFeather.value = 8 * slotWidth / shelfSlotPixels();
    railLayout.lanes.forEach((lane, row) => lane.forEach((book, index) => {
      const { centre } = shelfLoopSlot(index, railOffsets[row] || 0, lane.length, railLayout.columns);
      const visible = Math.abs(centre * slotWidth) < shelfEdge.value + book.width / 2;
      const near = Math.abs(centre) < railLayout.columns / 2 + 1.5 || centre > lane.length - railLayout.columns / 2 - 1.5;
      if (visible) shelfBooks.push(book);
      if (near) railRenderBooks.push(book);
      book.home.position.set(centre * slotWidth - book.width / 2, ((railLayout.rows - 1) * .89 - row * 1.78 - .735) * rackVerticalScale + book.height / 2, .065);
      book.home.rotation.identity();
      if (book !== active) {
        book.group.position.copy(book.home.position); book.group.quaternion.identity(); clipBook(book, true);
        shelfTreatment(book, true);
        book.leftGroup.visible = false; book.rightGroup.visible = true; map(book.right, book.cover);
        book.binding.visible = true; book.binding.scale.x = 1; placeGutter(book, 0);
        book.group.visible = rack.visible && visible && !!book.cover;
        if (visible) shelfHits.push(book.right);
      }
      const period = lane.length * slotWidth;
      for (const [copyIndex, copy] of Array.from((shelfCopies.get(book) || []).entries())) {
        const x = centre * slotWidth + (copyIndex === 0 ? -period : period);
        copy.group.position.set(x - book.width / 2, book.home.position.y, book.home.position.z);
        copy.group.visible = book !== active && rack.visible && !!book.cover && Math.abs(x) < shelfEdge.value + book.width / 2;
        if (copy.group.visible) { shelfHits.push(copy.right); if (!shelfBooks.includes(book)) shelfBooks.push(book); }
      }
    }));
    host.dataset.railOffsets = JSON.stringify(railOffsets);
    host.dataset.shelfBusy = String(railMoving);
    publishRails(); draw();
  }
  function retainCovers() {
    // An older preload can finish while a newer gesture is still moving toward
    // an incoming cover. Keep those textures until the rails have settled.
    if (railMoving || shelfPress) return;
    const keep = new Set([...(mode === "browsing" ? (books.length <= 24 ? books : railRenderBooks) : shelfBooks), ...(active ? [active] : [])]);
    for (const book of books) if (book.cover && !keep.has(book)) {
      book.cover.dispose(); const index = resources.indexOf(book.cover); if (index >= 0) resources.splice(index, 1);
      book.cover = undefined;
      book.right.material.map = null; book.exterior.material.map = null;
      book.right.material.needsUpdate = book.exterior.material.needsUpdate = true;
    }
    host.dataset.coversLoaded = String(shelfBooks.filter(book => book.cover).length);
  }
  function rowLimit(row: number) { return Math.max(0, (railLayout.lanes[row]?.length || 0) - 1); }
  function setShelfOffset(row: number, value: number) {
    railOffsets[row] = shelfLoopOffset(value, railLayout.lanes[row]?.length || 0);
  }
  function shelfTreatment(book: Book, enabled: boolean) {
    book.group.traverse(object => {
      if (object instanceof THREE.Mesh) {
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach(material => { material.transparent = enabled; material.depthWrite = !enabled; material.userData.shelfMask.value = enabled ? 1 : 0; });
      }
    });
  }
  function shelfSlotPixels() {
    return Math.max(1, canvas.clientHeight / (2 * Math.tan(THREE.MathUtils.degToRad(18)) * shelfDistance) * slotWidth);
  }
  function shelfRow(point: THREE.Vector3) {
    return Math.max(0, Math.min(railLayout.rows - 1, Math.round(((railLayout.rows - 1) * .89 - point.y / rackVerticalScale) / 1.78)));
  }
  function stopRailMotion() {
    railCoasts.fill(null); railMoving = false; host.dataset.shelfBusy = "false";
  }
  function revealShelf() {
    if (entranceStarted || disposed) return;
    entranceStarted = true;
    host.dataset.shelfReadyMs = String(Math.round(performance.now() - loadingStarted));
    host.dataset.shelfReadyAt = String(Math.round(performance.now()));
    host.dataset.entrance = mode === "browsing" ? "revealing" : "ready";
    draw();
  }
  async function warmCovers() {
    const token = ++coverWarmTask;
    const pending = [...railRenderBooks, ...books].filter((book, index, list) => !book.cover && list.indexOf(book) === index);
    // Two background workers leave bandwidth for an immediate reader selection.
    const worker = async () => {
      while (!disposed && token === coverWarmTask && mode === "browsing") {
        const book = pending.shift(); if (!book) return;
        await loadCover(book).catch(() => {});
      }
    };
    await Promise.all([worker(), worker()]);
  }
  function finishEntrance(event: Event) {
    if (event.target !== host || (event as AnimationEvent).animationName !== "garments-shelf-reveal") return;
    host.dataset.entrance = "ready";
  }
  function advanceRails(now: number) {
    if (mode !== "browsing" || !railMoving) return;
    railCoasts.forEach((motion, row) => {
      if (!motion) return;
      const next = shelfLoopCoast(motion.from, motion.velocity, now - motion.start, railLayout.lanes[row].length);
      setShelfOffset(row, next.offset);
      if (next.done) railCoasts[row] = null;
    });
    railMoving = railCoasts.some(Boolean);
    positionRails(); preloadRails();
    if (!railMoving) { retainCovers(); status(); }
  }
  function preloadRails() {
    const missing = railRenderBooks.filter(book => !book.cover);
    if (!missing.length) return;
    const key = missing.map(book => book.shelfIssue.slug).join("|");
    if (key === railPreloadKey) return;
    railPreloadKey = key;
    void Promise.all(missing.map(loadCover)).then(() => {
      if (!disposed && mode === "browsing") { retainCovers(); status(); draw(); }
    }).catch(() => {
      if (!disposed) { error = "A cover could not be loaded. Use the edition list or try again."; status(); }
    }).finally(() => { if (railPreloadKey === key) railPreloadKey = ""; });
  }
  function glideRow(row: number, velocity: number) {
    if (Math.abs(velocity) < .000025) { retainCovers(); status(); return; }
    railCoasts[row] = { from: railOffsets[row] || 0, velocity, start: performance.now() };
    railMoving = true; hovered = null; startMotion(); draw();
  }
  function driftRows(pixels: number) {
    if (disposed || mode !== "browsing" || railMoving || shelfPress || hovered || animation || host.dataset.entrance !== "ready") return;
    const delta = pixels / shelfSlotPixels();
    railLayout.lanes.forEach((lane, row) => { if (lane.length > 1) setShelfOffset(row, (railOffsets[row] || 0) + delta * shelfDriftDirection(row)); });
    positionRails(); preloadRails();
  }
  function slideRow(row: number, step: number) {
    if (mode !== "browsing") return;
    stopRailMotion(); glideRow(row, step / 220);
  }
  function paperAt(index: number) {
    const chapter = chapterAt(index);
    return paperForIssue(chapter?.issueNumber || "", chapter?.issueSlug);
  }
  function reverseAt(index: number) {
    return paperTextures.get(paperAt(index).key);
  }
  function loadReverse(index = logical): Promise<THREE.Texture> {
    const paper = paperAt(index);
    const cached = paperTextures.get(paper.key);
    if (cached) return Promise.resolve(cached);
    const pending = paperLoads.get(paper.key); if (pending) return pending;
    const task = pageTexture({ id: "phone-paper-reverse", title: "Textured beige paper", alt: paper.reverse, image: paper.reverseImage }, masterIssue, 2048, abort.signal).then(texture => {
      if (disposed) { texture.dispose(); throw new Error("Reader closed"); }
      paperTextures.set(paper.key, texture); resources.push(texture); renderer.initTexture?.(texture); retainPaper();
      if (hintEligible && mode === "reading") queueHint(100);
      return texture;
    }).finally(() => paperLoads.delete(paper.key));
    paperLoads.set(paper.key, task); return task;
  }
  function retainPaper() {
    if (mode !== "reading" && mode !== "browsing") return;
    const keep = new Set(mode === "browsing" ? [reverseAt(logical)] : [reverseAt(logical - 1), reverseAt(logical), reverseAt(logical + 1)]);
    for (const [key, texture] of Array.from(paperTextures)) {
      if (paperTextures.size <= (mode === "browsing" ? 1 : 2)) break;
      if (keep.has(texture)) continue;
      paperTextures.delete(key); texture.dispose();
      const index = resources.indexOf(texture); if (index >= 0) resources.splice(index, 1);
    }
  }
  function makeBook(issue: GarmentsIssue) {
    const aspect = issue.height / issue.width;
    const w = Math.min(1.10, 1.35 / aspect); const h = w * aspect;
    const group = new THREE.Group();
    group.visible = false;
    const leftGroup = new THREE.Group(); const rightGroup = new THREE.Group();
    const staticPage = (x: number) => {
      const geometry = new THREE.PlaneGeometry(w, h, 48, 1);
      const positions = geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < positions.count; i++) positions.setZ(i, 0.003 * (1 - Math.exp(-Math.abs(positions.getX(i) + x) / 0.02)));
      geometry.computeVertexNormals();
      const mesh = new THREE.Mesh(geometry, paperMaterial(THREE.FrontSide));
      mesh.position.set(x, 0, 0.008); mesh.receiveShadow = true; mesh.castShadow = true; return mesh;
    };
    const left = staticPage(-w / 2); const right = staticPage(w / 2);
    left.name = "garments-resting-paper-reverse"; right.name = "garments-resting-artwork";
    leftGroup.add(left); rightGroup.add(right);
    const edgeMaterial = new THREE.MeshStandardMaterial({ color: "#deded5", roughness: 1 });
    const stack = (x: number) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w - 0.006, h - 0.008, 0.033), edgeMaterial);
      mesh.position.set(x, 0, -0.012); mesh.receiveShadow = mesh.castShadow = true; return mesh;
    };
    const leftStack = stack(-w / 2); const rightStack = stack(w / 2);
    leftGroup.add(leftStack); rightGroup.add(rightStack);
    // The outside front cover stays on the underside of the turned stack.
    const outsideGeometry = new THREE.PlaneGeometry(w, h);
    const uv = outsideGeometry.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
    const exterior = new THREE.Mesh(outsideGeometry, paperMaterial(THREE.BackSide));
    exterior.position.set(-w / 2, 0, -0.032); leftGroup.add(exterior);
    const binding = new THREE.Mesh(new THREE.PlaneGeometry(0.018, h), new THREE.MeshBasicMaterial({ color: "#0b0b0b", side: THREE.DoubleSide }));
    binding.position.z = 0.012;
    group.add(leftGroup, rightGroup, binding); scene.add(group);
    leftGroup.visible = false;
    const book: Book = { issue, shelfIssue: issue, group, leftGroup, rightGroup, left, right, exterior, leftStack, rightStack, binding, width: w, height: h,
      home: { position: new THREE.Vector3(), rotation: new THREE.Quaternion() } };
    group.traverse(object => {
      if (!(object instanceof THREE.Mesh)) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials) {
        if (material.userData.shelfMask) continue;
        const enabled = { value: 1 }; material.userData.shelfMask = enabled;
        material.onBeforeCompile = (shader: THREE.WebGLProgramParametersWithUniforms) => {
          shader.uniforms.shelfMask = enabled; shader.uniforms.shelfEdge = shelfEdge; shader.uniforms.shelfFeather = shelfFeather;
          shader.vertexShader = "varying float vShelfX;\n" + shader.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\nvShelfX = (modelMatrix * vec4(transformed, 1.0)).x;");
          shader.fragmentShader = "varying float vShelfX; uniform float shelfMask; uniform float shelfEdge; uniform float shelfFeather;\n" + shader.fragmentShader.replace("#include <dithering_fragment>", "#include <dithering_fragment>\ngl_FragColor.a *= mix(1.0, smoothstep(0.0, shelfFeather, shelfEdge - abs(vShelfX)), shelfMask);");
        };
        material.customProgramCacheKey = () => "garments-shelf-edge-v1";
      }
    });
    const copies = [-1, 1].map(() => {
      const copy = group.clone(true); copy.visible = false;
      const copyRight = copy.children[1].children[0] as THREE.Mesh;
      copyRight.userData.book = book; scene.add(copy);
      return { group: copy, right: copyRight };
    });
    right.userData.book = book;
    shelfCopies.set(book, copies);
    books.push(book);
  }
  function loadCover(book: Book): Promise<void> {
    if (book.cover) return Promise.resolve();
    const pending = coverLoads.get(book); if (pending) return pending;
    const issue = book.shelfIssue;
    const promise = pageTexture({ ...issue.cover, image: issue.cover.thumbnail || issue.cover.image }, issue, 1024, abort.signal, undefined, false).then(texture => {
      if (disposed) { texture.dispose(); return; }
      resources.push(texture); book.cover = texture;
      host.dataset.coversLoaded = String(shelfBooks.filter(b => b.cover).length);
      book.group.visible = active === book || (rack.visible && shelfBooks.includes(book));
      texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      renderer.initTexture?.(texture);
      if (active !== book || !book.right.material.map) map(book.right, texture);
      map(book.exterior, texture);
      if (mode === "browsing") positionRails(); else retainCovers(); status(); draw();
    }).finally(() => coverLoads.delete(book));
    coverLoads.set(book, promise); return promise;
  }
  issues.forEach(makeBook);

  function placeGutter(book: Book, width: number) {
    book.left.position.x = book.leftStack.position.x = book.exterior.position.x = -book.width / 2 - width / 2;
    book.right.position.x = book.rightStack.position.x = book.width / 2 + width / 2;
  }

  function map(mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>, texture?: THREE.Texture) {
    if (!texture) return;
    if (mesh.material.map === texture) return;
    const firstMap = !mesh.material.map;
    mesh.material.map = texture; if (firstMap) mesh.material.needsUpdate = true;
  }
  function visiblePages() {
    if (!active || !textures) return;
    const n = archive.pages.length;
    // A quiet black fold grounds both the spread and the phone's single sheet.
    active.binding.visible = true;
    active.leftGroup.visible = !narrow && !coverOnly;
    active.rightGroup.visible = narrow || archive.pages[logical]?.pageType !== "closing";
    map(active.left, leftTexture(active.rightGroup.visible ? logical - 1 : logical) || reverseAt(logical));
    // A speculative buffer can finish halfway through the invitation. Its
    // refresh must not repaint the cover onto the sheet underneath the cue.
    const underlay = hintVisible && currentTurn ? currentTurn.right : logical;
    map(active.right, textures.get(underlay));
    active.leftStack.scale.z = Math.max(0.08, logical / n);
    active.rightStack.scale.z = Math.max(0.08, (n - logical) / n);
    active.leftGroup.rotation.set(0, 0, 0); active.leftGroup.position.z = 0;
    if (!movingFront.visible) textures.releaseRetired?.();
  }
  function keepPages() {
    if (!active || !textures) return [];
    const n = getLogicalPages(active.issue).length;
    return Array.from(new Set(Array.from({ length: Math.min(6, n) }, (_, i) => archiveIndex(logical - 2 + i, n))));
  }
  async function buffer() {
    if (!textures) return;
    const store = textures;
    const position = logical;
    const keep = keepPages();
    // Warm the next edition's paper before its cover arrives. Otherwise a
    // quick first swipe has to wait for the reverse and can fall back closed.
    const next = readerTurn("forward")?.destination ?? position;
    void Promise.all([loadReverse(position), loadReverse(next)]).catch(() => {});
    // Move the window before starting downloads; late speculative results may
    // otherwise repopulate textures already released by a faster turn.
    const visible = [position, ...(!narrow && chapterAt(position - 1)?.pageType === "closing" ? [pageAt(position - 1)] : [])];
    store.retain(keep, visible);
    try { await Promise.all([store.ensure(visible), store.ensurePreview(keep.filter(index => !visible.includes(index)))]);
      keep.forEach(index => { const texture = store.get(index); if (texture) renderer.initTexture?.(texture); }); }
    catch (e) {
      if (disposed || textures !== store || !active || logical !== position || ["closing", "returning", "browsing"].includes(mode)) return;
      const visible = [logical].filter(i => i >= 0 && i < archive.pages.length);
      // A failed speculative page must not interrupt already available artwork.
      // The next explicit turn retries that page and reports a genuine failure.
      if (visible.every(i => !!store.get(i))) return;
      throw e;
    }
    if (textures === store && !disposed && mode === "reading" && logical === position) {
      store.retain(keep, visible); retainPaper(); visiblePages(); memoryStatus(); draw();
      if (hintEligible) queueHint(100);
    }
  }
  function targetX(page = logical) {
    if (!active) return 0;
    if (narrow || coverOnly) return -active.width / 2;
    return 0;
  }
  function fitActiveReader(width: number, height: number, book: Book) {
    const hasOpenNotice = publicReader?.querySelector(".garments-reader-top details[open]");
    return fitReader(width, height, book.width, book.height, desktopPageTurns?.matches && !hasOpenNotice ? DESKTOP_PAGE_TURN_GUTTER : 0);
  }
  function readerDistance() {
    if (!active) return shelfDistance;
    const layout = fitActiveReader(canvas.clientWidth, canvas.clientHeight, active);
    if (desktopPageTurns?.matches && publicReader instanceof HTMLElement) {
      const artworkWidth = layout.pagePixels * (layout.single ? 1 : 2);
      publicReader.style.setProperty("--garments-arrow-inset", `${desktopPageTurnInset(canvas.clientWidth, artworkWidth)}px`);
    }
    const wasSingle = narrow;
    narrow = layout.single; host.dataset.singlePage = String(narrow);
    if (wasSingle && !narrow && chapterAt(logical)?.pageType === "closing") { logical = pageAt(logical + 1); status(); }
    const scale = coverOnly ? Math.min((canvas.clientWidth - layout.inlineInset * 2) / active.width, (canvas.clientHeight - layout.inset * 2) / active.height) : layout.scale;
    return 1.6 + canvas.clientHeight / (2 * Math.tan(THREE.MathUtils.degToRad(18)) * scale);
  }
  function readerWorldPerPixel() {
    return (cameraDistance - 1.6) * 2 * Math.tan(THREE.MathUtils.degToRad(18)) / Math.max(1, canvas.clientHeight);
  }
  function clampPan() {
    if (!active) return;
    const layout = fitActiveReader(canvas.clientWidth, canvas.clientHeight, active);
    const width = narrow || coverOnly ? active.width : active.width * 2;
    const pixel = readerWorldPerPixel();
    pan.x = boundedPan(pan.x, width, Math.max(1, canvas.clientWidth - layout.inset * 2) * pixel, zoom);
    pan.y = boundedPan(pan.y, active.height, Math.max(1, canvas.clientHeight - layout.inset * 2) * pixel, zoom);
  }
  function fit(recordFlight = true) {
    if (!active) return;
    cameraDistance = readerDistance(); clampPan();
    active.group.position.set(targetX() * zoom + pan.x, 1.6 + pan.y, 1.6);
    active.group.quaternion.identity(); active.group.scale.setScalar(zoom);
    cameraRise = 1.6;
    if (!recordFlight) return;
    host.dataset.flightCover = JSON.stringify(projectedCover(active));
    host.dataset.pageWidthPixels = String(canvas.clientHeight / (2 * (cameraDistance - 1.6) * Math.tan(THREE.MathUtils.degToRad(18))) * active.width);
  }
  function projectedCover(book: Book): ScreenRect {
    camera.position.set(0, cameraRise + (active ? 0 : .07), cameraDistance);
    camera.lookAt(0, cameraRise, 0); camera.updateMatrixWorld();
    book.right.updateWorldMatrix(true, false);
    const rect = canvas.getBoundingClientRect();
    const corners = [-1, 1].flatMap(x => [-1, 1].map(y => new THREE.Vector3(x * book.width / 2, y * book.height / 2, .003).applyMatrix4(book.right.matrixWorld).project(camera)));
    const xs = corners.map(p => rect.left + (p.x + 1) * rect.width / 2);
    const ys = corners.map(p => rect.top + (1 - p.y) * rect.height / 2);
    return { left: Math.min(...xs), top: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) };
  }
  function startMotion() {
    if (mode === "browsing") renderer.setPixelRatio(Math.min(nativePixelRatio, 1.5));
    if (active && renderer.getPixelRatio() !== nativePixelRatio) renderer.setPixelRatio(nativePixelRatio);
    if (active) {
      const shadowSize = qualityTier >= 2 ? 1024 : 2048;
      if (light.shadow.mapSize.x !== shadowSize) { light.shadow.mapSize.setScalar(shadowSize); light.shadow.map?.dispose(); light.shadow.map = null; }
    }
    if (!active && qualityTier >= 3 && renderer.getPixelRatio() !== Math.min(nativePixelRatio, 1.5)) renderer.setPixelRatio(Math.min(nativePixelRatio, 1.5));
  }
  async function select(slug: string, pose?: THREE.Vector3) {
    if (disposed || mode !== "browsing") return;
    stopRailMotion();
    const book = books.find(b => b.shelfIssue.slug === slug);
    if (!book) return;
    const rowIssues = shelfReadingOrder(issues, slug);
    archive = buildMasterArchive(rowIssues);
    masterIssue = archive.issue;
    closingPages = archive.pages.filter(page => page.pageType === "closing").map(page => page.globalPageIndex);
    host.dataset.shelfRow = String(railLayout.lanes.findIndex(lane => lane.includes(book)));
    host.dataset.readingSlugs = JSON.stringify(rowIssues.map(issue => issue.slug));
    const chapter = archive.chapters.find(entry => entry.issue.slug === slug);
    if (!chapter) return;
    entranceStarted = true; host.dataset.entrance = "ready";
    railLayout.lanes.forEach((lane, row) => {
      const index = lane.indexOf(book);
      if (index >= 0 && !shelfBooks.includes(book)) setShelfOffset(row, index);
    });
    positionRails();
    if (pose) { book.group.position.copy(pose); book.home.position.copy(pose); }
    clipBook(book, false); shelfTreatment(book, false);
    for (const copy of shelfCopies.get(book) || []) copy.group.visible = false;
    host.dataset.flightOrigin = JSON.stringify(projectedCover(book));
    const captureShelf = () => { if (cb.backdrop) {
      const wasVisible = book.group.visible;
      try {
        // Copy once, without JPEG encoding or a GPU resize. The selected book
        // is absent so its returning cover can land without a duplicate below.
        book.group.visible = false;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.render(cabinetScene, camera); renderer.toneMapping = THREE.NoToneMapping;
        renderer.autoClear = false; renderer.render(scene, camera); renderer.autoClear = true;
        const snapshot = document.createElement("canvas");
        const scale = Math.min(1, 1200 / Math.max(canvas.width, canvas.height));
        snapshot.width = Math.max(1, Math.round(canvas.width * scale)); snapshot.height = Math.max(1, Math.round(canvas.height * scale));
        snapshot.getContext("2d")!.drawImage(canvas, 0, 0, snapshot.width, snapshot.height);
        const { left, top, width, height } = canvas.getBoundingClientRect();
        cb.backdrop({ canvas: snapshot, rect: { left, top, width, height } });
      } catch { renderer.autoClear = true; renderer.toneMapping = THREE.NoToneMapping; }
      finally { book.group.visible = wasVisible; }
    } };
    clearHint(); hintEligible = !!cb.hint; hintRetries = 0;
    active = book; active.issue = masterIssue; logical = chapter.startIndex; coverOnly = true; error = null; zoom = 1; pan.set(0, 0);
    hovered = null;
    const token = ++task;
    state("loading");
    textures?.dispose();
    // The shelf is shorter than the immersive reader. Budget detail for the
    // finished reader viewport, rather than mistaking a short desktop shelf
    // for a phone and keeping the opened artwork at preview resolution.
    const selectedLayout = fitActiveReader(canvas.clientWidth, window.innerHeight || canvas.clientHeight, book);
    const textureHeight = selectedLayout.single ? Math.max(1024, Math.ceil(selectedLayout.heightPixels * nativePixelRatio)) : 2048;
    textures = new PageTextures(masterIssue, getLogicalPages(masterIssue), Math.min(textureHeight, 2048, renderer.capabilities.maxTextureSize), renderer.capabilities.getMaxAnisotropy());
    try {
      // The shelf already has a readable cover; opening must not wait for six
      // unrelated full-resolution pages or neighbouring cover downloads.
      if (!book.cover) await loadCover(book);
      if (disposed || token !== task) return;
      captureShelf();
      const store = textures;
      void Promise.all([loadReverse(chapter.startIndex), loadReverse(chapter.startIndex - 1)]).catch(() => {});
      store.seed(chapter.startIndex, book.cover!);
      await store.ensure([chapter.startIndex]);
      if (disposed || token !== task || textures !== store) return;
      renderer.initTexture?.(store.get(chapter.startIndex)!);
      const following = [pageAt(chapter.startIndex + 1), pageAt(chapter.startIndex + 2)];
      void store.ensurePreview(following).catch(() => {});
      map(book.right, store.get(chapter.startIndex));
      book.group.visible = true;
      book.group.add(movingFront, movingBack);
      cb.selected(slug);
      state("selecting");
      startMotion(); fit(); visiblePages();
      // The camera and drawing buffer are already at their final size. CSS
      // moves this finished canvas once; there is no competing WebGL flight.
      animate(readerTiming.pickup, () => {}, () => {
        // Arrive on the closed cover. Opening is the reader's first page turn.
        endSheet(); state("reading"); fit();
        void buffer().catch(fail);
        queueHint();
        if (closingRequested) close();
      });
    } catch (e) { if (!disposed && token === task) fail(e); }
  }
  function fail(e: unknown) {
    if (disposed || !active || mode === "closing" || mode === "returning") return;
    clearHint();
    error = e instanceof Error ? e.message : "Page artwork could not be loaded";
    busyPage = false;
    if (mode === "loading" || mode === "reading" || mode === "error") {
      if (mode === "reading") state("loading");
      state("error");
    } else status();
    draw();
  }
  function prepareSheet(p: number) {
    if (!active || !textures) return;
    movingFront.material.opacity = movingBack.material.opacity =
      narrow && direction === "backward" ? mobileBackPeelOpacity(p) : 1;
    if (!currentTurn) turnCameraStart = cameraDistance;
    currentTurn = readerTurn(direction);
    if (!currentTurn) return;
    host.dataset.turnQuality = currentTurn.required.every(index => textures!.ready?.(index) ?? !!textures!.get(index)) ? "reading" : "preview";
    map(movingFront, textures.get(currentTurn.front)); map(movingBack, turnReverse(currentTurn));
    host.dataset.reverseTreatment = "quiet-paper";
    const { right } = currentTurn;
    active.leftGroup.visible = !narrow && !coverOnly;
    active.rightGroup.visible = right >= 0 && right < getLogicalPages(active.issue).length;
    map(active.left, leftTexture(currentTurn.left) || reverseAt(currentTurn.front)); map(active.right, textures.get(right) || reverseAt(currentTurn.front));
    movingFront.visible = movingBack.visible = true;
    deform(p);
  }
  function deform(p: number, framing = grip ? 0 : p) {
    if (active && coverOnly && !narrow && currentTurn && !hintVisible) {
      const layout = fitActiveReader(canvas.clientWidth, canvas.clientHeight, active);
      const distance = 1.6 + canvas.clientHeight / (2 * Math.tan(THREE.MathUtils.degToRad(18)) * layout.scale);
      cameraDistance = THREE.MathUtils.lerp(turnCameraStart, distance, framing);
      active.group.position.x = THREE.MathUtils.lerp(-active.width / 2, 0, framing);
    }
    progress = p; pendingCurl.set(p); draw();
  }
  function deformMesh(p: number) {
    if (!active) return;
    deformationCount++;
    const a = frontGeometry.attributes.position as THREE.BufferAttribute;
    const b = backGeometry.attributes.position as THREE.BufferAttribute;
    const peel = hintVisible ? cornerPeel(active.width, active.height, p) : undefined;
    const boundary = currentTurn?.source === currentTurn?.destination;
    const heldFold = peel ?? grip?.fold;
    const fold = heldFold ? boundFold(heldFold, active.height) : undefined;
    const normals = frontGeometry.attributes.normal as THREE.BufferAttribute;
    for (let i = 0; i < a.count; i++) {
      const x = base[i * 3] * active.width;
      const point = curlPoint(x, base[i * 3 + 1] * active.height, {
        pageWidth: active.width, pageHeight: active.height, progress: p, fold, direction: heldFold || boundary ? "forward" : direction, cornerBias: corner,
        stiff: !narrow && !hintVisible && archive.pages[currentTurn?.front ?? logical]?.pageType === "cover",
      });
      a.setXYZ(i, point.x, point.y, point.z + 0.013);
      if (fold) {
        const y = base[i * 3 + 1] * active.height;
        const u = x * fold.nx + y * fold.ny - fold.start;
        const angle = fold.radius > 1e-8 ? Math.max(0, Math.min(Math.PI, u / fold.radius)) : u > 0 ? Math.PI : 0;
        normals.setXYZ(i, -fold.nx * Math.sin(angle), -fold.ny * Math.sin(angle), Math.cos(angle));
      }
    }
    a.needsUpdate = true;
    if (fold) normals.needsUpdate = true;
    else frontGeometry.computeVertexNormals();
    const backNormals = backGeometry.attributes.normal as THREE.BufferAttribute;
    for (let i = 0; i < a.count; i++) {
      b.setXYZ(i, a.getX(i) - normals.getX(i) * 0.0012, a.getY(i) - normals.getY(i) * 0.0012, a.getZ(i) - normals.getZ(i) * 0.0012);
      backNormals.setXYZ(i, normals.getX(i), normals.getY(i), normals.getZ(i));
    }
    b.needsUpdate = true; backNormals.needsUpdate = true;
  }
  function endSheet() {
    pendingCurl.clear(); grip = undefined;
    movingFront.visible = movingBack.visible = false;
    movingFront.material.map = movingBack.material.map = null;
    currentTurn = null; visiblePages(); progress = 0; retainPaper(); draw();
  }
  function settle(complete: boolean, velocity = 0, automatic = false) {
    if (!active) return;
    const transaction = currentTurn;
    if (!transaction) { endSheet(); state("reading"); return; }
    state("settling");
    const from = progress;
    const nextLogical = complete ? transaction.destination : logical;
    const duration = releaseDuration(from, complete, velocity, automatic, narrow);
    const held = grip ? { ...grip } : undefined;
    const to = complete ? 1 : 0;
    const mobileVelocity = !automatic && complete ? velocity / (releaseDistance * (direction === "forward" ? 1 : .5)) : 0;
    animate(duration, t => {
      const phase = narrow ? mobileReleasePhase(from, to, mobileVelocity, duration, t)
        : releaseProgress(from, to, automatic ? 0 : velocity / releaseDistance, duration, t);
      const q = narrow && held && Math.abs(to - from) > .0001 ? clamp01((phase - from) / (to - from)) : easeInOut(t);
      // Land on the already prepared spread before the last, shallow curl
      // becomes a thin overlapping sliver. The handoff is a short soft fade.
      const trimOpacity = narrow && direction === "backward" ? mobileBackPeelOpacity(phase) : 1;
      const landingOpacity = complete && q > .88 ? 1 - easeInOut((q - .88) / .12) : 1;
      movingFront.material.opacity = movingBack.material.opacity = trimOpacity * landingOpacity;
      if (complete && q > .88 && textures) {
        map(active!.left, leftTexture(nextLogical - 1) || reverseAt(transaction.front));
        map(active!.right, textures.get(nextLogical));
        active!.leftGroup.visible = !narrow;
      }
      if (held && grip) {
        const tx = THREE.MathUtils.lerp(held.tx, (complete === (direction === "forward")) ? -held.x : held.x, q);
        const ty = THREE.MathUtils.lerp(held.ty, held.y, q) + (automatic ? active!.height * (narrow ? .08 : .2) * Math.sin(Math.PI * q) : 0);
        const radius = held.fold.radius * (1 - q) + (automatic ? active!.width * .065 * Math.sin(Math.PI * q) : 0);
        grip.fold = narrow ? mobilePaperFold(active!.width, active!.height, held.y, tx, ty) : boundFold(paperFold(held.x, held.y, tx, ty, radius), active!.height);
        grip.landing = complete ? q : 0;
      }
      deform(phase, held ? (complete ? q : 0) : undefined);
    }, () => {
      if (complete) coverOnly = false;
      logical = nextLogical; endSheet(); state("reading"); fit();
      void buffer().catch(fail);
      if (closingRequested) close();
      else if (queuedDirection && queuedTurns > 0) { const next = queuedDirection; queuedTurns--; void turn(next); }
    }, true);
  }
  function canTurn(d: CurlDirection) {
    return !!active && !!readerTurn(d);
  }
  async function turn(d: CurlDirection) {
    if (pinch || pinchReturn || pinchReleaseLock) return;
    clearHint();
    if (active && mode === "settling" && zoom <= 1.01) {
      queuedTurns = queuedDirection === d ? Math.min(narrow ? 1 : 4, queuedTurns + 1) : 1; queuedDirection = d; return;
    }
    if (!canTurn(d)) { queuedTurns = 0; queuedDirection = null; return; }
    if (!active || !textures || mode !== "reading" || busyPage || zoom > 1.01) return;
    const transaction = readerTurn(d)!;
    busyPage = true; direction = d; corner = 0.85;
    const token = task, store = textures;
    try {
      await Promise.all([store.ensure(transaction.required), loadReverse(transaction.front), ...(transaction.single ? [] : [loadReverse(transaction.source - (transaction.direction === "forward" ? 1 : 2))])]);
      if (disposed || token !== task || mode !== "reading") return;
      transaction.required.forEach(index => { const texture = store.get(index); if (texture) renderer.initTexture?.(texture); });
      startMotion(); prepareSheet(0);
      const gx = active!.width, gy = -active!.height / 2;
      const initialX = d === "backward" ? -gx : gx;
      grip = { x: gx, y: gy, tx: initialX, ty: gy, fold: paperFold(gx, gy, initialX, gy, 0), landing: 0, targetX: 0, targetY: 0 };
      settle(true, 0, true);
    } catch (e) { if (!disposed && token === task && textures === store) fail(e); }
    finally { if (token === task) busyPage = false; }
  }
  function close() {
    clearHint(); queuedTurns = 0; queuedDirection = null; quickTap = null;
    pinch = null; pinchReturn = null; pinchReleaseLock = false; releaseCaptures();
    if (!active || mode === "closing" || mode === "returning") return;
    if (mode === "dragging") { closingRequested = true; drag = null; pointers.clear(); settle(false); return; }
    if ((mode === "loading" || mode === "error") && active.group.position.z < 1) {
      ++task; active.issue = active.shelfIssue; active = null; textures?.dispose(); textures = null; error = null;
      state("browsing"); positionRails(); retainCovers(); cb.closed(); draw(); return;
    }
    if (mode === "selecting" || mode === "opening" || mode === "settling") { closingRequested = true; return; }
    closingRequested = false; ++task; animation = null; drag = null; pointers.clear();
    endSheet(); state("closing");
    const book = active; const startX = book.group.position.x; const startZoom = zoom;
    const startPosition = book.group.position.clone();
    const closingSingle = narrow && !coverOnly;
    if (closingSingle) {
      book.rightGroup.add(book.exterior);
      book.exterior.position.x = book.width / 2;
    }
    // Close the entire turned stack about its binding. Its outside front cover
    // becomes visible naturally; the current printed spread never jumps to page one.
    startMotion();
    animate(coverOnly ? 1 : readerTiming.closing, t => {
      if (closingSingle) book.rightGroup.rotation.y = -Math.PI * t;
      else { book.leftGroup.rotation.y = Math.PI * t; book.leftGroup.position.z = -0.024 * t; }
      book.group.position.x = THREE.MathUtils.lerp(startX, closingSingle ? book.width / 2 : -book.width / 2, t);
      book.group.position.y = THREE.MathUtils.lerp(startPosition.y, 1.6, t);
      book.group.scale.setScalar(THREE.MathUtils.lerp(startZoom, 1, t));
    }, () => {
      zoom = 1; pan.set(0, 0); logical = 0;
      book.rightGroup.rotation.y = 0;
      book.leftGroup.add(book.exterior); book.exterior.position.x = -book.width / 2;
      book.group.position.x = -book.width / 2;
      book.leftGroup.rotation.y = 0; book.leftGroup.position.z = 0; book.leftGroup.visible = false;
      book.issue = book.shelfIssue;
      book.rightGroup.visible = true; map(book.right, book.cover);
      book.rightStack.scale.z = 1; state("returning");
      host.dataset.flightCover = JSON.stringify(projectedCover(book));
      animate(readerTiming.returning, () => {}, () => {
        movingFront.removeFromParent(); movingBack.removeFromParent();
        active = null; cameraRise = 0; textures?.dispose(); textures = null; error = null; state("browsing"); positionRails(); retainCovers(); cb.closed();
      });
    });
  }
  async function upgradeDetail() {
    if (!active || !textures || zoom < 1.35 || mode !== "reading") return;
    const store = textures, position = logical;
    try {
      // Only the active page may upgrade; use the existing touch texture cap.
      await store.ensure([position], zoomTextureEdge(true, narrow, renderer.capabilities.maxTextureSize));
      if (!disposed && textures === store && logical === position && mode === "reading") { visiblePages(); draw(); }
    } catch { /* The current artwork remains usable if finer detail is unavailable. */ }
  }
  function command(action: ReaderCommand) {
    if (action === "next") void turn("forward");
    if (action === "previous") void turn("backward");
    if (action === "close") close();
    if (action === "retry" && active && mode === "error") {
      if (active.group.position.z > 1) {
        error = null; state("loading");
        void buffer().then(() => { if (!disposed && mode === "loading") { state("reading"); draw(); } }).catch(fail);
        return;
      }
      const slug = active.shelfIssue.slug;
      active.issue = active.shelfIssue;
      active = null; textures?.dispose(); textures = null; state("browsing"); void select(slug);
    }
  }
  function worldPoint(event: { clientX: number; clientY: number }) {
    const rect = canvas.getBoundingClientRect();
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
    ray.setFromCamera(pointer, camera);
    const point = new THREE.Vector3();
    ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), -(active?.group.position.z ?? 0)), point);
    return active ? active.group.worldToLocal(point) : point;
  }
  function mouseTurnTarget(event: PointerEvent, point?: THREE.Vector3) {
    if (!desktopPageTurns?.matches || event.pointerType !== "mouse" || mode !== "reading" || !active ||
        busyPage || zoom !== 1 || archive.pages.length < 2 ||
        publicReader?.querySelector(".garments-reader-top details[open]")) return null;
    const local = point ?? worldPoint(event);
    const width = active.width, height = active.height;
    const left = (active.leftGroup.visible ? active.left : active.right).position.x - width / 2;
    const right = (active.rightGroup.visible ? active.right : active.left).position.x + width / 2;
    return mousePageTurnTarget(local.x, local.y, { left, right, bottom: -height / 2, top: height / 2 }, 18 * readerWorldPerPixel());
  }
  function updateMouseTurnHint(direction?: CurlDirection) {
    if (host.dataset.mouseTurn === direction) return;
    if (direction) host.dataset.mouseTurn = direction;
    else delete host.dataset.mouseTurn;
  }

  function captureReaderPointer(event: PointerEvent) {
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY, touch: event.pointerType === "touch" });
  }
  function snapPinchView() {
    const changed = zoom !== 1 || pan.x !== 0 || pan.y !== 0 || !!pinchReturn;
    pinchReturn = null;
    if (!changed) return;
    zoom = 1; pan.set(0, 0);
    if (mode === "reading") { fit(); status(); draw(); }
  }
  function updatePinchView(now: number) {
    if (!active || mode !== "reading") return;
    if (pinchReturn) {
      const left = 1 - easeInOut((now - pinchReturn.start) / READER_PINCH_RETURN_MS);
      if (!left) { snapPinchView(); return; }
      zoom = 1 + (pinchReturn.zoom - 1) * left;
      pan.set(pinchReturn.panX * left, pinchReturn.panY * left);
      fit(false);
      return;
    }
    if (!pinch || !pinch.dirty) return;
    pinch.dirty = false;
    const first = pointers.get(pinch.ids[0]), second = pointers.get(pinch.ids[1]);
    if (!first || !second) return;
    const rect = canvas.getBoundingClientRect();
    const centre = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    const view = heldPinchLayout(first, second, pinch.initial, centre, readerWorldPerPixel());
    const changedZoomState = (zoom > 1) !== (view.zoom > 1);
    zoom = view.zoom;
    pan.set(view.panX, view.panY); fit(false);
    if (changedZoomState) status();
    if (zoom >= 1.35 && !pinch.detailRequested) {
      pinch.detailRequested = true;
      void upgradeDetail();
    }
  }
  function endPinch() {
    pinch = null;
    // All fingers in this touch sequence are consumed, including any still
    // held after the first pinch finger is lifted.
    pinchReleaseLock = pointers.size > 0;
    if (zoom > 1) {
      pinchReturn = { start: performance.now(), zoom, panX: pan.x, panY: pan.y };
      draw();
    }
  }
  function onDown(event: PointerEvent) {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    if (drag?.released) return;
    if (mode === "browsing") {
      if (shelfPress) return;
      stopRailMotion();
      const point = worldPoint(event);
      const hit = ray.intersectObjects(shelfHits, false)[0];
      const book = (hit?.object.userData.book as Book | undefined);
      const row = shelfRow(point);
      animation = null;
      shelfPress = { x: event.clientX, y: event.clientY, row, book, pose: hit?.object.parent?.parent?.position.clone(), moved: false, pointerId: event.pointerId, from: railOffsets[row] || 0, lastX: event.clientX, lastTime: performance.now(), velocity: 0 };
      canvas.setPointerCapture(event.pointerId);
      return;
    }
    if (!active) return;
    if (pinch || pinchReleaseLock) {
      if (event.pointerType === "touch") captureReaderPointer(event);
      return;
    }
    if (event.pointerType === "touch" && ["reading", "dragging", "settling"].includes(mode)) {
      const existing = Array.from(pointers.entries()).find(([id, point]) => id !== event.pointerId && point.touch);
      if (existing) {
        captureReaderPointer(event);
        tap = null; lastTap = null; quickTap = null;
        if (tapTimer) clearTimeout(tapTimer);
        if (mode === "settling" || busyPage) { pinchReleaseLock = true; return; }
        if (drag) { ++gestureTask; drag = null; endSheet(); state("reading"); }
        // Invalidate the curl before a later texture load can revive it.
        const [id, first] = existing;
        pinch = {
          ids: [id, event.pointerId], dirty: false, detailRequested: false,
          initial: { x: (first.x + event.clientX) / 2, y: (first.y + event.clientY) / 2,
            distance: Math.hypot(first.x - event.clientX, first.y - event.clientY) },
        };
        return;
      }
    }
    // A fresh finger can turn immediately after release, without waiting for
    // the short return animation to finish.
    if (pinchReturn) snapPinchView();
    if (mode === "settling" && zoom <= 1.01 && !quickTap) {
      const rect = canvas.getBoundingClientRect();
      quickTap = { id: event.pointerId, x: event.clientX, y: event.clientY, zone: tapZone((event.clientX - rect.left) / rect.width) };
      captureReaderPointer(event); return;
    }
    if (busyPage || pointers.size || (mode !== "reading" && mode !== "dragging")) return;
    clearHint(); updateMouseTurnHint();
    captureReaderPointer(event);
    const rect = canvas.getBoundingClientRect();
    const point = worldPoint(event);
    const mouseTarget = mouseTurnTarget(event, point);
    tap = { id: event.pointerId, x: event.clientX, y: event.clientY, zone: tapZone((event.clientX - rect.left) / rect.width), moved: false,
      mouseTurn: mouseTarget?.direction };
    // A press in the black frame is a click target, not a grab on thin air.
    // A press on the paper edge can still start the original drag gesture.
    if (mouseTarget?.area === "margin") return;
    // The grab may begin anywhere over the printed spread, including its trim edge.
    // Horizontal pulls choose direction by movement; a vertical corner lift uses its edge.
    const pixels = canvas.clientHeight / (2 * (cameraDistance - 1.6) * Math.tan(THREE.MathUtils.degToRad(18)));
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, lastX: event.clientX, lastTime: performance.now(), velocity: 0,
      distance: pixels * active.width * 2,
      edgeDirection: point.x > active.width / 2 ? "forward" : "backward",
      grabX: Math.max(active.width * .05, Math.min(active.width, Math.abs(point.x))), grabY: Math.max(-active.height / 2, Math.min(active.height / 2, point.y)),
      corner: Math.max(-.85, Math.min(.85, -Math.max(-active.height / 2, Math.min(active.height / 2, point.y)) / active.height * 1.7)), direction: null, committed: false, progress: 0, edge: point.x < active.width * .22 || point.x > active.width * .78 || Math.abs(point.y) > active.height * .38 };
  }
  function beginGesture(d: CurlDirection) {
    if (!drag || !textures) return;
    const gesture = drag, token = ++gestureTask, store = textures;
    endSheet(); fit(); turnCameraStart = cameraDistance; direction = d;
    gesture.direction = d; gesture.committed = false;
    // Pick up the outer trim gradually; both directions use the same bound sheet.
    gesture.grabX = active!.width;
    state("dragging"); startMotion();
    const transaction = readerTurn(d);
    if (!transaction) {
      // Only an archive with fewer than two faces has no adjacent sheet.
      currentTurn = { source: logical, destination: logical, direction: d, single: true, sheet: Math.floor(logical / 2), front: logical, reverse: logical, left: -1, right: logical, required: [logical] };
      map(movingFront, store.get(logical)); map(movingBack, reverseAt(logical));
      movingFront.visible = movingBack.visible = true;
      return;
    }

    const ready = () => {
      if (disposed || token !== gestureTask || drag !== gesture || textures !== store) return;
      gesture.committed = true; gesture.pickupAt = performance.now(); gesture.softAt = gesture.pickupAt;
      transaction.required.forEach(index => { const texture = store.get(index); if (texture) renderer.initTexture?.(texture); });
      prepareSheet(gesture.progress);
      updateGesture(performance.now());
      if (gesture.released) {
        const released = gesture.released; releaseDistance = gesture.distance;
        ++gestureTask; drag = null; settle(released.complete, released.velocity);
      }
    };
    if (transaction.required.every(index => store.ready?.(index) ?? !!store.get(index)) && turnReverse(transaction) && reverseAt(transaction.front)) ready();
    else void Promise.all([store.ensure(transaction.required), loadReverse(transaction.front), ...(transaction.single ? [] : [loadReverse(transaction.left)])]).then(ready).catch(e => {
      if (token !== gestureTask || disposed || textures !== store || drag !== gesture) return;
      releaseCaptures(); drag = null; endSheet(); state("reading"); fail(e);
    });
  }
  function onMove(event: PointerEvent) {
    if (mode === "browsing") {
      if (shelfPress) {
        if (shelfPress.pointerId !== event.pointerId) return;
        const press = shelfPress, dx = event.clientX - press.x, dy = event.clientY - press.y;
        if (!press.moved && Math.abs(dx) > 5 && Math.abs(dx) > Math.abs(dy) * .8) { press.moved = true; startMotion(); }
        if (press.moved) {
          const now = performance.now(), elapsed = Math.max(1, now - press.lastTime);
          press.velocity = press.velocity * .35 + (event.clientX - press.lastX) / elapsed * .65;
          press.lastX = event.clientX; press.lastTime = now;
          setShelfOffset(press.row, press.from - dx / shelfSlotPixels()); positionRails(); preloadRails();
        }
        return;
      }
      if (railMoving) return;
      worldPoint(event);
      const hit = ray.intersectObjects(shelfHits, false)[0];
      hover((hit?.object.userData.book as Book | undefined)?.shelfIssue.slug ?? null);
      return;
    }
    if (event.pointerType === "mouse") updateMouseTurnHint(!event.buttons && !tap && !drag ? mouseTurnTarget(event)?.direction : undefined);
    if (tap?.id === event.pointerId && Math.hypot(event.clientX - tap.x, event.clientY - tap.y) > 6) tap.moved = true;
    const tracked = pointers.get(event.pointerId);
    if (tracked) { tracked.x = event.clientX; tracked.y = event.clientY; }
    if (pinch || pinchReleaseLock) {
      if (pinch?.ids.includes(event.pointerId)) { pinch.dirty = true; draw(); }
      return;
    }
    if (!drag || event.pointerId !== drag.id || !["reading", "dragging"].includes(mode)) return;
    const now = performance.now();
    const elapsed = Math.max(1, now - drag.lastTime);
    const rawVelocity = (event.clientX - drag.lastX) / elapsed;
    drag.lastX = event.clientX; drag.lastTime = now;
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    const threshold = drag.edge ? 3 : 6;
    const liveDirection = (narrow || drag.edge ? phoneGestureDirection(dx, dy, drag.edge, narrow) : gestureDirection(dx, dy, threshold))
      || (drag.edge && Math.abs(dy) > (narrow ? 12 : 3) && Math.abs(drag.grabY) > active!.height * .32 ? drag.edgeDirection : null);
    // Keep the same held sheet when the finger reverses through its pickup.
    if (liveDirection && !drag.direction) beginGesture(liveDirection);
    if (!drag.direction) return;
    const sign = drag.direction === "forward" ? 1 : -1;
    const velocity = -rawVelocity * sign;
    drag.velocity = elapsed > 100 ? velocity : drag.velocity * .35 + velocity * .65;
    drag.dx = dx; drag.dy = dy;
    if(narrow) draw(); else updateGesture(now);
  }
  function updateGesture(now: number) {
    if (!drag?.direction || !drag.committed || !active) return;
    corner = drag.corner;
    const sign = drag.direction === "forward" ? 1 : -1;
    const scale = canvas.clientHeight / (2 * (cameraDistance - active!.group.position.z - .012) * Math.tan(THREE.MathUtils.degToRad(18)));
    const gutter = 6 / scale, hinge = narrow ? gutter / 2 : sign * gutter / 2;
    if (narrow) {
      const w = active.width, h = active.height, pagePixels = Math.max(1, w * scale);
      const elapsed = now - (drag.softAt ?? now);
      drag.softAt = now;
      const age = now - (drag.pickupAt ?? now);
      const target = mobilePeelTarget(-sign * (drag.dx ?? 0), drag.dy ?? 0, pagePixels, drag.direction, drag.edge);
      const phase = mobilePeelStep(drag.softPhase ?? 0, target.phase, elapsed, .0055, age);
      const lift = mobilePeelStep(drag.softLift ?? 0, target.lift, elapsed, .002, age);
      drag.softMoving = Math.abs(phase - target.phase) > .0004 || Math.abs(lift - target.lift) > .0004;
      if (grip && phase === drag.softPhase && lift === drag.softLift) return;
      drag.softPhase = phase; drag.softLift = lift;
      const material = drag.direction === "forward" ? phase : 1 - phase;
      const tx = w * (1 - 2 * material);
      // Keep the diagonal gentle and straighten toward the binding. The
      // broad fold stays anchored even during abrupt vertical finger motion.
      const gy = drag.grabY, ty = gy + w * lift * Math.sin(Math.PI * material);
      grip = { x:w,y:gy,tx,ty,fold:mobilePaperFold(w,h,gy,tx,ty),
        landing:0,targetX:canvas.clientWidth/2+(active.group.position.x+hinge+tx)*scale,targetY:canvas.clientHeight/2-ty*scale };
      drag.progress = phase;
      if (currentTurn) {
        if (drag.direction === "backward") movingFront.material.opacity = movingBack.material.opacity = mobileBackPeelOpacity(phase);
        deform(phase);
      }
      return;
    }
    drag.originX ??= canvas.clientWidth / 2 + (active!.group.position.x + hinge + sign * drag.grabX) * scale;
    drag.originY ??= canvas.clientHeight / 2 - drag.grabY * scale;
    const amount = pickupAmount(now - (drag.pickupAt ?? now));
    // Leave a small curved margin while held. The release finishes it under
    // the landing fade instead of exposing a coplanar, jagged sliver.
    const travel = Math.min(-sign * (drag.dx ?? 0) * amount, active.width * scale * 1.88);
    const targetX = drag.originX - sign * travel, targetY = drag.originY + (drag.dy ?? 0) * amount;
    const solved = solveFoldGrip({ grabX: drag.grabX, grabY: drag.grabY, targetX, targetY,
      width: canvas.clientWidth, height: canvas.clientHeight, pageWidth: active!.width, pageHeight: active!.height,
      cameraDistance, groupX: active!.group.position.x, hinge, direction: "forward" });
    grip = { x: drag.grabX, y: drag.grabY, tx: solved.tx, ty: solved.ty, fold: boundFold(solved.fold, active!.height),
      landing: 0, targetX, targetY };
    const materialProgress = clamp01((drag.grabX - solved.tx) / (2 * drag.grabX));
    const p = drag.direction === "forward" ? materialProgress : 1 - materialProgress;
    drag.progress = p;
    if (currentTurn) deform(p);
  }

  function handleTap(event: PointerEvent, zone: ReturnType<typeof tapZone>, mouseTurn?: CurlDirection) {
    if (mouseTurn) {
      if (mouseTurnTarget(event)?.direction === mouseTurn) void turn(mouseTurn);
      return;
    }
    if (narrow && zone !== "centre" && zoom === 1) { void turn(zone === "next" ? "forward" : "backward"); return; }
    const now = performance.now();
    if (lastTap && now - lastTap.time < 280 && Math.hypot(lastTap.x - event.clientX, lastTap.y - event.clientY) < 30) {
      if (tapTimer) clearTimeout(tapTimer);
      lastTap = null; cb.centreTap?.(); return;
    }
    lastTap = { x: event.clientX, y: event.clientY, time: now };
    if (tapTimer) clearTimeout(tapTimer);
    tapTimer = setTimeout(() => {
      lastTap = null;
      if (disposed || mode !== "reading") return;
      if (zone === "centre" || zoom > 1) cb.centreTap?.();
    }, 280);
  }
  function release(event: PointerEvent, cancel = false) {
    if (pinch || pinchReleaseLock) {
      if (!pointers.delete(event.pointerId)) return;
      if (pinch?.ids.includes(event.pointerId)) endPinch();
      else if (!pointers.size) pinchReleaseLock = false;
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
      return;
    }
    if (drag?.released) return;
    if (quickTap?.id === event.pointerId) {
      const pressed = quickTap; quickTap = null; pointers.delete(event.pointerId);
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
      if (!cancel) {
        const dx = event.clientX - pressed.x, dy = event.clientY - pressed.y;
        const d = phoneGestureDirection(dx, dy, true, narrow) || (Math.hypot(dx, dy) < 8 && pressed.zone !== "centre" ? pressed.zone === "next" ? "forward" : "backward" : null);
        if (d) void turn(d);
      }
      return;
    }
    if (shelfPress?.pointerId === event.pointerId) {
      const pressed = shelfPress; shelfPress = null;
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
      if (pressed.moved) {
        const velocity = cancel || performance.now() - pressed.lastTime > 100 ? 0 : pressed.velocity;
        glideRow(pressed.row, -Math.max(-3.5, Math.min(3.5, velocity)) / shelfSlotPixels());
      } else if (!cancel && pressed.book) void select(pressed.book.shelfIssue.slug, pressed.pose);
      return;
    }
    pointers.delete(event.pointerId);
    const gestureTap = tap?.id === event.pointerId ? tap : null;
    tap = null;
    if (drag?.id === event.pointerId) {
      const gestureDrag = drag;
      const velocity = performance.now() - gestureDrag.lastTime > 100 ? 0 : gestureDrag.velocity;
      const wasTap = gestureTap && !gestureTap.moved && progress < .02;
      // Honour a quick swipe even if its adjacent artwork is still decoding.
      // Keep the held sheet until ready rather than silently dropping the turn.
      if (!cancel && !wasTap && gestureDrag.direction && !gestureDrag.committed) {
        gestureDrag.released = { complete: shouldCompleteGesture((gestureDrag.direction === "forward" ? -1 : 1) * (event.clientX - gestureDrag.x), velocity, gestureDrag.distance / 2), velocity };
        if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
        return;
      }
      releaseDistance = gestureDrag.distance; ++gestureTask; drag = null;
      if (wasTap && !cancel) handleTap(event, gestureTap.zone, gestureTap.mouseTurn);
      else if (gestureDrag.direction) settle(!cancel && gestureDrag.committed && shouldCompleteGesture((gestureDrag.direction === "forward" ? -1 : 1) * (event.clientX - gestureDrag.x), velocity, gestureDrag.distance / 2), velocity);
    } else if (gestureTap && !cancel) {
      if (!gestureTap.moved) handleTap(event, gestureTap.zone, gestureTap.mouseTurn);
    }
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
  }
  const onUp = (e: PointerEvent) => release(e);
  const onCancel = (e: PointerEvent) => release(e, true);
  function hover(slug: string | null) {
    if (mode !== "browsing" || railMoving || shelfPress || hovered === slug) return;
    hovered = slug;
    const starts = shelfBooks.map(book => book.group.position.clone());
    animate(160, t => shelfBooks.forEach((book, i) => {
      const target = book.home.position.clone();
      if (book.shelfIssue.slug === slug) { target.y += 0.04; target.z += 0.025; }
      book.group.position.lerpVectors(starts[i], target, t);
    }), () => {});
  }
  const onLeave = () => { hover(null); updateMouseTurnHint(); };
  function onWheel(event: WheelEvent) {
    if (mode !== "browsing" || shelfPress) return;
    const row = shelfRow(worldPoint(event));
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    if (!delta || !rowLimit(row)) return;
    event.preventDefault(); stopRailMotion(); animation = null;
    const pixels = delta * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? canvas.clientWidth : 1);
    setShelfOffset(row, (railOffsets[row] || 0) + pixels / shelfSlotPixels()); positionRails(); preloadRails();
  }
  function releaseCaptures() {
    const ids = Array.from(pointers.keys()); pointers.clear();
    for (const id of ids) if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
  }
  function cancelGesture() {
    clearHint(); updateMouseTurnHint(); stopRailMotion(); queuedTurns = 0; queuedDirection = null; quickTap = null;
    ++gestureTask;
    const hadDrag = drag; drag = null;
    if (shelfPress) {
      const id = shelfPress.pointerId; shelfPress = null;
      if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    }
    pinch = null; pinchReleaseLock = false; releaseCaptures(); snapPinchView(); tap = null; lastTap = null;
    if (tapTimer) clearTimeout(tapTimer);
    if (hadDrag) settle(false);
  }
  function onKey(event: KeyboardEvent) {
    if (!active || /INPUT|TEXTAREA|SELECT/.test((event.target as HTMLElement)?.tagName)) return;
    if (event.key === "Escape") { event.preventDefault(); close(); }
    if (event.key === "ArrowRight") { event.preventDefault(); void turn("forward"); }
    if (event.key === "ArrowLeft") { event.preventDefault(); void turn("backward"); }
  }
  function applyResize() {
    resizePending = false;
    const bounds = host.getBoundingClientRect();
    // The flight transforms the canvas visually; its drawing buffer must use
    // the unchanged layout size, never the smaller transformed screen bounds.
    const rect = { width: host.clientWidth || bounds.width, height: host.clientHeight || bounds.height };
    nativePixelRatio = readerPixelRatio(devicePixelRatio, rect.width, rect.height, touchDevice);
    renderer.setPixelRatio(Math.min(renderer.getPixelRatio(), nativePixelRatio));
    renderer.setSize(Math.max(1, rect.width), Math.max(1, rect.height), false);
    camera.aspect = Math.max(1, rect.width) / Math.max(1, rect.height); camera.updateProjectionMatrix();
    if (!active) {
      cameraRise = 0;
      const changed = rackNarrow !== (rect.width < 640);
      rackNarrow = rect.width < 640;
      if (changed || railLayout.columns !== shelfRails(books, rackNarrow, 5).columns || !rack.children.length || Math.abs(rackAspect - camera.aspect) > .02) { stopRailMotion(); buildRack(); }
      const tan = Math.tan(THREE.MathUtils.degToRad(18));
      shelfDistance = Math.max(rackHeight / (2 * tan * .98), rackWidth / (2 * tan * camera.aspect * .96));
      cameraDistance = shelfDistance;
      publishRails();
    } else if (mode === "reading" || mode === "opening" || mode === "selecting") { fit(); visiblePages(); if (mode === "reading") void buffer().catch(fail); }
    else if (mode === "returning") {
      const tan = Math.tan(THREE.MathUtils.degToRad(18));
      shelfDistance = Math.max(rackHeight / (2 * tan * .98), rackWidth / (2 * tan * camera.aspect * .96));
    }
  }
  function resize() {
    updateMouseTurnHint();
    if (hintVisible) clearHint();
    if (drag || pinch || pinchReturn || pinchReleaseLock) cancelGesture();
    if (animation && !["selecting", "opening", "returning"].includes(mode)) resizePending = true;
    else applyResize();
    draw();
  }
  const onContextLost = (event: Event) => { event.preventDefault(); cb.fallback(); };
  const onViewport = (event: Event) => {
    if ((event as CustomEvent<boolean>).detail && mode === "selecting") {
      applyResize(); fit(); visiblePages(); draw();
    } else if (!(event as CustomEvent<boolean>).detail && mode === "browsing") {
      applyResize(); positionRails(); draw();
    } else if (!(event as CustomEvent<boolean>).detail && mode === "reading") {
      applyResize(); fit(); visiblePages(); draw();
    } else if ((event as CustomEvent<boolean>).detail && mode === "reading") {
      if (pinch || pinchReturn || pinchReleaseLock) cancelGesture();
      clearHint(false); state("opening");
    }
    else if (!(event as CustomEvent<boolean>).detail && mode === "opening") {
      fit(); visiblePages(); state("reading"); draw(); queueHint(100); if (closingRequested) close();
    }
  };
  host.addEventListener("garments:viewport", onViewport);
  host.addEventListener("garments:hint-visible", onHintVisible);
  host.addEventListener("animationend", finishEntrance);
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onCancel);
  canvas.addEventListener("lostpointercapture", onCancel);
  canvas.addEventListener("pointerleave", onLeave);
  canvas.addEventListener("wheel", onWheel, { passive: false });
  canvas.addEventListener("webglcontextlost", onContextLost);
  window.addEventListener("keydown", onKey);
  window.addEventListener("blur", cancelGesture);
  const observer = new ResizeObserver(resize); observer.observe(host);
  resize(); status();
  return {
    select, command, hover, resize, slideRow, driftRows,
    metrics: () => {
      const gl = renderer.getContext();
      const debug = gl.getExtension("WEBGL_debug_renderer_info");
      return { railOffsets: [...railOffsets], shelfRows: railLayout.rows, reverseTreatment: host.dataset.reverseTreatment, frameNumber, deformationCount, zoom, turn: currentTurn, coverTextures: books.filter(book => book.cover).length, dragFrameTimes: [...dragFrameTimes], animationFrameTimes: [...animationFrameTimes], frameTimes: [...frameTimes], renderTimes: [...renderTimes], triangles: renderer.info.render.triangles, textures: renderer.info.memory.textures, pageTextureSizes: textures?.sizes() || [], pixelRatio: renderer.getPixelRatio(), shadowSize: light.shadow.mapSize.x, qualityTier, renderer: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) };
    },
    dispose() {
      disposed = true; ++task; abort.abort(); animation = null;
      clearHint();
      ++gestureTask; drag = null; releaseCaptures();
      if (tapTimer) clearTimeout(tapTimer); stopRailMotion(); pendingCurl.clear();
      if (raf) cancelAnimationFrame(raf);
      observer.disconnect(); textures?.dispose();
      host.removeEventListener("garments:viewport", onViewport);
      host.removeEventListener("garments:hint-visible", onHintVisible);
      host.removeEventListener("animationend", finishEntrance);
      window.removeEventListener("keydown", onKey); window.removeEventListener("blur", cancelGesture);
      canvas.removeEventListener("pointerdown", onDown); canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp); canvas.removeEventListener("pointercancel", onCancel);
      canvas.removeEventListener("lostpointercapture", onCancel); canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("wheel", onWheel);
      const geometries = new Set<THREE.BufferGeometry>(); const materials = new Set<THREE.Material>();
      scene.traverse(object => {
        if (object instanceof THREE.Mesh) {
          geometries.add(object.geometry);
          (Array.isArray(object.material) ? object.material : [object.material]).forEach(material => materials.add(material));
        }
      });
      geometries.add(frontGeometry); geometries.add(backGeometry);
      materials.add(movingFront.material); materials.add(movingBack.material);
      geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose());
      rack.traverse(object => { if (object instanceof THREE.Mesh) object.geometry.dispose(); });
      cabinetLights?.dispose();
      cabinetShadowMaterial.dispose();
      resources.forEach(t => t.dispose()); cabinet.dispose(); light.shadow.dispose(); renderer.dispose(); canvas.remove();
    },
  };
}


