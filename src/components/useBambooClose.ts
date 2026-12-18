'use client';

import { useEffect, type RefObject } from 'react';
import { createBambooWarp } from './bambooWarp';

const directory = '/images/bamboo-close-v1';
const width = 128;
const height = 586;
const closedBottom = 486;
const split = 197;
const lastFrame = 87;
const cells = 16;

const within = (n: number, max: number) => Math.min(max, Math.max(0, n));
const rangeStart = (element: HTMLElement) => {
  let top = 0;
  for (let node: HTMLElement | null = element; node; node = node.offsetParent as HTMLElement | null) {
    top += node.offsetTop;
  }
  return top;
};

export function useBambooClose(
  trackRef: RefObject<HTMLDivElement>,
  screenRef: RefObject<HTMLDivElement>,
  spacerRef: RefObject<HTMLDivElement>,
  canvasRef: RefObject<HTMLCanvasElement>,
  liftRef: RefObject<HTMLDivElement>,
  gpuRef: RefObject<HTMLCanvasElement>,
) {
  useEffect(() => {
    const track = trackRef.current, screen = screenRef.current, spacer = spacerRef.current;
    const canvas = canvasRef.current, lift = liftRef.current, gpuCanvas = gpuRef.current;
    const context = canvas?.getContext('2d');
    if (!track || !screen || !spacer || !canvas || !lift || !context) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const originals: HTMLImageElement[] = [];
    let turns: HTMLImageElement[] | undefined;
    let loadStarted = false, disposed = false, active = false;
    let frameRequest = 0, previousFrame = -1, stage = '';
    let start = 0, close = 1, exit = 1, settle = 0, measuredWidth = 0;
    let warp: ReturnType<typeof createBambooWarp>;
    let checkpoint = false, settleTimer = 0;
    let fingerY: number | undefined, fingerAt = 0, speed = 0;
    let capSeed = 0, tubeSeed = 0, lastMix = -1, artScale = 1;
    const hoverCap = spacer.querySelector('.gj-bamboo-hover-cap');
    const hoverTube = spacer.querySelector('.gj-bamboo-hover-tube');
    const idleY = (piece: Element | null) => {
      if (!piece) return 0;
      const transform = getComputedStyle(piece).transform;
      return transform === 'none' ? 0 : new DOMMatrixReadOnly(transform).m42;
    };

    function draw() {
      frameRequest = 0;
      if (!active || !turns || !context || !track) return;
      const distance = window.scrollY - start;
      const current = distance >= close + settle ? 'lift' : distance <= 0 ? 'hover' : 'turn';
      if (current === 'lift') {
        // The joined piece is positioned on the native scroll layer, not
        // a JS transform loop. Inertial scrolling carries it one-to-one.
        if (stage !== current) { track.dataset.bambooStage = current; stage = current; }
        return;
      }
      if (current === 'hover') {
        if (stage !== current) { track.dataset.bambooStage = current; stage = current; }
        return;
      }
      if (stage === 'hover') {
        // Read the compositor phase once, before pausing it. For the first
        // fraction of a swipe, ease those two small offsets to zero.
        capSeed = idleY(hoverCap) * artScale;
        tubeSeed = idleY(hoverTube) * artScale;
      }
      const travel = within(distance / close, 1);
      // More displacement per scroll pixel around the join, with no time
      // smoothing or dead zone. Reversing a swipe uses the same exact path.
      const progress = travel * (.60 + .40 * travel * travel);
      const turn = Math.round(progress * lastFrame);
      const h = within(distance / Math.min(40, close * .09), 1);
      const mix = 1 - h * h * (3 - 2 * h);
      if (warp) {
        warp.draw(progress, turn, capSeed * mix, tubeSeed * mix);
      } else if (turn !== previousFrame || current !== stage || mix !== lastMix) {
        const image = turns[Math.floor(turn / cells)];
        const slot = turn % cells;
        const x = slot % 4 * width, y = Math.floor(slot / 4) * height;
        if (mix && (capSeed || tubeSeed)) {
          context.clearRect(0, 0, width, height);
          context.drawImage(image, x, y, width, split, 0, capSeed * mix, width, split);
          context.drawImage(image, x, y + split, width, height - split, 0, split + tubeSeed * mix, width, height - split);
        } else {
          context.drawImage(image, x, y, width, height, 0, 0, width, height);
        }
        previousFrame = turn; lastMix = mix;
      }
      if (stage !== current) { track.dataset.bambooStage = current; stage = current; }
    }
    function requestFrame() {
      if (!frameRequest && !disposed) frameRequest = requestAnimationFrame(draw);
    }
    function setCheckpoint(armed: boolean) {
      if (!track || checkpoint === armed) return;
      checkpoint = armed;
      track.toggleAttribute('data-bamboo-checkpoint', armed);
    }
    function scrollSettled() {
      if (settleTimer) window.clearTimeout(settleTimer);
      settleTimer = 0;
      if (!active || reduce.matches || !settle) return;
      if (fingerY === undefined || window.scrollY - start >= close - 2) setCheckpoint(false);
    }
    function nextTouch(event: TouchEvent) {
      const touch = event.touches.length === 1 ? event.touches[0] : undefined;
      fingerY = touch?.clientY; fingerAt = performance.now(); speed = 0;
      setCheckpoint(false);
    }
    function moveTouch(event: TouchEvent) {
      if (!active || !settle || reduce.matches || fingerY === undefined || event.touches.length !== 1) return;
      const at = performance.now(), y = event.touches[0].clientY;
      if (Math.abs(y - fingerY) < 1) return;
      speed = (fingerY - y) / Math.max(8, at - fingerAt);
      fingerY = y; fingerAt = at;
      const distance = window.scrollY - start;
      // Only a deliberate flick toward the join gets a native checkpoint.
      // Slowing down or changing direction lets the visitor scrub freely.
      if (speed <= .45 || distance >= close + 2) setCheckpoint(false);
      else if (speed >= 1.15 && distance >= -12 && distance < close - 8) setCheckpoint(true);
    }
    function endTouch(event: TouchEvent) {
      fingerY = undefined;
      if (event.type === 'touchcancel' || speed < .68 || performance.now() - fingerAt > 135) setCheckpoint(false);
    }
    function reset() {
      active = false;
      setCheckpoint(false);
      if (settleTimer) window.clearTimeout(settleTimer);
      settleTimer = 0;
      track?.removeAttribute('data-bamboo-close');
      track?.removeAttribute('data-bamboo-stage');
      if (track) track.style.height = '';
      previousFrame = -1;
      lastMix = -1; capSeed = 0; tubeSeed = 0;
      stage = '';
    }
    function measure() {
      if (disposed || !track || !screen || !canvas || !spacer || !lift) return;
      if (reduce.matches || !turns) { reset(); return; }
      start = rangeStart(track);
      if (!active && window.scrollY > start + 64) return;
      // Safari's address bar can resize the visual viewport mid-swipe.
      // Preserve the gesture scale until the layout width actually changes.
      if (measuredWidth !== window.innerWidth) {
        measuredWidth = window.innerWidth;
        const phone = matchMedia('(max-width: 1023px) and (pointer: coarse)').matches;
        close = phone ? Math.max(390, Math.min(660, Math.round(window.innerHeight * .79)))
          : Math.max(260, Math.min(470, Math.round(window.innerHeight * .58)));
        settle = phone ? 27 : 0;
      }
      const screenRect = screen.getBoundingClientRect();
      const seatRect = spacer.getBoundingClientRect();
      const trackRect = track.getBoundingClientRect();
      const seat = seatRect.top - screenRect.top;
      // Match the same precise box used by the still canvas; fractional
      // positions prevent a one-pixel jolt as the two layers exchange.
      const canvasRect = canvas.getBoundingClientRect();
      const top = canvasRect.top - seatRect.top;
      const artHeight = canvasRect.height;
      artScale = height / Math.max(1, artHeight);
      exit = Math.max(1, Math.ceil(seat + top + artHeight * closedBottom / height + 12));
      lift.style.top = `${seat + top + close + settle}px`;
      lift.style.left = `${seatRect.left - trackRect.left + seatRect.width / 2}px`;
      lift.style.width = `${canvasRect.width}px`;
      lift.style.height = `${artHeight}px`;
      track.style.height = `${Math.ceil(screen.offsetHeight + close + settle + exit)}px`;
      track.style.setProperty('--gj-close-distance', String(close));
      track.style.setProperty('--gj-close-anchor', `${close + 4}px`);
      track.style.setProperty('--gj-close-settle', String(settle));
      active = true;
      if (!settle) setCheckpoint(false);
      if (frameRequest) cancelAnimationFrame(frameRequest);
      draw();
      track.setAttribute('data-bamboo-close', '');
    }
    function takeImage(name: string): Promise<HTMLImageElement> {
      const img = new window.Image();
      originals.push(img);
      return new Promise((resolve, reject) => {
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = `${directory}/${name}.webp`;
      });
    }
    function load() {
      if (reduce.matches || loadStarted) return;
      loadStarted = true;
      Promise.all(Array.from({ length: 6 }, (_, i) => takeImage(`turn-${i}`)))
        .then((images) => {
          if (disposed) return;
          turns = images;
          if (gpuCanvas) {
            try { warp = createBambooWarp(gpuCanvas, images); } catch { /* Keep 2D fallback. */ }
          }
          if (warp) track?.setAttribute('data-bamboo-continuous', '');
          measure();
        })
        .catch(() => { if (!disposed) reset(); });
    }
    function onScroll() {
      if (active) {
        const distance = window.scrollY - start;
        if (stage !== 'lift' || distance < close + settle) requestFrame();
        if (checkpoint) {
          // Fallback only while approaching the checkpoint or returning to top.
          // No timer or drawing loop is left running in the ordinary page.
          if (settleTimer) window.clearTimeout(settleTimer);
          settleTimer = window.setTimeout(scrollSettled, 220);
        }
      } else if (turns && !reduce.matches && track && window.scrollY <= rangeStart(track) + 64) measure();
    }
    function contextLost(e: Event) {
      e.preventDefault();
      warp = undefined;
      track?.removeAttribute('data-bamboo-continuous');
      previousFrame = -1;
      requestFrame();
    }
    gpuCanvas?.addEventListener('webglcontextlost', contextLost);
    function motionChanged() { load(); measure(); }
    const observer = new ResizeObserver(measure);
    observer.observe(screen);
    observer.observe(spacer);
    window.addEventListener('resize', measure, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('scrollend', scrollSettled, { passive: true });
    window.addEventListener('touchstart', nextTouch, { passive: true });
    window.addEventListener('touchmove', moveTouch, { passive: true });
    window.addEventListener('touchend', endTouch, { passive: true });
    window.addEventListener('touchcancel', endTouch, { passive: true });
    reduce.addEventListener('change', motionChanged);
    document.fonts?.ready.then(measure).catch(() => {});
    load();
    return () => {
      disposed = true;
      observer.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('scrollend', scrollSettled);
      window.removeEventListener('touchstart', nextTouch);
      window.removeEventListener('touchmove', moveTouch);
      window.removeEventListener('touchend', endTouch);
      window.removeEventListener('touchcancel', endTouch);
      reduce.removeEventListener('change', motionChanged);
      if (frameRequest) cancelAnimationFrame(frameRequest);
      gpuCanvas?.removeEventListener('webglcontextlost', contextLost);
      warp?.dispose();
      track.removeAttribute('data-bamboo-continuous');
      for (const img of originals) { img.onload = null; img.onerror = null; }
      reset();
    };
  }, [trackRef, screenRef, spacerRef, canvasRef, liftRef, gpuRef]);
}
